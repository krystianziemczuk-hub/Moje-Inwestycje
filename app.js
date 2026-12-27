(() => {
  const cfg = window.APP_CONFIG || {};
  const configured = Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
  const $ = (id) => document.getElementById(id);
  const money = (n) => new Intl.NumberFormat("pl-PL",{style:"currency",currency:"PLN"}).format(Number(n)||0);
  let client = null, user = null, transactions = [], goal = null, mode = "login", wallets = [], activeWalletId = null, isPro = false, assetPrices = [];
  const today = new Date().toISOString().slice(0,10);
  $("txDate").value = today;
  const badge = $("connectionBadge");

  function message(text, error=false){$("authMessage").textContent=text;$("authMessage").classList.toggle("error",error);}
  function setMode(next){
    mode=next;
    document.querySelectorAll(".auth-tab").forEach(b=>b.classList.toggle("active",b.dataset.mode===mode));
    $("nameField").classList.toggle("hidden",mode!=="signup");
    $("authTitle").textContent=mode==="signup"?"Utwórz swoje konto":"Witaj ponownie";
    $("authSubtitle").textContent=mode==="signup"?"Załóż konto, aby bezpiecznie zapisać swój portfel.":"Zaloguj się, aby otworzyć swój portfel.";
    $("authSubmit").textContent=mode==="signup"?"Utwórz konto":"Zaloguj się";
    $("password").autocomplete=mode==="signup"?"new-password":"current-password";
    message("");
  }
  document.querySelectorAll(".auth-tab").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.mode)));
  document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
  document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.goto)));
  function showPage(page){
    document.querySelectorAll(".nav-tab").forEach(b=>b.classList.toggle("active",b.dataset.page===page));
    document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+page));
    if(page==="portfolio") renderTransactions();
  }
  function showApp(){
    $("authView").classList.add("hidden");$("appView").classList.remove("hidden");$("logoutBtn").classList.remove("hidden");
    $("userName").textContent=user.user_metadata?.display_name || user.email?.split("@")[0] || "Inwestorze";
    $("accountEmail").textContent=user.email||"";
    badge.textContent="Konto połączone";badge.classList.add("good");
    loadData();
  }
  function showAuth(){
    $("appView").classList.add("hidden");$("authView").classList.remove("hidden");$("logoutBtn").classList.add("hidden");
    badge.textContent=configured?"Gotowe do logowania":"Wymaga konfiguracji";
  }
  async function loadData(){
    const [walletRes,profileRes,goalRes]=await Promise.all([
      client.from("wallets").select("id,name,description,created_at").order("created_at",{ascending:true}),
      client.from("profiles").select("plan,pro_until").eq("user_id",user.id).maybeSingle(),
      client.from("goals").select("*").order("created_at",{ascending:false}).limit(1)
    ]);
    if(walletRes.error){alert("Nie udało się pobrać portfeli: "+walletRes.error.message);return;}
    wallets=walletRes.data||[];
    const plan=profileRes.data;
    isPro=user.email?.toLowerCase()==="boreckikrystian78@gmail.com"||Boolean(plan&&plan.plan==="pro"&&(!plan.pro_until||new Date(plan.pro_until)>new Date()));
    if(!activeWalletId||!wallets.some(w=>w.id===activeWalletId))activeWalletId=wallets[0]?.id||null;
    renderWallets();
    const [txRes,priceRes]=await Promise.all([
      client.from("transactions").select("*").eq("wallet_id",activeWalletId||"00000000-0000-0000-0000-000000000000").order("transaction_date",{ascending:false}).limit(1000),
      client.from("asset_prices").select("asset_name,price,updated_at").eq("user_id",user.id)
    ]);
    if(txRes.error){alert("Nie udało się pobrać transakcji: "+txRes.error.message);return;}
    if(priceRes.error){console.warn("Nie udało się pobrać ręcznych wycen:",priceRes.error);}
    transactions=txRes.data||[];assetPrices=priceRes.data||[];goal=(goalRes.data||[])[0]||null;
    const proUntil=plan?.pro_until?new Date(plan.pro_until):null;
    const trialUsed=Boolean(plan&&plan.plan==="pro"&&proUntil&&proUntil<=new Date());
    $("planBadge").textContent=isPro?(proUntil?"PRO • do "+proUntil.toLocaleDateString("pl-PL"):"PRO"):"FREE";
    $("planBadge").classList.toggle("good",isPro);
    $("proTrialStatus").textContent=isPro
      ?(proUntil?"Promocja aktywna do "+proUntil.toLocaleString("pl-PL")+". Nie zostanie pobrana żadna opłata.":"Masz aktywny dostęp PRO.")
      :(trialUsed?"Promocja 14 dni została już wykorzystana na tym koncie. Obecnie korzystasz z Free.":"Wybierz plan miesięczny lub roczny i aktywuj 14 dni PRO za 0,00 zł. Bez płatności i automatycznego odnowienia.");
    document.querySelectorAll("[data-pro-trial]").forEach(button=>{
      button.disabled=isPro||trialUsed;
      button.textContent=isPro?"PRO aktywne":(trialUsed?"Promocja wykorzystana":"Aktywuj PRO za 0,00 zł");
    });
    $("createWallet").disabled=!isPro;
    $("createWallet").textContent=isPro?"＋ Dodaj portfel":"Dostępne w PRO";
    renderAll();
  }
  function renderWallets(){
    const select=$("walletSelect");if(!select)return;
    select.innerHTML=wallets.map(w=>"<option value=\""+w.id+"\">"+escapeHtml(w.name)+"</option>").join("");
    select.value=activeWalletId||"";select.disabled=wallets.length<2;
  }
  function renderHoldings(){
    const names=[...new Set(transactions.filter(t=>["buy","sell"].includes(t.type)).map(t=>t.asset_name))].sort((a,b)=>a.localeCompare(b,"pl"));
    const select=$("priceAsset");select.innerHTML=names.map(n=>"<option>"+escapeHtml(n)+"</option>").join("");
    const positions=new Map();
    for(const t of [...transactions].reverse()){
      if(!["buy","sell"].includes(t.type)||t.quantity==null||Number(t.quantity)<=0)continue;
      const p=positions.get(t.asset_name)||{quantity:0,cost:0,realized:0};
      const q=Number(t.quantity),amount=Number(t.amount),fee=Number(t.fee||0);
      if(t.type==="buy"){p.cost+=amount+fee;p.quantity+=q;}
      else if(p.quantity>0){const avg=p.cost/p.quantity;const used=Math.min(q,p.quantity);p.realized+=(amount-fee)-(avg*used);p.cost-=avg*used;p.quantity-=used;}
      positions.set(t.asset_name,p);
    }
    const body=$("holdingsTable");
    const chartData=[];
    const rows=[...positions.entries()].filter(([,p])=>p.quantity>0.000000001).map(([name,p])=>{
      const price=assetPrices.find(x=>x.asset_name===name);const current=price?Number(price.price):null;
      const value=current===null?null:current*p.quantity;const pnl=value===null?null:value-p.cost+p.realized;
      if(value!==null)chartData.push({name,value});
      return "<tr><td>"+escapeHtml(name)+"</td><td>"+p.quantity.toLocaleString("pl-PL",{maximumFractionDigits:8})+"</td><td>"+money(p.cost/p.quantity)+"</td><td>"+(current===null?"—":money(current))+"</td><td>"+(value===null?"—":money(value))+"</td><td>"+(pnl===null?"—":money(pnl))+"</td></tr>";
    });
    body.innerHTML=rows.length?rows.join(""):'<tr><td colspan="6" class="empty-state">Brak otwartych pozycji z podaną ilością.</td></tr>';
    const chart=$("holdingsChart"),max=Math.max(0,...chartData.map(x=>x.value));
    chart.innerHTML=chartData.length?'<h3>Wartość pozycji według ręcznych wycen</h3>'+chartData.map(x=>'<div class="chart-row"><span>'+escapeHtml(x.name)+'</span><div class="chart-track"><i style="width:'+((max?x.value/max:0)*100).toFixed(1)+'%"></i></div><b>'+money(x.value)+'</b></div>').join(""):'<p class="tiny muted">Wykres pojawi się po zapisaniu ręcznych cen aktywów.</p>';
    $("priceForm").querySelector("button").disabled=!names.length;
  }
  function calculatePortfolioSummary(){
    const sum=(type,selector)=>transactions.filter(t=>t.type===type).reduce((total,t)=>total+selector(t),0);
    const deposits=sum("deposit",t=>Number(t.amount)||0);
    const withdrawals=sum("withdrawal",t=>Number(t.amount)||0);
    const purchases=sum("buy",t=>(Number(t.amount)||0)+(Number(t.fee)||0));
    const sales=sum("sell",t=>(Number(t.amount)||0)-(Number(t.fee)||0));
    const dividends=sum("dividend",t=>(Number(t.amount)||0)-(Number(t.fee)||0));
    const netCapital=deposits-withdrawals;
    const cashBalance=netCapital-purchases+sales+dividends;
    const positions=new Map(),incompleteAssets=new Set();
    const ordered=[...transactions].sort((a,b)=>String(a.transaction_date||"").localeCompare(String(b.transaction_date||"")));
    for(const t of ordered){
      if(!["buy","sell"].includes(t.type))continue;
      const name=String(t.asset_name||"");
      const quantity=Number(t.quantity);
      if(!Number.isFinite(quantity)||quantity<=0){incompleteAssets.add(name);continue;}
      const p=positions.get(name)||{quantity:0,cost:0};
      const amount=Number(t.amount)||0,fee=Number(t.fee)||0;
      if(t.type==="buy"){p.quantity+=quantity;p.cost+=amount+fee;}
      else if(p.quantity>0){
        const avg=p.cost/p.quantity,used=Math.min(quantity,p.quantity);
        p.cost=Math.max(0,p.cost-avg*used);p.quantity=Math.max(0,p.quantity-used);
        if(quantity>used+1e-8)incompleteAssets.add(name);
      }else incompleteAssets.add(name);
      positions.set(name,p);
    }
    let marketValue=0,openPositions=0;
    for(const [name,p] of positions){
      if(p.quantity<=1e-8)continue;
      openPositions++;
      const quote=assetPrices.find(x=>x.asset_name===name);
      const price=quote?Number(quote.price):NaN;
      if(!Number.isFinite(price)||price<=0)incompleteAssets.add(name);
      else marketValue+=p.quantity*price;
    }
    const complete=incompleteAssets.size===0;
    const totalValue=cashBalance+marketValue;
    const profitLoss=complete?totalValue-netCapital:null;
    return {netCapital,totalValue,profitLoss,openPositions,complete,incompleteCount:incompleteAssets.size};
  }
  function renderAll(){
    const summary=calculatePortfolioSummary();
    $("totalValue").textContent=summary.complete?money(summary.totalValue):"Uzupełnij wyceny";
    $("netCapital").textContent=money(summary.netCapital);
    $("profitLoss").textContent=summary.complete?money(summary.profitLoss):"—";
    $("profitPercent").textContent=summary.complete
      ?(summary.netCapital!==0?"Wynik: "+(summary.profitLoss/Math.abs(summary.netCapital)*100).toFixed(2).replace(".",",")+"%":"Wynik orientacyjny")
      :"Brak pełnych danych dla "+summary.incompleteCount+" aktywów";
    $("assetCount").textContent=summary.openPositions;
    renderTransactions();renderRecent();renderGoal();renderHoldings();
  }
  function typeLabel(t){return ({buy:"Kupno",sell:"Sprzedaż",deposit:"Wpłata",withdrawal:"Wypłata",dividend:"Dywidenda"})[t]||t;}
  function renderTransactions(){
    const body=$("transactionsTable");
    if(!transactions.length){body.innerHTML='<tr><td colspan="6" class="empty-state">Brak operacji. Dodaj pierwszą transakcję.</td></tr>';return;}
    body.innerHTML=transactions.map(t=>`<tr><td>${escapeHtml(t.transaction_date||"")}</td><td>${typeLabel(t.type)}</td><td>${escapeHtml(t.asset_name||"")}</td><td>${t.quantity==null?"—":Number(t.quantity).toLocaleString("pl-PL")}</td><td>${money(t.amount)}</td><td><button class="delete-btn" data-delete="${t.id}">Usuń</button></td></tr>`).join("");
    body.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteTransaction(b.dataset.delete)));
  }
  function renderRecent(){
    const list=$("recentTransactions");
    if(!transactions.length){list.innerHTML='<div class="empty-state">Nie masz jeszcze operacji. Dodaj pierwszą transakcję.</div>';return;}
    list.innerHTML=transactions.slice(0,5).map(t=>`<div class="transaction-row"><div><b>${escapeHtml(t.asset_name)}</b><small>${typeLabel(t.type)} · ${escapeHtml(t.transaction_date)}</small></div><span class="amount">${money(t.amount)}</span></div>`).join("");
  }
  function renderGoal(){
    const target=Number(goal?.target_amount||0), saved=transactions.reduce((s,t)=>s+(t.type==="deposit"?Number(t.amount):t.type==="withdrawal"?-Number(t.amount):0),0);
    if(!goal){$("goalSummary").textContent="Dodaj cel oszczędnościowy, aby śledzić postępy.";$("goalProgress").textContent="Utwórz cel, aby zobaczyć postęp.";return;}
    const pct=target>0?Math.min(100,Math.max(0,saved/target*100)):0;
    const html=`<b>${escapeHtml(goal.name)}</b><div class="goal-number">${money(saved)} <small class="muted">/ ${money(target)}</small></div><div class="goal-progress"><span style="width:${pct}%"></span></div><small class="muted">${pct.toFixed(1).replace(".",",")}% celu · plan: ${money(goal.contribution_amount)} ${goal.frequency==="weekly"?"co tydzień":goal.frequency==="biweekly"?"co dwa tygodnie":"co miesiąc"}</small>`;
    $("goalSummary").innerHTML=html;$("goalProgress").innerHTML=html;
  }
  function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  async function deleteTransaction(id){
    if(!confirm("Usunąć tę operację?"))return;
    const {error}=await client.from("transactions").delete().eq("id",id);
    if(error){alert("Błąd usuwania: "+error.message);return;}await loadData();
  }
  $("authForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!configured){message("Aplikacja wymaga konfiguracji Supabase. Wykonaj kroki z pliku INSTRUKCJA-PL.txt.",true);return;}
    const email=$("email").value.trim(),password=$("password").value;
    $("authSubmit").disabled=true;message("Chwileczkę…");
    try{
      if(mode==="signup"){
        const display_name=$("displayName").value.trim();
        const {data,error}=await client.auth.signUp({email,password,options:{data:{display_name}}});
        if(error)throw error;
        if(data.session){user=data.user;showApp();}else message("Konto utworzone. Sprawdź pocztę i potwierdź adres e-mail, a następnie zaloguj się.");
      }else{
        const {data,error}=await client.auth.signInWithPassword({email,password});if(error)throw error;user=data.user;showApp();
      }
    }catch(err){message(err.message||"Wystąpił błąd.",true);}finally{$("authSubmit").disabled=false;}
  });
  $("forgotPassword").addEventListener("click",async()=>{
    if(!configured){message("Najpierw skonfiguruj połączenie z Supabase.",true);return;}
    const email=$("email").value.trim();
    if(!email){message("Wpisz adres e-mail, na który wyślemy link do zmiany hasła.",true);$("email").focus();return;}
    $("forgotPassword").disabled=true;
    try{
      const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
      if(error)throw error;
      message("Wysłaliśmy link do zmiany hasła. Sprawdź pocztę oraz folder SPAM.");
    }catch(err){message(err.message||"Nie udało się wysłać linku.",true);}
    finally{$("forgotPassword").disabled=false;}
  });
  $("recoveryForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const password=$("newPassword").value;
    if(password.length<8){$("recoveryMessage").textContent="Hasło musi mieć co najmniej 8 znaków.";return;}
    const {error}=await client.auth.updateUser({password});
    if(error){$("recoveryMessage").textContent=error.message;$("recoveryMessage").classList.add("error");return;}
    $("recoveryMessage").textContent="Hasło zostało zmienione. Zaloguj się ponownie.";
    await client.auth.signOut();
    $("recoveryForm").classList.add("hidden");$("authForm").classList.remove("hidden");
    setMode("login");
  });


  $("priceForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!user)return;
    const asset_name=$("priceAsset").value,price=Number($("assetPrice").value);
    if(!asset_name||!Number.isFinite(price)||price<=0){alert("Wybierz aktywo i podaj cenę większą od zera.");return;}
    const {error}=await client.from("asset_prices").upsert({user_id:user.id,asset_name,price,updated_at:new Date().toISOString()},{onConflict:"user_id,asset_name"});
    if(error){alert("Nie udało się zapisać wyceny: "+error.message);return;}
    const {data}=await client.from("asset_prices").select("asset_name,price,updated_at").eq("user_id",user.id);assetPrices=data||[];renderHoldings();$("assetPrice").value="";
  });
  $("walletSelect").addEventListener("change",async e=>{activeWalletId=e.target.value;await loadData();});
  $("createWallet").addEventListener("click",async()=>{
    if(!isPro){showPage("analysis");alert("Wiele portfeli jest dostępne w planie PRO.");return;}
    const name=$("newWalletName").value.trim();if(!name){alert("Podaj nazwę portfela.");return;}
    const {data,error}=await client.from("wallets").insert({user_id:user.id,name,description:""}).select("id").single();
    if(error){alert("Nie udało się utworzyć portfela: "+error.message);return;}
    activeWalletId=data.id;$("newWalletName").value="";await loadData();
  });
  document.querySelectorAll("[data-pro-trial]").forEach(button=>button.addEventListener("click",async()=>{
    if(!user||!client){alert("Zaloguj się, aby aktywować promocję.");return;}
    const interval=button.dataset.proTrial;
    const label=interval==="yearly"?"roczny":"miesięczny";
    if(!confirm("Aktywować testowy plan PRO ("+label+") za 0,00 zł na 14 dni? Nie zostanie pobrana żadna opłata ani uruchomiona subskrypcja."))return;
    document.querySelectorAll("[data-pro-trial]").forEach(b=>b.disabled=true);
    const {data,error}=await client.rpc("activate_pro_trial",{p_plan_interval:interval});
    if(error){
      alert("Nie udało się aktywować promocji: "+error.message);
      await loadData();
      return;
    }
    if(!data?.ok){
      alert(data?.code==="already_used"?"Darmowa promocja została już wykorzystana na tym koncie.": "Masz już aktywny plan PRO.");
      await loadData();
      return;
    }
    alert("Gotowe! PRO aktywne przez 14 dni, do "+new Date(data.ends_at).toLocaleString("pl-PL")+". To fikcyjny zakup testowy za 0,00 zł.");
    await loadData();
  }));

  $("simulationForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!isPro){$("simulationResults").textContent="Symulacje są dostępne w planie PRO.";return;}
    const start_amount=Number($("simStart").value),monthly=Number($("simMonthly").value),years=Number($("simYears").value);
    const {data,error}=await client.rpc("pro_simulation",{start_amount,monthly,years});
    if(error){$("simulationResults").textContent="Nie udało się wykonać symulacji: "+error.message;return;}
    $("simulationResults").innerHTML=(data||[]).map(r=>"<div class=\"transaction-row\"><div><b>"+escapeHtml(r.scenario)+"</b><small>Założona stopa: "+Number(r.rate)+"% rocznie</small></div><span class=\"amount\">"+money(r.value)+"</span></div>").join("")||"Brak wyników.";
  });
  $("loadMonthlyReport").addEventListener("click",async()=>{
    if(!isPro){$("monthlyReport").textContent="Raport miesięczny jest dostępny w planie PRO.";return;}
    const {data,error}=await client.rpc("pro_monthly_report");
    if(error){$("monthlyReport").textContent="Nie udało się pobrać raportu: "+error.message;return;}
    $("monthlyReport").innerHTML=(data||[]).map(r=>"<div class=\"transaction-row\"><div><b>"+escapeHtml(r.month)+"</b><small>Wpłaty "+money(r.deposits)+" · zakupy "+money(r.buys)+" · sprzedaż "+money(r.sells)+"</small></div><span class=\"amount\">Dywidendy "+money(r.dividends)+"<small>Opłaty "+money(r.fees)+"</small></span></div>").join("")||"Brak operacji w raporcie.";
  });
  $("importCsvButton").addEventListener("click",()=>{if(!isPro){alert("Import CSV jest dostępny w planie PRO.");return;}$("importCsvFile").click();});
  $("importCsvFile").addEventListener("change",async e=>{
    const file=e.target.files?.[0];if(!file)return;
    try{
      const content=await file.text();const lines=content.replace(/^\uFEFF/,"").split(/\r?\n/).filter(Boolean);
      if(lines.length<2)throw new Error("Plik nie zawiera operacji.");
      const parseLine=line=>{const out=[];let v="",quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&quoted){v+='"';i++;}else if(c==='"')quoted=!quoted;else if((c===";"||c===",")&&!quoted){out.push(v);v="";}else v+=c;}out.push(v);return out;};
      const headers=parseLine(lines[0]).map(x=>x.trim().toLowerCase());
      const idx=k=>headers.indexOf(k);
      const required=["data","typ","aktywo_opis","kwota_pln"];if(required.some(k=>idx(k)<0))throw new Error("Brak wymaganych kolumn: "+required.join(", "));
      const rows=lines.slice(1).map(line=>{const c=parseLine(line);const amount=Number((c[idx("kwota_pln")]||"").replace(",", "."));const fee=idx("prowizja_pln")<0?0:Number((c[idx("prowizja_pln")]||"0").replace(",", "."));const quantity=idx("ilosc")<0||!c[idx("ilosc")]?null:Number(c[idx("ilosc")].replace(",", "."));return {user_id:user.id,wallet_id:activeWalletId,type:c[idx("typ")],asset_name:c[idx("aktywo_opis")],transaction_date:c[idx("data")],amount,fee,quantity};});
      const allowed=["buy","sell","deposit","withdrawal","dividend"];
      if(rows.some(r=>!allowed.includes(r.type)||!/^\d{4}-\d{2}-\d{2}$/.test(r.transaction_date)||!r.asset_name||r.asset_name.length>80||!Number.isFinite(r.amount)||r.amount<=0||!Number.isFinite(r.fee)||r.fee<0||(r.quantity!==null&&(!Number.isFinite(r.quantity)||r.quantity<0))))throw new Error("Plik zawiera nieprawidłowe dane. Sprawdź daty, typy i kwoty.");
      const {error}=await client.from("transactions").insert(rows);
      if(error)throw error;
      alert("Zaimportowano "+rows.length+" operacji.");await loadData();
    }catch(err){alert("Import nieudany: "+(err.message||"Nieznany błąd."));}finally{e.target.value="";}
  });
  $("printReport").addEventListener("click",()=>{
    const rows=transactions.map(t=>"<tr><td>"+escapeHtml(t.transaction_date)+"</td><td>"+escapeHtml(typeLabel(t.type))+"</td><td>"+escapeHtml(t.asset_name)+"</td><td>"+money(t.amount)+"</td><td>"+money(t.fee)+"</td></tr>").join("");
    const w=window.open("","_blank");if(!w){alert("Zezwól na wyskakujące okno, aby zapisać raport jako PDF.");return;}
    w.document.write("<!doctype html><html lang=\"pl\"><meta charset=\"utf-8\"><title>Raport Moje Inwestycje</title><style>body{font:14px Arial;padding:28px;color:#172a23}h1{font-size:22px}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}</style><h1>Moje Inwestycje – raport portfela</h1><p>Portfel: "+escapeHtml(wallets.find(x=>x.id===activeWalletId)?.name||"")+"</p><p>Wygenerowano: "+new Date().toLocaleString("pl-PL")+"</p><table><thead><tr><th>Data</th><th>Typ</th><th>Aktywo / opis</th><th>Kwota</th><th>Prowizja</th></tr></thead><tbody>"+rows+"</tbody></table><p>Raport ewidencyjny. Nie stanowi rekomendacji inwestycyjnej ani wyceny rynkowej.</p><script>window.onload=()=>window.print()<\/script></html>");
    w.document.close();
  });
  $("logoutBtn").addEventListener("click",async()=>{if(client)await client.auth.signOut();user=null;transactions=[];showAuth();});
  $("deleteAccount").addEventListener("click",async()=>{
    if(!user||!client)return;
    const confirmed=confirm("Czy na pewno chcesz trwale usunąć konto oraz wszystkie zapisane portfele, transakcje, cele i ręczne wyceny? Tej operacji nie można cofnąć.");
    if(!confirmed)return;
    const button=$("deleteAccount");button.disabled=true;button.textContent="Usuwanie konta…";
    try{
      const {error}=await client.functions.invoke("delete-account",{method:"POST"});
      if(error)throw error;
      await client.auth.signOut({scope:"local"});
      user=null;transactions=[];wallets=[];assetPrices=[];showAuth();
      message("Konto i powiązane dane zostały usunięte.");
    }catch(err){
      alert("Nie udało się usunąć konta: "+(err.message||"Spróbuj ponownie lub skontaktuj się z pomocą."));
    }finally{
      button.disabled=false;button.textContent="Usuń moje konto i dane";
    }
  });
  $("addTransaction").addEventListener("click",()=>$("transactionPanel").scrollIntoView({behavior:"smooth"}));
  $("addTransactionTop").addEventListener("click",()=>{showPage("portfolio");$("transactionPanel").scrollIntoView({behavior:"smooth"});});
  $("cancelTransaction").addEventListener("click",()=>$("transactionForm").reset());
  $("transactionForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!client||!user)return;
    const type=$("txType").value,asset_name=$("txAsset").value.trim(),transaction_date=$("txDate").value,amount=Number($("txAmount").value),quantity=$("txQuantity").value===""?null:Number($("txQuantity").value),fee=Number($("txFee").value||0);
    if(!asset_name||!transaction_date||amount<=0||fee<0){alert("Sprawdź poprawność danych.");return;}
    const {error}=await client.from("transactions").insert({user_id:user.id,wallet_id:activeWalletId,type,asset_name,transaction_date,amount,quantity,fee});
    if(error){alert("Nie udało się zapisać: "+error.message);return;}
    $("transactionForm").reset();$("txDate").value=today;$("txFee").value="0";await loadData();
  });
  $("goalForm").addEventListener("submit",async e=>{
    e.preventDefault();if(!client||!user)return;
    const name=$("goalName").value.trim(),target_amount=Number($("goalTarget").value),contribution_amount=Number($("weeklyAmount").value),frequency=$("frequency").value;
    if(!name||target_amount<=0||contribution_amount<=0){alert("Uzupełnij nazwę, cel i kwotę wpłaty.");return;}
    const {error}=await client.from("goals").upsert({user_id:user.id,name,target_amount,contribution_amount,frequency},{onConflict:"user_id"});
    if(error){alert("Nie udało się zapisać celu: "+error.message);return;}
    const {data}=await client.from("goals").select("*").eq("user_id",user.id).maybeSingle();goal=data;renderGoal();alert("Plan zapisany.");
  });
  $("exportCsv").addEventListener("click",()=>{
    const rows=[["data","typ","aktywo_opis","kwota_PLN","ilosc","prowizja_PLN"],...transactions.map(t=>[t.transaction_date,t.type,t.asset_name,t.amount,t.quantity??"",t.fee??0])];
    const csv="\uFEFF"+rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\r\n");
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="moje-inwestycje-operacje.csv";a.click();URL.revokeObjectURL(a.href);
  });
  if(configured){
    client=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
    client.auth.getSession().then(({data})=>{if(data.session){user=data.session.user;showApp();}else showAuth();});
    client.auth.onAuthStateChange((_event,session)=>{if(_event==="PASSWORD_RECOVERY"){showAuth();$("authForm").classList.add("hidden");$("recoveryForm").classList.remove("hidden");return;}if(session){user=session.user;showApp();}else if(user){user=null;showAuth();}});
    badge.textContent="Połączenie skonfigurowane";
  }else{
    badge.textContent="Konfiguracja wymagana";showAuth();
  }
  if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.warn));
})();