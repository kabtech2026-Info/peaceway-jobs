/**
 * Job Connect – Cloudflare Worker (Peaceway Limited)
 * One file: paste into Cloudflare → Workers → your worker → Edit code → Deploy.
 *
 * Bindings (Worker → Settings → Bindings):
 *   DB     → D1 database (e.g. "peaceway-jobs-db")   – tables are created automatically
 *   VOICE  → R2 bucket "peaceway-jobs"                – private voice notes
 * Variables & Secrets (Worker → Settings → Variables and Secrets):
 *   SESSION_SECRET   (secret)  long random text used to sign admin logins       – REQUIRED
 *   ADMIN_SETUP_KEY  (secret)  one-time password for the very first admin login – REQUIRED
 *   COMPANY          (text)    Peaceway Limited
 *   SITE_URL         (text)    https://kabtech2026-info.github.io/peaceway-jobs
 *   CONTACT          (text)    024 000 0000
 *   ARKESEL_API_KEY  (secret)  optional – automatic SMS
 *   SMS_SENDER       (text)    optional – registered sender ID, max 11 characters
 */

const SKILLS = ["Driving","Delivery / Rider","Truck / Tipper driver","Tricycle (Aboboyaa / Pragya) rider","Driver's mate / Loader","Car washer","Sales / Marketing","Shop attendant","Market / Roadside seller","Hawker / Street vendor","Mobile money vendor","Cashier","Store / Warehouse keeper","Cooking / Catering","Baking helper","Kenkey making & packaging (Dokono)","Food vendor helper (Waakye, Banku…)","Waiter / Chop bar attendant","Fufu pounding helper","Gari / Palm oil processing","Farming","Weeding labourer","Cocoa farm hand","Harvesting / Plucking helper","Chemical spraying","Poultry / Livestock attendant","Fish farming / Fishmonger","Building / Masonry","Carpentry","Electrical","Plumbing","Welding","Mechanic","Painting","Tiling","Steel bender / Iron work","Aluminium & glass fitting","Vulcanizer","Fridge / AC technician","Phone & electronics repair","Labourer / Carrying","Nurse","Midwife","Pharmacy / Drug store attendant","Health assistant / Orderly","Caregiver (elderly / sick)","Lab assistant","Housekeeping / Nanny","Cleaning","Laundry / Washing","Hairdressing / Barbering","Beautician / Make-up","Sewing / Tailoring","Gardener / Compound cleaner","Security / Watchman","Computer / Office work","Teaching / Tutoring","Classroom helper / Teaching assistant","Receptionist / Secretary","Accounts / Bookkeeping","Data entry","Graphic design / Printing","Other"];
const DEFAULT_THEME = { brand: "#0f5c4a", accent: "#f2a516" };
const FOLLOW_UP = ["New", "Acknowledged", "Invited to apply", "Called", "No answer", "Shortlisted", "Placed", "Kept on file", "Not suitable"];
const EMP_FOLLOW_UP = ["New", "Acknowledged", "Called", "Sending workers", "Filled", "Cancelled"];
const DECISIONS = ["Pending", "Shortlist", "Interview", "Recruit", "Hold", "Reject"];
const HIGH_EDU = ["Diploma / HND", "Degree or higher"];
const AUDIO_EXT = { "audio/webm": "webm", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/wav": "wav" };
const PBKDF2_ITER = 10000;

/* ============================== Database setup ============================== */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE TABLE IF NOT EXISTS admins (email TEXT PRIMARY KEY, pass TEXT NOT NULL, created_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS login_fails (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, created_at TEXT, title TEXT NOT NULL, company TEXT, location TEXT NOT NULL, type TEXT,
     salary TEXT, description TEXT, responsibilities TEXT, requirements TEXT, benefits TEXT, questions TEXT, closing TEXT,
     interview_date TEXT, interview_venue TEXT, contact TEXT, app_form INTEGER DEFAULT 0, min_education TEXT,
     status TEXT DEFAULT 'Open', work_type TEXT, positions INTEGER)`,
  `CREATE TABLE IF NOT EXISTS seekers (ref TEXT PRIMARY KEY, created_at TEXT, job_interest TEXT, full_name TEXT, phone TEXT, whatsapp TEXT,
     gender TEXT, town TEXT, skills TEXT, other_skills TEXT, literacy TEXT, education TEXT, experience TEXT, availability TEXT,
     arrangement TEXT, note TEXT, filled_by TEXT, helper_name TEXT, helper_phone TEXT, relationship TEXT, status TEXT DEFAULT 'New',
     remarks TEXT, job_id TEXT, last_message TEXT, application_ref TEXT, voice_key TEXT)`,
  `CREATE TABLE IF NOT EXISTS employers (ref TEXT PRIMARY KEY, created_at TEXT, business TEXT, contact_person TEXT, phone TEXT, whatsapp TEXT,
     business_type TEXT, location TEXT, workers TEXT, num_workers INTEGER, job_type TEXT, when_needed TEXT, pay TEXT, details TEXT,
     status TEXT DEFAULT 'New', remarks TEXT, last_message TEXT, voice_key TEXT)`,
  `CREATE TABLE IF NOT EXISTS applications (ref TEXT PRIMARY KEY, created_at TEXT, seeker_ref TEXT, job_id TEXT, job_title TEXT, full_name TEXT,
     phone TEXT, email TEXT, town TEXT, top_qualification TEXT, field_of_study TEXT, years_experience REAL, last_role TEXT,
     expected_salary TEXT, availability TEXT, auto_score INTEGER, score_breakdown TEXT, interview_score TEXT,
     decision TEXT DEFAULT 'Pending', interview_date TEXT, notes TEXT, last_message TEXT, data TEXT)`,
  `CREATE TABLE IF NOT EXISTS templates (key TEXT PRIMARY KEY, sort INTEGER, name TEXT, for_who TEXT, message TEXT)`,
  `CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT, ref TEXT, name TEXT, channel TEXT,
     to_number TEXT, template TEXT, message TEXT, status TEXT)`,
  `CREATE INDEX IF NOT EXISTS messages_ref ON messages(ref)`
];

const TEMPLATES = [
  ["ACK_AUTO", 1, "Automatic acknowledgement (SMS)", "Seeker",
    "Hello {first_name}, {company} has received your interest in {job}{at_location}. Ref: {ref}. We will review and contact you.{apply_sentence} Details: {joblink}"],
  ["ACK_FULL", 2, "Acknowledgement with job details (WhatsApp)", "Seeker",
    "Hello {first_name} 👋\n\nThank you for your interest in the *{job}* position with *{company}*. Your reference number is *{ref}*.\n\n*Job highlights*\n📍 Location: {location}\n🕒 Type: {type}\n💰 Pay: {salary}\n📅 Closing date: {closing}\n\n*What you will do*\n{responsibilities}\n\n*Requirements*\n{requirements}\n\n*What happens next*\n1. We review all interests after the closing date.\n2. Shortlisted people are called for a short interview.\n3. Successful candidates receive an offer and start date.{apply_sentence}\n\nFull details: {joblink}\nQuestions? Call {contact}.\n– {company} Recruitment Team"],
  ["APPLY_INVITE", 3, "Invite to complete application form", "Seeker",
    "Hello {first_name}, thank you for your interest in *{job}* at *{company}*. To move to the next stage, please complete our application form (about 15 minutes). It also builds a CV you can download:\n{applylink}\n\nPlease complete it before {closing}. Ref: {ref}"],
  ["KEEP_ON_FILE", 4, "No suitable job yet – kept on file", "Seeker",
    "Hello {first_name}, thank you for registering with {company}. We don't have a suitable opening for your skills right now, but we have kept your details and will contact you when one comes up. Ref: {ref}"],
  ["NEW_JOB_ALERT", 5, "New job matching their skills", "Seeker",
    "Hello {first_name}, a new job that matches your skills is open at {company}: *{job}* in {location} ({salary}). Reply YES if you are interested, or see details: {joblink}"],
  ["APP_RECEIVED", 6, "Application received (automatic)", "Applicant",
    "Dear {first_name}, we have received your application for {job} at {company} (Ref {appref}). Our team will review it, and shortlisted candidates will be contacted for interview. Thank you."],
  ["SHORTLIST", 7, "Shortlisted – interview invitation", "Applicant",
    "Congratulations {first_name}! 🎉 You have been shortlisted for *{job}* at *{company}*.\n\n*Interview*\n📅 {interview_date}\n📍 {interview_venue}\n\nPlease bring your Ghana Card and your original certificates with copies.\nReply YES to confirm you will attend. Ref: {appref}"],
  ["NOT_SUCCESSFUL", 8, "Not successful this time", "Applicant",
    "Dear {first_name}, thank you for your interest in *{job}* at *{company}*. After careful review, we will not be moving forward with your application this time. We have kept your details for future openings that match your profile. We wish you all the best."],
  ["OFFER", 9, "Job offer", "Applicant",
    "Dear {first_name}, we are pleased to offer you the position of *{job}* at *{company}*, {location}. Please call {contact} or reply to this message to agree your start date and next steps. Congratulations! 🎉"],
  ["EMPLOYER_ACK", 10, "Employer request received (automatic)", "Employer",
    "Hello {first_name}, thank you for contacting {company}. We have received your request (Ref {ref}) for {workers}. We will contact you within 2 working days with suitable candidates."]
];

function sampleJobs(company, contact) {
  return [
    ["J001", "Kenkey packaging helpers", "Agogo", "Casual / by-day", "GH₵ 60 per day", "Help our kenkey production team wrap, pack and count kenkey for sale.",
      "Wrap kenkey in leaves\nPack and count for sale\nKeep the work area clean", "Clean and punctual\nCan stand for long hours", "", "", 0, "None", "Kenkey making & packaging (Dokono)", 4],
    ["J002", "Weeding labourers", "Agogo", "Casual / by-day", "GH₵ 70 per day", "Weeding work on a farm near Agogo for two weeks.",
      "Weed and clear the farm\nGather and remove weeds", "Strong and hardworking\nOwn cutlass is an advantage", "Transport to the farm", "", 0, "None", "Weeding labourer", 6],
    ["J003", "Pharmacy attendant", "Agogo", "Permanent (full-time)", "GH₵ 1,500 per month", "Serve customers at a chemical shop and keep stock records.",
      "Serve customers and record sales\nKeep shelves arranged and check expiry dates", "SHS certificate (WASSCE)\nExperience in a pharmacy or chemical shop is an advantage", "", "", 0, "SHS / WASSCE", "Pharmacy / Drug store attendant", 1],
    ["J004", "Accounts Officer", "Agogo", "Permanent (full-time)", "GH₵ 2,500 – 3,200 per month", "A careful Accounts Officer to keep the books, prepare payments and support monthly reporting.",
      "Record daily transactions and keep the cash book\nPrepare payment vouchers and bank reconciliations\nPrepare monthly financial reports",
      "Bachelor's degree in Accounting, Finance or related field\nAt least 2 years accounting experience\nGood knowledge of Excel and accounting software\nCompleted National Service",
      "Health insurance (NHIS top-up)\nTransport allowance",
      "Which accounting software have you used, and for what tasks?\nDescribe how you would reconcile a bank statement that does not match the cash book.", 1, "Bachelor's Degree", "Accounts / Bookkeeping", 1]
  ].map(r => ({ id: r[0], title: r[1], location: r[2], type: r[3], salary: r[4], description: r[5], responsibilities: r[6], requirements: r[7],
    benefits: r[8], questions: r[9], app_form: r[10], min_education: r[11], work_type: r[12], positions: r[13], company, contact }));
}

let schemaReady = false;
async function ensureSchema(env) {
  if (schemaReady) return;
  if (!env.DB) throw new Error("NO_DB");
  await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)));
  const seeded = await env.DB.prepare("SELECT value FROM settings WHERE key = 'seeded'").first();
  if (!seeded) {
    const st = TEMPLATES.map(t => env.DB.prepare("INSERT OR IGNORE INTO templates (key, sort, name, for_who, message) VALUES (?,?,?,?,?)").bind(...t));
    const now = new Date().toISOString();
    for (const j of sampleJobs(cfg(env).company, cfg(env).contact)) {
      st.push(env.DB.prepare(`INSERT OR IGNORE INTO jobs (id, created_at, title, company, location, type, salary, description, responsibilities,
        requirements, benefits, questions, contact, app_form, min_education, status, work_type, positions) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'Open',?,?)`)
        .bind(j.id, now, j.title, j.company, j.location, j.type, j.salary, j.description, j.responsibilities, j.requirements, j.benefits,
          j.questions, j.contact, j.app_form, j.min_education, j.work_type, j.positions));
    }
    st.push(env.DB.prepare("INSERT OR IGNORE INTO counters (name, n) VALUES ('job', 4)"));
    st.push(env.DB.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('seeded', ?)").bind(now));
    await env.DB.batch(st);
  }
  schemaReady = true;
}

/* ============================== Helpers ============================== */
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });
const cfg = env => ({
  company: env.COMPANY || "Peaceway Limited", site: String(env.SITE_URL || "").replace(/\/$/, ""), contact: env.CONTACT || "",
});
const digits = s => String(s || "").replace(/\D/g, "").replace(/^233/, "0");
const phoneOk = s => /^0\d{9}$/.test(digits(s));
const intl = s => { const d = digits(s); return d.length === 10 ? "233" + d.slice(1) : ""; };
const txt = (v, n = 600) => { const s = String(v == null ? "" : v).trim().slice(0, n); return s || null; };
const nowIso = () => new Date().toISOString();
const todayIso = () => new Date().toISOString().slice(0, 10);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmtDate = v => { if (!v) return ""; const d = new Date(v); return isNaN(d) ? String(v) : d.getUTCDate() + " " + MON[d.getUTCMonth()] + " " + d.getUTCFullYear(); };
const fmtDateTime = v => { const d = new Date(v); return isNaN(d) ? "" : fmtDate(v) + ", " + String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };
const bullets = s => String(s || "").split(/\n+/).filter(x => x.trim()).map(x => "• " + x.trim()).join("\n");
const fill = (t, v) => String(t || "").replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
const isVoiceName = s => String(s || "").startsWith("🎤");

const all = async (env, sql, ...b) => (await env.DB.prepare(sql).bind(...b).all()).results || [];
const one = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).first();
const run = (env, sql, ...b) => env.DB.prepare(sql).bind(...b).run();

async function nextRef(env, name, prefix, pad) {
  const r = await one(env, "INSERT INTO counters (name, n) VALUES (?, 1) ON CONFLICT(name) DO UPDATE SET n = n + 1 RETURNING n", name);
  return prefix + String(r.n).padStart(pad, "0");
}
async function insert(env, table, obj) {
  const k = Object.keys(obj);
  await run(env, `INSERT INTO ${table} (${k.join(",")}) VALUES (${k.map(() => "?").join(",")})`, ...k.map(x => obj[x] === undefined ? null : obj[x]));
}
async function update(env, table, keyCol, key, obj) {
  const k = Object.keys(obj); if (!k.length) return;
  await run(env, `UPDATE ${table} SET ${k.map(x => x + " = ?").join(", ")} WHERE ${keyCol} = ?`, ...k.map(x => obj[x] === undefined ? null : obj[x]), key);
}

function isOpen(j) { return j.status === "Open" && (!j.closing || j.closing >= todayIso()); }
function jobPublic(j, withInterview = false) {
  return {
    id: j.id, title: j.title, company: j.company, location: j.location, type: j.type || "", salary: j.salary || "",
    description: j.description || "", responsibilities: j.responsibilities || "", requirements: j.requirements || "",
    benefits: j.benefits || "", questions: j.questions || "", closing: fmtDate(j.closing),
    interviewDate: withInterview ? (j.interview_date || "") : "", interviewVenue: withInterview ? (j.interview_venue || "") : "",
    contact: j.contact || "", appForm: !!j.app_form, minEducation: j.min_education || "", status: j.status,
    workType: j.work_type || "", positions: j.positions || "", open: isOpen(j)
  };
}
const getJob = (env, id) => id ? one(env, "SELECT * FROM jobs WHERE id = ?", String(id)) : null;

function defaultAbout(env) {
  const c = cfg(env).company;
  return {
    title: "About " + c,
    text: c + " is a recruitment and staffing company based in Agogo, Ashanti Region. We connect job seekers – skilled and unskilled – with employers who need reliable workers: from casual labourers and kenkey packaging helpers to nurses, pharmacy attendants and office staff.\n\nRegistration is free for job seekers, and people who cannot read or write can register with a simple voice note.",
    services: "Recruitment of permanent and casual workers\nMatching job seekers to employers\nScreening and shortlisting candidates\nFree registration for job seekers – even by voice note",
    logo: "", hero: "", photo: ""
  };
}
async function getAbout(env) {
  const r = await one(env, "SELECT value FROM settings WHERE key = 'about'");
  try { return Object.assign(defaultAbout(env), r ? JSON.parse(r.value) : {}); } catch { return defaultAbout(env); }
}
const saveSetting = (env, key, val) => run(env, "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, JSON.stringify(val));
const IMG_EXT = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
const MEDIA_KEY = /^site\/(logo|hero|photo)-\d+\.(png|jpg|webp)$/;

async function getTheme(env) {
  const r = await one(env, "SELECT value FROM settings WHERE key = 'theme'");
  try { return Object.assign({}, DEFAULT_THEME, r ? JSON.parse(r.value) : {}); } catch { return { ...DEFAULT_THEME }; }
}

/* ------------------------------ Voice notes (R2) ------------------------------ */
function b64ToBytes(b64) { const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
function bytesToB64(buf) { const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
async function putVoice(env, audio, ref) {
  if (!audio || !audio.b64) return null;
  if (!env.VOICE) throw new Error("NO_R2");
  if (String(audio.b64).length > 12000000) throw new Error("Voice note too long");
  const mime = AUDIO_EXT[String(audio.mime || "").split(";")[0]] ? String(audio.mime).split(";")[0] : "audio/webm";
  const key = `voice/${ref}-${Date.now()}.${AUDIO_EXT[mime]}`;
  await env.VOICE.put(key, b64ToBytes(audio.b64), { httpMetadata: { contentType: mime } });
  return key;
}

/* ------------------------------ SMS (Arkesel) ------------------------------ */
async function sendSms(env, to, text) {
  if (!env.ARKESEL_API_KEY) return { ok: false, info: "SMS not set up" };
  const num = intl(to); if (!num) return { ok: false, info: "Invalid number" };
  try {
    const r = await fetch("https://sms.arkesel.com/api/v2/sms/send", {
      method: "POST", headers: { "api-key": env.ARKESEL_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ sender: env.SMS_SENDER || "PeacewayJob", message: String(text).replace(/\*/g, ""), recipients: [num] })
    });
    const body = await r.text(); const ok = r.ok && /success/i.test(body);
    return { ok, info: ok ? "Sent" : "Failed: " + body.slice(0, 120) };
  } catch (e) { return { ok: false, info: "Error: " + e.message }; }
}
const logMsg = (env, ref, name, channel, to, template, message, status) =>
  insert(env, "messages", { created_at: nowIso(), ref, name, channel, to_number: to, template, message, status });
async function tpl(env, key) { const r = await one(env, "SELECT message FROM templates WHERE key = ?", key); return r ? r.message : ""; }

function vars(env, name, job, extra = {}) {
  const c = cfg(env);
  return Object.assign({
    name, first_name: String(name || "").trim().split(/\s+/)[0] || "there", company: c.company, contact: c.contact,
    job: job ? job.title : "work opportunities", location: job ? job.location : "", at_location: job && job.location ? " in " + job.location : "",
    type: job ? job.type || "" : "", salary: job && job.salary ? job.salary : "To be discussed", closing: job && job.closing ? fmtDate(job.closing) : "soon",
    responsibilities: job ? bullets(job.responsibilities) : "", requirements: job ? bullets(job.requirements) : "",
    joblink: job ? `${c.site}/job.html?id=${encodeURIComponent(job.id)}` : c.site,
    interview_date: job && job.interview_date ? job.interview_date : "(date to be confirmed)",
    interview_venue: job && job.interview_venue ? job.interview_venue : "(venue to be confirmed)",
    applylink: "", apply_sentence: "", workers: "workers"
  }, extra);
}

async function autoSeeker(env, ref, rec, job, needApp) {
  const to = rec.phone || rec.helper_phone; if (!to || !env.ARKESEL_API_KEY) return;
  const applyUrl = needApp ? `${cfg(env).site}/apply.html?${job ? "job=" + encodeURIComponent(job.id) + "&" : ""}ref=${encodeURIComponent(ref)}` : "";
  const text = fill(await tpl(env, "ACK_AUTO"), vars(env, rec.full_name, job, { ref, appref: ref, applylink: applyUrl, apply_sentence: needApp ? " Please complete your application: " + applyUrl : "" }));
  const r = await sendSms(env, to, text);
  await logMsg(env, ref, rec.full_name, "SMS (auto)", to, "ACK_AUTO", text, r.info);
  if (r.ok) await update(env, "seekers", "ref", ref, { status: needApp ? "Invited to apply" : "Acknowledged", last_message: "ACK_AUTO " + fmtDate(nowIso()) });
}

/* ============================== Public actions ============================== */
async function saveSeeker(env, ctx, p) {
  const name = txt(p.fullName, 200), phone = txt(p.phone, 20), hphone = txt(p.helperPhone, 20), interest = txt(p.job, 200);
  if (!name || !txt(p.town) || (!phone && !hphone)) return { ok: false, error: "Required details are missing." };
  if ((phone && !phoneOk(phone)) || (hphone && !phoneOk(hphone))) return { ok: false, error: "Please check the phone number." };
  const job = await getJob(env, txt(p.jobId, 20));
  const helper = p.filledBy === "Helper";
  const needApp = !!(job && job.app_form) || HIGH_EDU.includes(p.education);

  const key = (ph, hp, nm, ji) => (digits(ph) || digits(hp) + "|" + String(nm || "").toLowerCase()) + "|" + (ji || "");
  const mine = key(phone, hphone, name, interest);
  const cands = await all(env, "SELECT ref, phone, helper_phone, full_name, job_interest FROM seekers WHERE phone = ? OR helper_phone = ?", digits(phone) || "-", digits(hphone) || "-");
  const hit = cands.find(r => key(r.phone, r.helper_phone, r.full_name, r.job_interest) === mine);
  if (hit) return { ok: true, ref: hit.ref, message: "These details were already received. We will be in touch.", job: job ? jobPublic(job) : null,
    applyUrl: needApp ? `apply.html?${job ? "job=" + job.id + "&" : ""}ref=${hit.ref}` : "" };

  const ref = await nextRef(env, "seeker", "JS-", 4);
  const rec = {
    ref, created_at: nowIso(), job_interest: interest, full_name: name, phone: digits(phone) || null, whatsapp: digits(p.whatsapp) || null,
    gender: txt(p.gender, 30), town: txt(p.town, 120), skills: txt(p.skills, 1500), other_skills: txt(p.otherSkills), literacy: txt(p.literacy, 30),
    education: txt(p.education, 60), experience: txt(p.experience, 60), availability: txt(p.availability, 60), arrangement: txt(p.arrangement, 60),
    note: txt(p.note), filled_by: helper ? "Helper" : "Self", helper_name: helper ? txt(p.helperName, 200) : null,
    helper_phone: helper ? digits(hphone) || null : null, relationship: helper ? txt(p.relationship, 60) : null,
    status: "New", job_id: job ? job.id : null, voice_key: await putVoice(env, p.audio, ref)
  };
  await insert(env, "seekers", rec);
  ctx.waitUntil(autoSeeker(env, ref, rec, job, needApp));
  return {
    ok: true, ref, job: job ? jobPublic(job) : null, applyUrl: needApp ? `apply.html?${job ? "job=" + job.id + "&" : ""}ref=${ref}` : "",
    message: helper ? `We have received ${name}'s details. We will call when a suitable job comes up.` : "We have received your details. We will call you when a suitable job comes up."
  };
}

