{
const $=i=>document.getElementById(i),S=SETTINGS,live=!!(S.supabaseUrl&&S.supabaseKey);
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
let sb=null,user=null,owned=new Set(),theme='',shown=0,pending='',admin=false,authReason='';
const STEP=10,ALL=[...S.reports].sort((a,b)=>b.date.localeCompare(a.date));
const day=d=>{const[y,m,n]=d.split('-');return new Date(y,m-1,n)},age=r=>Math.round((new Date().setHours(0,0,0,0)-day(r.date))/864e5);
const when=r=>day(r.date).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),names=r=>r.themes.map(t=>S.themes[t]).join(', ');

// ---- search: every word must match the start of a word somewhere in the report
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const count=(text,w)=>{const t=' '+norm(text);return w.filter(x=>t.includes(' '+x)).length};
const hay=new Map(ALL.map(r=>[r,[r.title,r.about,names(r),...r.topics.map(t=>t[0]),...r.includes,...r.chapters.map(c=>c[0])].join(' ')]));
const card=(r,w)=>{const pages=w.length?r.topics.map(t=>[...t,count(t[0],w)]).filter(t=>t[2]).sort((a,b)=>b[2]-a[2]||a[1]-b[1]).slice(0,3):[];
 return `<a class="card" href="#report-${esc(r.id)}"><img src="img/${esc(r.id)}/1.webp" width="1280" height="720" loading="lazy" decoding="async" alt=""><div><h3>${esc(r.title)}</h3><p>${esc(r.about)}</p>${pages.length?`<ul>${pages.map(p=>`<li>${esc(p[0])}, <b>page ${+p[1]}</b></li>`).join('')}</ul>`:''}<p class="meta">${esc(names(r))}</p><p class="meta"><b>${esc(r.price)}</b>, ${+r.pages} pages, ${when(r)}</p></div></a>`};
function list(){
 const q=$('q').value.trim(),w=norm(q).split(' ').filter(Boolean),byQ=ALL.filter(r=>count(hay.get(r),w)===w.length),R=byQ.filter(r=>!theme||r.themes.includes(theme));
 $('tabs').innerHTML=[['','All'],...Object.entries(S.themes)].map(([k,v])=>`<button type="button" data-t="${esc(k)}" aria-pressed="${k===theme}">${esc(v)}<span>${byQ.filter(r=>!k||r.themes.includes(k)).length}</span></button>`).join('');
 const n=Math.min(R.length,Math.max(shown,STEP)),where=(q?` for "${q}"`:'')+(theme?` in ${S.themes[theme]}`:'');$('more').hidden=n>=R.length;
 $('found').textContent=R.length?`${R.length} report${R.length>1?'s':''}${where}`:'';
 if(R.length){$('list').innerHTML=R.slice(0,n).map(r=>card(r,w)).join('');return}
 $('list').innerHTML='<div class="none"><h3></h3><p style="margin-top:8px">Send a custom report request for manual review. We will email you if we wish to proceed.</p><button type="button" class="btn">Request this topic</button></div>';
 $('list').querySelector('h3').textContent='No report yet'+where;
 $('list').querySelector('button').onclick=()=>{if(!$('rTopic').value)$('rTopic').value=[q,theme&&S.themes[theme]].filter(Boolean).join(', ');location.hash='request';$('rTopic').focus({preventScroll:true})}}
