/* One entry point for password login, provider callbacks and recovery.
   Do not start a second data load from inside Supabase's auth lock. */
const authText=(sk,cs)=>state.locale==="CZ"?cs:sk;
let recoveryActive=false,signingOut=false,sessionGeneration=0;
function authError(error){
  const message=String(error?.message||"");
  if(/invalid login credentials/i.test(message))return authText("E-mail alebo heslo nesedí.","E-mail nebo heslo nesedí.");
  if(/user already registered/i.test(message))return authText("Tento e-mail je už registrovaný.","Tento e-mail už je registrovaný.");
  if(/email not confirmed/i.test(message))return authText("Najprv potvrď e-mail cez odkaz v pošte.","Nejdřív potvrď e-mail odkazem v poště.");
  if(/same password|different from the old|same_password/i.test(message))return authText("Zvoľ iné heslo ako doteraz.","Zvol jiné heslo než dosud.");
  if(/weak.password|password should be/i.test(message))return authText("Použi silnejšie heslo s aspoň 6 znakmi.","Použij silnější heslo s alespoň 6 znaky.");
  if(error?.status===429||/rate limit|too many requests/i.test(message))return authText("Priveľa pokusov. Skús to o chvíľu.","Příliš mnoho pokusů. Zkus to za chvíli.");
  if(isRetryableSyncError(error))return authText("Skontroluj internetové pripojenie a skús to znova.","Zkontroluj připojení k internetu a zkus to znovu.");
  return authText("Pripojenie k účtu sa nepodarilo. Skús to znova.","Připojení k účtu se nezdařilo. Zkus to znovu.");
}
function authMessage(message="",success=false){
  const note=$("#authMessage");
  note.textContent=message;
  note.hidden=!message;
  note.dataset.success=String(success);
}
function clearCallback(){
  const url=new URL(location.href);
  for(const key of ["mode","code","error","error_code","error_description","token_hash","type"])url.searchParams.delete(key);
  if(/=|%/.test(url.hash))url.hash="";
  if(url.href!==location.href)history.replaceState(history.state,"",url.pathname+url.search+url.hash);
}
function passwordButton(input){
  if(!input||input.closest(".password-input"))return;
  const wrap=document.createElement("span");
  wrap.className="password-input";
  input.replaceWith(wrap);
  const reveal=document.createElement("button");
  reveal.type="button";
  reveal.className="reveal-password";
  wrap.append(input,reveal);
  const update=()=>{
    const visible=input.type==="text";
    reveal.setAttribute("aria-label",visible?authText("Skryť heslo","Skrýt heslo"):authText("Zobraziť heslo","Zobrazit heslo"));
    reveal.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12Q6 5 12 5Q18 5 22 12Q18 19 12 19Q6 19 2 12Z"/><circle cx="12" cy="12" r="3"/>${visible?'<path d="M3 3L21 21"/>':""}</svg>`;
  };
  reveal.onclick=()=>{input.type=input.type==="password"?"text":"password";update();input.focus({preventScroll:true})};
  input.refreshReveal=update;
  update();
}
function resetAccountView(){
  recoveryActive=false;
  delete auth.dataset.recovery;
  $("#recoveryForm")?.remove();
  const form=$("#authForm");
  form.reset();
  form.elements.password.type="password";
  form.elements.password.refreshReveal?.();
  setMode("login");
  authMessage();
}
async function resetPassword(){
  const field=$("#authForm [name=email]"),button=$("#forgotPassword");
  if(!field.reportValidity()||button.disabled)return;
  const email=field.value.trim();
  button.disabled=true;authMessage();
  try{
    const redirectTo=location.origin+"/app?mode=recovery";
    const {error}=await supabaseClient.auth.resetPasswordForEmail(email,{redirectTo});
    if(error)throw error;
    if(field.value.trim()===email)authMessage(authText(
      "Ak je e-mail registrovaný, príde ti odkaz na obnovu hesla. Otvor ho v tomto prehliadači.",
      "Pokud je e-mail registrovaný, přijde ti odkaz pro obnovu hesla. Otevři ho v tomto prohlížeči."),true);
  }catch(error){authMessage(authError(error))}
  finally{button.disabled=false}
}
function showRecovery(session){
  if(!session?.user?.id||isContactRoute()||isInvoiceRoute())return;
  state.session=session;
  recoveryActive=true;
  ++loadRevision;
  clearCallback();
  show(auth);
  auth.dataset.recovery="true";
  $("#authTitle").textContent=authText("Nové heslo","Nové heslo");
  $("#authDescription").textContent=authText("Zadaj nové heslo pre ","Zadej nové heslo pro ")+(session.user.email||authText("svoj účet","svůj účet"))+".";
  if($("#recoveryForm"))return;
  authMessage();
  const form=document.createElement("form");
  form.id="recoveryForm";
  form.className="auth-form";
  form.setAttribute("aria-labelledby","authTitle");
  form.innerHTML=`<input type="hidden" name="username" autocomplete="username">
    <label>${authText("Nové heslo","Nové heslo")}<input type="password" name="password" minlength="6" required autocomplete="new-password"></label>
    <label>${authText("Zopakuj heslo","Zopakuj heslo")}<input type="password" name="confirm" minlength="6" required autocomplete="new-password"></label>
    <button type="submit" class="btn btn-primary">${authText("Uložiť nové heslo","Uložit nové heslo")}</button>
    <button type="button" class="auth-reset" data-recovery-cancel>${authText("Zrušiť a odhlásiť sa","Zrušit a odhlásit se")}</button>`;
  $("#authMessage").before(form);
  form.elements.username.value=session.user.email||"";
  const first=form.elements.password,second=form.elements.confirm;
  passwordButton(first);passwordButton(second);
  form.oninput=()=>{second.removeAttribute("aria-invalid");authMessage()};
  $("[data-recovery-cancel]",form).onclick=()=>signOutAccount(false);
  form.onsubmit=async e=>{
    e.preventDefault();
    if(first.value!==second.value){
      second.setAttribute("aria-invalid","true");
      authMessage(authText("Heslá sa nezhodujú.","Hesla se neshodují."));
      second.focus();return;
    }
    if(!setFormBusy(form,true))return;
    try{
      const {error}=await supabaseClient.auth.updateUser({password:first.value});
      if(error)throw error;
      if(!form.isConnected||state.session?.user.id!==session.user.id)return;
      resetAccountView();
      show(app);await loadData();
      notify(authText("Heslo je zmenené.","Heslo je změněné."));
    }catch(error){if(form.isConnected)authMessage(authError(error))}
    finally{if(form.isConnected)setFormBusy(form,false)}
  };
  first.focus({preventScroll:true});
}
async function authSubmit(e){
  e.preventDefault();
  const form=e.currentTarget;
  if(!form.reportValidity()||!setFormBusy(form,true,authText("Pracujem…","Pracuji…")))return;
  const email=form.elements.email.value.trim(),password=form.elements.password.value;
  const register=form.dataset.mode==="register";
  authMessage();
  try{
    const result=register?await supabaseClient.auth.signUp({email,password,options:{emailRedirectTo:location.origin+"/app"}})
      :await supabaseClient.auth.signInWithPassword({email,password});
    if(result.error)throw result.error;
    if(register&&!result.data.session){
      form.elements.password.value="";
      setMode("login");
      authMessage(authText("Potvrď registráciu cez e-mail a potom sa prihlás.","Potvrď registraci přes e-mail a potom se přihlas."),true);
      return;
    }
    if(!result.data.session)throw new Error("Missing session");
    ++sessionGeneration;
    state.session=result.data.session;
    if(!recoveryActive){
      resetAccountView();
      show(app);await loadData();
    }
  }catch(error){authMessage(authError(error))}
  finally{
    setFormBusy(form,false);
    setMode(form.dataset.mode);
  }
}
function endAccountSession(){
  ++sessionGeneration;
  ++loadRevision;
  ++detailRevision;
  window.dispatchEvent(new Event("nacas-session-end"));
  if(dialog.classList.contains("open"))closeDialog({fromHistory:true});
  closeProfileMenu();closeNotificationMenuV5();
  $(".page",app)?.replaceChildren();
  state.session=null;
  Object.assign(state,{activeInvoice:null,profile:null,invoices:[],clients:[],items:[],contributions:[],staleData:false,backendErrorFingerprint:""});
  invoiceScope=null;invoiceFilterUx="all";
  memoryCache.clear();
  resetAccountView();
  if(!isContactRoute()&&!isInvoiceRoute()){
    history.replaceState(null,"",location.pathname+location.search);
    show(auth);
  }
}
async function signOutAccount(event){
  if(signingOut)return;
  signingOut=true;
  closeProfileMenu();
  window.dispatchEvent(new Event("nacas-session-end"));
  try{
    const result=await supabaseClient?.auth.signOut({scope:"local"});
    if(result?.error)throw result.error;
    if(state.session)endAccountSession();
    if(event!==false)show(landing);
  }catch(error){notify(authText("Odhlásenie sa nepodarilo. Skús to znova.","Odhlášení se nezdařilo. Zkus to znovu."))}
  finally{signingOut=false}
}
function switchLocale(next){
  if(!["SK","CZ"].includes(next)||state.locale===next)return;
  state.locale=next;
  try{localStorage.setItem("cifra-locale",next)}catch{}
  syncPrefsMenu();applyLocale();syncDocumentTitle();updateNetworkState();
  for(const input of $$(".password-input input",auth))input.refreshReveal?.();
  if(recoveryActive){
    $("#recoveryForm")?.remove();showRecovery(state.session);
    return;
  }
  if(!app.classList.contains("hidden")){
    const id=state.activeInvoice?.id;
    if(id)openInvoiceDetail(id);
    else if($("#settingsForm")?.dataset.forInvoice){
      const f=$("#settingsForm");invoiceLogoUI.askForProfile(f.dataset.forInvoice==="new",f.dataset.returnInvoice);
    }else renderView($("[data-nav].active")?.dataset.nav||"dashboard");
  }
}
async function initAccount(){
  const special=isContactRoute()||isInvoiceRoute();
  const params=initialUrl.searchParams;
  const mode=params.get("mode");
  const fragment=new URLSearchParams(initialUrl.hash.slice(1));
  const recovered=(mode==="recovery"&&params.has("code"))||fragment.get("type")==="recovery";
  const errorCallback=params.has("error")||fragment.has("error");
  const tabs=$$(".auth-tabs [data-auth-tab]");
  const authForm=$("#authForm");
  authForm.insertAdjacentHTML("afterend",'<p id="authMessage" role="status" aria-live="polite" hidden></p>');
  passwordButton(authForm.elements.password);
  for(const tab of tabs){
    tab.setAttribute("aria-controls","authForm");
    tab.addEventListener("click",()=>authMessage());
    tab.onkeydown=e=>{
      if(!["ArrowRight","ArrowLeft","Home","End"].includes(e.key))return;
      e.preventDefault();
      const next=e.key==="Home"?tabs[0]:e.key==="End"?tabs[1]:tabs.find(b=>b!==tab);
      next.click();next.focus();
    };
  }
  const register=["register","signup"].includes(mode);
  const promptLogin=()=>{
    if(special||recoveryActive)return;
    show(auth);setMode(register?"register":"login");
  };
  const errorMessage=()=>authMessage(authText(
    "Odkaz už nie je platný. Vyžiadaj si nový a otvor ho v tom istom prehliadači.",
    "Odkaz už není platný. Vyžádej si nový a otevři ho ve stejném prohlížeči."));
  if(!supabaseClient){promptLogin();authMessage(authError());return}
  let startup=true;
  const generation=sessionGeneration;
  supabaseClient.auth.onAuthStateChange((event,session)=>{
    if(event==="SIGNED_OUT"){
      if(state.session)endAccountSession();
      return;
    }
    if(!session)return;
    const changed=state.session?.user.id!==session.user.id;
    if(changed&&state.session)endAccountSession();
    state.session=session;
    if(event==="PASSWORD_RECOVERY"){
      ++sessionGeneration;
      showRecovery(session);return;
    }
    if(startup||special||recoveryActive)return;
    // The SDK advises waiting until it releases the storage lock.
    setTimeout(()=>{
      if(state.session?.user.id!==session.user.id||recoveryActive||signingOut)return;
      if(changed&&event==="SIGNED_IN"&&authForm.dataset.submitting!=="true"&&app.classList.contains("hidden")&&!isContactRoute()&&!isInvoiceRoute()){
        show(app);loadData();
      }else if(navigator.onLine&&!desk.checking()&&!app.classList.contains("hidden"))flushOutbox();
    },0);
  });
  try{
    const {data,error}=await supabaseClient.auth.getSession();
    if(generation!==sessionGeneration||special)return;
    clearCallback();
    if(error)throw error;
    if(data?.session){
      state.session=data.session;
      if(recovered&&!errorCallback)showRecovery(data.session);
      else{show(app);await loadData()}
    }else{
      promptLogin();
      if(errorCallback||recovered||mode==="recovery")errorMessage();
    }
  }catch(error){
    if(generation!==sessionGeneration||special)return;
    clearCallback();promptLogin();
    if(errorCallback||recovered)errorMessage();else authMessage(authError(error));
  }finally{startup=false}
}
initAccount();