async function saveEmployer(env, ctx, p) {
  if (!txt(p.business) || !txt(p.location) || !phoneOk(p.phone)) return { ok: false, error: "Required details are missing." };
  const ref = await nextRef(env, "employer", "EM-", 4);
  const rec = {
    ref, created_at: nowIso(), business: txt(p.business, 200), contact_person: txt(p.contactPerson, 200), phone: digits(p.phone),
    whatsapp: digits(p.whatsapp) || null, business_type: txt(p.businessType, 60), location: txt(p.location, 120), workers: txt(p.workers, 1500),
    num_workers: parseInt(p.numWorkers) || null, job_type: txt(p.jobType, 60), when_needed: txt(p.whenNeeded, 60), pay: txt(p.pay, 120),
    details: txt(p.details, 1500), status: "New", voice_key: await putVoice(env, p.audio, ref)
  };
  await insert(env, "employers", rec);
  ctx.waitUntil((async () => {
    if (!env.ARKESEL_API_KEY) return;
    const text = fill(await tpl(env, "EMPLOYER_ACK"), vars(env, rec.contact_person || rec.business, null, { ref, workers: `${rec.num_workers || ""} × ${rec.workers || "workers"}` }));
    const r = await sendSms(env, rec.phone, text);
    await logMsg(env, ref, rec.business, "SMS (auto)", rec.phone, "EMPLOYER_ACK", text, r.info);
    if (r.ok) await update(env, "employers", "ref", ref, { status: "Acknowledged", last_message: "EMPLOYER_ACK " + fmtDate(nowIso()) });
  })());
  return { ok: true, ref, message: `Thank you, ${rec.contact_person || rec.business}. We have your request and will contact you with suitable workers.` };
}

