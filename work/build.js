const fs=require('fs');
fs.mkdirSync('outputs',{recursive:true});
const source=fs.readFileSync('work/cifra-premium-rebuild.html','utf8').replace(/<script[\s\S]*?<\/script>/gi,'');
// Aplikácia už nenesie starú landing page (marketing je statický web). Prázdna sekcia drží odkazy v kóde.
const landing='<section class="screen landing landing-v6" id="landing" hidden></section>';
const base=source.replace(/<link rel="preconnect" href="https:\/\/fonts\.(googleapis|gstatic)\.com"[^>]*>\s*/g,'').replace(/<aside class="cookie-notice"[\s\S]*?<\/aside>/,'').replace(/<section class="screen landing[\s\S]*?(?=<section class="screen contact-page)/,landing+'\n');
if(base===source) throw new Error('Landing section marker was not found.');
const core=fs.readFileSync('work/cifra-core.js','utf8');
const finance=fs.readFileSync('work/vystav-finance.js','utf8');
const business=fs.readFileSync('work/desk.js','utf8').replace('/* DESK_MODULES */',()=>['desk-docs','desk-finance','desk-charts','desk-account','desk-events'].map(x=>fs.readFileSync('work/'+x+'.js','utf8')).join('\n'));
const account=fs.readFileSync('work/account.js','utf8').replace('\ninitAccount();',()=> '\n'+fs.readFileSync('work/books.js','utf8')+'\n'+business+'\ninitAccount();');
const polishJs=fs.readFileSync('work/app-polish.js','utf8')+'\n'+fs.readFileSync('work/app-ux.js','utf8')+'\n'+fs.readFileSync('work/invoice-doc.js','utf8')+'\n'+fs.readFileSync('work/logo-library.js','utf8')+'\n'+fs.readFileSync('work/app-flow.js','utf8')+'\n'+fs.readFileSync('work/app-pro.js','utf8')+'\n'+fs.readFileSync('work/overview.js','utf8')+'\n'+account+'\n'+fs.readFileSync('work/app-motion.js','utf8');
// Vrstva app-polish.js beží vnútri uzavretého bloku jadra, aby mala prístup k jeho funkciám.
const coreEnd=core.lastIndexOf('})();');
if(coreEnd<0) throw new Error('Core IIFE end not found.');
const coreWithPolish=core.slice(0,coreEnd)+polishJs+'\n'+core.slice(coreEnd);
const ui=fs.readFileSync('work/vystav-ui.css','utf8');
const brand=fs.readFileSync('brand.css','utf8');
const landingCss=fs.readFileSync('landing.css','utf8');
const fontsCss=fs.readFileSync('work/nacas-fonts.css','utf8');
const fontHints=['inter-v1','figtree-v1'].map(face=>`<link rel="preload" href="/assets/fonts/${face}.woff2" as="font" type="font/woff2" crossorigin>`).join('');
const landingJs=fs.readFileSync('work/landing-v6.js','utf8');
const {prune,usedClasses}=require('./css-prune.js');
const appCssRaw=['app.css','enhancements.css','compliance-theme.css','light-polish.css','audit.css','work/nacas-identity.css','work/app-polish.css','work/app-pro.css'].map(file=>fs.readFileSync(file,'utf8')).join(String.fromCharCode(10));
// Triedy, ktoré aplikácia naozaj používa (markup bez landing page + JS). Ostatné v3–v6/landing pravidlá sú mŕtve.
const usedSet=usedClasses(base.replace(/<style[\s\S]*?<\/style>/g,''),core,finance,polishJs);
const appCss=prune(appCssRaw,usedSet)+'\n'+fs.readFileSync('work/app-surfaces.css','utf8')+'\n'+fs.readFileSync('work/logo-library.css','utf8')+'\n'+fs.readFileSync('work/overview.css','utf8')+'\n'+fs.readFileSync('work/platform.css','utf8')+'\n'+fs.readFileSync('work/desk.css','utf8')+'\n'+fs.readFileSync('work/theme.css','utf8')+'\n'+fs.readFileSync('work/native.css','utf8')+'\n'+fs.readFileSync('work/app-motion.css','utf8')+'\n'+fs.readFileSync('work/app-layout.css','utf8');
const logoSrc=fs.readFileSync('assets/brand/nacas-logo.svg','utf8');
const logoData='data:image/svg+xml;base64,'+Buffer.from(logoSrc).toString('base64');
const iconData='data:image/svg+xml;base64,'+fs.readFileSync('assets/brand/nacas-icon.svg').toString('base64');
const qr=fs.readFileSync('work/vendor-qrcode.js','utf8');
// PDF písma idú do samostatného súboru a načítajú sa až pri prvom PDF (nie pri každom otvorení aplikácie).
const pdfFonts={regular:fs.readFileSync('assets/fonts/Inter-Regular.ttf').toString('base64'),bold:fs.readFileSync('assets/fonts/Inter-Bold.ttf').toString('base64')};
fs.writeFileSync('assets/vendor/pdf-fonts.js','window.NACAS_PDF_FONTS='+JSON.stringify(pdfFonts)+';\n');
// Knižnice tretích strán sú pripnuté a hostované u nás (assets/vendor), žiadne CDN za behu.
const V={supabase:'/assets/vendor/supabase-2.120.0.js',jspdf:'/assets/vendor/jspdf-2.5.1.umd.min.js',xlsx:'/assets/vendor/xlsx-0.18.5.full.min.js',bysquare:'/assets/vendor/bysquare-pay-4.1.4.mjs',pdfFonts:'/assets/vendor/pdf-fonts.js?v=inter1'};
const loader='(()=>{const once={};const load=src=>once[src]||(once[src]=new Promise((ok,fail)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>{delete once[src];fail(new Error(src))};document.head.appendChild(s)}));window.nacasLoadPdf=()=>Promise.all([load('+JSON.stringify(V.jspdf)+'),load('+JSON.stringify(V.pdfFonts)+')]);window.nacasLoadXlsx=()=>load('+JSON.stringify(V.xlsx)+')})();';
const libs='<script>window.NACAS_APP_CSS='+JSON.stringify(appCss.replaceAll('__NACAS_ICON__',iconData))+';window.NACAS_BRAND_ICON='+JSON.stringify(iconData)+';'+loader+'</script><script src="'+V.supabase+'"></script><script>'+qr+'</script><script type="module">import { encode, PaymentOptions, CurrencyCode } from "'+V.bysquare+'"; window.bySquare={encode,PaymentOptions,CurrencyCode}; window.dispatchEvent(new Event("bysquare-ready"));</script><script>'+finance+'</script><script>'+coreWithPolish+'</script><script>'+landingJs+'</script>';
const branded=base.replaceAll('__NACAS_LOGO__',logoData).replaceAll('__NACAS_ICON__',iconData);
const styled=branded.replace('</head>',()=>fontHints+'<style id="nacas-fonts">'+fontsCss+'</style><style id="nacas-product-ui">'+ui+'\n'+brand.replaceAll('__NACAS_ICON__',iconData)+'</style></head>');
const out=styled.replace('</body>',()=>libs+'</body>');
// Aplikácia beží na /app (app.html); úvodná stránka je samostatná statická landing page.
const appOut=out.replace('<html lang="sk">','<html lang="sk" data-app-only="1">')/* Platform detector for work/native.css (SPEC §2): native-mac, native-ios, native-standalone. Windows/Linux/Android get none. */.replace('<meta charset="UTF-8" />','<meta charset="UTF-8" />\n  <meta name="robots" content="noindex" />\n  <script>(()=>{try{const c=document.documentElement.classList,n=navigator,ua=n.userAgent||\'\',p=(n.userAgentData&&n.userAgentData.platform)||n.platform||\'\',touch=n.maxTouchPoints||0;if(!/mac|iphone|ipad|ipod/i.test(p+\' \'+ua))return;if(/iphone|ipad|ipod/i.test(ua)||touch>1)c.add(\'native-ios\');else if(touch===0&&matchMedia(\'(pointer: fine) and (hover: hover)\').matches)c.add(\'native-mac\');if(matchMedia(\'(display-mode: standalone)\').matches||n.standalone)c.add(\'native-standalone\')}catch(e){}})();</script>').replace('href="tokens.css"','href="/tokens.css?v=2"').replace('</head>','<style>[data-app-only] #landing{display:none!important}</style></head>');
if(!appOut.includes('data-app-only="1"')) throw new Error('App-only marker was not applied.');
for(const f of ['app.html','outputs/faktury-dashboard.html']) fs.writeFileSync(f,appOut,'utf8');
const landingSizes=require('./landing/build-landing.js').build();
console.log('landing bytes',landingSizes,'app bytes',Buffer.byteLength(appOut));
fs.copyFileSync('tokens.css','outputs/tokens.css');
fs.copyFileSync('BRAND.md','outputs/NACAS-BRAND-MANUAL.md');
fs.copyFileSync('_redirects','outputs/_redirects');
fs.copyFileSync('_headers','outputs/_headers');
// Na web ide iba dist/ (wrangler.toml: pages_build_output_dir). Zdrojáky, testy a SQL zostávajú v repozitári.
const dist='dist';
fs.rmSync(dist,{recursive:true,force:true});
const keep=['index.html','app.html','404.html','robots.txt','sitemap.xml','_headers','_redirects','tokens.css','favicon.svg','sk','assets','qr-platba','vzor-faktury','ochrana-udajov','podmienky','google6a573895e8984dac.html'];
for(const f of keep){if(!fs.existsSync(f))continue;fs.cpSync(f,dist+'/'+f,{recursive:true,filter:src=>!/\.ttf$/i.test(src)});}
console.log('dist ready:',fs.readdirSync(dist).join(', '));

