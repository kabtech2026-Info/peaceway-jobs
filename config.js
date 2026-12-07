/* =====================================================================
   Job Connect – SETTINGS (edit this one file; every page uses it)
   ===================================================================== */
const CONFIG = {
  // Your Cloudflare Worker address (Workers → your worker → the *.workers.dev link). Empty = demo mode.
  API_URL: "https://peaceway-jobs-api.kabtech2026.workers.dev/",               // e.g. "https://peaceway-jobs-api.yourname.workers.dev"
  // Your GitHub Pages address, no slash at the end.
  SITE_URL: "https://kabtech2026-info.github.io/peaceway-jobs",
  COMPANY: "Peaceway Limited",
  SITE_NAME: "Peaceway Limited Jobs",
  // WhatsApp number in international format, no + or spaces, e.g. 233241234567. Empty = hide chat button.
  WHATSAPP_NUMBER: "",
  CONTACT: "Questions? Call or WhatsApp 024 000 0000",
  ADDRESS: "Peaceway Limited, P.O. Box 00, Agogo, Ashanti Region",
  // How long you keep applicant data (shown in the privacy notice).
  RETENTION: "2 years",
  // Longest voice note allowed, in seconds.
  MAX_VOICE_SECONDS: 180
};

/* ---------------------------------------------------------------------
   WORK LIST – every kind of work people can choose (seekers, employers,
   voice page, dashboard). Add, remove or rename items here.
   If you change a name, also update the same list at the top of Code.gs.
   --------------------------------------------------------------------- */
const WORK_CATEGORIES = [
  {cat:"Transport & delivery", icon:"🚚", items:[
    ["Driving","🚗"],["Delivery / Rider","🛵"],["Truck / Tipper driver","🚚"],["Tricycle (Aboboyaa / Pragya) rider","🛺"],
    ["Driver's mate / Loader","📦"],["Car washer","🧽"]]},
  {cat:"Sales & trading", icon:"🛒", items:[
    ["Sales / Marketing","🛒"],["Shop attendant","🏪"],["Market / Roadside seller","🧺"],["Hawker / Street vendor","🚶🏾"],
    ["Mobile money vendor","📱"],["Cashier","💵"],["Store / Warehouse keeper","🗃️"]]},
  {cat:"Food & catering", icon:"🍲", items:[
    ["Cooking / Catering","🍲"],["Baking helper","🍞"],["Kenkey making & packaging (Dokono)","🌽"],["Food vendor helper (Waakye, Banku…)","🍛"],
    ["Waiter / Chop bar attendant","🍽️"],["Fufu pounding helper","🥣"],["Gari / Palm oil processing","🛢️"]]},
  {cat:"Farming & animals", icon:"🌾", items:[
    ["Farming","🌾"],["Weeding labourer","🌿"],["Cocoa farm hand","🍫"],["Harvesting / Plucking helper","🍊"],
    ["Chemical spraying","🧴"],["Poultry / Livestock attendant","🐔"],["Fish farming / Fishmonger","🐟"]]},
  {cat:"Building & trades", icon:"🧱", items:[
    ["Building / Masonry","🧱"],["Carpentry","🔨"],["Electrical","⚡"],["Plumbing","🚰"],["Welding","🔥"],["Mechanic","🔧"],
    ["Painting","🎨"],["Tiling","🔲"],["Steel bender / Iron work","🏗️"],["Aluminium & glass fitting","🔳"],["Vulcanizer","⚙️"],
    ["Fridge / AC technician","❄️"],["Phone & electronics repair","📲"],["Labourer / Carrying","💪"]]},
  {cat:"Health & care", icon:"🏥", items:[
    ["Nurse","👩🏾‍⚕️"],["Midwife","🤱🏾"],["Pharmacy / Drug store attendant","💊"],["Health assistant / Orderly","🩺"],
    ["Caregiver (elderly / sick)","🤲🏾"],["Lab assistant","🧪"]]},
  {cat:"Home & personal services", icon:"🏠", items:[
    ["Housekeeping / Nanny","🏠"],["Cleaning","🧹"],["Laundry / Washing","👕"],["Hairdressing / Barbering","💇"],
    ["Beautician / Make-up","💄"],["Sewing / Tailoring","🧵"],["Gardener / Compound cleaner","🌳"],["Security / Watchman","🛡️"]]},
  {cat:"Office, school & tech", icon:"💻", items:[
    ["Computer / Office work","💻"],["Teaching / Tutoring","📚"],["Classroom helper / Teaching assistant","✏️"],["Receptionist / Secretary","🗂️"],
    ["Accounts / Bookkeeping","🧾"],["Data entry","⌨️"],["Graphic design / Printing","🖨️"]]},
  {cat:"Other", icon:"➕", items:[["Other","➕"]]}
];
const SKILLS = WORK_CATEGORIES.flatMap(c => c.items.map(i => i[0]));
const SKILL_ICONS = Object.fromEntries(WORK_CATEGORIES.flatMap(c => c.items));
const JOB_TYPES = ["Permanent (full-time)","Part-time","Casual / by-day","Contract / temporary","Seasonal"];
const ARRANGEMENTS = ["Permanent","Casual (by day)","Either"];

