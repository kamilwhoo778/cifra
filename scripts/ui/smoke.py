"""Run after npm run build. All personal and billing data here are fictitious.
The server binds to loopback. Non-local requests are mocked or aborted.
"""
from contextlib import contextmanager
from datetime import date
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright
import fitz

ROOT = Path(__file__).resolve().parents[2]
FIXTURE = Path(__file__).with_name("fixture.js").read_text(encoding="utf-8")


class Preview(SimpleHTTPRequestHandler):
    def send_head(self):
        path = urlsplit(self.path).path
        if path in ("/app", "/kontakt") or path.startswith(("/app/", "/faktura/")):
            self.path = "/app.html"
        return super().send_head()

    def log_message(self, *args):
        pass


@contextmanager
def preview():
    handler = partial(Preview, directory=str(ROOT / "dist"))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f"http://127.0.0.1:{server.server_port}"
        finally:
            server.shutdown()


def page_at(browser, width, host, path):
    page = browser.new_page(viewport={"width": width, "height": 900}, locale="sk-SK",
                            has_touch=width < 960, is_mobile=width < 960,
                            service_workers="block", accept_downloads=True)
    page.errors = []
    page.on("pageerror", lambda exc: page.errors.append(str(exc)))
    page.set_default_timeout(7000)
    page.add_init_script("localStorage.setItem('cifra-locale','SK')")

    def intercept(route):
        url = route.request.url
        if not url.startswith(host + "/"):
            return route.abort()
        if "supabase-" in url:
            return route.fulfill(content_type="application/javascript", body=FIXTURE)
        if "/api/eur-czk" in url:
            return route.fulfill(json={"date": date.today().isoformat(), "czk": 24.495})
        if "/api/firma?" in url:
            return route.fulfill(status=404, json={})
        return route.continue_()

    page.route("**/*", intercept)
    page.goto(host + path)
    page.evaluate("document.fonts.ready")
    return page


def expect_page(p):
    assert not p.errors, p.errors
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.close()


def nav(p, name):
    p.locator(f"[data-nav={name}]").first.evaluate("button=>button.click()")


def connection(p, online):
    p.evaluate("""online=>{
        Object.defineProperty(navigator,'onLine',{configurable:true,value:online});
        dispatchEvent(new Event(online?'online':'offline'));
    }""", online)


def scenario(browser, width, host):
    def visit(path):
        return page_at(browser, width, host, path)

    for path in ("/sk/", "/"):
        p = visit(path)
        p.locator(".workspace-demo form").wait_for(state="attached")
        p.locator(".try-invoice").evaluate("b=>b.click()")
        p.locator(".challenge").wait_for()
        p.keyboard.press("Escape")
        p.locator(".challenge").wait_for(state="hidden")
        expect_page(p)

    p = visit("/app?case=empty")
    p.click("[data-start-invoice]")
    for name, value in (("ico", "12345678"), ("company_name", "Štúdio Jar"),
                        ("city", "Žilina"), ("address", "Jarná 10")):
        p.fill(f"#settingsForm [name={name}]", value)
    p.click("#settingsForm [type=submit]")
    p.locator("#invoiceForm").wait_for()
    expect_page(p)

    p = visit("/app?case=duplicates")
    p.click("[data-open-invoice=due]")
    p.locator(".doc-items tbody tr").first.wait_for()
    assert p.locator(".doc-items tbody tr").count() == 2
    p.click("[data-toggle-paid]")
    p.click(".undo-toast.show button")
    p.wait_for_function("fixture.invoices.find(x=>x.id==='due').status==='waiting'")
    nav(p, "clients")
    p.fill(".record-search", "atelier lipa")
    assert p.locator(".client-row:visible").count() == 2
    nav(p, "settings")
    p.fill("[name=company_name]", "Štúdio Jar")
    p.click("#settings-tab-2")
    nav(p, "items")
    nav(p, "settings")
    p.click("#settings-tab-0")
    assert p.input_value("[name=company_name]") == "Štúdio Jar"
    p.click("#settingsForm [type=submit]")
    p.wait_for_function("fixture.profiles[0].company_name==='Štúdio Jar'")
    expect_page(p)

    p = visit("/app?case=mixed")
    p.wait_for_selector("#newInvoice")
    connection(p, False)
    p.click("#newInvoice")
    form = p.locator("#invoiceForm")
    for name, value in (("customer", "Nový klient"), ("customer_email", "novy@example.org"),
                        ("description", "Audit"), ("unit_price", "49,85")):
        form.locator(f"[name={name}]").fill(value)
    p.click("#addLine")
    form.locator("[name=description]").last.fill("Dokumentácia")
    form.locator("[name=unit_price]").last.fill("10,15")
    form.locator("[type=submit]").click()
    p.click("[data-toggle-paid]")
    p.wait_for_function("""JSON.parse(localStorage['vystav-outbox-test-owner'])
        .some(o=>o.payload?.paid_on && o.items?.length===2)""")
    connection(p, True)
    p.wait_for_function("!JSON.parse(localStorage['vystav-outbox-test-owner']).length")
    assert p.evaluate("""fixture.invoices.some(x=>x.customer==='Nový klient' &&
        x.status==='paid' && x.paid_on && x.amount===60 &&
        fixture.clients.find(c=>c.id===x.client_id)?.email==='novy@example.org')""")
    expect_page(p)

    for case in ("mixed", "cz", "settled"):
        p = visit("/faktura/demo?case=" + case + "&guest")
        p.wait_for_selector("[data-public-pdf]")
        if case != "settled":
            p.wait_for_selector(".doc-qr img")
        else:
            assert not p.locator(".doc-qr").count()
        with p.expect_download() as file:
            p.click("[data-public-pdf]")
        with fitz.open(file.value.path(), filetype="pdf") as pdf:
            text = pdf[0].get_text()
            assert "Ateliér Lipa" in text and "lipa@example" not in text
            if case == "settled":
                assert "Uhradené" in text and "PAY by square" not in text
            else:
                assert ("QR Platba" if case == "cz" else "PAY by square") in text
        assert p.evaluate("testApi.log.map(x=>x.key)") == ["get_public_invoice"]
        expect_page(p)


if __name__ == "__main__":
    with preview() as host, sync_playwright() as pw:
        for engine, width in (("chromium", 390), ("webkit", 1280)):
            executable = os.getenv(engine.upper() + "_PATH") or shutil.which(engine)
            browser = getattr(pw, engine).launch(executable_path=executable)
            try:
                scenario(browser, width, host)
                print("PASS", engine, width)
            finally:
                browser.close()