// Nasadzovaná verzia: inline JS a CSS zhustené (bez komentárov, skrátené názvy) + upozornenie na autorské práva.
// Repozitár (app.html, index.html…) ostáva čitateľný; testy kontrolujú jeho obsah.
{
  const esbuild=require('esbuild');
  const BANNER='/*! © '+new Date().getFullYear()+' Načas · nacas.pages.dev · Všetky práva vyhradené. Kopírovanie a použitie kódu bez písomného súhlasu je zakázané. */';
  const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):e.name.endsWith('.html')?[d+'/'+e.name]:[]);
  let before=0,after=0;
  for(const file of walk(dist)){
    const html=fs.readFileSync(file,'utf8');before+=Buffer.byteLength(html);
    let out=html.replace(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g,(m,attrs='',code)=>{
      if(/\bsrc=|type="application\/(ld\+)?json"/.test(attrs)||!code.trim())return m;
      const min=esbuild.transformSync(code,{loader:'js',minify:true,target:'es2020',legalComments:'none',charset:'utf8'}).code.trim();
      return `<script${attrs}>${BANNER}\n${min.replace(/<\/script/gi,'<\\/script')}</script>`;
    });
    out=out.replace(/<style(\s[^>]*)?>([\s\S]*?)<\/style>/g,(m,attrs='',css)=>{
      if(!css.trim())return m;
      return `<style${attrs}>${esbuild.transformSync(css,{loader:'css',minify:true,legalComments:'none',charset:'utf8'}).code.trim()}</style>`;
    });
    fs.writeFileSync(file,out,'utf8');after+=Buffer.byteLength(out);
  }
  console.log('minified dist html:',before,'→',after,'bytes');
}
