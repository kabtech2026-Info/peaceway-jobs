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
