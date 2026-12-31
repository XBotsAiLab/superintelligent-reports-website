// The admin page. This file holds no customer data: the database sends that only to an address in its "admins" table.
window.AdminPage=(box,{sb,reports,example})=>{
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),R=Object.fromEntries(reports.map(r=>[r.id,r.title]));
const time=t=>t?new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const who=x=>x.name||x.email?`<b>${esc(x.name||'No name')}</b><br><a href="mailto:${esc(x.email)}">${esc(x.email)}</a>${x.company?`<br>${esc(x.company)}`:''}`:'Not signed in';
const rep=x=>esc(R[x.report]||x.report_title||x.topic||x.report||'');
const pill=(t,c='')=>`<span class="pill ${c}">${t}</span>`;
const STATUS={new:'New',approved:'Approved',preparing:'Preparing',ready:'Ready to send',delivered:'Delivered',declined:'Declined'};
const act=(label,data,to,c='')=>`<button type="button" class="do ${c}" data-go='${esc(JSON.stringify(data))}' data-to="${esc(to)}">${label}</button>`;
const TABS={
 visits:['Visitors','No visits yet.',[['Time',x=>time(x.at)],['Visitor',who],['Came from',x=>esc(x.source||'Direct or unknown')]]],
 accounts:['Accounts','No accounts yet.',[['Created',x=>time(x.at)],['Person',who],['Job title',x=>esc(x.title||'')],['Country',x=>esc(x.country||'')],['Terms accepted',x=>time(x.terms_at)],['Last visit',x=>time(x.seen)]]],
 previews:['Previews','No report has been opened yet.',[['Last opened',x=>time(x.at)],['Reader',who],['Report',rep],['Times opened',x=>+x.opened],['Went to checkout',x=>x.checkout?'Yes':'No'],['Downloads',x=>+x.downloaded]]],
 orders:['Orders','No orders yet.',[['Date',x=>time(x.at)],['Customer',who],['Report',rep],['Amount',x=>esc(x.amount||'')],
  ['Status',x=>x.refunded_at?pill('Refunded'):x.sale_id?(x.emailed_at?pill('Paid, report sent','ok'):pill('Paid, not sent','bad')):x.status==='declined'?pill('Declined'):pill('Waiting for payment','wait')],
  ['Action',x=>x.refunded_at||x.status==='declined'?'':x.sale_id?act('Send again',{sale_id:x.sale_id},x.email,x.emailed_at?'alt':''):act('Paid, send the report',{order:x.id},x.email)]]],
 requests:['Requests','No special requests yet.',[['Number',x=>+x.id],['Date',x=>time(x.at)],['Customer',who],['Topic',x=>esc(x.topic)],['Type',x=>esc(x.type||'')],['Needed within',x=>esc(x.needed_within||'')],
  ['Status',x=>`<select data-id="${+x.id}" aria-label="Status of request ${+x.id}">${Object.entries(STATUS).map(([k,v])=>`<option value="${k}"${k===x.status?' selected':''}>${v}</option>`).join('')}</select>`]]],
 feedback:['Feedback','No feedback yet.',[['Date',x=>time(x.at)],['From',who],['Rating',x=>esc(x.type||'')],['Message',x=>esc(x.topic)],['May be published',x=>x.may_publish?'Yes':'No']]]};