async function saveVoiceReg(env, p) {
  if (!phoneOk(p.phone)) return { ok: false, error: "Phone number needed." };
  if (!p.audio || !p.audio.b64) return { ok: false, error: "Voice note missing." };
  const skills = (Array.isArray(p.skills) ? p.skills : []).map(String).filter(x => SKILLS.includes(x)).slice(0, 20).join(", ") || null;
  const helper = !!p.isHelper;
  if (p.who === "employer") {
    const ref = await nextRef(env, "employer", "EM-", 4);
    await insert(env, "employers", { ref, created_at: nowIso(), business: "🎤 Voice note – listen", contact_person: "(in voice note)", phone: digits(p.phone),
      workers: skills, details: "Sent as a voice note. Listen, then call back.", status: "New", voice_key: await putVoice(env, p.audio, ref) });
    return { ok: true, ref };
  }
  const job = await getJob(env, txt(p.jobId, 20));
  const ref = await nextRef(env, "seeker", "JS-", 4);
  await insert(env, "seekers", {
    ref, created_at: nowIso(), job_interest: job ? job.title + " – " + job.location : "General – voice note", full_name: "🎤 Voice note – listen",
    phone: helper ? null : digits(p.phone), town: "(in voice note)", skills, literacy: "Not stated (voice)", note: "Registered by voice note. Listen, then call back.",
    filled_by: helper ? "Helper" : "Voice", helper_name: helper ? "(in voice note)" : null, helper_phone: helper ? digits(p.phone) : null,
    status: "New", job_id: job ? job.id : null, voice_key: await putVoice(env, p.audio, ref)
  });
  return { ok: true, ref };
}

