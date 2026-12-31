// Google Search Console verification. Cloudflare Pages would 308-redirect the static
// /google6a573895e8984dac.html to /google6a573895e8984dac; this route answers the exact
// .html URL with 200 and the same bytes as the root file of that name.
export const onRequestGet = () =>
  new Response("google-site-verification: google6a573895e8984dac.html", {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=3600" }
  });
