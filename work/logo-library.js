/* A profile exposes only its selected logo to customers. The private gallery
   refers to that image by a null slot to avoid storing the same bytes twice. */
const LOGO_LIMIT = 5;
function logoPercent(n) {
  return Math.max(40, Math.min(200, Math.round(Number(n) || 100)));
}
function logoDraft(profile) {
  const logos = [];
  let active = -1;
  const entries = Array.isArray(profile.logo_library) ? profile.logo_library : [];
  for (const entry of entries.slice(0, LOGO_LIMIT)) {
    if (!entry || typeof entry !== "object") continue;
    const selected = entry.data === null;
    const data = selected ? profile.logo_data : entry.data;
    if (typeof data !== "string" || !data.startsWith("data:image/")) continue;
    if (selected) active = logos.length;
    logos.push({name:String(entry.name || "Logo").slice(0,90),data,scale:logoPercent(selected ? profile.logo_scale : entry.scale)});
  }
  if (active < 0 && profile.logo_data) {
    logos.unshift({name:"Logo", data:profile.logo_data,scale:logoPercent(profile.logo_scale)});
    logos.length = Math.min(LOGO_LIMIT,logos.length);
  }
  return {logos, active:logos.length ? Math.max(0,active) : -1};
}
function logoPayload({logos,active}) {
  if (logos.length > LOGO_LIMIT || (logos.length && !logos[active])) throw new RangeError("Invalid logo selection");
  return {
    logo_data:logos[active]?.data || "",
    logo_scale:logoPercent(logos[active]?.scale),
    logo_library:logos.map((entry,i)=>({...entry, data:i===active ? null : entry.data}))
  };
}
function mergeLogoProfile(local,remote) {
  const merged={...local,...remote,stamp_data:remote.stamp_data??local.stamp_data??""};
  // Legacy deployments sync only the active image. Preserve the local collection
  // when the new columns are added, until it is saved to Supabase.
  if (!Object.hasOwn(remote,"logo_data")) return merged;
  if (remote.logo_data==null && remote.logo_library==null && local.logo_data) {
    return {...merged,logo_data:local.logo_data,logo_scale:local.logo_scale,logo_library:local.logo_library};
  }
  if (remote.logo_library == null && local.logo_library && local.logo_data===remote.logo_data) {
    merged.logo_library=local.logo_library;
    merged.logo_scale=local.logo_scale;
  } else if (remote.logo_library == null && local.logo_data!==remote.logo_data) {
    merged.logo_scale=remote.logo_scale||100;
    merged.logo_library=[];
  }
  return merged;
}
async function prepareLogo(file) {
  if (!/^(image\/(png|jpeg|webp|svg\+xml))$/i.test(file.type) || !file.size || file.size>10*1024*1024) throw Error("format");
  const img = new Image();
  img.src=await readFile(file);
  await img.decode();
  if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth*img.naturalHeight>50000000) throw Error("dimensions");
  // Rasterise even SVGs. Never embed raw uploaded markup in the document.
  const canvas=document.createElement("canvas");
  const vector=file.type==="image/svg+xml";
  let factor=Math.min(vector?Infinity:1,1200/img.naturalWidth,560/img.naturalHeight);
  for (let k=0;k<8;k++,factor*=.78) {
    canvas.width=Math.max(1,Math.round(img.naturalWidth*factor));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*factor));
    const ctx=canvas.getContext("2d");
    ctx.imageSmoothingQuality="high";
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const data=canvas.toDataURL("image/png");
    if (data.startsWith("data:image/png;base64,") && data.length<280000) return data;
  }
  throw Error("size");
}
async function persistLogos(draft,owner) {
  const fields=logoPayload(draft);
  let legacy=false;
  if (state.session?.user?.id !== owner) throw Error("session");
  if (owner) {
    if(!supabaseClient || !navigator.onLine) throw Error("offline");
    const save=payload=>supabaseClient.from("profiles").upsert({id:owner,...payload});
    const {error}=await save(fields);
    if (error) {
      if (!["PGRST204","42703"].includes(error.code) || !/logo_(library|scale)/i.test(error.message)) throw error;
      const fallback=await save({logo_data:fields.logo_data});
      if (fallback.error) throw fallback.error;
      legacy=true;
    }
  }
  if (state.session?.user?.id !== owner) throw Error("session");
  const next={...profileData(),...fields};
  if(writeLocal("profile",next)===false&&(legacy||!owner))throw Error("storage");
  state.profile=next;
  return legacy;
}
function initLogoLibrary(form) {
  const root=form?.querySelector("[data-logo-library]");
  if (!root || root.dataset.ready) return;
  root.dataset.ready="1";
  const cz=state.locale==="CZ", tx=(sk,cs)=>cz?cs:sk;
  const owner=state.session?.user?.id;
  const add=tx("Nahrať logo","Nahrát logo"), title=tx("Logo na faktúre","Logo na faktuře");
  const cancel=tx("Zrušiť","Zrušit"), saveLabel=tx("Uložiť zmeny","Uložit změny");
  const accept="image/png,image/jpeg,image/webp,image/svg+xml";
  const invalid=tx("Vyber platný obrázok PNG, JPG, WebP alebo SVG do 10 MB.","Vyber platný obrázek PNG, JPG, WebP nebo SVG do 10 MB.");
  const put=(element,message)=>{element.textContent=message;element.hidden=!message};
  function tiles(host,draft,onPick) {
    host.replaceChildren();
    draft.logos.forEach((entry,index)=>{
      const b=document.createElement("button"),img=new Image();
      b.type="button";b.className="logo-tile";
      b.title=entry.name;
      b.setAttribute("aria-label",entry.name+" · "+entry.scale+" %");
      b.setAttribute("aria-pressed",String(index===draft.active));
      img.alt="";img.src=entry.data;
      b.append(img);
      b.onclick=()=>onPick(index);
      host.append(b);
    });
  }
  async function upload(file,draft) {
    if (draft.logos.length>=LOGO_LIMIT) throw Error("limit");
    const data=await prepareLogo(file);
    const existing=draft.logos.findIndex(item=>item.data===data);
    if(existing>=0){draft.active=existing;return}
    draft.active=draft.logos.length;
    draft.logos.push({data,scale:100,name:file.name.replace(/\.[^.]+$/,"").slice(0,90)||"Logo"});
  }
  function drawSettings() {
    const draft=logoDraft(profileData()), full=draft.logos.length===LOGO_LIMIT;
    root.innerHTML=`<div class="logo-row"><strong>${title}</strong><span>${draft.logos.length} / 5</span></div>
      <div class="logo-tiles"></div>
      <div class="logo-buttons"><button type="button" class="btn btn-light" data-logo-add>${full?tx("Spravovať logá","Spravovat loga"):add}</button>
      ${!full&&draft.logos.length?`<button type="button" class="logo-edit">${tx("Upraviť veľkosť","Upravit velikost")}</button>`:""}</div>
      <input type="file" accept="${accept}" hidden data-logo-file>
      <small>${full?tx("Uložených je všetkých päť log.","Je uloženo všech pět log."):"PNG, JPG, WebP, SVG · 10 MB"}</small>
      <p role="alert" hidden></p>`;
    const pick=i=>{const edit=logoDraft(profileData());edit.active=i;openEditor(edit)};
    tiles($(".logo-tiles",root),draft,pick);
    const file=$("[data-logo-file]",root),button=$("[data-logo-add]",root);
    button.onclick=()=>full?pick(draft.active):file.click();
    $(".logo-edit",root)?.addEventListener("click",()=>pick(draft.active));
    file.onchange=async()=>{
      if (!file.files[0]||button.disabled)return;
      const edit=logoDraft(profileData());
      button.disabled=true;
      try{
        await upload(file.files[0],edit);
        if(root.isConnected)openEditor(edit);
      }catch{put($("[role=alert]",root),invalid)}
      finally{file.value="";button.disabled=false}
    };
  }
  function openEditor(draft) {
    if(document.querySelector(".logo-editor"))return;
    const panel=document.createElement("dialog");
    panel.className="logo-editor";
    panel.setAttribute("aria-labelledby","logo-heading");
    panel.innerHTML=`<header><h2 id="logo-heading" tabindex="-1" autofocus>${title}</h2>
      <button type="button" class="logo-zoom" aria-pressed="false">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6"/><path class="zoom-plus" d="M10 7v6"/></svg>
        <span></span>
      </button>
      <button type="button" data-dismiss aria-label="${cancel}">×</button></header>
      <div class="logo-workspace">
        <section class="logo-stage" aria-label="${tx("Náhľad faktúry","Náhled faktury")}">
          <div class="logo-viewport"><div class="logo-sheet"><div class="logo-actual"></div></div></div>
        </section>
        <section class="logo-controls">
          <div class="logo-row"><h3>${tx("Moje logá","Moje loga")}</h3><span data-count></span></div>
          <div class="logo-tiles"></div>
          <div class="logo-buttons"><button type="button" data-add>${add}</button>
          <button type="button" data-remove>${tx("Odstrániť","Odstranit")}</button></div>
          <input type="file" accept="${accept}" hidden data-file>
          <div class="logo-sizing">
            <div class="logo-row"><label for="logo-size">${tx("Veľkosť loga","Velikost loga")}</label><output for="logo-size"></output></div>
            <div class="logo-slider"><button type="button" data-step="-5" aria-label="${tx("Zmenšiť logo","Zmenšit logo")}">−</button>
            <input id="logo-size" type="range" min="40" max="200" step="1">
            <button type="button" data-step="5" aria-label="${tx("Zväčšiť logo","Zvětšit logo")}">+</button></div>
          </div>
          <p role="alert" hidden></p>
        </section>
      </div>
      <footer><button type="button" data-dismiss>${cancel}</button><button type="button" data-save>${saveLabel}</button></footer>`;
    document.body.append(panel);
    const get=s=>panel.querySelector(s), list=get(".logo-tiles"), slider=get("#logo-size");
    const viewport=get(".logo-viewport"),sheet=get(".logo-sheet"),target=get(".logo-actual");
    const addBtn=get("[data-add]"),remove=get("[data-remove]"),file=get("[data-file]"),save=get("[data-save]");
    const zoom=get(".logo-zoom"),error=get("[role=alert]");
    let enlarged=false,busy=false;
    const selected=()=>draft.logos[draft.active];
    function fit(){
      const width=viewport.clientWidth,ratio=width/820*(enlarged?1.85:1);
      target.style.transform="scale("+ratio+")";
      sheet.style.width=Math.floor(820*ratio)+"px";
      sheet.style.height=Math.ceil(target.offsetHeight*ratio)+"px";
      const label=enlarged?tx("Celá faktúra","Celá faktura"):tx("Priblížiť logo","Přiblížit logo");
      zoom.querySelector("span").textContent=label;
      zoom.setAttribute("aria-label",label);
      zoom.setAttribute("aria-pressed",String(enlarged));
    }
    function preview(){
      const profile={...profileData(),logo_data:selected()?.data||"",logo_scale:selected()?.scale||100};
      for (const name of ["company_name","full_name","ico","dic","ic_dph","email","phone","address","city","country","zip","registry","website","invoice_template"]){
        if(form.elements[name])profile[name]=form.elements[name].value;
      }
      profile.company_name ||= profile.full_name || tx("Tvoja firma","Tvoje firma");
      invoiceLogoUI.preview(target,profile);
      fit();
      viewport.scrollTo(0,0);
    }
    function resize(n){
      if(!selected())return;
      selected().scale=logoPercent(n);
      slider.value=selected().scale;
      get("output").value=selected().scale+" %";
      for(const button of panel.querySelectorAll("[data-step]")){
        button.disabled=Number(button.dataset.step)<0?slider.value==="40":slider.value==="200";
      }
      const img=get(".doc-logo");
      if(img)invoiceLogoUI.resize(img,selected().scale);
      if(viewport.scrollTop>0 || viewport.scrollLeft>0)viewport.scrollTo(0,0);
      list.children[draft.active]?.setAttribute("aria-label",selected().name+" · "+selected().scale+" %");
    }
    function redraw(){
      put(error,"");
      get("[data-count]").textContent=draft.logos.length+" / 5";
      addBtn.disabled=draft.logos.length>=LOGO_LIMIT;
      zoom.hidden=!selected();
      if(!selected())enlarged=false;
      remove.hidden=get(".logo-sizing").hidden=!selected();
      tiles(list,draft,i=>{
        draft.active=i;
        redraw();
        list.children[i].focus({preventScroll:true});
      });
      preview();
      if(selected())resize(selected().scale);
      else put(error,tx("Po uložení sa na faktúre zobrazí názov firmy.","Po uložení se na faktuře zobrazí název firmy."));
    }
    function setBusy(value){
      busy=value;
      get(".logo-controls").inert=value;
      save.disabled=value;
      for(const b of panel.querySelectorAll("[data-dismiss]"))b.disabled=value;
    }
    slider.oninput=()=>resize(slider.value);
    for(const b of panel.querySelectorAll("[data-step]"))b.onclick=()=>resize(+slider.value+Number(b.dataset.step));
    zoom.onclick=()=>{enlarged=!enlarged;fit();viewport.scrollTo(0,0)};
    remove.onclick=()=>{
      draft.logos.splice(draft.active,1);
      draft.active=Math.min(draft.active,draft.logos.length-1);
      redraw();
    };
    addBtn.onclick=()=>file.click();
    file.onchange=async()=>{
      if(!file.files[0]||busy)return;
      setBusy(true);
      try{await upload(file.files[0],draft);redraw()}
      catch{put(error,invalid)}
      finally{file.value="";setBusy(false)}
    };
    const observer=new ResizeObserver(fit);
    panel.oncancel=e=>{if(busy)e.preventDefault()};
    panel.onclose=()=>{observer.disconnect();panel.remove();unlockPageScroll()};
    for(const b of panel.querySelectorAll("[data-dismiss]"))b.onclick=()=>panel.close();
    save.onclick=async()=>{
      if(busy)return;
      setBusy(true);save.textContent=tx("Ukladám…","Ukládám…");
      try{
        const legacy=await persistLogos(draft,owner);
        panel.close();
        drawSettings();
        invoiceLogoUI.refresh();
        notify(legacy?tx("Logo je uložené. Galéria a veľkosti sú zatiaľ len v tomto prehliadači.","Logo je uloženo. Galerie a velikosti jsou zatím jen v tomto prohlížeči."):t("saved"),legacy?6500:3500);
      }catch(e){
        put(error,e.name==="QuotaExceededError"?tx("V prehliadači nie je dosť miesta.","V prohlížeči není dost místa."):tx("Zmeny sa nepodarilo uložiť. Skontroluj pripojenie a skús to znova.","Změny se nepodařilo uložit. Zkontroluj připojení a zkus to znovu."));
        setBusy(false);save.textContent=saveLabel;
      }
    };
    lockPageScroll();panel.showModal();redraw();observer.observe(viewport);observer.observe(target);
  }
  drawSettings();
}