let D=null,tab='orders';
const say=t=>{box.querySelector('.amsg').textContent=t};
function draw(){
 const left=box.querySelector('.tabs')?.scrollLeft||0;
 const T=D.totals,[,none,cols]=TABS[tab],rows=D[tab];
 box.innerHTML=`<div class="in"><div class="ahead"><h2>Admin</h2><button type="button" class="lnk" id="aNew">Refresh</button></div>${example?'<p class="aex"><b>Example data.</b> These people and orders are made up, to show the page. Real ones appear once accounts are connected.</p>':''}
<dl class="stats">${[['Visits, 30 days',T.visits],['Accounts',T.accounts],['Previews opened, 30 days',T.previews],['Orders waiting for payment',T.waiting],['Reports sold',T.sold],['Paid but not sent',T.unsent],['Open requests',T.requests],['Feedback',T.feedback]].map(([k,v])=>`<div><dt>${k}</dt><dd>${+v}</dd></div>`).join('')}</dl>
<div class="tabs" role="group" aria-label="Lists">${Object.entries(TABS).map(([k,v])=>`<button type="button" data-tab="${k}" aria-pressed="${k===tab}">${v[0]}</button>`).join('')}</div><p class="amsg" role="status"></p>
${rows.length?`<div class="awrap"><table><thead><tr>${cols.map(c=>`<th scope="col">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(x=>`<tr>${cols.map(c=>{const v=c[1](x);return`<td data-l="${c[0]}"${v===''?' class="mt"':''}><div>${v}</div></td>`}).join('')}</tr>`).join('')}</tbody></table></div>${rows.length>=500?'<p class="meta">Showing the latest 500.</p>':''}`:`<p class="none">${none}</p>`}</div>`;
 const row=box.querySelector('.tabs'),on=row.querySelector('[aria-pressed=true]'),x=on.offsetLeft-row.offsetLeft;row.scrollLeft=Math.min(Math.max(left,x+on.offsetWidth-row.clientWidth+24),x)}
async function load(){
 if(example)D=example;
 else{const{data,error}=await sb.rpc('admin_data');if(error||!data){D=null;box.innerHTML='<div class="in"><h2>Admin</h2><p class="lead">The lists could not load. Check your connection, then try again.</p><button type="button" class="btn" id="aNew" style="margin-top:20px">Try again</button></div>';return}D=data}
 D.orders=[...D.orders,...(D.sales||[])].sort((a,b)=>b.at.localeCompare(a.at));D.sales=[];draw()}
box.onclick=async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='aNew'){b.disabled=true;await load();return}
 if(b.dataset.tab){tab=b.dataset.tab;draw();box.querySelector('[aria-pressed=true]').focus({preventScroll:true});return}
 if(!b.dataset.go)return;
 // the first press asks, the second press sends
 if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Yes, email it to '+b.dataset.to;return}
 b.disabled=true;b.textContent='Sending';
 if(example){say('Example only. Nothing was sent.');return}
 const{error}=await sb.functions.invoke('deliver',{body:JSON.parse(b.dataset.go)}),to=b.dataset.to;await load();
 if(D)say(error?`The report was not sent to ${to}. Check the email service and that the PDF is in the file store, then press "Send again".`:`The report was sent to ${to}.`)};
box.onchange=async e=>{
 const s=e.target;if(!s.dataset.id)return;const x=D.requests.find(r=>r.id==s.dataset.id);
 if(!example){s.disabled=true;const{error}=await sb.rpc('admin_set_status',{request_id:+s.dataset.id,new_status:s.value});s.disabled=false;if(error){s.value=x.status;say('The status was not saved. Please try again.');return}}
 x.status=s.value;say(`Request ${x.id} is now "${STATUS[x.status]}".`+(example?' Example only, not saved.':''))};
box.innerHTML='<div class="in"><h2>Admin</h2><p class="lead">Loading.</p></div>';return load()};
// shown only while accounts are not connected
window.AdminExample=id=>{
const ago=h=>new Date(Date.now()-h*36e5).toISOString(),P=n=>({name:'Example person '+n,email:`person${n}@example.com`,company:'Example company '+n});
return{totals:{visits:4,accounts:3,previews:5,waiting:1,sold:2,unsent:1,requests:1,feedback:1},
visits:[{at:ago(1),...P(1),source:'linkedin.com'},{at:ago(3),source:'google.com'},{at:ago(20),...P(2)},{at:ago(30),...P(3),source:'linkedin.com'}],
accounts:[{at:ago(1),...P(1),title:'R&D director',country:'Italy',terms_at:ago(1),seen:ago(1)},{at:ago(50),...P(2),country:'Germany',terms_at:ago(50),seen:ago(20)},{at:ago(90),...P(3),title:'Purchasing manager',terms_at:ago(90),seen:ago(30)}],
previews:[{at:ago(1),...P(1),report:id,opened:3,checkout:1,downloaded:0},{at:ago(20),...P(2),report:id,opened:2,checkout:0,downloaded:1}],
orders:[{at:ago(1),id:3,...P(1),report:id,status:'new'}],
sales:[{at:ago(20),sale_id:'a',...P(2),report:id,amount:'490.00 USD',emailed_at:ago(20)},{at:ago(30),sale_id:'b',...P(3),report:id,amount:'490.00 USD'}],
requests:[{at:ago(5),id:2,...P(2),topic:'Example topic: cable jacket materials',type:'Innovation and R&D',needed_within:'48 hours',status:'new'}],
feedback:[{at:ago(10),id:1,...P(3),topic:'Example message',type:'4 of 5',may_publish:true}]}};
