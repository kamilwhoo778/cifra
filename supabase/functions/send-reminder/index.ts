// Sends an invoice or payment reminder at its owner’s explicit request.
// Deploy: supabase functions deploy send-reminder
// Secret required: supabase secrets set RESEND_API_KEY=...
// Production sender: REMINDER_FROM_EMAIL (verified domain in Resend)
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

const COPY = {
  SK: {
    subject: (number: string) => `Pripomienka: faktúra ${number} po splatnosti`,
    noEmail: "Klient nemá zadaný e-mail.",
    alreadyPaid: "Faktúra je už označená ako uhradená.",
    notFound: "Faktúra sa nenašla.",
    body: (name: string, number: string, amount: string, dueOn: string, variableSymbol: string) =>
      `Dobrý deň,\n\npripomínam faktúru ${number} na sumu ${amount}, splatnú ${dueOn}` +
      `${variableSymbol ? ` (variabilný symbol ${variableSymbol})` : ""}.\n\n` +
      `Ak je už uhradená, tento e-mail prosím ignorujte.\n\nĎakujem,\n${name}`,
    invoiceSubject: (number: string) => `Faktúra ${number} · Načas`,
    invoiceBody: (name: string, number: string, amount: string, variableSymbol: string) =>
      `Dobrý deň,\n\nv prílohe posielam faktúru ${number} na sumu ${amount}.\n` +
      `Variabilný symbol: ${variableSymbol}\n\nĎakujem,\n${name}`,
  },
  CZ: {
    subject: (number: string) => `Připomínka: faktura ${number} po splatnosti`,
    noEmail: "Klient nemá zadaný e-mail.",
    alreadyPaid: "Faktura je už označená jako uhrazená.",
    notFound: "Faktura se nenašla.",
    body: (name: string, number: string, amount: string, dueOn: string, variableSymbol: string) =>
      `Dobrý den,\n\npřipomínám fakturu ${number} na částku ${amount}, splatnou ${dueOn}` +
      `${variableSymbol ? ` (variabilní symbol ${variableSymbol})` : ""}.\n\n` +
      `Pokud je již uhrazená, tento e-mail prosím ignorujte.\n\nDěkuji,\n${name}`,
    invoiceSubject: (number: string) => `Faktura ${number} · Načas`,
    invoiceBody: (name: string, number: string, amount: string, variableSymbol: string) =>
      `Dobrý den,\n\nv příloze posílám fakturu ${number} na částku ${amount}.\n` +
      `Variabilní symbol: ${variableSymbol}\n\nDěkuji,\n${name}`,
  },
};

