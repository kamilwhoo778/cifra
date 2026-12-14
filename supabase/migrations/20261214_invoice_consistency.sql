-- Načas: poradie položiek, oddelené série a dátum úhrady pri synchronizácii.
-- Nasadzovať po 20261213_invoice_logos.sql. Staršie záznamy sa neprepisujú.
begin;
alter table public.invoice_items add column if not exists line_position integer;
alter table public.invoices add column if not exists recurrence_id uuid;

create or replace function public.save_invoice_with_items(p_id uuid, p_invoice jsonb, p_items jsonb default '[]'::jsonb)
returns public.invoices
language plpgsql
security invoker
set search_path to 'public'
as $function$
declare
  current_user_id uuid := auth.uid();
  saved public.invoices;
  requested_client_id uuid := nullif(p_invoice->>'client_id', '')::uuid;
begin
  if current_user_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if nullif(trim(p_invoice->>'number'), '') is null then raise exception 'Invoice number is required' using errcode = '22023'; end if;
  if nullif(trim(p_invoice->>'customer'), '') is null then raise exception 'Customer is required' using errcode = '22023'; end if;
  if requested_client_id is not null and not exists (select 1 from public.clients where id = requested_client_id and user_id = current_user_id) then
    raise exception 'Client not found or access denied' using errcode = '42501';
  end if;

  insert into public.invoices (
    id, user_id, number, customer, client_id, issued_on, delivered_on, due_on, amount, subtotal,
    vat_rate, vat_amount, variable_symbol, currency, customer_email, iban, note,
    qr_enabled, status, is_recurring, recurrence_id, paid_on
  ) values (
    p_id, current_user_id, nullif(trim(p_invoice->>'number'), ''), nullif(trim(p_invoice->>'customer'), ''),
    requested_client_id, (p_invoice->>'issued_on')::date, nullif(p_invoice->>'delivered_on', '')::date, nullif(p_invoice->>'due_on', '')::date,
    greatest(coalesce((p_invoice->>'amount')::numeric, 0), 0), greatest(coalesce((p_invoice->>'subtotal')::numeric, 0), 0),
    greatest(coalesce((p_invoice->>'vat_rate')::numeric, 0), 0), greatest(coalesce((p_invoice->>'vat_amount')::numeric, 0), 0),
    nullif(trim(p_invoice->>'variable_symbol'), ''),
    case when upper(coalesce(p_invoice->>'currency', 'EUR')) in ('EUR','CZK') then upper(coalesce(p_invoice->>'currency', 'EUR')) else 'EUR' end,
    nullif(trim(p_invoice->>'customer_email'), ''), nullif(trim(p_invoice->>'iban'), ''),
    nullif(trim(p_invoice->>'note'), ''), coalesce((p_invoice->>'qr_enabled')::boolean, true),
    case when coalesce(p_invoice->>'status', 'waiting') in ('draft','waiting','paid','late') then coalesce(p_invoice->>'status', 'waiting') else 'waiting' end,
    coalesce((p_invoice->>'is_recurring')::boolean, false),
    coalesce(nullif(p_invoice->>'recurrence_id','')::uuid,
      case when coalesce((p_invoice->>'is_recurring')::boolean, false) then p_id end),
    case when p_invoice->>'status' = 'paid' then
      coalesce(nullif(p_invoice->>'paid_on','')::date, current_date) end
  )
  on conflict (id) do update set
    number=excluded.number, customer=excluded.customer, client_id=excluded.client_id,
    issued_on=excluded.issued_on, delivered_on=excluded.delivered_on, due_on=excluded.due_on, amount=excluded.amount,
    subtotal=excluded.subtotal, vat_rate=excluded.vat_rate, vat_amount=excluded.vat_amount,
    variable_symbol=excluded.variable_symbol, currency=excluded.currency,
    customer_email=excluded.customer_email, iban=excluded.iban, note=excluded.note,
    qr_enabled=excluded.qr_enabled, is_recurring=excluded.is_recurring,
    recurrence_id=coalesce(nullif(p_invoice->>'recurrence_id','')::uuid,
      public.invoices.recurrence_id, excluded.recurrence_id),
    -- An ordinary edit must not undo a payment made on another device.
    status=case when p_invoice ? 'paid_on' then excluded.status
      when public.invoices.status='paid' then 'paid'
      when excluded.status='paid' then public.invoices.status else excluded.status end,
    paid_on=case when p_invoice ? 'paid_on' then excluded.paid_on else public.invoices.paid_on end,
    updated_at=now()
  where public.invoices.user_id = current_user_id
  returning * into saved;

  if saved.id is null then raise exception 'Invoice not found or access denied' using errcode = '42501'; end if;

  delete from public.invoice_items where invoice_id = saved.id and user_id = current_user_id;
  insert into public.invoice_items (invoice_id, user_id, description, quantity, unit, unit_price, total, vat_rate, line_position)
  select saved.id, current_user_id, nullif(trim(item->>'description'), ''),
    greatest(coalesce((item->>'quantity')::numeric, 1), 0.001),
    coalesce(nullif(trim(item->>'unit'), ''), 'ks'),
    greatest(coalesce((item->>'unit_price')::numeric, 0), 0),
    greatest(coalesce((item->>'total')::numeric, 0), 0),
    greatest(coalesce((item->>'vat_rate')::numeric, 0), 0),
    position_in_array::integer
  from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) with ordinality as lines(item,position_in_array)
  where nullif(trim(item->>'description'), '') is not null;
  return saved;