const EDU_RANK = { "None": 0, "No formal education": 0, "Primary": 1, "JHS / BECE": 2, "SHS / WASSCE": 3, "Technical / Vocational": 3, "Certificate": 3,
  "Diploma / HND": 4, "Bachelor's Degree": 5, "Professional qualification": 5, "Degree or higher": 5, "Master's Degree": 6, "Doctorate (PhD)": 7 };
function score(a, job) {
  const have = Math.max(0, ...(a.education || []).map(e => EDU_RANK[e.level] || 0));
  const need = job && job.min_education ? (EDU_RANK[job.min_education] || 0) : 0;
  const edu = have >= need ? 25 : have === need - 1 ? 12 : 0;
  const exp = Math.min(Math.round((Number(a.totalYears) || 0) * 4), 20);
  const reqs = a.requirements || [];
  const rs = reqs.length ? Math.round(25 * reqs.reduce((s, r) => s + (r.answer === "Yes" ? 1 : r.answer === "Partly" ? 0.5 : 0), 0) / reqs.length) : 15;
  const answers = [a.achievement, a.problem, a.motivation].concat((a.questions || []).map(q => q.answer));
  const qa = Math.round(15 * answers.filter(x => String(x || "").trim().length >= 120).length / Math.max(answers.length, 1));
  const av = { "Immediately": 10, "Within 2 weeks": 8, "Within a month": 6, "1 – 3 months": 3 }[a.availability] || 2;
  const rf = Math.min((a.referees || []).filter(r => r.name && r.phone).length, 2) * 2.5;
  return { total: Math.round(edu + exp + rs + qa + av + rf),
    breakdown: `Education ${edu}/25 · Experience ${exp}/20 · Requirements ${rs}/25 · Answers ${qa}/15 · Availability ${av}/10 · Referees ${rf}/5` };
}

