/* Načas · posledná vrstva správania aplikácie (načíta sa po cifra-core.js).
   Cieľ: menej šumu. Prázdny účet ukáže jeden jasný začiatok, zoznam faktúr jeden prázdny stav,
   dialóg faktúry drží súčet stále na očiach, nastavenia majú navigáciu sekcií,
   hlavička neopakuje to, čo už je na stránke. */
(() => {
  if (typeof renderView !== "function" || typeof state === "undefined") return;
  const cz = () => state.locale === "CZ";
  const tx = (sk, cs) => (cz() ? cs : sk);
  let currentKind = "dashboard";

  /* ---------- Stránky ---------- */
  function polishPage(kind = currentKind) {
    const page = $(".app .page");
    if (!page) return;
    const empty = !state.invoices.length;
    page.dataset.kind = kind;
    page.toggleAttribute("data-empty", empty && kind === "dashboard");
    if (kind === "invoices") {
      $(".app-data-panel", page)?.classList.toggle("is-empty", empty);
    }
    if (kind === "settings") settingsNav(page);
  }

  const baseRenderView = renderView;
  renderView = function (kind) {
    currentKind = kind || currentKind;
    const out = baseRenderView.apply(this, arguments);
    polishPage(currentKind);
    return out;
  };
  if (typeof renderDashboard === "function") {
    const baseDash = renderDashboard;
    renderDashboard = function () {
      const out = baseDash.apply(this, arguments);
      if (currentKind === "dashboard") polishPage("dashboard");
      return out;
    };
  }

  /* ---------- Nastavenia: krátka navigácia sekcií ---------- */
  // Only edits for this account are kept in memory. An explicit save is still required.
  let pendingSettings,selectedSection=0;
  window.addEventListener("nacas-session-end",()=>{pendingSettings=null;selectedSection=0});
  function settingsNav(page) {
    const form=$("#settingsForm",page);
    if(!form||$(".settings-nav",page))return;
    const sections=$$(".settings-section",form), owner=localKey("profile");
    if(sections.length!==3)return;
    const intro=$(".page-intro",page);
    $("h1",intro).textContent=tx("Nastavenia","Nastavení");
    $("p",intro)?.remove();
    const nav=document.createElement("nav");
    nav.className="settings-nav";
    nav.setAttribute("role","tablist");
    nav.setAttribute("aria-label",tx("Sekcie nastavení","Sekce nastavení"));
    const titles=["Firma","Logo",tx("Šablóna","Šablona")];
    const tabs=sections.map((s,i)=>{
      s.id="settings-panel-"+i;
      s.setAttribute("role","tabpanel");
      const b=document.createElement("button");
      b.type="button";b.id="settings-tab-"+i;
      b.setAttribute("role","tab");
      b.setAttribute("aria-controls",s.id);
      s.setAttribute("aria-labelledby",b.id);
      b.textContent=titles[i];
      b.addEventListener("click",()=>select(i));
      nav.append(b);
      return b;
    });
    function select(i,focus=false){
      selectedSection=i;
      tabs.forEach((b,j)=>{
        b.setAttribute("aria-selected",String(i===j));b.tabIndex=i===j?0:-1;
        sections[j].hidden=j!==i;
      });
      if(focus)tabs[i].focus();
      if(i===2)requestAnimationFrame(()=>{
        const active=$(".tpl-option.is-active",form);
        if(active?.isConnected&&active.parentElement.scrollWidth>active.parentElement.clientWidth){
          active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-(active.parentElement.clientWidth-active.offsetWidth)/2;
        }
      });
    }
    nav.onkeydown=e=>{
      const i={ArrowLeft:(selectedSection+2)%3,ArrowRight:(selectedSection+1)%3,Home:0,End:2}[e.key];
      if(i!=null){e.preventDefault();select(i,true)}
    };
    form.closest(".panel").before(nav);
    select(selectedSection);
    form.showField=el=>{
      const i=sections.indexOf(el?.closest(".settings-section"));
      if(i>=0&&i!==selectedSection)select(i);
    };
    form.addEventListener("invalid",e=>form.showField(e.target),true);

    const footer=document.createElement("div"),save=$('[type=submit]',form),cancel=document.createElement("button");
    footer.className="settings-actions";
    cancel.type="button";cancel.className="btn btn-light";
    cancel.textContent=tx("Zahodiť zmeny","Zahodit změny");
    cancel.onclick=()=>{
      if(form.dataset.submitting==="true")return;
      pendingSettings=null;
      const resume=form.dataset.forInvoice,backTo=form.dataset.returnInvoice;
      if(resume){invoiceLogoUI.askForProfile(resume==="new",backTo);return}
      renderView("settings");
      document.getElementById("settings-tab-"+selectedSection)?.focus();
    };
    footer.append(cancel,save);form.append(footer);

    const stamp=form.elements.stamp_file,preview=$(".asset-preview",form);
    const upload=document.createElement("button");
    upload.type="button";upload.className="btn btn-light stamp-upload";
    upload.onclick=()=>stamp.click();
    stamp.closest("label").after(upload);
    stamp.hidden=true;
    const remove=document.createElement("button");
    remove.type="button";remove.className="text-button danger";
    remove.textContent=tx("Odstrániť pečiatku","Odstranit razítko");
    let image=state.profile?.stamp_data||"",stampRead=0;
    function drawStamp(){
      upload.textContent=image?tx("Vymeniť obrázok","Vyměnit obrázek"):tx("Nahrať pečiatku","Nahrát razítko");
      preview.replaceChildren();preview.hidden=!image;
      if(!image)return;
      const img=new Image();img.src=image;img.alt=tx("Pečiatka firmy","Razítko firmy");
      preview.append(img,remove);
    }
    drawStamp();
    const changes=pendingSettings?.owner===owner?pendingSettings:null;
    const record=()=>{
      pendingSettings={owner,image,values:Object.fromEntries([...new FormData(form)].filter(([k,v])=>k&&typeof v==="string"))};
      form.dataset.dirty="true";
    };
    if(changes){
      for(const [name,value] of Object.entries(changes.values)){
        const control=form.elements.namedItem(name);
        if(control)control.value=value;
      }
      $$(".tpl-option",form).forEach(label=>label.classList.toggle("is-active",$("input",label).checked));
      image=changes.image;drawStamp();updateAccountHint(form);
      form.dataset.dirty="true";
    }
    form.addEventListener("input",e=>{if(e.target.name&&e.target!==stamp)record()});
    form.addEventListener("change",e=>{if(e.target.name&&e.target!==stamp)record()});
    stamp.accept="image/png,image/jpeg,image/webp,image/svg+xml";
    stamp.onchange=async()=>{
      const file=stamp.files[0];if(!file)return;
      const revision=++stampRead;
      save.disabled=true;
      try{
        if(file.size>10*1024*1024||!/^image\/(?:png|jpeg|webp|svg\+xml)$/i.test(file.type))throw Error("stamp");
        const data=await readImageFile(file,900,500);
        if(!data)throw Error("stamp");
        if(revision!==stampRead||!form.isConnected)return;
        image=data;drawStamp();record();
      }catch{
        if(form.isConnected&&revision===stampRead)notify(tx("Vyber platný obrázok pečiatky do 10 MB.","Vyber platný obrázek razítka do 10 MB."));
      }finally{
        if(revision===stampRead){stamp.value="";save.disabled=false}
      }
    };
    remove.onclick=()=>{++stampRead;stamp.value="";image="";save.disabled=false;drawStamp();record();upload.focus()};
    form.pendingStamp=()=>image;
    form.beginSave=()=>{
      const sent=pendingSettings;
      return ()=>{
        if(sent!==pendingSettings)return false;
        pendingSettings=null;
        delete form.dataset.dirty;
        if(!form.isConnected&&$("#settingsForm"))renderView("settings");
        return true;
      };
    };
  }

  /* ---------- Hlavička: logo na mobile, zvonček len keď je čo ukázať ---------- */
  function polishTopbar() {
    const bar = $(".app .topbar");
    if (!bar) return;
    if (!$(".topbar-logo", bar)) {
      const src = $(".app .sidebar .brand-logo")?.getAttribute("src");
      if (src) bar.insertAdjacentHTML("afterbegin", `<img class="topbar-logo" src="${src}" alt="Načas" width="96" height="21">`);
    }
  }
  if (typeof syncNotificationIndicatorV5 === "function") {
    const baseBell = syncNotificationIndicatorV5;
    syncNotificationIndicatorV5 = function () {
      const out = baseBell.apply(this, arguments);
      const button = $("[data-notification]");
      if (button) {
        const has = notificationItemsV5().length > 0;
        button.hidden = !has;
        if (!has) closeNotificationMenuV5?.();
      }
      return out;
    };
  }

  /* ---------- Dialóg faktúry: súčet vo footri, pokojnejšie placeholdery ---------- */
  function polishInvoiceDialog() {
    const form = $("#invoiceForm");
    if (!form || form.dataset.polished) return;
    form.dataset.polished = "1";
    const email = form.elements.customer_email;
    if (email) email.placeholder = tx("nepovinné", "nepovinné");
    const note = form.elements.note;
    if (note && !note.value) note.placeholder = tx("Napríklad: Ďakujeme za spoluprácu.", "Například: Děkujeme za spolupráci.");
    const foot = $(".dialog-foot", form), total = $("#totalValue", form);
    if (!foot || !total) return;
    foot.insertAdjacentHTML("afterbegin", `<div class="foot-total" aria-hidden="true"><span>${tx("Celkom", "Celkem")}</span><strong></strong></div>`);
    const out = $(".foot-total strong", foot);
    const sync = () => { out.textContent = total.textContent; };
    sync();
    new MutationObserver(sync).observe(total, { childList: true, characterData: true, subtree: true });
  }

  /* ---------- Spustenie ---------- */
  const run = () => { polishTopbar(); polishPage(); syncNotificationIndicatorV5?.(); };
  if (window.MutationObserver) {
    const dlg = document.getElementById("dialog");
    if (dlg) new MutationObserver(() => polishInvoiceDialog()).observe(dlg, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  window.addEventListener("load", run);
})();
/* Len pre lokálny vývoj: ?local=1 na localhoste otvorí aplikáciu bez prihlásenia s dátami v prehliadači. */
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has("local")) {
  const open = () => { show(app); loadData(); };
  setTimeout(open, 300); setTimeout(() => { if (app.classList.contains("hidden")) open(); }, 2500);
}
