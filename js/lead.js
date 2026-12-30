// PHONE TEST COPY ONLY, never merge: forgets the last sign-up each time it opens, so every step can be tried again.
if(location.hostname!=="app.edencare360.com"){ try{ localStorage.removeItem("eden_member") }catch(e){} }
// Sends app sign-ups, consult requests, and membership requests to LeadAR.
// No photos are ever sent. Inbound ?ref= codes are stored on this device and
// added as referred_by. Nothing here changes Aesthetic Record billing.
window.EDEN_LEAD_URL = "https://services.leadconnectorhq.com/hooks/Fyy2jgpDdZm98SoKsis3/webhook-trigger/scScTRwmhfZsHjJT9Xyv";

function cleanRef(value){
  return String(value || "").trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
}
function readStoredRef(){
  try { return cleanRef(localStorage.getItem("eden_ref") || sessionStorage.getItem("eden_ref") || ""); }
  catch (e) { return ""; }
}
function storeRef(value){
  var ref = cleanRef(value);
  if (!ref) return "";
  try { localStorage.setItem("eden_ref", ref); } catch (e) {}
  try { sessionStorage.setItem("eden_ref", ref); } catch (e) {}
  return ref;
}
(function captureInboundRef(){
  try {
    var ref = cleanRef(new URLSearchParams(location.search).get("ref"));
    if (ref) storeRef(ref);
  } catch (e) {}
})();
window.edenInboundRef = readStoredRef;

// Remembers on this phone that sign-up is done. Never overwrites an earlier one.
function markMember(first, at){
  try{ if(!localStorage.getItem("eden_member")) localStorage.setItem("eden_member",JSON.stringify({first:first||"",at:at||new Date().toISOString()})) }catch(e){}
}
// Sign-ups that couldn't reach LeadAR wait on this phone and are sent again later.
function readQueue(){ try{ const q=JSON.parse(localStorage.getItem("eden_pending")||"[]"); return Array.isArray(q)?q:[] }catch(e){ return [] } }
function writeQueue(q){ try{ q.length ? localStorage.setItem("eden_pending",JSON.stringify(q.slice(-100))) : localStorage.removeItem("eden_pending") }catch(e){} }
let retrying=false;
// One tab at a time, so two open copies don't send the same sign-up twice.
window.retryLeads = function(){
  return navigator.locks ? navigator.locks.request("eden_retry",{ifAvailable:true},lock=>lock&&resend()) : resend();
};
async function resend(){
  if(retrying) return; retrying=true;
  const same=(a,b)=>a.submitted_at===b.submitted_at&&a.phone===b.phone&&a.kind===b.kind;
  try{ for(const lead of readQueue()){ if(await sendLead(lead)) writeQueue(readQueue().filter(x=>!same(x,lead))); } }
  finally{ retrying=false }
}
window.addEventListener("online",()=>retryLeads());
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) retryLeads() });

