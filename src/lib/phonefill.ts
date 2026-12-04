/**
 * Autofill for phones (iPhone Safari, Android Chrome) and any browser without the extension: a "fill bookmark"
 * (bookmarklet). Your standard details are inside the bookmark itself, so it needs no connection, no token
 * and works even on sites whose security rules block outside scripts. It fills only what the extension fills
 * (never personal written answers), highlights what still needs you, and never presses Submit.
 */
import { getProfile } from "@/profile";
import { getDetails } from "@/lib/details";
import { currentAge, standardAnswers } from "@/lib/answers";
import { persona } from "@/lib/persona";

// Plain ES2017 that runs in the page. No template literals or "${" inside (this is a String.raw).
const SRC = String.raw`function(K){
if(window.__jaFill){window.__jaFill();return}
var txt=function(e){return(e?(e.innerText||e.textContent||""):"").replace(/\s+/g," ").trim()};
var vis=function(e){return!!(e&&(e.offsetParent!==null||e.getClientRects().length))};
function labelOf(el){var p=[];if(el.getAttribute("aria-label"))p.push(el.getAttribute("aria-label"));var lb=el.getAttribute("aria-labelledby");if(lb)lb.split(/\s+/).forEach(function(i){p.push(txt(document.getElementById(i)))});
if(el.id){var l=document.querySelector('label[for="'+CSS.escape(el.id)+'"]');if(l)p.push(txt(l))}var w=el.closest("label");if(w)p.push(txt(w));
var q=el.parentElement;for(var i=0;i<5&&q&&p.join("").length<3;i++,q=q.parentElement){var x=q.querySelector("label, legend, .application-label, [class*='label'], [class*='Label'], [class*='question']");if(x&&!x.contains(el))p.push(txt(x))}
if(el.placeholder)p.push(el.placeholder);if(el.name)p.push(el.name.replace(/[_\-\[\]]+/g," "));return p.join(" | ").toLowerCase().slice(0,300)}
var short=function(l){return l.split(" | ")[0].slice(0,80)};
function setV(el,v){var pr=el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:el instanceof HTMLSelectElement?HTMLSelectElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(pr,"value").set.call(el,v);["input","change","blur"].forEach(function(t){el.dispatchEvent(new Event(t,{bubbles:true}))})}
var PN=/prefer not|decline|not (wish|want) to|rather not|don.?t wish|choose not|not to (say|disclose|answer|self)/i;
function band(t,a){t=String(t).replace(/[–—]/g,"-");var m=t.match(/(\d{2})\s*(?:-|to)\s*(\d{2})/);if(m)return a>=+m[1]&&a<=+m[2];var p=t.match(/(\d{2})\s*(\+|or over|and over)/);if(p)return a>=+p[1];var u=t.match(/under\s*(\d{2})/i);if(u)return a<+u[1];return false}
function test(want,t){t=t.trim();if(want==="PREFER_NOT")return PN.test(t);if(want==="MALE")return/^\s*(male|man)\b/i.test(t);if(want==="FEMALE")return/^\s*(female|woman)\b/i.test(t);if(want.indexOf("AGE:")===0)return band(t,+want.slice(4));if(/^yes\b/i.test(want))return/^yes\b/i.test(t);if(/^no\b/i.test(want))return/^no\b/i.test(t);return null}
function opt(s,want){var os=[].slice.call(s.options).filter(function(o){return o.value!==""&&!/^(select|choose|please|--)/i.test(o.text.trim())});var o=os.find(function(x){return test(want,x.text)});
if(test(want,"")===null){var w=want.toLowerCase();o=os.find(function(x){return x.text.trim().toLowerCase()===w})||os.find(function(x){return x.text.toLowerCase().indexOf(w)>=0})||os.find(function(x){var t=x.text.trim().toLowerCase();return t.length>2&&w.indexOf(t)>=0})}
if(!o)return false;setV(s,o.value);return true}
var grp=function(r){return r.name?[].slice.call(document.querySelectorAll('input[type=radio][name="'+CSS.escape(r.name)+'"]')):[r]};
function radio(r,want){var lab=function(x){return(txt(x.closest("label"))||txt(document.querySelector('label[for="'+CSS.escape(x.id||"x")+'"]'))||x.value||"")};var pk=grp(r).find(function(x){return test(want,lab(x))});if(!pk)return false;if(!pk.checked)pk.click();return true}
var d=K.details||{};var ans=function(re){return(K.answers.find(function(a){return re.test(a.question)})||{}).answer||""};
var yn=function(t){return/^\s*(yes|not for this role)/i.test(t)?(/^\s*not/i.test(t)?"No":"Yes"):/^\s*no\b/i.test(t)?"No":""};
var R=[[/preferred (first )?name|known as|nickname/,d.preferredName],[/first name|given name|forename|^first\b/,d.firstName],[/last name|surname|family name/,d.lastName],[/^(full )?name\b|full name|your name|legal name/,[d.firstName,d.lastName].filter(Boolean).join(" ")],
[/e-?mail/,d.email],[/phone|mobile|telephone|contact number/,d.phone],[/address line 2|address 2|apartment|flat/,d.addressLine2],[/address|street/,d.addressLine1],[/\bcity\b|town/,d.city],[/post ?code|zip/,d.postcode],[/linkedin/,d.linkedin],[/github/,d.github],[/website|portfolio|personal (site|url)/,d.portfolio],
[/sponsor/,yn(ans(/sponsorship/i))||"No"],[/right to work|authori[sz]ed to work|eligible to work|legally (able|entitled|permitted) to work|permission to work/,yn(ans(/right to work/i))],[/visa (type|status)|immigration status|work permit/,ans(/visa type/i)],[/nationality|citizenship/,d.nationality],
[/(are you|aged?|at least|over) (18|eighteen)|18 (years|or over|\+)|over the age of 18|minimum age/,K.age?(K.age>=18?"Yes":"No"):""],[/\bgender\b|\bsex\b(?!ual)/,d.gender==="male"?"MALE":d.gender==="female"?"FEMALE":"PREFER_NOT"],[/age (group|range|band|bracket)/,K.age?"AGE:"+K.age:"PREFER_NOT"],[/^(your )?age\b|how old/,K.age?String(K.age):""],
[/pronoun|ethnic|race|religio|belief|disab|sexual|orientation|veteran|transgender|trans |marital|caring|socio|free school|first generation|parents? (attend|went)/,"PREFER_NOT"],[/driv(ing|er'?s) licen/,d.drivingLicence==="yes"?"Yes":d.drivingLicence==="no"?"No":""],[/convict|criminal|offen[cs]e/,d.unspentConvictions==="no"?"No":""],
[/start date|available from|earliest (start|available)|availability date/,d.earliestStartSummer],[/end date|available until/,d.latestEndSummer],[/relocat/,yn(d.willingToRelocate||"")],[/how did you (hear|find)|where did you (hear|find)|referral source|source of application/,d.howHeard],
[/university|school|institution|college/,d.university],[/discipline|major|field of study|subject|course of study/,d.discipline||d.degree],[/degree( type)?|qualification/,d.degree],[/graduat|completion (date|year)/,d.graduationYear],[/\bcountry\b/,d.country]].filter(function(r){return r[1]});
var PERS=/why|motivat|cover letter|tell us|describe|about yourself|additional information|anything else|personal statement|interest(ed)? in|what (makes|excites)|example of|explain/;
var isP=function(el,l){return el.tagName==="TEXTAREA"||(PERS.test(l)&&el.type==="text"&&el.maxLength>200)};
var fut=function(l){return/sponsor/.test(l)&&/future|ever|at any (point|time)/.test(l)};
var mark=function(el,c){el.style.outline="2px solid "+c;el.style.outlineOffset="2px"};
var fields=function(){return[].slice.call(document.querySelectorAll("input, select, textarea")).filter(function(el){return el.type!=="hidden"&&!el.disabled&&(vis(el)||el.type==="file")&&["submit","button","reset","image"].indexOf(el.type)<0})};
function fill(){var n=0;fields().forEach(function(el){if(el.type==="file"||el.type==="checkbox")return;var l=labelOf(el);if(!l)return;
if(isP(el,l)){if(!el.value)mark(el,"#5b82ff");return}if(fut(l)){mark(el,"#f0a63a");return}
var r=R.find(function(x){return x[0].test(l)});if(!r)return;var v=r[1],ok=false;
if(el.tagName==="SELECT")ok=(el.value&&el.selectedIndex>0)||opt(el,v);else if(el.type==="radio")ok=grp(el).some(function(x){return x.checked})||radio(el,v);
else if(v!=="PREFER_NOT"&&!el.value){var w=v==="MALE"?"Male":v==="FEMALE"?"Female":v.indexOf("AGE:")===0?"":v;if(el.type==="date"&&!/^\d{4}-\d{2}-\d{2}$/.test(w))w=/^\d{4}$/.test(w)?w+"-06-30":"";if(w){setV(el,w);ok=true}}else ok=!!el.value;
if(ok){n++;mark(el,"#3fcf96")}else mark(el,"#f0a63a")});return n}
function todo(){var it=[],seen={};fields().forEach(function(el){var l=labelOf(el);if(el.type==="radio"){if(seen[el.name])return;seen[el.name]=1;if(el.required&&!grp(el).some(function(x){return x.checked}))it.push("Choose: "+short(l));return}
if(el.type==="checkbox"){if(el.required&&!el.checked)it.push("Tick: "+short(l));return}if(el.type==="file"){if(!(el.files&&el.files.length)&&/resume|cv\b|curriculum/.test(l))it.push("Attach your CV (Files → Job Agent CV)");else if(el.required&&!(el.files&&el.files.length))it.push("Upload: "+short(l));return}
var e=el.tagName==="SELECT"?!el.value||el.selectedIndex<=0:!String(el.value||"").trim();if(isP(el,l)&&e)it.push("Write: "+short(l));else if(fut(l)&&e)it.push("Decide: "+short(l));else if(el.required&&e)it.push("Fill: "+short(l))});
return it.filter(function(x,i){return it.indexOf(x)===i})}
var box=document.createElement("div");box.style.cssText="position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483647;max-height:45vh;overflow:auto;font:14px -apple-system,system-ui,sans-serif;background:#15181e;color:#eef1f6;border:1px solid #272c36;border-radius:14px;padding:12px;box-shadow:0 8px 30px rgba(0,0,0,.4)";
document.documentElement.appendChild(box);
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
function run(){var n=fill();setTimeout(function(){n=Math.max(n,fill());var t=todo();
box.innerHTML='<div style="display:flex;gap:8px;align-items:center"><b style="flex:1">Job Agent</b><button id="jaA" style="background:#5b82ff;color:#fff;border:0;border-radius:8px;padding:6px 10px;font:inherit">Fill again</button><button id="jaX" style="background:#1d2129;color:#eef1f6;border:0;border-radius:8px;padding:6px 10px;font:inherit">✕</button></div>'
+'<p style="color:#3fcf96;margin:8px 0 0">✓ '+n+' fields filled (green). Check them.</p>'
+(t.length?'<p style="color:#f0a63a;margin:8px 0 4px">Still needs you ('+t.length+'):</p><ul style="margin:0;padding-left:18px">'+t.map(function(x){return"<li>"+esc(x)+"</li>"}).join("")+"</ul>":'<p style="color:#3fcf96;margin:6px 0 0">Nothing else needs you on this page.</p>')
+'<p style="color:#98a1b0;font-size:12px;margin:8px 0 0">Blue boxes are for your own words. On the next page of the form, tap the bookmark again. You press Submit.</p>';
document.getElementById("jaA").onclick=run;document.getElementById("jaX").onclick=function(){box.remove();window.__jaFill=null}},900)}
window.__jaFill=run;run()}`;

/** The bookmark's address: the fill code with your details inside. */
export async function phoneFillBookmark(): Promise<{ href: string; missing: boolean }> {
  const [profile, d] = await Promise.all([getProfile(), getDetails()]) as [any, any];
  const P = persona();
  const edu = profile?.education?.[0] ?? {};
  const job = { title: "", employer: "", category: "summer_internship", country: P.home.country || "UK" };
  const answers = profile ? standardAnswers(job, profile, d).filter((a) => /right to work|sponsorship|visa type/i.test(a.question)).map((a) => ({ question: a.question, answer: a.answer })) : [];
  const details = { ...d, university: edu.institution, degree: edu.degree, discipline: P.degreeSubject || edu.degree, graduationYear: String(P.gradYear) };
  if (d?.addressChoice === "area-only") { delete details.addressLine1; delete details.addressLine2; }
  for (const k of Object.keys(details)) if (details[k] == null || details[k] === "" || typeof details[k] === "object") delete details[k];
  const code = `(${SRC.replace(/\n/g, "")})(${JSON.stringify({ details, age: currentAge(d), answers })})`;
  return { href: `javascript:${encodeURIComponent(code)}`, missing: !d?.firstName || !d?.email };
}