end;
$function$;

revoke all on function public.save_invoice_with_items(uuid,jsonb,jsonb) from public, anon;
grant execute on function public.save_invoice_with_items(uuid,jsonb,jsonb) to authenticated;

-- The public projection remains explicit and excludes private identifiers.
create or replace function public.get_public_invoice(p_token uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  inv public.invoices;
  result jsonb;
begin
  select * into inv from public.invoices where public_token = p_token;
  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'invoice', jsonb_build_object(
      'number', inv.number,
      'customer', inv.customer,
      'issued_on', inv.issued_on,
      'delivered_on', inv.delivered_on,
      'due_on', inv.due_on,
      'amount', inv.amount,
      'subtotal', inv.subtotal,
      'vat_rate', inv.vat_rate,
      'vat_amount', inv.vat_amount,
      'currency', inv.currency,
      'variable_symbol', inv.variable_symbol,
      'iban', inv.iban,
      'note', inv.note,
      'qr_enabled', inv.qr_enabled,
      'status', inv.status
    ),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'description', ii.description,
        'quantity', ii.quantity,
        'unit', ii.unit,
        'unit_price', ii.unit_price,
        'total', ii.total
      ) order by ii.line_position nulls last, ii.created_at, ii.id)
      from public.invoice_items ii where ii.invoice_id = inv.id and ii.user_id = inv.user_id
    ), '[]'::jsonb),
    'profile', (
      select jsonb_build_object(
        'company_name', p.company_name,
        'full_name', p.full_name,
        'address', p.address,
        'city', p.city,
        'zip', p.zip,
        'country', p.country,
        'ico', p.ico,
        'dic', p.dic,
        'ic_dph', p.ic_dph,
        'email', p.email,
        'phone', p.phone,
        'website', p.website,
        'registry', p.registry,
        'iban', p.iban,
        'logo_data', p.logo_data,
        'logo_scale', p.logo_scale,
        'stamp_data', p.stamp_data
      )
      from public.profiles p where p.id = inv.user_id
    )
  ) into result;

  return result;
end;
$function$;

revoke all on function public.get_public_invoice(uuid) from public;
grant execute on function public.get_public_invoice(uuid) to anon, authenticated;
notify pgrst, 'reload schema';
commit;