async function saveApplication(env, ctx, a) {
  if (!txt(a.fullName) || !phoneOk(a.phone)) return { ok: false, error: "Required details are missing." };
  const data = JSON.stringify(a);
  if (data.length > 60000) return { ok: false, error: "Application too long." };
  const job = await getJob(env, txt(a.jobId, 20));
  const sc = score(a, job);
  const top = (a.education || []).slice().sort((x, y) => (EDU_RANK[y.level] || 0) - (EDU_RANK[x.level] || 0))[0] || {};
  const last = (a.work || [])[0] || {};
  const ref = await nextRef(env, "app", "AP-", 4);
  const rec = {
    ref, created_at: nowIso(), seeker_ref: txt(a.seekerRef, 20), job_id: job ? job.id : txt(a.jobId, 20), job_title: job ? job.title : txt(a.position, 200),
    full_name: txt(a.fullName, 200), phone: digits(a.phone), email: txt(a.email, 200), town: txt(a.town, 120), top_qualification: txt(top.level, 80),
    field_of_study: txt(top.course, 200), years_experience: Number(a.totalYears) || 0,
    last_role: last.title ? txt(last.title + " – " + (last.employer || ""), 300) : null, expected_salary: txt(a.salary, 60),
    availability: txt(a.availability, 60), auto_score: sc.total, score_breakdown: sc.breakdown, decision: "Pending", data
  };
  await insert(env, "applications", rec);
  if (rec.seeker_ref) await update(env, "seekers", "ref", rec.seeker_ref, { application_ref: ref });
  ctx.waitUntil((async () => {
    if (!env.ARKESEL_API_KEY) return;
    const v = vars(env, rec.full_name, job, { ref: rec.seeker_ref || ref, appref: ref }); if (!job) v.job = rec.job_title || "the position";
    const text = fill(await tpl(env, "APP_RECEIVED"), v);
    const r = await sendSms(env, rec.phone, text);
    await logMsg(env, ref, rec.full_name, "SMS (auto)", rec.phone, "APP_RECEIVED", text, r.info);
  })());
  return { ok: true, ref, score: sc.total };
}

