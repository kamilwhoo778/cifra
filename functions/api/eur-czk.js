// Jediný verejný kurz. Žiadne identifikátory používateľa ani údaje z dokladov.
const source = "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml";
export function readRate(xml, now = Date.now()) {
  const date = xml.match(/<Cube\s+time=['"](\d{4}-\d\d-\d\d)['"]/)?.[1];
  const czk = Number(xml.match(/<Cube\s+currency=['"]CZK['"]\s+rate=['"](\d+(?:\.\d{1,6})?)['"]/)?.[1]);
  const time = Date.parse(date);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0,10)!==date ||
      time>now || now-time>7*86400000 || !(czk>0 && czk<1000)) throw new Error("Missing or stale ECB rate");
  return {date,czk};
}
export async function onRequestGet() {
  try {
    const response=await fetch(source,{signal:AbortSignal.timeout(4500),cf:{cacheTtl:3600,cacheEverything:true}});
    if (!response.ok) throw new Error("ECB unavailable");
    return Response.json(readRate(await response.text()),{headers:{"Cache-Control":"public, max-age=3600"}});
  } catch {
    return Response.json({error:"unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
