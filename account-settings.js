(()=>{
const $=id=>document.getElementById(id),S=SETTINGS;
const say=(id,text)=>{$(id).textContent=text||''};
const escapeName=x=>String(x??'').trim();
let sb,user;
function showFailure(id,error){
 const status=error?.context?.status,code=error?.code||'';
 say(id,status===409?'Your account has a custom report in progress. Email us to resolve it before deletion.':code==='invalid_credentials'?'The email or password did not match.':`We could not complete this request. Try again or email ${S.email}.`)
}
async function load(){
 $('contactEmail').textContent=S.email;$('contactEmail').href=`mailto:${S.email}`;
 $('privacyEmail').href=`mailto:${S.email}?subject=${encodeURIComponent('Privacy request')}&body=${encodeURIComponent('Please help me with a privacy request for my Superintelligent Reports account.\n\nRequest:')}`;
 const{data,error}=await sb.auth.getSession();
 if(error)throw error;
 user=data.session?.user||null;$('loading').hidden=true;
 if(!user){$('signedOut').hidden=false;return}
 $('settings').hidden=false;
 const m=user.user_metadata||{};
 $('fullName').value=m.full_name||'';$('company').value=m.company||'';$('jobTitle').value=m.title||'';$('country').value=m.country||'';
 $('newEmail').value=user.email||'';$('deleteEmail').value=user.email||'';
}
document.addEventListener('DOMContentLoaded',async()=>{
 if(!S?.supabaseUrl||!S?.supabaseKey){$('loading').textContent='Account settings are temporarily unavailable.';return}
 sb=supabase.createClient(S.supabaseUrl,S.supabaseKey);
 try{await load()}catch{$('loading').textContent='Account settings could not load. Refresh the page and try again.'}
});

$('profileForm').onsubmit=async e=>{
 e.preventDefault();const button=e.submitter;button.disabled=true;say('profileMsg','Saving…');
 const data={full_name:escapeName($('fullName').value),company:escapeName($('company').value),title:escapeName($('jobTitle').value),country:escapeName($('country').value)};
 const{data:updated,error}=await sb.auth.updateUser({data});button.disabled=false;
 if(error){showFailure('profileMsg',error);return}user=updated.user;say('profileMsg','Your profile was saved.')
};
$('emailForm').onsubmit=async e=>{
 e.preventDefault();const button=e.submitter,next=$('newEmail').value.trim();
 if(next.toLowerCase()===user.email.toLowerCase()){say('emailMsg','That is already your account email.');return}
 button.disabled=true;say('emailMsg','Sending confirmation…');
 const{error}=await sb.auth.updateUser({email:next});button.disabled=false;
 if(error){showFailure('emailMsg',error);return}
 say('emailMsg','Check your current and new inboxes for the confirmation steps. Your email changes after confirmation.')
};
$('resetPassword').onclick=async e=>{
 const button=e.currentTarget;button.disabled=true;say('securityMsg','Sending a reset link…');
 const{error}=await sb.auth.resetPasswordForEmail(user.email,{redirectTo:`${location.origin}/`});button.disabled=false;
 say('securityMsg',error?`We could not send the link. Email ${S.email} for help.`:`A password reset link was sent to ${user.email}.`)
};
$('signOutOthers').onclick=async e=>{
 const button=e.currentTarget;button.disabled=true;const{error}=await sb.auth.signOut({scope:'others'});button.disabled=false;
 say('securityMsg',error?`We could not sign out other devices. Email ${S.email} for help.`:'Other signed-in sessions were signed out.')
};
$('exportData').onclick=async e=>{
 const button=e.currentTarget;button.disabled=true;say('privacyMsg','Preparing your download…');
 const{data,error}=await sb.functions.invoke('account-settings',{body:{action:'export'}});button.disabled=false;
 if(error||!data?.account){showFailure('privacyMsg',error);return}
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='superintelligent-reports-account-data.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 say('privacyMsg','Your account data download is ready.')
};
$('deleteForm').onsubmit=async e=>{
 e.preventDefault();if(!$('deleteForm').reportValidity())return;
 const button=$('deleteButton');button.disabled=true;say('deleteMsg','Verifying your password and deleting the account…');
 const{data,error}=await sb.functions.invoke('account-settings',{body:{action:'delete',email:$('deleteEmail').value.trim(),password:$('deletePassword').value,confirm:$('deleteWord').value}});
 button.disabled=false;$('deletePassword').value='';
 if(error||!data?.deleted){showFailure('deleteMsg',error||{context:{status:data?.status},code:data?.error});return}
 await sb.auth.signOut({scope:'local'});$('settings').hidden=true;$('signedOut').hidden=false;$('signedOut').innerHTML=`<h2>Your account was deleted</h2><p class="muted">Your account and linked site data have been removed.</p>${data.cleanupComplete===false?`<p class="muted">Some account-linked records or saved presentation files could not be removed automatically. Please email <a href="mailto:${S.email}">${S.email}</a> so we can finish the cleanup.</p>`:''}<p><a href="/">Return to the website</a></p>`;
};
})();