// Used only in demo mode (no API_URL). Real jobs come from the database.
const DEMO_JOBS = [
  {id:"J001", title:"Accounts Officer", company:"Peaceway Limited", location:"Agogo", type:"Permanent (full-time)", workType:"Accounts / Bookkeeping", positions:1,
   salary:"GH₵ 2,500 – 3,200 per month", closing:"31 Dec 2026", appForm:true, minEducation:"Bachelor's Degree",
   description:"We are looking for a careful Accounts Officer to keep our books, prepare payments and support monthly reporting.",
   responsibilities:"Record daily transactions and keep the cash book\nPrepare payment vouchers and bank reconciliations\nPrepare monthly financial reports\nSupport stock taking and audits",
   requirements:"Bachelor's degree in Accounting, Finance or related field\nAt least 2 years accounting experience\nGood knowledge of Excel and accounting software\nCompleted National Service",
   benefits:"Health insurance (NHIS top-up)\nTransport allowance\nTraining and career growth",
   questions:"Which accounting software have you used, and for what tasks?\nDescribe how you would reconcile a bank statement that does not match the cash book.",
   contact:"024 000 0000", open:true},
  {id:"J002", title:"Sales Representative", company:"Peaceway Limited", location:"Konongo", type:"Permanent (full-time)", workType:"Sales / Marketing", positions:3,
   salary:"GH₵ 1,200 per month + commission", closing:"", appForm:false, minEducation:"SHS / WASSCE",
   description:"Sell our products to shops and customers in Konongo and surrounding towns.",
   responsibilities:"Visit shops and take orders\nIntroduce new products to customers\nKeep a daily sales record",
   requirements:"SHS certificate (WASSCE)\nFriendly and confident speaker\nCan speak Twi and English",
   benefits:"Monthly commission on sales\nPhone credit allowance", questions:"", contact:"024 000 0000", open:true},
  {id:"J003", title:"Delivery Rider", company:"Peaceway Limited", location:"Agogo", type:"Permanent (full-time)", workType:"Delivery / Rider", positions:2,
   salary:"GH₵ 1,000 per month", closing:"", appForm:false, minEducation:"JHS / BECE",
   description:"Deliver customer orders safely within the municipality.",
   responsibilities:"Pick up and deliver orders on time\nCollect payments and give receipts\nKeep the motorbike in good condition",
   requirements:"Valid motorbike licence (Category A)\nKnows Agogo and nearby towns well\nHonest and punctual",
   benefits:"Fuel provided\nRiding gear provided", questions:"", contact:"024 000 0000", open:true},
  {id:"J004", title:"ICT / Data Officer", company:"Peaceway Limited", location:"Agogo", type:"Contract / temporary", workType:"Computer / Office work", positions:1,
   salary:"GH₵ 2,800 per month", closing:"15 Jan 2027", appForm:true, minEducation:"Diploma / HND",
   description:"Manage our computers, network and business data, and train staff on simple digital tools.",
   responsibilities:"Maintain computers, printers and internet connection\nManage databases and produce data reports\nTrain staff on Excel and Google Workspace",
   requirements:"Diploma or HND in ICT, Computer Science or related field\nGood Excel / Google Sheets skills\nExperience with basic networking",
   benefits:"Laptop provided\nData allowance", questions:"Tell us about a system or report you built that saved people time.",
   contact:"024 000 0000", open:true}
];