function formatAmount(amount: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale === "CZ" ? "cs-CZ" : "sk-SK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0) + " " + (currency === "CZK" ? "Kč" : "€");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Missing Authorization header" }, 401);

  const resendKey = Deno.env.get("RESEND_API_KEY")?.trim();
  if (!resendKey) return json({ code: "mail_config", error: "Mail service is not configured" }, 503);
  const fromEmail = Deno.env.get("REMINDER_FROM_EMAIL")?.trim() || "onboarding@resend.dev";

  let payload: { invoiceId?: string; expectedRecipient?: string; attachPdf?: boolean; requestId?: string; locale?: string; pdfBase64?: string; pdfFilename?: string; subject?: string; body?: string; kind?: string };
  try {
    payload = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }
  if (!payload || typeof payload !== "object") return json({ error: "Invalid request" }, 400);
  const invoiceId = payload.invoiceId;
  if (!invoiceId) return json({ error: "invoiceId is required" }, 400);
  const locale = payload.locale === "CZ" ? "CZ" : "SK";
  const copy = COPY[locale];
  // "reminder" (default, backward compatible) = nudge about an overdue balance;
  // "invoice" = sending/resending the invoice itself, allowed even if already paid.
  const kind = payload.kind === "invoice" ? "invoice" : "reminder";

  // Scoped with the caller's own JWT (not the service-role key) so the existing
  // "invoices own rows" / "profiles own row" RLS policies enforce ownership.
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: invoice, error: invoiceError } = await supabase
    .from("invoices")
    .select("id, user_id, number, customer_email, amount, currency, due_on, variable_symbol, status")
    .eq("id", invoiceId)
    .maybeSingle();

  if (invoiceError) return json({ code: "invoice_read", error: "Could not read invoice" }, 500);
  if (!invoice) return json({ error: copy.notFound }, 404);
  const recipient = invoice.customer_email?.trim();
  if (!recipient || !/^[^\s,;<>@]+@[^\s,;<>@]+\.[^\s,;<>@]+$/.test(recipient)) {
    return json({ code: "recipient_invalid", error: copy.noEmail }, 400);
  }
  if (payload.expectedRecipient !== undefined && payload.expectedRecipient !== recipient) {
    return json({ code: "recipient_changed", error: "Recipient changed" }, 409);
  }
  if (payload.attachPdf && !payload.pdfBase64) return json({ code: "pdf", error: "Missing PDF" }, 400);
  if (payload.pdfBase64 && (typeof payload.pdfBase64 !== "string" ||
      !payload.pdfBase64.startsWith("JVBERi0") || payload.pdfBase64.length > 12_000_000)) {
    return json({ code: "pdf", error: "Invalid or oversized PDF" }, 400);
  }
  if (kind === "reminder" && invoice.status === "paid") return json({ error: copy.alreadyPaid }, 400);

  const { data: profile } = await supabase
    .from("profiles")
    .select("company_name, full_name")
    .eq("id", invoice.user_id)
    .maybeSingle();
  const senderName = String(profile?.company_name || profile?.full_name || "Načas").replace(/[<>",\r\n]/g, " ").trim() || "Načas";

  const amountText = formatAmount(invoice.amount, invoice.currency, locale);
  const due = invoice.due_on ? new Date(`${invoice.due_on}T12:00:00`) : null;
  const dueOnText = due && Number.isFinite(due.valueOf())
    ? new Intl.DateTimeFormat(locale === "CZ" ? "cs-CZ" : "sk-SK").format(due)
    : "—";

  const filename = String(invoice.number).replace(/[^a-zA-Z0-9._-]/g, "-").slice(0, 90);
  const attachments = payload.pdfBase64 && payload.attachPdf !== false
    ? [{ filename: `faktura-${filename}.pdf`, content: payload.pdfBase64 }]
    : undefined;

  // The frontend lets the sender review/edit the subject and body before
  // sending (an editable popup, not a fire-and-forget template) - honor that
  // if provided, otherwise fall back to the default template for this kind.
  const defaultSubject = kind === "invoice" ? copy.invoiceSubject(invoice.number) : copy.subject(invoice.number);
  const defaultBody = kind === "invoice"
    ? copy.invoiceBody(senderName, invoice.number, amountText, invoice.variable_symbol ?? invoice.number)
    : copy.body(senderName, invoice.number, amountText, dueOnText, invoice.variable_symbol ?? "");
  const subject = (typeof payload.subject === "string" && payload.subject.trim()) || defaultSubject;
  const bodyText = (typeof payload.body === "string" && payload.body.trim()) || defaultBody;
  if (/[\r\n]/.test(subject) || subject.length > 240 || bodyText.length > 12000) {
    return json({ code: "message", error: "Invalid subject or message" }, 400);
  }
  const headers: Record<string, string> = {
    Authorization: `Bearer ${resendKey}`,
    "Content-Type": "application/json",
  };
  if (typeof payload.requestId === "string" && /^[a-z0-9-]{16,64}$/i.test(payload.requestId)) {
    headers["Idempotency-Key"] = `${kind}/${invoice.id}/${payload.requestId}`;
  }
  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST", headers,
      signal: AbortSignal.timeout(14000),
      body: JSON.stringify({
        from: `${senderName} <${fromEmail}>`, to: [recipient], subject,
        text: bodyText, ...(attachments ? { attachments } : {}),
      }),
    });
  } catch {
    return json({ code: "mail_unknown", error: "No confirmation from mail provider" }, 504);
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const code = response.status === 429 ? "rate_limit" :
      response.status === 401 ? "mail_config" :
      response.status === 403 ? "mail_sender" :
      response.status === 409 ? "mail_unknown" :
      response.status >= 500 ? "mail_unknown" : "mail_rejected";
    return json({ code, error: "Mail request failed" }, 502);
  }
  if (!result?.id) return json({ code: "mail_unknown", error: "Missing receipt" }, 502);

  const sentAt = new Date().toISOString();
  // Resend has already accepted the message. A metadata write failure must
  // never encourage the sender to send it a second time.
  let trackingSaved = true;
  if (kind === "reminder") {
    try {
      const { error, data } = await supabase.from("invoices")
        .update({ reminder_sent_at: sentAt }).eq("id", invoiceId).select("id").maybeSingle();
      trackingSaved = !error && !!data;
    } catch { trackingSaved = false; }
  }
  return json({ ok: true, sentAt, trackingSaved });
});