window.sendLead = async function(data){
  const payload = Object.assign({source:"EdenCare 360 App", submitted_at:new Date().toISOString()}, data);
  const ref = readStoredRef();
  if (ref && !payload.referred_by) payload.referred_by = ref;
  // Copies opened anywhere but the live address mark what they send as a test.
  if (location.hostname !== "app.edencare360.com") payload.test = "yes";
  const stop = new AbortController(), timer = setTimeout(()=>stop.abort(),10000);
  try{
    if(!/^https:/.test(window.EDEN_LEAD_URL)) throw new Error("no endpoint");
    const r = await fetch(window.EDEN_LEAD_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:stop.signal});
    if(!r.ok) throw new Error("status "+r.status);
    if((payload.kind || "app_signup") === "app_signup") markMember(payload.first_name, payload.submitted_at);
    return true;
  }catch(e){console.log(e);return false}
  finally{clearTimeout(timer)}
};
// Used by the sign-up screen: a fault on our side never keeps a patient out of the app.
async function sendOrQueue(data){
  const lead = Object.assign({submitted_at:new Date().toISOString()}, data);
  const ok = await sendLead(lead);
  if(!ok) writeQueue(readQueue().concat(lead));
  markMember(lead.first_name, lead.submitted_at);
  return ok;
}
function refuse(input, message){
  input.setCustomValidity(message);
  input.addEventListener("input",()=>input.setCustomValidity(""),{once:true});
  input.reportValidity();
  return false;
}
function nameOK(input){
  input.value = input.value.trim();
  return !!input.value || refuse(input, "Enter your name");
}
// A US number, or a number from abroad typed with a leading +.
function phoneValid(value){
  const text = String(value || "").trim(), digits = text.replace(/\D/g,"");
  if(/^\+(?!\s*1)/.test(text)) return /^\d{8,15}$/.test(digits);
  return /^1?[2-9]\d{2}[2-9]\d{6}$/.test(digits) && !/^1?(\d)\1{9}$/.test(digits);
}
function phoneOK(input){
  return phoneValid(input.value) || refuse(input, "Enter a 10-digit mobile number");
}
retryLeads();
window.leadFormHTML = function(opts){
  opts=opts||{};
  return `<form class="leadform" onsubmit="event.preventDefault();submitLead(this)">
  <div class="row"><input name="first_name" placeholder="First name" aria-label="First name" maxlength="60" required autocomplete="given-name"><input name="last_name" placeholder="Last name" aria-label="Last name" maxlength="60" required autocomplete="family-name"></div>
  <input name="phone" type="tel" placeholder="Mobile number" aria-label="Mobile number" required autocomplete="tel" title="Enter a 10-digit mobile number">
  <input name="email" type="email" placeholder="${opts.short?"Email (optional)":"Email"}" aria-label="${opts.short?"Email, optional":"Email"}" ${opts.short?"":"required"} autocomplete="email">
  ${opts.short?"":`<label class="lbl">Birthday (for your birthday reward)</label>
  <div class="row"><select name="bmonth" aria-label="Birthday month"><option value="">Month</option>${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].map((m,i)=>`<option value="${i+1}">${m}</option>`).join("")}</select><select name="bday" aria-label="Birthday day"><option value="">Day</option>${Array.from({length:31},(_,i)=>`<option>${i+1}</option>`).join("")}</select></div>`}
  <input type="hidden" name="entry" value="${opts.entry||(opts.kind==="consult_request"?"consult_form":"join_page")}">
  <input type="hidden" name="kind" value="${opts.kind||"app_signup"}">
  <input type="hidden" name="details" value="${(opts.details||"").replace(/"/g,"&quot;")}">
  <label class="consent"><input type="checkbox" name="sms_consent"> <span><b>Optional.</b> Yes, EdenCare 360 may text me offers, reminders and rewards at this number. Msg &amp; data rates may apply. Msg frequency varies. Reply STOP to opt out, HELP for help. Consent is not a condition of purchase.</span></label>
  <p class="fine">Please don't include medical details here. See our privacy policy at edencare360.com/privacy.</p>
  <button class="btn block" type="submit">${opts.cta||"Join and claim my $25"}</button>
  </form>`;
};
window.submitLead = async function(f){
  if(!nameOK(f.elements.first_name) || !nameOK(f.elements.last_name) || !phoneOK(f.elements.phone)) return;
  const d=Object.fromEntries(new FormData(f).entries());
  d.sms_consent = !!f.elements.sms_consent.checked;
  d.birthday = d.bmonth&&d.bday ? `${d.bmonth}/${d.bday}` : "";
  const btn=f.querySelector("button");btn.disabled=true;btn.textContent="Sending…";
  const back=document.querySelector("#sheet .signup-foot button");if(back)back.disabled=true;
  const signup = d.kind==="app_signup";
  const sent = signup ? await sendOrQueue(d) : await sendLead(d);
  const ok = sent || signup;
  const at=f.parentElement, place=[...at.children].indexOf(f);
  f.outerHTML = ok ? `<div class="done"><div style="font-size:34px">🎉</div><b>You're in, ${d.first_name.replace(/</g,"")}!</b><p>${d.kind==="consult_request"?"Dr. Edwards' team will contact you to set up your consultation.":"Your $25 welcome credit goes into your Patient Wallet at your first visit."+(d.sms_consent?" Watch your texts for member-only offers.":"")}</p>${d.entry==="welcome_screen"?`<button class="btn block" type="button" onclick="leaveSignup()">Open the app</button>`:""}</div>`
    : `<div class="done"><b>We couldn't send that right now.</b><p>Please call or text us at (541) 203-7533 and we'll get you set up.</p></div>`;
  if(signup && window.signupDone) signupDone(d.entry);
  const done=at.children[place];
  if(done&&done.isConnected){done.setAttribute("role","status");done.tabIndex=-1;done.focus({preventScroll:true})}
};
// "I already signed up": asks for the mobile number, so LeadAR can match the patient.
window.submitReturn = async function(f){
  if(!phoneOK(f.elements.phone)) return;
  const btn=f.querySelector("button");btn.disabled=true;btn.textContent="Checking in…";
  await sendOrQueue({kind:"app_return",entry:"welcome_screen",phone:f.elements.phone.value.trim()});
  signupDone("return");
};

