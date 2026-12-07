/* Site colours chosen by the admin (Dashboard → Settings → Colours).
   Loaded in <head> on every page so the saved colours show without a flash. */
(function(){
  const hex = h => /^#[0-9a-f]{6}$/i.test(h || "");
  const rgb = h => [1,3,5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = a => "#" + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => toHex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
  const lum = h => { const c = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126*c[0] + .7152*c[1] + .0722*c[2]; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const ink = bg => contrast(bg, "#ffffff") >= contrast(bg, "#1d2a26") ? "#ffffff" : "#1d2a26";

  function applyTheme(t){
    if(!t || !hex(t.brand) || !hex(t.accent)) return;
    const s = document.documentElement.style;
    s.setProperty("--brand", t.brand);
    s.setProperty("--brand-dark", mix(t.brand, "#000000", .22));
    s.setProperty("--brand-soft", mix(t.brand, "#ffffff", .88));
    s.setProperty("--brand-ink", ink(t.brand));
    s.setProperty("--accent", t.accent);
    s.setProperty("--accent-ink", ink(t.accent) === "#ffffff" ? "#ffffff" : mix(t.accent, "#000000", .75));
    let m = document.querySelector('meta[name="theme-color"]');
    if(!m){ m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); }
    m.content = t.brand;
  }
  window.JC_THEME = { apply: applyTheme, contrast, ink, mix };
  try{ applyTheme(JSON.parse(localStorage.getItem("jc_theme") || "null")); }catch(e){}
})();

/* Company logo, pictures and "About us" text chosen by the admin (Dashboard → Settings → About the company). */
(function(){
  const media = k => !k ? "" : /^data:/.test(k) ? k : ((typeof CONFIG !== "undefined" && CONFIG.API_URL) ? CONFIG.API_URL + "?action=media&k=" + encodeURIComponent(k) : "");
  const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function applySite(a){
    if(!a) return;
    const logo = media(a.logo);
    document.querySelectorAll("img[data-logo]").forEach(img => { if(logo){ img.src = logo; img.hidden = false; } else img.hidden = true; });
    const hero = media(a.hero);
    document.querySelectorAll("img[data-hero]").forEach(img => { if(hero){ img.src = hero; img.classList.add("is-photo"); } });
    const photo = media(a.photo);
    document.querySelectorAll("img[data-about-photo]").forEach(img => { if(photo){ img.src = photo; img.classList.add("is-photo"); } });
    const t = document.getElementById("aboutTitle"); if(t && a.title) t.textContent = a.title;
    const x = document.getElementById("aboutText");
    if(x && a.text != null) x.innerHTML = String(a.text).split(/\n\s*\n/).filter(p => p.trim()).map(p => `<p>${e(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
    const sv = document.getElementById("aboutServices");
    if(sv && a.services != null){ const l = String(a.services).split(/\n+/).map(s => s.trim()).filter(Boolean); sv.innerHTML = l.map(s => `<li>${e(s)}</li>`).join(""); sv.hidden = !l.length; }
  }
  window.JC_SITE = { apply: applySite, media };
  const go = () => { try{ applySite(JSON.parse(localStorage.getItem("jc_site") || "null")); }catch(e){} };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go();
})();

/* Contact details and notice card (Dashboard → Settings). */
(function(){
  const e = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const waNum = n => { const d = String(n || "").replace(/\D/g, ""); return d.length === 10 && d[0] === "0" ? "233" + d.slice(1) : d; };
  const COL = {brand:["var(--brand,#0f5c4a)","var(--brand-ink,#fff)"], info:["#1d4ed8","#fff"], important:["#b91c1c","#fff"], success:["#15803d","#fff"]};
  const safeLink = u => /^(https?:\/\/|\/|#|[a-z0-9_-]+\.html)/i.test(String(u || "")) ? u : "";
  function noticeHTML(n, closable, slim){
    const [bg, fg] = COL[n.style] || COL.brand, link = safeLink(n.linkUrl);
    return `<div class="jc-notice" role="status" style="background:${bg};color:${fg};border-radius:${slim ? 0 : 14}px;padding:${slim ? "10px 16px" : "16px 18px"};display:flex;gap:12px;align-items:center;flex-wrap:wrap;font-family:system-ui,Arial,sans-serif;box-shadow:${slim ? "none" : "0 6px 18px rgba(0,0,0,.12)"}">
      <span style="font-size:${slim ? 20 : 30}px">📢</span>
      <div style="flex:1;min-width:200px">${n.title ? `<div style="font-weight:800;font-size:${slim ? 15 : 18}px">${e(n.title)}</div>` : ""}${n.message ? `<div style="font-size:${slim ? 14 : 15}px;opacity:.95;white-space:pre-line">${e(n.message)}</div>` : ""}</div>
      ${n.linkText && link ? `<a href="${e(link)}" style="background:#fff;color:#1d2a26;text-decoration:none;font-weight:700;border-radius:10px;padding:9px 14px;font-size:14px">${e(n.linkText)} →</a>` : ""}
      ${closable ? `<button type="button" aria-label="Close" style="background:none;border:0;color:inherit;font-size:24px;cursor:pointer;line-height:1;opacity:.8" onclick="JC_SITE.dismissNotice(this)">&times;</button>` : ""}</div>`;
  }
  const nkey = n => "jc_notice_closed_" + String((n.title || "") + (n.message || "")).length + "_" + String(n.title || "").slice(0, 20);
  function applyNotice(n){
    if(!document.body || document.body.hasAttribute("data-no-notice")) return;
    document.querySelectorAll(".jc-notice-wrap").forEach(x => x.remove());
    if(!n || !(n.title || n.message)) return;
    try{ if(sessionStorage.getItem(nkey(n))) return; }catch(err){}
    const slot = document.getElementById("noticeSlot");
    const w = document.createElement("div"); w.className = "jc-notice-wrap"; w.dataset.key = nkey(n);
    if(slot){ w.style.margin = "18px 0 0"; w.innerHTML = noticeHTML(n, true, false); slot.appendChild(w); }
    else { w.innerHTML = noticeHTML(n, true, true); document.body.insertBefore(w, document.body.firstChild); }
  }
  function dismissNotice(btn){ const w = btn.closest(".jc-notice-wrap"); try{ sessionStorage.setItem(w.dataset.key, "1"); }catch(err){} w.remove(); }
  function applyContact(c){
    if(!c) return;
    window.JC_CONTACT = c;
    const parts = [];
    if(c.phone) parts.push(`📞 <a href="tel:${e(c.phone.replace(/\s/g, ""))}">${e(c.phone)}</a>`);
    if(c.whatsapp) parts.push(`💬 <a href="https://wa.me/${waNum(c.whatsapp)}" target="_blank" rel="noopener">WhatsApp ${e(c.whatsapp)}</a>`);
    if(c.email) parts.push(`✉️ <a href="mailto:${e(c.email)}">${e(c.email)}</a>`);
    const line = document.getElementById("contactLine"); if(line && parts.length) line.innerHTML = parts.join(" &nbsp;·&nbsp; ");
    const ab = document.getElementById("aboutContact");
    if(ab){
      const l = parts.slice();
      if(c.address) l.push("📍 " + e(c.address));
      if(c.hours) l.push("🕒 " + e(c.hours));
      if(c.portal) l.push(`🌐 <a href="${e(safeLink(c.portal) || "#")}" target="_blank" rel="noopener">${e(c.portal.replace(/^https?:\/\//, ""))}</a>`);
      if(l.length) ab.innerHTML = l.join("<br>");
    }
    const fab = document.getElementById("fab");
    if(fab && c.whatsapp){ fab.href = "https://wa.me/" + waNum(c.whatsapp) + "?text=" + encodeURIComponent("Hello, I'm contacting you about jobs."); fab.style.display = "inline-flex"; }
    document.querySelectorAll(".js-contact").forEach(x => x.textContent = [c.phone && "call " + c.phone, c.whatsapp && "WhatsApp " + c.whatsapp, c.email && "email " + c.email].filter(Boolean).join(", ") || x.textContent);
    document.dispatchEvent(new CustomEvent("jc-contact", {detail: c}));
  }
  Object.assign(window.JC_SITE, { noticeHTML, applyNotice, dismissNotice, applyContact, waNum });
  const go = () => { try{ applyContact(JSON.parse(localStorage.getItem("jc_contact") || "null")); applyNotice(JSON.parse(localStorage.getItem("jc_notice") || "null")); }catch(err){} };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", go) : go();
})();