$('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;theme=b.dataset.t;shown=0;const x=$('tabs').scrollLeft;list();$('tabs').scrollLeft=x;$('tabs').querySelector('[aria-pressed=true]').focus({preventScroll:true})};
$('more').onclick=()=>{shown=Math.max(shown,STEP)+STEP;list()};
const toList=()=>{if(location.hash!=='#reports')location.hash='reports';else $('reports').scrollIntoView()};
$('q').oninput=()=>{shown=0;list()};
$('find').onsubmit=e=>{e.preventDefault();$('q').blur();toList()};
$('try').insertAdjacentHTML('beforeend',['Hollow-core fiber','Patents','Data center','AI agents','First customers'].map(t=>`<button type="button">${t}</button>`).join(''));
$('try').onclick=e=>{if(e.target.tagName==='BUTTON'){$('q').value=e.target.textContent;theme='';shown=0;list();toList()}};
const H=ALL.filter(r=>age(r)<=S.hotDays&&age(r)>=0).slice(0,5);
$('hotp').textContent=H.length?`Added in the last ${S.hotDays} days`:`No new report in the last ${S.hotDays} days.`;
 $('hot').innerHTML=H.map(r=>`<a href="#report-${esc(r.id)}"><img src="img/${esc(r.id)}/1.webp" width="1280" height="720" loading="lazy" decoding="async" alt=""><h3>${esc(r.title)}</h3><p>${age(r)?age(r)+' day'+(age(r)>1?'s':'')+' ago':'Today'}, ${esc(names(r))}</p></a>`).join('');

// ---- basic visit and report events; this app sets no tracking cookie
const seen=new Set();
function track(kind,report){
 const k=kind+(report||'');if(!sb||admin||(kind!=='download'&&seen.has(k)))return;seen.add(k);
 let from='';try{const h=new URL(document.referrer).hostname.replace(/^www\./,'');if(h!==location.hostname)from=h}catch{}
 sb.rpc('track',{kind,report:report||null,source:kind==='visit'?from||null:null}).then(()=>{},()=>{})}

// ---- one report: the free pages, then the locked part. Locked pages are never sent to the browser
function report(r){
 const free=Math.min(Number(r.freePages||S.freePages),r.pages),mine=owned.has(r.id);track('preview',r.id);
 $('rt').textContent=r.title;$('ra').textContent=r.about;$('rm').textContent=`${r.pages} pages, ${when(r)}, ${names(r)}`;
 $('read').innerHTML=Array.from({length:free},(_,i)=>`<img src="img/${esc(r.id)}/${i+1}.webp" width="1280" height="720" ${i?'loading="lazy"':''} alt="Page ${i+1}">`).join('')+
 (mine?'<div class="lock"><h3>You own this report</h3><p>Download the PDF to read every page.</p><button class="btn act" style="margin-top:22px"></button></div>':
 `<div class="lock"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" fill="#e8640f"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#fff" stroke-width="2.500"/></svg><h3>Pages ${free+1} to ${+r.pages} are locked</h3><p>Buy the report to download all ${+r.pages} pages as a PDF.</p><ul>${r.chapters.filter(c=>c[2]>free).map(c=>`<li>${esc(c[0])}<span>pages ${Math.max(c[1],free+1)} to ${+c[2]}</span></li>`).join('')}</ul><button class="btn act"></button></div>`);
 $('buybox').innerHTML=`<h3>${mine?'Your report':'Full report'}</h3>${mine?'':`<p class="price">${esc(r.price)}</p><p>For your own use or inside your company.</p>`}<button class="btn act"></button><button class="btn share-report" type="button" style="margin-top:8px;background:var(--ink)">Copy report link</button><p style="margin-top:12px">${mine?'You can come back and download it again at any time.':r.payLink?(live?'The PDF is emailed to you as soon as you have paid. Pay with the same email as your account, so that the report also unlocks here.':'Secure card payment, then the PDF arrives by email.'):'Send your request for a custom report. We review it and email you about the next step. No payment is taken at this step.'}</p><p class="msg" role="status"></p><ul>${r.includes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
 document.querySelectorAll('.act').forEach(b=>{b.textContent=mine?'Download the PDF':r.payLink?'Buy now':'Request report';b.onclick=()=>mine?get(r):buy(r)});
 document.querySelector('.share-report').onclick=async()=>{const url=`${location.origin}/share/${encodeURIComponent(r.id)}`;try{await navigator.clipboard.writeText(url);document.querySelector('.share-report').textContent='Link copied'}catch{window.prompt('Copy this report link',url)}}}
let legalLoaded=false,legalLoading=false,legalReachedEnd=false,legalReport=null;
async function loadLegal(){
 if(legalLoaded||legalLoading)return;
 legalLoading=true;
 try{const response=await fetch('/legal-content.html',{cache:'no-store'});if(!response.ok)throw new Error('Legal documents unavailable');$('legalBody').innerHTML=await response.text();legalLoaded=true}
 finally{legalLoading=false}
}
async function openLegal(r=null){
 legalReport=r;legalReachedEnd=false;$('legalHint').hidden=!r;$('legalActions').hidden=!r;$('agreeTerms').checked=false;$('agreeDigital').checked=false;$('legalStatus').textContent='';$('legalGo').disabled=!!r;$('tdlg').scrollTop=0;$('tdlg').showModal();
 try{await loadLegal();$('tdlg').scrollTop=0}catch{$('legalBody').innerHTML='<p>The legal documents could not be loaded. Please try again or email aiuniverse@xbotsailab.com.</p>';return}
 if(r){$('tdlg').scrollTop=0;updateLegalConsent()}
}
function updateLegalConsent(){
 const bottom=$('tdlg').scrollHeight-$('tdlg').scrollTop-$('tdlg').clientHeight<=48;
 if(bottom)legalReachedEnd=true;
 $('legalGo').disabled=!(legalReachedEnd&&$('agreeTerms').checked&&$('agreeDigital').checked);
}
$('tdlg').addEventListener('scroll',updateLegalConsent,{passive:true});
$('agreeTerms').onchange=updateLegalConsent;$('agreeDigital').onchange=updateLegalConsent;
$('legalBody').addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const target=$(a.getAttribute('href').slice(1));if(target){e.preventDefault();target.scrollIntoView({block:'start'});updateLegalConsent()}});
$('legalGo').onclick=async()=>{
 const r=legalReport;if(!r||$('legalGo').disabled)return;
 $('legalGo').disabled=true;$('legalStatus').textContent='Recording your acceptance…';
 const u=new URL(r.payLink);if(user?.email)u.searchParams.set('email',user.email);
 const win=window.open('about:blank','_blank');
 if(live){const{error}=await sb.rpc('accept_terms',{version:S.termsVersion});if(error){win?.close();$('legalStatus').textContent=`We could not record your agreement. Please try again or contact ${S.legalEmail}.`;updateLegalConsent();return}}
 else if(user)agreed.add(user.email);
 track('checkout',r.id);$('legalStatus').textContent='Opening secure checkout…';
 $('tdlg').close();
 if(win){win.opener=null;win.location.href=u.href}else location.href=u.href;
};
function buy(r){
 if(r.payLink&&!user){pending=`report-${r.id}`;authReason='Create a free account or log in to continue to checkout. You will return to this report after signing in.';form('new');show('gate');$('jEmail').focus({preventScroll:true});scrollTo(0,0);return}
 if(r.payLink){openLegal(r);return}
 $('rTopic').value=`I am requesting a custom report about ${r.title}. Please review this request and email me if you wish to proceed.`;location.hash='request';$('rTopic').focus({preventScroll:true})}
async function get(r){
 const m=$('buybox').querySelector('.msg');m.textContent='Preparing your download.';
 const{data,error}=await sb.storage.from('reports').createSignedUrl(r.id+'.pdf',60,{download:true});
 if(error){m.textContent=`The download did not start. Try again, or write to ${S.email}.`;return}
 track('download',r.id);m.textContent='';location.href=data.signedUrl}
$('close').onclick=()=>$('dlg').close();

// ---- accounts: email and password. A new address is confirmed through a link sent to it
async function purchases(){if(!sb||!user)return;const{data}=await sb.from('purchases').select('report_id');if(data)owned=new Set(data.map(x=>x.report_id))}
async function role(){admin=live?!!user&&(await sb.rpc('is_admin')).data===true:!!user&&user.email.split('@')[1]?.toLowerCase()===S.email.split('@')[1].toLowerCase()}
// everyone except an admin accepts the current terms once, and again when they change
let mode='new',stop='';const agreed=new Set();
async function terms(){
 stop='';if(!user||admin)return;
 if(!live){if(!agreed.has(user.email))stop='terms';return}
 const{data}=await sb.from('profiles').select('terms_version').eq('id',user.id).maybeSingle();if(data&&data.terms_version!==S.termsVersion)stop='terms'}
const MODE={new:['Create your free account','Create account','I already have an account',''],in:['Sign in','Sign in','Create a new account',''],forgot:['Reset your password','Email me a link','Back to sign in','We will email you a link to choose a new password.'],
 reset:['Choose a new password','Save password','',''],terms:['Terms and conditions','Accept and continue','Sign out','Please accept our terms and conditions to continue.']};
const note=t=>{$('jMsg').hidden=!t;$('jMsg').textContent=t||''};
function form(m){
 mode=m;const[title,go,swap,info]=MODE[m];
 document.querySelectorAll('[data-m]').forEach(l=>{const on=l.dataset.m.split(' ').includes(m);l.hidden=!on;l.querySelectorAll('input').forEach(i=>i.disabled=!on)});
 $('jt').textContent=title;$('jGo').textContent=go;$('jSwap').textContent=swap;$('jSwap').hidden=!swap;$('jForgot').hidden=m!=='in';
 const hint=authReason&&(m==='new'||m==='in')?authReason:info;$('jInfo').textContent=hint;$('jInfo').hidden=!hint;
 $('gate').querySelector('h1').textContent=(m==='in'||m==='forgot')?'Welcome back to Superintelligent Reports':'Research for leaders who plan ahead';
 $('gate').querySelector('.in>div>p').textContent=(m==='in'||m==='forgot')?'Log in to see your account and purchased reports. The catalog and previews are open to everyone.':'Create a free account to buy reports and keep your purchases together. You can browse the entire catalog and previews without signing up.';
 $('jPl').textContent=m==='reset'?'New password':'Password';$('jPh').hidden=m==='in';$('jPass').minLength=m==='in'?1:10;$('jPass').autocomplete=m==='in'?'current-password':'new-password';$('jPass').value='';$('jTerms').checked=false;note('')}
$('jSwap').onclick=()=>mode==='terms'?$('acct').click():form(mode==='in'?'new':'in');
$('jForgot').onclick=()=>form('forgot');
document.querySelectorAll('[data-terms]').forEach(b=>b.onclick=()=>openLegal());$('tclose').onclick=()=>$('tdlg').close();
const back=()=>location.origin+location.pathname;
async function enter(){authReason='';await Promise.all([purchases(),role()]);await terms();route();if(!pending)scrollTo(0,0)}
$('fJoin').onsubmit=async e=>{
 e.preventDefault();const{email,password,terms:_,...rest}=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,k==='password'?v:v.trim()]));
 if(!live){
  if(mode==='forgot'){note('Preview: a customer gets an email with a link here.');return}
  if(mode==='terms'||mode==='new')agreed.add(email||user.email);
  if(mode!=='terms')user={email,user_metadata:rest};
  $('jPass').value='';await enter();return}
 $('jGo').disabled=true;note('One moment.');
 try{
  if(mode==='new'){
   const{error}=await sb.auth.signUp({email,password,options:{data:{...rest,terms_version:S.termsVersion},emailRedirectTo:back()}});if(error)throw error;
   try{localStorage.setItem('open',pending)}catch{}
   form('in');note(`Check your inbox. We sent a link to ${email} to confirm your address. If you already have an account, sign in here instead.`)
  }else if(mode==='in'){
   const{data,error}=await sb.auth.signInWithPassword({email,password});if(error)throw error;user=data.user;note('');await enter()
  }else if(mode==='forgot'){
   const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:back()});if(error)throw error;note(`If ${email} has an account, a link is on its way. Open it to choose a new password.`)
  }else if(mode==='reset'){
   const{error}=await sb.auth.updateUser({password});if(error)throw error;sb.auth.signOut({scope:'others'}).catch(()=>{});stop='';note('');await enter()
  }else{const{error}=await sb.rpc('accept_terms',{version:S.termsVersion});if(error)throw error;stop='';route()}
 }catch(x){const c=x?.code||'';
  note(c==='invalid_credentials'?'The email or password is not right.':c==='email_not_confirmed'?'Please confirm your email first. Open the link we sent you.':c==='weak_password'?'This password is too easy to guess. Please choose a longer one.':c==='same_password'?'Please choose a password you have not used here before.':
  /rate_limit/.test(c)?'Too many tries. Please wait a few minutes and try again.':`That did not work. Please try again, or write to ${S.email}.`)}
 $('jPass').value='';$('jGo').disabled=false};
$('acct').onclick=async()=>{
 if(user){if(sb)await sb.auth.signOut();user=null;admin=false;stop='';form('in');$('admin').replaceChildren();owned.clear();pending='';if(location.hash&&location.hash!=='#home')location.hash='home';else route()}
 else{pending='';authReason='';form('in');show('gate');$('jEmail').focus({preventScroll:true})}
 scrollTo(0,0)};

// ---- views
function show(v){
 const shut=v==='gate'&&S.gate==='site';
 $('gate').hidden=v!=='gate';$('inside').hidden=v!=='home';$('report').hidden=v!=='report';$('admin').hidden=v!=='admin';$('adm').hidden=!admin||v==='gate';$('find').hidden=shut||v==='admin';
 $('acct').textContent=user?'Sign out':'Log in';$('acct').hidden=shut;document.querySelectorAll('nav a').forEach(a=>a.hidden=shut);$('settingsLink').hidden=shut||!user;$('signup').hidden=shut||!!user;$('heroAuth').hidden=!!user}
$('signup').onclick=e=>{e.preventDefault();pending='';authReason='';location.hash='sign-up'};
$('heroSignup').onclick=()=>$('signup').click();
$('heroLogin').onclick=()=>{$('acct').click()};
$('adm').onclick=()=>{if(location.hash==='#admin')openAdmin();else location.hash='admin'};
function openAdmin(){
 const go=()=>AdminPage($('admin'),{sb,reports:S.reports,example:live?null:AdminExample(S.reports[0].id)});
 if(window.AdminPage)return go();
 const s=document.createElement('script');s.src='admin.js';s.onload=go;s.onerror=()=>{$('admin').textContent='The admin page could not load. Open the page again.'};document.head.append(s)}
const fill=()=>{for(const i of['r','b','o']){const e=$(i+'Email'),n=$(i+'Name');e.readOnly=!!user;if(user){e.value=user.email;if(!n.value)n.value=user.user_metadata?.full_name||''}}};
function route(){
 fill();
 const h=location.hash.slice(1),r=h.startsWith('report-')&&ALL.find(r=>r.id===h.slice(7));
 if(stop){pending=h;if(mode!==stop)form(stop);show('gate');scrollTo(0,0);return}
 if(user&&mode!=='in')form('in');
 if(!user&&(h==='sign-in'||h==='sign-up')){pending='';authReason='';form(h==='sign-in'?'in':'new');show('gate');scrollTo(0,0);return}
 if(!user&&S.gate==='site'){pending=h;show('gate');scrollTo(0,0);return}
 if(r){report(r);show('report');scrollTo(0,0);return}
 if(h==='admin'&&admin){show('admin');openAdmin();scrollTo(0,0);return}
 show('home');const t=h&&h!=='home'&&h!=='admin'&&$(h);if(t)t.scrollIntoView();else scrollTo(0,0)}
onhashchange=route;

$('serv').innerHTML=[['Innovation and R&amp;D','Which new technologies are ready, and which are still in the lab?'],['Patents','Who is filing, what do they protect and where is there room?'],['Market reporting','How big is demand, who buys and where are prices going?'],['Capital investment','Who is spending on new capacity, how much and where?'],['Business strategy','What are your competitors betting on, and how can you answer?'],['Scouting','Which startups, labs and suppliers should you talk to?']].map(([a,b])=>`<div><h3>${a}</h3><p>${b}</p></div>`).join('');
$('stars').innerHTML=[5,4,3,2,1].map(n=>`<input type="radio" name="Rating" id="s${n}" value="${n} of 5"><label for="s${n}" aria-label="${n} star${n>1?'s':''}"><svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.500 7.100L12 17.700 5.700 21.300l1.500-7.100L1.800 9.400 9 8.600z"/></svg></label>`).join('');
const both=[S.email,S.emailAlso].filter(Boolean),mail=(s,b)=>`mailto:${both.join(',')}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(b||'')}`;
document.querySelectorAll('.em').forEach(a=>{a.textContent=S.email;a.href='mailto:'+S.email});document.querySelector('.em2').href=mail('Question about your reports');
document.querySelectorAll('.emalso').forEach(p=>{p.hidden=!S.emailAlso;const a=p.querySelector('a');a.textContent=S.emailAlso;a.href='mailto:'+S.emailAlso});
// Some revisions of index.html do not include the optional special-price element.
// Keep that optional marketing copy from aborting catalog rendering and Supabase auth setup.
if($('sp'))$('sp').textContent=S.specialPrice;
if(S.siteUrl){$('li').hidden=false;$('li').href='https://www.linkedin.com/sharing/share-offsite/?url='+encodeURIComponent(S.siteUrl)}
// ---- requests, orders and feedback: one press sends everything
const KIND={fRequest:['request','Thank you, we have your request.','Our team will review it and email you if we wish to proceed. No report is generated or payment taken when you submit a request.'],fOrder:['order','Thank you, we have your order.','Our researchers will prepare your report for review before we email you the next step.'],fFeedback:['feedback','Thank you for your feedback.','We read every message.']};
let pendingOrder, pendingPublicOrder;
const newOrderNumber=()=>{const n=new Uint32Array(1);crypto.getRandomValues(n);return String(100000+n[0]%900000)};
const orderNumberFor=key=>{if(pendingPublicOrder?.key!==key)pendingPublicOrder={key,value:newOrderNumber()};return pendingPublicOrder.value};
document.querySelectorAll('form[data-s]').forEach(f=>f.onsubmit=async e=>{
 e.preventDefault();
 const[kind,thanks,next]=KIND[f.id],d=Object.fromEntries([...new FormData(f)].filter(x=>x[1].trim())),b=f.querySelector('.btn'),label=b.textContent;
 if(kind==='order')d.Report=$('dinfo').textContent;
 f.querySelector('.done')?.remove();const o=document.createElement('div');o.className='done';o.setAttribute('role','status');
 const line=(t,bold)=>{const p=document.createElement('p');p.style.marginTop=o.children.length?'8px':0;if(bold)p.style.fontWeight=600;p.textContent=t;o.append(p);return p};
 const byMail=t=>{const a=document.createElement('a');a.textContent=t;a.href=mail(f.dataset.s,Object.entries(d).map(([k,v])=>`${k}: ${v}`).join('\n'));line('').append(a,` (${both.join(' and ')})`)};
 const publicNumber=(kind==='order'||kind==='request')?orderNumberFor(JSON.stringify({kind,...d})):'';
 const sent=()=>{line(thanks,1);line(next);if(publicNumber)line(`Order number: ${publicNumber}`,1);f.reset();fill();pendingPublicOrder=undefined};
 let state='preview',id;
 b.disabled=true;b.textContent='Sending';
 try{
  if(kind==='order'||kind==='request'){
   state='failed';
   if(live){
    const order=kind==='request'
     ?{kind:'request',name:d.Name,email:d.Email,invoiceDetails:d.Company||'',topic:d.Topic,type:d.Type,neededWithin:d['Needed within'],company:d.Company||''}
     :{reportId:$('dlg').dataset.id,name:d.Name,email:d.Email,invoiceDetails:d['Company and country'],prompt:d.Prompt||''};
    const key=JSON.stringify(order);
    if(pendingOrder?.key!==key)pendingOrder={key,id:crypto.randomUUID()};
    const r=await sb.functions.invoke('report-orders',{body:{action:'submit',...order,orderId:pendingOrder.id,orderNumber:publicNumber}});
    if(!r.error&&r.data?.accepted){
     if(kind==='request'){
      const alertId=Number.parseInt(pendingOrder.id.replaceAll('-','').slice(0,13),16);
      const alert=await fetch('/api/request-alert',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'request',id:alertId,reference:publicNumber,name:d.Name,email:d.Email,topic:d.Topic,type:d.Type,neededWithin:d['Needed within'],company:d.Company||''})});
      if(!alert.ok)throw new Error('Order alert email failed');
     }
     state='sent';id=r.data.id;pendingOrder=undefined
    }
    else if(r.error?.context?.status===429)state='limit';
    else if(r.error?.context?.status===503)state='paused';
   }
   else state='unavailable';
  }
  else if(live){state='failed';const r=await sb.functions.invoke('request',{body:{kind,...d}});if(!r.error){state='sent';id=r.data.id;if(r.data.emailed)o.dataset.mail=1}else if(r.error.context?.status===429)state='limit'}
  else if(S.formUrl){state='failed';const r=await fetch(S.formUrl,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({subject:f.dataset.s,...d})});if(r.ok)state='sent'}
 }catch{}
 b.disabled=false;b.textContent=label;
 if(state==='sent'){const to=d.Email;sent();if(o.dataset.mail)line(kind==='request'?'Our researchers are on it. We will email you with the next step soon.':`We sent a confirmation to ${to}.`)}
 else if(state==='limit'){line('You have reached the limit for today.',1);byMail('Send this one by email')}
 else if(state==='unavailable'){line('Online ordering is temporarily unavailable.',1);byMail('Send the order by email')}
 else if(state==='paused'){line('Automated report ordering is temporarily paused.',1);line('Your request was not submitted. Please check back later.')}
 else if(state==='failed'){line(kind==='order'?'We could not confirm your order. Please try again.':'This was not sent. Please try again.',1);if(kind!=='order')byMail('Or send it by email')}
 else{line(thanks,1);line(next);line(`Preview: this is what your customer will see. Nothing was sent, because email is not connected yet.`);byMail('Send it by email for now')}
 f.append(o);o.scrollIntoView({block:'nearest'})});