window.submitMembershipRequest = async function(f){
  const err = f.querySelector(".form-error");
  const show = function(message){ if(err) err.textContent = message; return false; };
  const d = Object.fromEntries(new FormData(f).entries());
  const first = (d.first_name||"").trim();
  const last = (d.last_name||"").trim();
  const phone = (d.phone||"").trim();
  const email = (d.email||"").trim();
  const current = (d.current_membership||"").trim();
  const type = (d.request_type||"").trim();
  const start = (d.preferred_start||"").trim();
  const end = (d.preferred_end||"").trim();
  const tier = (d.requested_tier||"").trim();
  const notes = (d.notes||"").trim();
  const allowed = {freeze:"Freeze membership", pause:"Pause membership", tier_change:"Tier change"};
  if(!first || !last) return show("Enter your first and last name.");
  if(!phoneValid(phone)) return show("Enter a mobile number we can reach you at.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show("Enter a valid email.");
  if(!current) return show("Choose your current membership.");
  if(!allowed[type]) return show("Choose a freeze, a pause, or a tier change.");
  if(type==="tier_change" && !tier) return show("Choose the tier you would like to move to.");
  if(start && end && type!=="tier_change" && end < start) return show("The end date needs to be on or after the start date.");
  if(notes.length > 500) return show("Please keep notes to 500 characters, and leave out medical details.");
  if(!f.contact_consent || !f.contact_consent.checked) return show("Confirm that the front desk may contact you about this request.");
  if(err) err.textContent = "";
  const payload = {
    kind:"membership_request",
    first_name:first,
    last_name:last,
    phone:phone,
    email:email,
    current_membership:current,
    request_type:type,
    request_label:allowed[type],
    preferred_start:start,
    preferred_end:type==="tier_change" ? "" : end,
    requested_tier:type==="tier_change" ? tier : "",
    notes:notes,
    contact_consent:true
  };
  const btn = f.querySelector("button[type=submit]");
  if(btn){ btn.disabled = true; btn.textContent = "Sending…"; }
  const ok = await sendLead(payload);
  const html = ok
    ? `<div class="done"><div style="font-size:34px">✓</div><b>Request received.</b><p>EdenCare 360's front desk will review this and follow up with you. This request does not change your Aesthetic Record membership or billing.</p><button class="btn ghost block" type="button" onclick="closeSheet()">Close</button></div>`
    : `<div class="done"><b>We couldn't send that just now.</b><p>Call or text the front desk at <a href="tel:+15412037533">(541) 203-7533</a> and they will help with the freeze, pause, or tier change.</p><button class="btn block" type="button" onclick="openMembershipRequest()">Try again</button></div>`;
  if(f.parentElement) f.parentElement.innerHTML = html;
  else f.outerHTML = html;
  return ok;
};
