/* Builds a clean CV (résumé) from the answers in the application form. Used by apply.html and admin.html. */
function renderCV(a){
  const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const has = s => String(s || "").trim().length > 0;
  const ym = v => { if(!v) return ""; const [y,m] = String(v).split("-"); const M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]; return m ? M[+m-1] + " " + y : y; };
  const bullets = t => { const l = String(t||"").split(/\n+/).map(x => x.replace(/^[-•*]\s*/,"").trim()).filter(Boolean); return l.length > 1 ? "<ul>" + l.map(x => `<li>${e(x)}</li>`).join("") + "</ul>" : (l[0] ? `<div>${e(l[0])}</div>` : ""); };

  const edu = (a.education || []).filter(x => has(x.level) || has(x.institution));
  const work = (a.work || []).filter(x => has(x.title) || has(x.employer));
  const certs = (a.certs || []).filter(x => has(x.name));
  const refs = (a.referees || []).filter(x => has(x.name));
  const skills = String(a.skills || "").split(/,|\n/).map(s => s.trim()).filter(Boolean);
  const role = work[0] ? work[0].title : (edu[0] ? edu[0].course || edu[0].level : "");

  let h = `<div class="cv">
    <h1>${e(a.fullName)}</h1>
    ${role ? `<div class="cv-role">${e(role)}</div>` : ""}
    <div class="cv-contact">
      ${has(a.phone) ? `<span>📞 ${e(a.phone)}</span>` : ""}
      ${has(a.email) ? `<span>✉️ ${e(a.email)}</span>` : ""}
      ${has(a.town) ? `<span>📍 ${e(a.town)}</span>` : ""}
      ${has(a.linkedin) ? `<span>🔗 ${e(a.linkedin)}</span>` : ""}
    </div>`;

  if(has(a.summary)) h += `<h2>Profile</h2><div>${e(a.summary)}</div>`;
  if(skills.length) h += `<h2>Key skills</h2><div class="cv-skills">${skills.map(s => `<span>${e(s)}</span>`).join("")}</div>`;

  if(work.length){
    h += `<h2>Work experience</h2>` + work.map(w => `<div class="item">
      <div class="item-head"><span>${e(w.title)}</span><span>${e(ym(w.from))}${w.from ? " – " : ""}${w.current ? "Present" : e(ym(w.to))}</span></div>
      <div class="item-sub">${e(w.employer)}${has(w.location) ? ", " + e(w.location) : ""}</div>
      ${bullets(w.duties)}</div>`).join("");
  }
  if(edu.length){
    h += `<h2>Education</h2>` + edu.map(x => `<div class="item">
      <div class="item-head"><span>${e(x.level)}${has(x.course) ? " – " + e(x.course) : ""}</span><span>${e(x.year)}</span></div>
      <div class="item-sub">${e(x.institution)}${has(x.grade) ? " · " + e(x.grade) : ""}</div></div>`).join("");
  }
  if(certs.length){
    h += `<h2>Certifications & licences</h2>` + certs.map(c => `<div class="item"><div class="item-head"><span>${e(c.name)}</span><span>${e(c.year)}</span></div>
      ${has(c.body) ? `<div class="item-sub">${e(c.body)}</div>` : ""}</div>`).join("");
  }
  if(has(a.achievement)) h += `<h2>Key achievement</h2><div>${e(a.achievement)}</div>`;

  const extra = [];
  if((a.computer||[]).length) extra.push(`<div><b>Computer skills:</b> ${e(a.computer.join(", "))}</div>`);
  if((a.languages||[]).length) extra.push(`<div><b>Languages:</b> ${e(a.languages.join(", "))}</div>`);
  if(has(a.nationalService) && a.nationalService !== "Not applicable") extra.push(`<div><b>National Service:</b> ${e(a.nationalService)}</div>`);
  if(extra.length) h += `<h2>Additional information</h2><div class="two">${extra.join("")}</div>`;

  if(refs.length){
    h += `<h2>Referees</h2><div class="two">` + refs.map(r => `<div class="item"><b>${e(r.name)}</b>
      <div class="item-sub">${e(r.position)}</div><div class="item-sub">${e(r.phone)}${has(r.relationship) ? " · " + e(r.relationship) : ""}</div></div>`).join("") + `</div>`;
  }
  return h + `</div>`;
}

/* Total years of work experience from the work history (overlaps are not double counted). */
function totalYears(work){
  const toN = v => { const [y,m] = String(v||"").split("-").map(Number); return y ? y*12 + (m||1) - 1 : null; };
  const now = new Date(), nowN = now.getFullYear()*12 + now.getMonth();
  const spans = (work||[]).map(w => [toN(w.from), w.current ? nowN : toN(w.to)]).filter(s => s[0] != null && s[1] != null && s[1] >= s[0]).sort((a,b) => a[0]-b[0]);
  let total = 0, cur = null;
  for(const [s,e] of spans){
    if(!cur || s > cur[1]){ if(cur) total += cur[1]-cur[0]+1; cur = [s,e]; }
    else cur[1] = Math.max(cur[1], e);
  }
  if(cur) total += cur[1]-cur[0]+1;
  return Math.round(total/12*10)/10;
}
