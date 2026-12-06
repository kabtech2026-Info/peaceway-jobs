/* Work picker: the work list grouped by category, with pictures and a search box.
   buildWorkPicker(element, "skills", {style: "chips" | "tiles", search: true})
   Checkboxes get name="skills" (or the name you pass), so FormData.getAll(name) works. */
(function(){
  const css = `
  .wp-search{width:100%;padding:10px 12px;border:1px solid #dde5e2;border-radius:8px;font:inherit;font-size:15px;margin:4px 0 8px}
  .wp-cat{border:1px solid #dde5e2;border-radius:12px;margin-bottom:8px;background:#fff;overflow:hidden}
  .wp-cat summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:10px;padding:10px 12px;font-weight:700;font-size:15px;user-select:none}
  .wp-cat summary::-webkit-details-marker{display:none}
  .wp-cat summary::after{content:"▾";margin-left:auto;color:#5f6f6a;transition:transform .15s}
  .wp-cat[open] summary::after{transform:rotate(180deg)}
  .wp-cat summary .ic{font-size:22px}
  .wp-n{background:var(--brand,#0f5c4a);color:#fff;border-radius:10px;font-size:12px;padding:1px 8px;display:none}
  .wp-n.on{display:inline-block}
  .wp-items{display:flex;flex-wrap:wrap;gap:7px;padding:0 12px 12px}
  .wp-items label{margin:0;font-weight:500;font-size:14px;border:1px solid #dde5e2;border-radius:20px;padding:7px 12px;cursor:pointer;background:#fff;user-select:none;display:inline-flex;gap:6px;align-items:center}
  .wp-items input{position:absolute;opacity:0;pointer-events:none}
  .wp-items label:has(input:checked){background:var(--brand,#0f5c4a);border-color:var(--brand,#0f5c4a);color:var(--brand-ink,#fff)}
  .wp-items label.hide{display:none}
  /* big picture tiles (voice page) */
  .wp.wp-tiles .wp-cat{border-width:2px;border-radius:16px}
  .wp.wp-tiles .wp-cat summary{padding:12px 14px;font-size:17px}
  .wp.wp-tiles .wp-cat summary .ic{font-size:36px}
  .wp.wp-tiles .wp-items{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:8px}
  .wp.wp-tiles .wp-items label{flex-direction:column;border:2px solid #dde5e2;border-radius:12px;padding:8px 4px;text-align:center;font-size:12.5px;font-weight:600;line-height:1.2;gap:3px}
  .wp.wp-tiles .wp-items label .ic{font-size:32px}
  .wp.wp-tiles .wp-items label:has(input:checked){background:var(--brand-soft,#e6f3ee);color:inherit;border-color:var(--brand,#0f5c4a)}
  .wp-picked{font-size:13px;color:#5f6f6a;margin-bottom:6px;min-height:1em}`;
  if(!document.getElementById("wp-css")){ const s = document.createElement("style"); s.id = "wp-css"; s.textContent = css; document.head.appendChild(s); }

  const e = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  window.buildWorkPicker = function(el, name, opts = {}){
    const tiles = opts.style === "tiles";
    el.className = "wp" + (tiles ? " wp-tiles" : "");
    el.innerHTML = (opts.search !== false && !tiles ? `<input type="search" class="wp-search" placeholder="🔍 Type to find work, e.g. nurse, kenkey, weeding…">` : "") +
      `<div class="wp-picked"></div>` +
      WORK_CATEGORIES.map(c => `<details class="wp-cat"><summary><span class="ic">${c.icon}</span><span>${e(c.cat)}</span><span class="wp-n"></span></summary>
        <div class="wp-items">${c.items.map(([n, ic]) => `<label data-s="${e(n.toLowerCase())}"><input type="checkbox" name="${e(name)}" value="${e(n)}"><span class="ic">${ic}</span>${tiles ? "" : " "}<span>${e(n)}</span></label>`).join("")}</div></details>`).join("");
    const update = () => {
      el.querySelectorAll(".wp-cat").forEach(d => { const n = d.querySelectorAll("input:checked").length; const b = d.querySelector(".wp-n"); b.textContent = n; b.classList.toggle("on", n > 0); });
      const picked = [...el.querySelectorAll("input:checked")].map(i => (SKILL_ICONS[i.value] || "") + " " + i.value);
      el.querySelector(".wp-picked").textContent = picked.length ? "Chosen: " + picked.join(", ") : "";
    };
    el.addEventListener("change", update);
    const q = el.querySelector(".wp-search");
    if(q) q.addEventListener("input", () => {
      const t = q.value.trim().toLowerCase();
      el.querySelectorAll(".wp-cat").forEach(d => {
        let any = false;
        d.querySelectorAll("label").forEach(l => { const hit = !t || l.dataset.s.includes(t) || d.querySelector("summary").textContent.toLowerCase().includes(t); l.classList.toggle("hide", !hit); any = any || hit; });
        d.style.display = any ? "" : "none";
        if(t) d.open = any;
      });
    });
    el.reset = () => { el.querySelectorAll("input").forEach(i => { if(i.type === "checkbox") i.checked = false; }); if(q){ q.value = ""; q.dispatchEvent(new Event("input")); } el.querySelectorAll(".wp-cat").forEach(d => d.open = false); update(); };
    el.selected = () => [...el.querySelectorAll("input:checked")].map(i => i.value);
    update();
    return el;
  };

  /* <select> with the work list grouped by category (for the dashboard). */
  window.workOptions = function(selected){
    return '<option value="">Choose the work…</option>' + WORK_CATEGORIES.filter(c => c.cat !== "Other").map(c =>
      `<optgroup label="${c.icon} ${e(c.cat)}">${c.items.map(([n, ic]) => `<option value="${e(n)}" ${n === selected ? "selected" : ""}>${ic} ${e(n)}</option>`).join("")}</optgroup>`).join("") +
      `<option value="__other" ${selected === "__other" ? "selected" : ""}>➕ Other – not in the list (type it)</option>`;
  };
})();