/* ============================== Admin ============================== */
const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
function safeEqual(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

async function hashPw(pw, salt = crypto.getRandomValues(new Uint8Array(16)), iter = PBKDF2_ITER) {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, key, 256);
  return `pbkdf2$${iter}$${b64u(salt)}$${b64u(bits)}`;
}
async function checkPw(pw, stored) {
  const [alg, iter, salt] = String(stored).split("$");
  if (alg !== "pbkdf2") return false;
  return safeEqual(await hashPw(pw, fromB64u(salt), Number(iter)), stored);
}
async function hmacKey(env) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 16) throw new Error("NO_SECRET");
  return crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}
async function makeToken(env, email) {
  const body = b64u(enc.encode(JSON.stringify({ e: email, x: Date.now() + 12 * 3600 * 1000 })));
  const sig = b64u(await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(body)));
  return body + "." + sig;
}
async function readToken(env, token) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) return null;
  const want = b64u(await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(body)));
  if (!safeEqual(want, sig)) return null;
  let p; try { p = JSON.parse(new TextDecoder().decode(fromB64u(body))); } catch { return null; }
  if (!p.e || p.x < Date.now()) return null;
  const adm = await one(env, "SELECT email FROM admins WHERE email = ?", p.e);
  return adm ? p.e : null;
}

const MAP = {
  seekers: { ref: "Ref No", created_at: "Date", job_interest: "Job / Interest", full_name: "Full Name", phone: "Phone", whatsapp: "WhatsApp", gender: "Gender",
    town: "Town", skills: "Skills", other_skills: "Other Skills", literacy: "Can Read/Write", education: "Education", experience: "Experience",
    availability: "Can Start", note: "Note", filled_by: "Filled By", helper_name: "Helper Name", helper_phone: "Helper Phone", relationship: "Relationship",
    status: "Follow-up Status", remarks: "Your Remarks", job_id: "Job ID", last_message: "Last Message", application_ref: "Application Ref",
    voice_key: "Voice Note", arrangement: "Work Arrangement" },
  employers: { ref: "Ref No", created_at: "Date", business: "Business / Employer", contact_person: "Contact Person", phone: "Phone", whatsapp: "WhatsApp",
    business_type: "Business Type", location: "Location", workers: "Workers Needed", num_workers: "No. of Workers", job_type: "Job Type",
    when_needed: "When Needed", pay: "Pay Offered", details: "Details", status: "Follow-up Status", remarks: "Your Remarks", last_message: "Last Message", voice_key: "Voice Note" },
  applications: { ref: "App Ref", created_at: "Date", seeker_ref: "Seeker Ref", job_id: "Job ID", job_title: "Job Title", full_name: "Full Name", phone: "Phone",
    email: "Email", town: "Town", top_qualification: "Highest Qualification", field_of_study: "Field of Study", years_experience: "Years Experience",
    last_role: "Current / Last Role", expected_salary: "Expected Salary", availability: "Availability", auto_score: "Auto Score",
    score_breakdown: "Score Breakdown", interview_score: "Interview Score", decision: "Decision", interview_date: "Interview Date",
    notes: "Recruiter Notes", last_message: "Last Message", data: "Data" }
};
const EDITABLE = {
  seekers: ["Follow-up Status", "Your Remarks", "Full Name", "Town"],
  employers: ["Follow-up Status", "Your Remarks", "Business / Employer", "Contact Person", "Location"],
  applications: ["Interview Score", "Decision", "Interview Date", "Recruiter Notes"]
};
const toRow = (t, r) => { const o = {}; for (const [k, h] of Object.entries(MAP[t])) { let v = r[k]; if (k === "created_at") v = fmtDate(v); o[h] = v == null ? "" : v; } return o; };
const toCols = (t, f) => { const rev = Object.fromEntries(Object.entries(MAP[t]).map(([k, h]) => [h, k])); const o = {};
  for (const [h, v] of Object.entries(f || {})) if (EDITABLE[t].includes(h)) o[rev[h]] = String(v).slice(0, 1000); return o; };
const HEX = /^#[0-9a-fA-F]{6}$/;