if(!live){const m=document.createElement('meta');m.name='robots';m.content='noindex';document.head.append(m)} // until accounts are connected, search engines are asked not to list the site
form('new');list();$('note').hidden=live;
// Render the public page immediately; do not make first paint wait on Supabase auth/network.
route();
if(live){
 const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1';
 s.onerror=()=>{route();$('jMsg').hidden=false;$('jMsg').textContent='Accounts could not load. Check your connection and open the page again.'};
 s.onload=async()=>{
  const link=new URLSearchParams(location.hash.slice(1)),kind=link.get('type'),bad=link.get('error_code');
  sb=supabase.createClient(S.supabaseUrl,S.supabaseKey);
  const{data}=await sb.auth.getSession();user=data.session?.user||null;await Promise.all([purchases(),role()]);await terms();
  if(user&&(kind==='recovery'||kind==='invite'))stop='reset';track('visit');
  if(user){let o='';try{o=localStorage.getItem('open')||'';localStorage.removeItem('open')}catch{}if(o&&!location.hash.startsWith('#report-'))history.replaceState(null,'','#'+o)}
  route();if(bad&&!user){form('in');note('This link has expired or was already used. Sign in, or ask for a new link under "Forgot your password?".')}
  // a purchase made in another tab unlocks when the visitor comes back
  addEventListener('focus',async()=>{if(!user)return;const n=owned.size;await purchases();if(owned.size!==n)route()})};
 document.head.append(s)}
}