/* ---- small shared helpers ---- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const lines = s => String(s || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
const siteBase = () => (CONFIG.SITE_URL && !CONFIG.SITE_URL.includes("YOUR-ACCOUNT"))
  ? CONFIG.SITE_URL.replace(/\/$/, "")
  : location.href.split(/[?#]/)[0].replace(/\/[^/]*$/, "");

async function apiGet(params){
  if(!CONFIG.API_URL) return demoGet(params);
  const r = await fetch(CONFIG.API_URL + "?" + new URLSearchParams(params));
  return r.json();
}
async function apiPost(body){
  if(!CONFIG.API_URL) return demoPost(body);
  const r = await fetch(CONFIG.API_URL, {method:"POST", headers:{"Content-Type":"text/plain"}, body: JSON.stringify(body)});
  return r.json();
}

/* Contact details: the ones saved in Dashboard → Settings, falling back to the values above. */
function siteContact(){
  let c = null; try{ c = JSON.parse(localStorage.getItem("jc_contact") || "null"); }catch(e){}
  c = c || {};
  return { phone: c.phone || "", whatsapp: c.whatsapp || CONFIG.WHATSAPP_NUMBER || "", email: c.email || "", portal: c.portal || CONFIG.SITE_URL,
    address: c.address || CONFIG.ADDRESS, text: [c.phone && "call " + c.phone, c.whatsapp && "WhatsApp " + c.whatsapp, c.email && "email " + c.email].filter(Boolean).join(", ") || CONFIG.CONTACT };
}

/* Load the colours saved by the admin and remember them for next time. */
(function refreshTheme(){
  const theme = window.DEMO_THEME_OVERRIDE || null;
  const save = t => { try{ localStorage.setItem("jc_theme", JSON.stringify(t)); }catch(e){} if(window.JC_THEME) JC_THEME.apply(t); };
  const saveSite = a => { try{ localStorage.setItem("jc_site", JSON.stringify(a)); }catch(e){} const go = () => window.JC_SITE && JC_SITE.apply(a);
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go(); };
  if(!CONFIG.API_URL){ try{ const t = JSON.parse(localStorage.getItem("jc_demo_theme") || "null"); if(t) save(t);
    const a = JSON.parse(localStorage.getItem("jc_demo_site") || "null"); if(a) saveSite(a); }catch(e){} return; }
  const saveExtra = (k, v, fn) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} const go = () => window.JC_SITE && JC_SITE[fn] && JC_SITE[fn](v);
    document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go(); };
  fetch(CONFIG.API_URL + "?action=settings").then(r => r.json()).then(r => { if(r && r.ok){ if(r.theme) save(r.theme); if(r.about) saveSite(r.about);
    if(r.contact) saveExtra("jc_contact", r.contact, "applyContact"); saveExtra("jc_notice", r.notice || null, "applyNotice"); } }).catch(() => {});
})();
function demoGet(p){
  if(p.action === "jobs") return {ok:true, jobs: DEMO_JOBS};
  if(p.action === "job"){ const j = DEMO_JOBS.find(x => x.id === p.id); return j ? {ok:true, job:j} : {ok:false, error:"Job not found"}; }
  return {ok:false};
}
async function demoPost(b){
  await new Promise(r => setTimeout(r, 400));
  if(b.formType === "application") return {ok:true, ref:"AP-DEMO", message:"Demo mode: nothing was saved."};
  if(b.formType === "employer") return {ok:true, ref:"EM-DEMO", message:"Demo mode: nothing was saved."};
  if(b.formType === "voice") return {ok:true, ref: b.who === "employer" ? "EM-DEMO" : "JS-DEMO", message:"Demo mode: nothing was saved."};
  const job = DEMO_JOBS.find(j => j.id === b.jobId) || null;
  const high = ["Diploma / HND","Degree or higher"].includes(b.education);
  const need = (job && job.appForm) || high;
  return {ok:true, ref:"JS-DEMO", job, message:"Demo mode: nothing was saved. Add your Worker address (API_URL) in config.js to go live.",
    applyUrl: need ? "apply.html?" + (job ? "job=" + job.id + "&" : "") + "ref=JS-DEMO" : ""};
}