async function admin(env, d) {
  if (d.action === "admin_login") {
    const email = String(d.email || "").trim().toLowerCase(), pw = String(d.password || "");
    if (!env.SESSION_SECRET || !env.ADMIN_SETUP_KEY) return { ok: false, error: "Server not set up: add SESSION_SECRET and ADMIN_SETUP_KEY in the Worker settings." };
    const since = Date.now() - 15 * 60000;
    const fails = await one(env, "SELECT COUNT(*) AS n FROM login_fails WHERE at > ?", since);
    if (fails.n >= 10) return { ok: false, error: "Too many wrong attempts. Wait 15 minutes." };
    const count = await one(env, "SELECT COUNT(*) AS n FROM admins");
    if (count.n === 0) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || pw !== env.ADMIN_SETUP_KEY) {
        await run(env, "INSERT INTO login_fails (at) VALUES (?)", Date.now());
        return { ok: false, error: "First login: use your email and the ADMIN_SETUP_KEY as the password." };
      }
      await insert(env, "admins", { email, pass: await hashPw(pw), created_at: nowIso() });
      return { ok: true, token: await makeToken(env, email), email, mustChange: true };
    }
    const adm = await one(env, "SELECT * FROM admins WHERE email = ?", email);
    if (!adm || !(await checkPw(pw, adm.pass))) {
      await run(env, "INSERT INTO login_fails (at) VALUES (?)", Date.now());
      return { ok: false, error: "Wrong email or password." };
    }
    await run(env, "DELETE FROM login_fails WHERE at < ?", since);
    return { ok: true, token: await makeToken(env, email), email, mustChange: pw === env.ADMIN_SETUP_KEY };
  }

  const me = await readToken(env, d.token);
  if (!me) return { ok: false, error: "SESSION" };
  const c = cfg(env);

  switch (d.action) {
    case "admin_data": {
      const [jobs, seekers, employers, apps, templates, msgs, admins] = await Promise.all([
        all(env, "SELECT * FROM jobs ORDER BY id"), all(env, "SELECT * FROM seekers ORDER BY created_at"),
        all(env, "SELECT * FROM employers ORDER BY created_at"), all(env, "SELECT * FROM applications ORDER BY created_at"),
        all(env, "SELECT * FROM templates ORDER BY sort"), all(env, "SELECT * FROM messages ORDER BY id DESC LIMIT 400"),
        all(env, "SELECT email, created_at FROM admins ORDER BY created_at")
      ]);
      return {
        ok: true, me, company: c.company, siteUrl: c.site, contact: c.contact, smsEnabled: !!env.ARKESEL_API_KEY, theme: await getTheme(env), about: await getAbout(env),
        admins: admins.map(a => ({ email: a.email, since: fmtDate(a.created_at) })),
        jobs: jobs.map(j => jobPublic(j, true)), seekers: seekers.map(r => toRow("seekers", r)), employers: employers.map(r => toRow("employers", r)),
        applications: apps.map(r => toRow("applications", r)),
        templates: templates.map(t => ({ Key: t.key, Name: t.name, For: t.for_who, Message: t.message })),
        messages: msgs.reverse().map(m => ({ Date: fmtDateTime(m.created_at), _ts: m.created_at, Ref: m.ref, Name: m.name, Channel: m.channel, To: m.to_number,
          Template: m.template, Message: m.message, Status: m.status })),
        options: { followUp: FOLLOW_UP, empFollowUp: EMP_FOLLOW_UP, decisions: DECISIONS }
      };
    }
    case "admin_update": {
      if (!MAP[d.sheet]) return { ok: false, error: "Bad sheet" };
      await update(env, d.sheet, "ref", String(d.ref), toCols(d.sheet, d.fields));
      return { ok: true };
    }
    case "admin_send": {
      const results = [];
      for (const it of (d.items || []).slice(0, 200)) {
        let r = { ok: true, info: { whatsapp: "Opened in WhatsApp", call: "Called", email: "Opened email app" }[it.channel] || "Logged" };
        if (it.channel === "sms") r = await sendSms(env, it.to, String(it.text || ""));
        await logMsg(env, it.ref, it.name, { whatsapp: "WhatsApp", sms: "SMS", email: "Email", call: "Phone call" }[it.channel] || it.channel,
          it.to, it.template || "Custom", String(it.text || ""), r.info);
        if (r.ok && MAP[it.sheet]) {
          const upd = { last_message: (it.template || "Custom") + " " + fmtDate(nowIso()) };
          if (it.status) upd[it.sheet === "applications" ? "decision" : "status"] = it.status;
          await update(env, it.sheet, "ref", String(it.ref), upd);
        }
        results.push({ ref: it.ref, ok: r.ok, info: r.info });
      }
      return { ok: true, results };
    }
    case "admin_job_save": {
      const j = d.job || {};
      if (!txt(j.title) || !txt(j.location)) return { ok: false, error: "Job title and location are required." };
      const row = {
        title: txt(j.title, 200), company: txt(j.company, 200) || c.company, location: txt(j.location, 120), type: txt(j.type, 60), salary: txt(j.salary, 120),
        description: txt(j.description, 3000), responsibilities: txt(j.responsibilities, 3000), requirements: txt(j.requirements, 3000),
        benefits: txt(j.benefits, 3000), questions: txt(j.questions, 3000), closing: /^\d{4}-\d{2}-\d{2}$/.test(j.closing || "") ? j.closing : null,
        interview_date: txt(j.interviewDate, 120), interview_venue: txt(j.interviewVenue, 200), contact: txt(j.contact, 60) || c.contact,
        app_form: j.appForm ? 1 : 0, min_education: txt(j.minEducation, 60), status: j.status === "Closed" ? "Closed" : "Open",
        work_type: txt(j.workType, 120), positions: parseInt(j.positions) || null
      };
      let id = txt(j.id, 20);
      if (id && await getJob(env, id)) await update(env, "jobs", "id", id, row);
      else { id = await nextRef(env, "job", "J", 3); await insert(env, "jobs", Object.assign({ id, created_at: nowIso() }, row)); }
      return { ok: true, job: jobPublic(await getJob(env, id), true) };
    }
    case "admin_audio": {
      if (!env.VOICE) return { ok: false, error: "R2 bucket not connected (binding VOICE)." };
      const key = String(d.url || "");
      if (!/^voice\/[A-Z]{2}-\d+-\d+\.[a-z0-9]+$/.test(key)) return { ok: false, error: "Not a voice note" };
      const obj = await env.VOICE.get(key);
      if (!obj) return { ok: false, error: "Voice note not found" };
      return { ok: true, mime: (obj.httpMetadata && obj.httpMetadata.contentType) || "audio/webm", b64: bytesToB64(await obj.arrayBuffer()) };
    }
    case "admin_settings_save": {
      const t = d.theme || {};
      if (!HEX.test(t.brand || "") || !HEX.test(t.accent || "")) return { ok: false, error: "Colours must look like #1a2b3c." };
      const theme = { brand: t.brand.toLowerCase(), accent: t.accent.toLowerCase() };
      await run(env, "INSERT INTO settings (key, value) VALUES ('theme', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", JSON.stringify(theme));
      return { ok: true, theme };
    }
    case "admin_about_save": {
      const a = await getAbout(env);
      a.title = String(d.title || "").trim().slice(0, 120) || defaultAbout(env).title;
      a.text = String(d.text || "").trim().slice(0, 4000);
      a.services = String(d.services || "").trim().slice(0, 2000);
      await saveSetting(env, "about", a);
      return { ok: true, about: a };
    }
    case "admin_media_upload": {
      if (!env.VOICE) return { ok: false, error: "R2 bucket not connected (binding VOICE)." };
      const slot = String(d.slot || ""), mime = String(d.mime || "");
      if (!["logo", "hero", "photo"].includes(slot)) return { ok: false, error: "Unknown picture slot." };
      if (!IMG_EXT[mime]) return { ok: false, error: "Please use a PNG, JPG or WEBP picture." };
      if (!d.b64 || String(d.b64).length > 4500000) return { ok: false, error: "Picture too large (max about 3 MB)." };
      const key = `site/${slot}-${Date.now()}.${IMG_EXT[mime]}`;
      await env.VOICE.put(key, b64ToBytes(d.b64), { httpMetadata: { contentType: mime } });
      const a = await getAbout(env);
      if (a[slot] && MEDIA_KEY.test(a[slot])) await env.VOICE.delete(a[slot]);
      a[slot] = key;
      await saveSetting(env, "about", a);
      return { ok: true, about: a };
    }
    case "admin_media_remove": {
      const slot = String(d.slot || "");
      if (!["logo", "hero", "photo"].includes(slot)) return { ok: false, error: "Unknown picture slot." };
      const a = await getAbout(env);
      if (a[slot] && MEDIA_KEY.test(a[slot]) && env.VOICE) await env.VOICE.delete(a[slot]);
      a[slot] = "";
      await saveSetting(env, "about", a);
      return { ok: true, about: a };
    }
    case "admin_delete": {
      const TABLE = { seekers: ["seekers", "ref"], employers: ["employers", "ref"], applications: ["applications", "ref"], jobs: ["jobs", "id"] }[d.sheet];
      if (!TABLE) return { ok: false, error: "Bad sheet" };
      const refs = (Array.isArray(d.refs) ? d.refs : [d.ref]).map(String).filter(Boolean).slice(0, 200);
      let deleted = 0;
      for (const ref of refs) {
        const row = await one(env, `SELECT * FROM ${TABLE[0]} WHERE ${TABLE[1]} = ?`, ref);
        if (!row) continue;
        if (row.voice_key && env.VOICE) await env.VOICE.delete(row.voice_key);
        await run(env, `DELETE FROM ${TABLE[0]} WHERE ${TABLE[1]} = ?`, ref);
        if (d.sheet !== "jobs") await run(env, "DELETE FROM messages WHERE ref = ?", ref);
        if (d.sheet === "applications") await run(env, "UPDATE seekers SET application_ref = NULL WHERE application_ref = ?", ref);
        deleted++;
      }
      return { ok: true, deleted };
    }
    case "admin_team_add": {
      const email = String(d.email || "").trim().toLowerCase(), pw = String(d.password || "");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: "Enter a valid email." };
      if (pw.length < 8) return { ok: false, error: "Password must be at least 8 characters." };
      if (await one(env, "SELECT email FROM admins WHERE email = ?", email)) return { ok: false, error: "This email is already an admin." };
      await insert(env, "admins", { email, pass: await hashPw(pw), created_at: nowIso() });
      return { ok: true };
    }
    case "admin_team_remove": {
      const email = String(d.email || "").toLowerCase();
      if (email === me) return { ok: false, error: "You cannot remove yourself." };
      await run(env, "DELETE FROM admins WHERE email = ?", email);
      return { ok: true };
    }
    case "admin_password": {
      const adm = await one(env, "SELECT * FROM admins WHERE email = ?", me);
      if (!(await checkPw(String(d.current || ""), adm.pass))) return { ok: false, error: "Current password is wrong." };
      const pw = String(d.password || "");
      if (pw.length < 8) return { ok: false, error: "New password must be at least 8 characters." };
      if (pw === env.ADMIN_SETUP_KEY) return { ok: false, error: "Choose a password different from the setup key." };
      await update(env, "admins", "email", me, { pass: await hashPw(pw) });
      return { ok: true };
    }
    case "admin_logout": return { ok: true };
  }
  return { ok: false, error: "Unknown action" };
}

