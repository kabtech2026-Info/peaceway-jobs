/* Voice note recorder – big, simple buttons that work without reading.
   Usage:  const rec = new VoiceRecorder(element, {max: 180, big: true});
           rec.has()  -> true when a recording exists
           await rec.get() -> {b64, mime, seconds} or null
           rec.reset() */
(function(){
  const css = `
  .vr{display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 0}
  .vr-btn{width:84px;height:84px;border-radius:50%;border:0;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:36px;color:#fff;background:#d93025;box-shadow:0 6px 16px rgba(217,48,37,.35);position:relative;transition:transform .1s}
  .vr-btn:active{transform:scale(.95)}
  .vr.big .vr-btn{width:118px;height:118px;font-size:52px}
  .vr-btn.rec{background:#a50e0e}
  .vr-btn.rec::after{content:"";position:absolute;inset:-10px;border-radius:50%;border:4px solid #d93025;animation:vrpulse 1.2s infinite}
  @keyframes vrpulse{0%{transform:scale(.9);opacity:1}100%{transform:scale(1.25);opacity:0}}
  .vr-btn.play{background:var(--brand,var(--brand,#0f5c4a));box-shadow:0 6px 16px rgba(0,0,0,.2)}
  .vr-label{font-weight:700;font-size:16px;text-align:center}
  .vr.big .vr-label{font-size:19px}
  .vr-time{font-variant-numeric:tabular-nums;font-size:15px;color:#5f6f6a}
  .vr-level{width:180px;height:8px;border-radius:4px;background:#e6ecea;overflow:hidden}
  .vr-level i{display:block;height:100%;width:0;background:#d93025;transition:width .08s}
  .vr-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
  .vr-small{border:1.5px solid #dde5e2;background:#fff;border-radius:30px;padding:9px 16px;font:inherit;font-weight:600;cursor:pointer;display:inline-flex;gap:6px;align-items:center}
  .vr-err{background:#fdecea;color:#b3261e;border-radius:10px;padding:10px 12px;font-size:14px;text-align:center;max-width:420px}
  .vr-ok{color:#1e7a46;font-weight:700}`;
  if(!document.getElementById("vr-css")){ const s = document.createElement("style"); s.id = "vr-css"; s.textContent = css; document.head.appendChild(s); }

  const pickMime = () => {
    if(!window.MediaRecorder) return "";
    for(const m of ["audio/webm;codecs=opus","audio/mp4","audio/webm","audio/ogg;codecs=opus","audio/aac"]){
      try{ if(MediaRecorder.isTypeSupported(m)) return m; }catch(e){}
    }
    return "";
  };
  const fmt = s => Math.floor(s/60) + ":" + String(Math.floor(s%60)).padStart(2,"0");

  class VoiceRecorder{
    constructor(el, opts = {}){
      this.el = el; this.max = opts.max || 180; this.big = !!opts.big;
      this.labels = Object.assign({start:"Tap to record", stop:"Tap to stop", done:"Recorded ✓", again:"Record again", del:"Delete"}, opts.labels || {});
      this.onChange = opts.onChange || (() => {});
      this.blob = null; this.url = ""; this.seconds = 0;
      this.render("idle");
    }
    supported(){ return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
    has(){ return !!this.blob; }
    render(state, msg){
      const L = this.labels;
      this.el.className = "vr" + (this.big ? " big" : "");
      if(state === "idle"){
        this.el.innerHTML = `<button type="button" class="vr-btn" aria-label="${L.start}">🎤</button><div class="vr-label">${L.start}</div><div class="vr-time">max ${fmt(this.max)}</div>${msg ? `<div class="vr-err">${msg}</div>` : ""}`;
        this.el.querySelector(".vr-btn").onclick = () => this.start();
      } else if(state === "rec"){
        this.el.innerHTML = `<button type="button" class="vr-btn rec" aria-label="${L.stop}">⏹</button><div class="vr-label">${L.stop}</div><div class="vr-level"><i></i></div><div class="vr-time">0:00 / ${fmt(this.max)}</div>`;
        this.el.querySelector(".vr-btn").onclick = () => this.stop();
      } else if(state === "done"){
        this.el.innerHTML = `<button type="button" class="vr-btn play" aria-label="Play">▶</button><div class="vr-label vr-ok">${L.done}</div><div class="vr-time">${fmt(this.seconds)}</div>
          <div class="vr-row"><button type="button" class="vr-small" data-a="again">🔁 ${L.again}</button><button type="button" class="vr-small" data-a="del">🗑️ ${L.del}</button></div>`;
        const btn = this.el.querySelector(".vr-btn");
        const audio = new Audio(this.url);
        audio.onended = () => btn.textContent = "▶";
        btn.onclick = () => { if(audio.paused){ audio.play(); btn.textContent = "⏸"; } else { audio.pause(); btn.textContent = "▶"; } };
        this.el.querySelector('[data-a=again]').onclick = () => { audio.pause(); this.reset(); this.start(); };
        this.el.querySelector('[data-a=del]').onclick = () => { audio.pause(); this.reset(); };
      }
    }
    async start(){
      if(!this.supported()) return this.render("idle", "This browser cannot record. Please open the link in Chrome, or send a voice note on WhatsApp.");
      let stream;
      try{ stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true}}); }
      catch(e){ return this.render("idle", "Microphone blocked. Tap “Allow” when your phone asks for the microphone, then try again."); }
      const mime = pickMime();
      let mr;
      try{ mr = new MediaRecorder(stream, Object.assign({audioBitsPerSecond: 32000}, mime ? {mimeType: mime} : {})); }
      catch(e){ mr = new MediaRecorder(stream); }
      this.stream = stream; this.mr = mr; this.chunks = [];
      mr.ondataavailable = e => { if(e.data && e.data.size) this.chunks.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        clearInterval(this.timer); cancelAnimationFrame(this.raf);
        try{ this.ctx && this.ctx.close(); }catch(e){}
        const type = (mr.mimeType || mime || "audio/webm");
        this.blob = new Blob(this.chunks, {type});
        if(this.blob.size < 800){ this.blob = null; return this.render("idle", "The recording was too short. Hold the phone close and talk for a few seconds."); }
        this.url = URL.createObjectURL(this.blob);
        this.render("done"); this.onChange(true);
      };
      this.t0 = Date.now(); this.seconds = 0;
      mr.start(1000);
      this.render("rec");
      const timeEl = this.el.querySelector(".vr-time"), lvl = this.el.querySelector(".vr-level i");
      this.timer = setInterval(() => {
        this.seconds = (Date.now() - this.t0) / 1000;
        timeEl.textContent = fmt(this.seconds) + " / " + fmt(this.max);
        if(this.seconds >= this.max) this.stop();
      }, 250);
      try{
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC(); const an = this.ctx.createAnalyser(); an.fftSize = 512;
        this.ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Uint8Array(an.fftSize);
        const tick = () => { an.getByteTimeDomainData(buf); let m = 0; for(const v of buf) m = Math.max(m, Math.abs(v - 128)); lvl.style.width = Math.min(100, m / 64 * 100) + "%"; this.raf = requestAnimationFrame(tick); };
        tick();
      }catch(e){}
    }
    stop(){ if(this.mr && this.mr.state !== "inactive") this.mr.stop(); }
    reset(){ if(this.url) URL.revokeObjectURL(this.url); this.blob = null; this.url = ""; this.seconds = 0; this.render("idle"); this.onChange(false); }
    get(){
      if(!this.blob) return Promise.resolve(null);
      return new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res({b64: String(fr.result).split(",")[1], mime: this.blob.type.split(";")[0] || "audio/webm", seconds: Math.round(this.seconds)});
        fr.onerror = rej; fr.readAsDataURL(this.blob);
      });
    }
  }
  window.VoiceRecorder = VoiceRecorder;
})();
