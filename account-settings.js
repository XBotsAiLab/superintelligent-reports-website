(()=>{
const $=id=>document.getElementById(id),S=SETTINGS;
const say=(id,text)=>{$(id).textContent=text||''};
const escapeName=x=>String(x??'').trim();
let sb,user;
async function showFailure(id,error){
 const status=error?.context?.status||error?.status;
 let code=error?.code;
 try{if(error?.context?.json)code=(await error.context.json()).error||code}catch{}
 const legalEmail=S.legalEmail||S.email;
 let message=`We could not complete this request. Try again or email ${legalEmail}.`;
 if(status===409)message=`Your account has a report in progress. Email ${legalEmail} to resolve it before deletion.`;
 else if(status===429||/rate_limit/.test(code))message=`Too many requests. Please try again later or contact ${legalEmail} for help.`;
 else if(['invalid_credentials','confirmation_required','current_password_invalid','invalid_password'].includes(code))message='Check your account email and current password and try again.';
 else if(code==='same_password')message='Choose a different password.';
 else if(code==='weak_password')message='Choose a longer, harder-to-guess password.';
 else if(status===401)message='Please sign in again.';
 say(id,message);
}
async function load(){
 $('contactEmail').textContent=S.legalEmail||S.email;$('contactEmail').href=`mailto:${S.legalEmail||S.email}`;
 $('privacyEmail').href=`mailto:${S.legalEmail||S.email}?subject=${encodeURIComponent('Privacy request')}&body=${encodeURIComponent('Please help me with a privacy request for my Superintelligent Reports account.\n\nRequest:')}`;
 const{data,error}=await sb.auth.getSession();
 if(error)throw error;
 user=data.session?.user||null;$('loading').hidden=true;
 if(!user){$('signedOut').hidden=false;return}
 $('settings').hidden=false;
 const m=user.user_metadata||{};
 $('fullName').value=m.full_name||'';$('company').value=m.company||'';$('jobTitle').value=m.title||'';$('country').value=m.country||'';
 $('username').value=$('newEmail').value=$('deleteEmail').value=user.email||'';
}
document.addEventListener('DOMContentLoaded',async()=>{
 if(!S?.supabaseUrl||!S?.supabaseKey||!window.supabase){$('loading').textContent='Account settings are temporarily unavailable. Reload the page to try again.';return}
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
 const{error}=await sb.auth.updateUser({email:next},{emailRedirectTo:location.origin+'/'});button.disabled=false;
 if(error){showFailure('emailMsg',error);return}
 say('emailMsg','Check your current and new inboxes for the confirmation steps. Your email changes after confirmation.')
};
$('passwordForm').onsubmit=async e=>{
 e.preventDefault();
 const button=e.submitter;button.disabled=true;say('securityMsg','Changing password…');
 try{
  const {error:check}=await sb.auth.signInWithPassword({email:user.email,password:$('currentPassword').value});
  if(check)return showFailure('securityMsg',check);
  const {error}=await sb.auth.updateUser({current_password:$('currentPassword').value,password:$('newPassword').value});
  if(error)return showFailure('securityMsg',error);
  say('securityMsg','Your password was changed.');
 }catch(error){await showFailure('securityMsg',error)}
 finally{button.disabled=false;$('passwordForm').reset()}
};
$('resetPassword').onclick=async e=>{
 const button=e.currentTarget;button.disabled=true;say('securityMsg','Sending a reset link…');
 const{error}=await sb.auth.resetPasswordForEmail(user.email,{redirectTo:`${location.origin}/`});button.disabled=false;
 if(error)return showFailure('securityMsg',error);
 say('securityMsg',`A password reset link was sent to ${user.email}.`)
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
 await sb.auth.signOut({scope:'local'});$('settings').hidden=true;$('signedOut').hidden=false;const legalEmail=S.legalEmail||S.email;$('signedOut').innerHTML=`<h2>Your account was deleted</h2><p class="muted">Your account and linked site data have been removed.</p>${data.cleanupComplete===false?`<p class="muted">Some account-linked records or saved presentation files could not be removed automatically. Please email <a href="mailto:${legalEmail}">${legalEmail}</a> so we can finish the cleanup.</p>`:''}<p><a href="/">Return to the website</a></p>`;
};
})();