/* ============================== Router ============================== */
export default {
  async fetch(req, env, ctx) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    try {
      await ensureSchema(env);
      const url = new URL(req.url);
      if (req.method === "GET") {
        const a = url.searchParams.get("action");
        if (a === "jobs") {
          const rows = await all(env, "SELECT * FROM jobs WHERE status = 'Open' AND (closing IS NULL OR closing >= ?) ORDER BY created_at DESC", todayIso());
          return json({ ok: true, jobs: rows.map(j => jobPublic(j)) });
        }
        if (a === "job") { const j = await getJob(env, url.searchParams.get("id")); return json(j ? { ok: true, job: jobPublic(j) } : { ok: false, error: "Job not found" }); }
        if (a === "settings") return json({ ok: true, theme: await getTheme(env), about: await getAbout(env) });
        if (a === "media") {
          const k = url.searchParams.get("k") || "";
          if (!MEDIA_KEY.test(k) || !env.VOICE) return new Response("Not found", { status: 404, headers: cors });
          const obj = await env.VOICE.get(k);
          if (!obj) return new Response("Not found", { status: 404, headers: cors });
          return new Response(obj.body, { headers: { ...cors, "Content-Type": (obj.httpMetadata && obj.httpMetadata.contentType) || "image/jpeg",
            "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
        }
        return json({ ok: true, message: "Job Connect API is running.", company: cfg(env).company });
      }
      if (req.method !== "POST") return json({ ok: false, error: "Method not allowed" }, 405);
      if (Number(req.headers.get("content-length") || 0) > 15e6) return json({ ok: false, error: "Too large" }, 413);
      const d = await req.json();
      if (String(d.action || "").startsWith("admin_")) return json(await admin(env, d));
      if (d.formType === "employer") return json(await saveEmployer(env, ctx, d));
      if (d.formType === "application") return json(await saveApplication(env, ctx, d));
      if (d.formType === "voice") return json(await saveVoiceReg(env, d));
      return json(await saveSeeker(env, ctx, d));
    } catch (e) {
      console.error(e);
      const known = { NO_DB: "Database not connected: add a D1 binding named DB.", NO_R2: "Voice storage not connected: add an R2 binding named VOICE.",
        NO_SECRET: "Add a SESSION_SECRET (at least 16 characters) in the Worker settings." };
      return json({ ok: false, error: known[e.message] || "Server busy, please try again." }, 500);
    }
  }
};
