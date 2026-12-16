// 808 Voice Demo Module - dynamic industry AI receptionist demo (vanilla JS, no framework).
// Mount: <div data-808-voice-demo data-api="/api/voice-demo/session" data-booking-url="..." data-sdk="/voice-widget-sdk.js"></div>
import { track, listenForBooking } from "./tracking.js";
import { sanitizeBusinessName, MAX_BUSINESS_NAME } from "./sanitize.mjs";

var FALLBACK_INDUSTRIES = [{"slug": "auto-detailing", "label": "Auto Detailing", "regulated": false}, {"slug": "automotive-repair", "label": "Automotive Repair", "regulated": false}, {"slug": "real-estate", "label": "Real Estate", "regulated": false}, {"slug": "property-management", "label": "Property Management", "regulated": false}, {"slug": "hvac", "label": "HVAC", "regulated": false}, {"slug": "plumbing", "label": "Plumbing", "regulated": false}, {"slug": "construction", "label": "Construction", "regulated": false}, {"slug": "roofing", "label": "Roofing", "regulated": false}, {"slug": "electrical", "label": "Electrical", "regulated": false}, {"slug": "landscaping", "label": "Landscaping", "regulated": false}, {"slug": "pool-services", "label": "Pool Services", "regulated": false}, {"slug": "dental", "label": "Dental", "regulated": true}, {"slug": "medical", "label": "Medical", "regulated": true}, {"slug": "med-spas", "label": "Med Spas", "regulated": true}, {"slug": "salons-spas", "label": "Salons & Spas", "regulated": false}, {"slug": "restaurants", "label": "Restaurants", "regulated": false}, {"slug": "hotels", "label": "Hotels", "regulated": false}, {"slug": "tourism", "label": "Tourism", "regulated": false}, {"slug": "professional-services", "label": "Professional Services", "regulated": true}, {"slug": "general-business", "label": "Other Businesses", "regulated": false}];
var FALLBACK_ALIASES = {"hvac-plumbing":"hvac"};
var ALIASES = FALLBACK_ALIASES;
var REG_NOTE = "Administrative and scheduling demo only. The AI receptionist does not give medical, legal or other professional advice, and for urgent concerns it tells callers to call 911 or their provider.";
var STATUS = { idle: "Idle", mic: "Requesting Mic", connecting: "Connecting", speaking: "Live \u2014 AI Speaking",
  listening: "Live \u2014 Listening", ended: "Ended", cap: "Guardrail Cap Reached", error: "Couldn\u2019t start", limited: "Demo limit reached" };

function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (html != null) e.innerHTML = html; return e; }
function fmt(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

export function mountVoiceDemo(root) {
  var api = root.getAttribute("data-api") || "/api/voice-demo/session";
  var bookingUrl = root.getAttribute("data-booking-url") || "https://api.leadconnectorhq.com/widget/booking/XGsxCvjIumZRsgBGU6eW";
  var sdkUrl = root.getAttribute("data-sdk") || "/voice-widget-sdk.js";
  var debug = root.hasAttribute("data-debug");
  root.classList.add("vdm");
  root.innerHTML =
    '<div class="vdm-card">' +
    ' <div class="vdm-badge" id="vdm-badge" role="note"><b>Preview build</b> Quick Preview is a free scripted walkthrough. Live AI Test Drive switches on once the demo agent, server key and ElevenLabs billing are approved.</div>' +
    ' <div class="vdm-setup" id="vdm-setup">' +
    '  <p class="vdm-handoff" id="vdm-handoff" hidden>We filled in your industry and business name from your AI Business Report Card. Change anything you like.</p>' +
    '  <fieldset class="vdm-modes"><legend class="vdm-label">Choose your demo</legend>' +
    '   <label class="vdm-mode"><input type="radio" name="vdm-mode" value="quick" checked> <span><b>Quick Preview</b><em>Free scripted walkthrough · no mic needed</em></span></label>' +
    '   <label class="vdm-mode" id="vdm-live-opt"><input type="radio" name="vdm-mode" value="live" id="vdm-mode-live"> <span><b>Live AI Test Drive</b><em id="vdm-live-note">Talk to the AI receptionist with your voice</em></span></label>' +
    '  </fieldset>' +
    '  <label class="vdm-label" for="vdm-industry">Your industry</label>' +
    '  <select id="vdm-industry" class="vdm-input" required><option value="">Select your industry</option></select>' +
    '  <div id="vdm-other-wrap" hidden><label class="vdm-label" for="vdm-other">What kind of business? <span class="vdm-opt">(optional)</span></label>' +
    '  <input id="vdm-other" class="vdm-input" type="text" maxlength="' + MAX_BUSINESS_NAME + '" placeholder="e.g. Pet Grooming, Bakery, Yoga Studio"></div>' +
    '  <label class="vdm-label" for="vdm-name">Business name <span class="vdm-opt">(optional)</span></label>' +
    '  <input id="vdm-name" class="vdm-input" type="text" autocomplete="organization" maxlength="' + MAX_BUSINESS_NAME + '" placeholder="e.g. Kai Shine Detailing (leave blank for a sample business)">' +
    '  <p class="vdm-preview" id="vdm-name-preview" aria-live="polite"></p>' +
    '  <p class="vdm-reg" id="vdm-reg" hidden role="note"></p>' +
    '  <label class="vdm-consent"><input type="checkbox" id="vdm-consent"> <span>I understand I\u2019ll be talking to an <b>AI receptionist</b> (not a person), I allow microphone access, and this demo conversation may be recorded for quality. Demo uses fictional business info \u2014 please don\u2019t share sensitive personal information.</span></label>' +
    '  <button type="button" class="vdm-btn vdm-btn-primary" id="vdm-start" disabled>Start My AI Receptionist Demo</button>' +
    ' </div>' +
    ' <div class="vdm-live" id="vdm-live" hidden>' +
    '  <div class="vdm-statusrow"><span class="vdm-dot" aria-hidden="true"></span><span class="vdm-status" id="vdm-status" role="status" aria-live="polite">Idle</span><span class="vdm-timer" id="vdm-timer" aria-label="Time remaining">3:00</span></div>' +
    '  <p class="vdm-who" id="vdm-who"></p>' +
    '  <canvas class="vdm-wave" id="vdm-wave" height="96" aria-hidden="true"></canvas>' +
    '  <div class="vdm-log" id="vdm-log" aria-live="polite"></div>' +
    '  <button type="button" class="vdm-btn vdm-btn-end" id="vdm-end">End Conversation</button>' +
    ' </div>' +
    ' <div class="vdm-post" id="vdm-post" hidden>' +
    '  <p class="vdm-eyebrow">That\u2019s what your callers would hear.</p>' +
    '  <h3 class="vdm-h3">Want this answering <span class="vdm-hl">your</span> phones?</h3>' +
    '  <p class="vdm-p" id="vdm-post-sum"></p>' +
    '  <a class="vdm-btn vdm-btn-primary" id="vdm-book" href="' + bookingUrl + '" target="_blank" rel="noopener">Book My Strategy Call</a>' +
    '  <button type="button" class="vdm-btn vdm-btn-ghost" id="vdm-again">Try Another Industry</button>' +
    ' </div>' +
    ' <p class="vdm-fine">AI demo only: no real appointments, transfers, texts or emails are made, and nothing is saved to a CRM. Not medical, legal or other professional advice.</p>' +
    (debug ? ' <details class="vdm-debug" open><summary>Event telemetry (preview only)</summary><ol id="vdm-events"></ol></details>' : '') +
    '</div>' +
    '<div class="vdm-modal" id="vdm-modal" hidden role="dialog" aria-modal="true" aria-label="Book a strategy call"><div class="vdm-modal-in"><button type="button" class="vdm-x" id="vdm-x" aria-label="Close booking">\u00D7</button><iframe id="vdm-frame" title="Book a strategy call" loading="lazy"></iframe><a class="vdm-newtab" href="' + bookingUrl + '" target="_blank" rel="noopener">Open booking in a new tab</a></div></div>';

  var $ = function (id) { return root.querySelector("#" + id); };
  var sel = $("vdm-industry"), nameIn = $("vdm-name"), otherIn = $("vdm-other"), consent = $("vdm-consent"), startBtn = $("vdm-start");
  var st = { phase: "idle", industry: "", session: null, conv: null, mic: null, ctx: null, an: null, t0: 0, cap: 180, raf: 0, tick: 0, script: [], timers: [], mode: "", label: "" };

  if (debug) window.addEventListener("vdm:track", function (e) { var li = el("li", null); li.textContent = e.detail.name + " " + JSON.stringify(e.detail.props); $("vdm-events").appendChild(li); });
  listenForBooking(function () { return { industry: st.industry }; });

  function fill(list) { list.forEach(function (i) { var o = el("option", { value: i.slug }); o.textContent = i.label; if (i.regulated) o.setAttribute("data-reg", "1"); sel.appendChild(o); }); }
  function regNote() { var o = sel.selectedOptions && sel.selectedOptions[0], p = $("vdm-reg"); if (o && o.getAttribute("data-reg")) { p.textContent = REG_NOTE; p.hidden = false; } else { p.textContent = ""; p.hidden = true; } }
  function modeVal() { var m = root.querySelector('input[name="vdm-mode"]:checked'); return m ? m.value : "quick"; }
  function setLiveAvailable(ok) {
    var r = $("vdm-mode-live"); r.disabled = !ok;
    if (!ok) { $("vdm-live-note").textContent = "Coming soon — live voice isn’t switched on yet"; root.querySelector('input[name="vdm-mode"][value="quick"]').checked = true; $("vdm-live-opt").classList.add("is-off"); }
  }
  function prefill() {
    var q = new URLSearchParams(location.search), ind = q.get("industry"), bn = q.get("bn");
    if (ind && Object.prototype.hasOwnProperty.call(ALIASES, ind)) ind = ALIASES[ind];
    if (ind && [].some.call(sel.options, function (o) { return o.value === ind; })) {
      sel.value = ind; st.industry = ind; st.label = sel.options[sel.selectedIndex].textContent; regNote();
      track("demo_industry_selected", { industry: ind, source: q.get("src") === "report-card" ? "report_card_handoff" : "url" });
    }
    if (bn) { var r = sanitizeBusinessName(bn); if (r.value) { nameIn.value = r.value; nameIn.dispatchEvent(new Event("input")); } }
    if (q.get("src") === "report-card" && (ind || bn)) { $("vdm-handoff").hidden = false; }
    ready();
  }
  fetch(api, { method: "GET" }).then(function (r) { return r.ok ? r.json() : Promise.reject(); }).then(function (j) { if (j.aliases) ALIASES = j.aliases; fill(j.industries); setLiveAvailable(!!j.live_available); prefill(); }).catch(function () { fill(FALLBACK_INDUSTRIES); setLiveAvailable(false); prefill(); });

  function ready() { startBtn.disabled = !(sel.value && consent.checked); }
  sel.addEventListener("change", function () {
    $("vdm-other-wrap").hidden = sel.value !== "any-business";
    ready(); regNote(); if (!sel.value) return;
    st.industry = sel.value; st.label = sel.options[sel.selectedIndex].textContent;
    track("demo_industry_selected", { industry: sel.value });
  });
  consent.addEventListener("change", ready);
  nameIn.addEventListener("input", function () {
    var r = sanitizeBusinessName(nameIn.value), p = $("vdm-name-preview");
    if (!nameIn.value.trim()) p.textContent = "";
    else if (r.rejected) p.textContent = "That name can\u2019t be used, so the demo will use a sample business name.";
    else p.textContent = "Your AI receptionist will answer as: \u201C" + r.value + "\u201D";
  });

  function setStatus(k) { st.phase = k; $("vdm-status").textContent = STATUS[k]; root.setAttribute("data-status", k); }
  function line(role, text) { var d = el("div", { "class": "vdm-line vdm-" + role }); var b = el("b"); b.textContent = role === "ai" ? "AI receptionist" : "Caller"; d.appendChild(b); var s = el("span"); s.textContent = text; d.appendChild(s); $("vdm-log").appendChild(d); $("vdm-log").scrollTop = 1e6; }

  // Waveform (Web Audio AnalyserNode for the mic; ElevenLabs SDK frequency data when live)
  var canvas = $("vdm-wave"), g = canvas.getContext("2d");
  function draw() {
    var w = canvas.clientWidth || 300; if (canvas.width !== w * 2) { canvas.width = w * 2; canvas.height = 192; }
    var W = canvas.width, H = canvas.height, n = 48, data = null;
    if (st.conv && st.phase === "speaking" && st.conv.getOutputByteFrequencyData) data = st.conv.getOutputByteFrequencyData();
    else if (st.conv && st.conv.getInputByteFrequencyData) data = st.conv.getInputByteFrequencyData();
    else if (st.an) { data = new Uint8Array(st.an.frequencyBinCount); st.an.getByteFrequencyData(data); }
    g.clearRect(0, 0, W, H);
    var t = performance.now() / 1000, bw = W / n;
    for (var i = 0; i < n; i++) {
      var v = 0.04;
      if (data && data.length) v = Math.max(v, data[Math.floor(i * data.length / n / 2)] / 255);
      if (!st.conv && st.phase === "speaking") v = Math.max(v, 0.25 + 0.55 * Math.abs(Math.sin(t * 6 + i * 0.45)) * (0.6 + 0.4 * Math.sin(t * 2.3 + i)));
      if (st.phase === "listening" && v < 0.08) v = 0.06 + 0.04 * Math.sin(t * 3 + i * 0.3);
      var h = Math.max(4, v * H * 0.9), x = i * bw + bw * 0.2;
      g.fillStyle = st.phase === "speaking" ? "#BF80FF" : (st.phase === "listening" ? "#8000FF" : "#493260");
      g.fillRect(x, (H - h) / 2, bw * 0.6, h);
    }
    if (["speaking", "listening", "connecting", "mic"].indexOf(st.phase) >= 0) st.raf = requestAnimationFrame(draw);
  }

  function startTimer() {
    st.t0 = Date.now(); $("vdm-timer").textContent = fmt(st.cap);
    st.tick = setInterval(function () { var left = st.cap - (Date.now() - st.t0) / 1000; $("vdm-timer").textContent = fmt(left); if (left <= 0) stop("time_cap"); }, 250);
  }

  async function start() {
    startBtn.disabled = true;
    $("vdm-setup").hidden = true; $("vdm-post").hidden = true; $("vdm-live").hidden = false; $("vdm-end").hidden = false; $("vdm-log").innerHTML = "";
    var wantLive = modeVal() === "live";
    if (wantLive) { setStatus("mic"); draw(); try { st.mic = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { st.mic = null; } }
    if (st.mic) { try { st.ctx = new (window.AudioContext || window.webkitAudioContext)(); st.an = st.ctx.createAnalyser(); st.an.fftSize = 256; st.ctx.createMediaStreamSource(st.mic).connect(st.an); } catch (e) {} }
    setStatus("connecting");
    var res, j;
    try {
      res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ industry: sel.value, business_name: nameIn.value, industry_other: (sel.value === "any-business" && otherIn) ? otherIn.value : "", consent: consent.checked === true, mode: wantLive ? "live" : "quick" }) });
      j = await res.json();
    } catch (e) { j = { error: "network" }; }
    if (!res || !res.ok) { cleanupAudio(); setStatus(res && res.status === 429 ? "limited" : "error"); $("vdm-who").textContent = (j && j.message) || "Please try again, or book a strategy call below."; showPost(0, "error"); return; }
    st.session = j; st.mode = j.mode;
    var q = new URLSearchParams(location.search).get("vdm_test_cap");
    st.cap = Math.min(j.max_duration_seconds || 180, 180);
    if (j.mode === "dry_run" && q && Number(q) > 0 && Number(q) < 180) st.cap = Number(q);
    $("vdm-who").textContent = j.dynamic_variables.industry + " demo \u00B7 answering as \u201C" + j.business_name_used + "\u201D" + (j.mode === "dry_run" ? " \u00B7 Quick Preview (scripted)" : " \u00B7 Live AI Test Drive");
    if (j.mode === "live" && j.signed_url && st.mic) { await startLive(j); }
    else { if (j.mode === "live" && !st.mic) { setStatus("error"); $("vdm-who").textContent = "Microphone is blocked. Allow it in your browser settings to talk to the AI."; cleanupAudio(); showPost(0, "mic_blocked"); return; } startDry(j); }
  }

  async function startLive(j) {
    try {
      var sdk = await import(new URL(sdkUrl, location.href).href);
      st.conv = await sdk.Conversation.startSession({
        signedUrl: j.signed_url, connectionType: "websocket", dynamicVariables: j.dynamic_variables,
        onConnect: function () { setStatus("listening"); startTimer(); track("demo_started", { industry: st.industry, mode: "live" }); draw(); },
        onDisconnect: function () { if (st.conv) stop("agent_ended"); },
        onError: function (e) { console.warn("[808 voice demo]", e && e.message ? e.message : e); },
        onModeChange: function (m) { setStatus(m.mode === "speaking" ? "speaking" : "listening"); draw(); },
        onMessage: function (m) { if (m && m.message) line(m.source === "ai" ? "ai" : "caller", m.message); }
      });
    } catch (e) { st.conv = null; console.warn("[808 voice demo] live start failed, falling back to dry-run"); startDry(j); }
  }

  function startDry(j) {
    setTimeout(function () {
      if (st.phase !== "connecting") return;
      setStatus("speaking"); startTimer(); draw();
      track("demo_started", { industry: st.industry, mode: "dry_run" });
      var delay = 0;
      (j.demo_script || []).forEach(function (l) {
        st.timers.push(setTimeout(function () { setStatus(l.role === "ai" ? "speaking" : "listening"); line(l.role, l.text); draw(); }, delay));
        delay += Math.max(2200, l.text.length * 45);
      });
      st.timers.push(setTimeout(function () { if (st.phase === "speaking") { setStatus("listening"); draw(); } }, delay));
    }, 700);
  }

  function cleanupAudio() {
    st.timers.forEach(clearTimeout); st.timers = []; clearInterval(st.tick); cancelAnimationFrame(st.raf);
    if (st.mic) st.mic.getTracks().forEach(function (t) { t.stop(); }); st.mic = null;
    if (st.ctx) { try { st.ctx.close(); } catch (e) {} } st.ctx = null; st.an = null;
  }

  async function stop(reason) {
    if (["speaking", "listening", "connecting", "mic"].indexOf(st.phase) < 0) return;
    var started = st.t0 > 0, dur = started ? Math.round((Date.now() - st.t0) / 1000) : 0;
    var c = st.conv; st.conv = null; if (c) { try { await c.endSession(); } catch (e) {} }
    cleanupAudio();
    $("vdm-end").hidden = true;
    setStatus(reason === "time_cap" ? "cap" : "ended");
    $("vdm-timer").textContent = reason === "time_cap" ? "0:00" : $("vdm-timer").textContent;
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (started) track("demo_completed", { industry: st.industry, mode: st.mode, duration_seconds: dur, end_reason: reason });
    st.t0 = 0;
    showPost(dur, reason);
  }

  function showPost(dur, reason) {
    $("vdm-post").hidden = false;
    $("vdm-post-sum").textContent = reason === "time_cap" ? "The demo hit its 3-minute limit. Let\u2019s build one trained on your real services, FAQs and calendar." :
      (reason === "error" || reason === "mic_blocked") ? "Book a strategy call and we\u2019ll walk you through a live custom demo." :
      "We\u2019ll build an AI receptionist trained on your real services, FAQs and booking rules \u2014 answering 24/7.";
  }

  $("vdm-end").addEventListener("click", function () { stop("user_ended"); });
  startBtn.addEventListener("click", start);
  $("vdm-again").addEventListener("click", function () { $("vdm-post").hidden = true; $("vdm-live").hidden = true; $("vdm-setup").hidden = false; setStatus("idle"); ready(); });
  $("vdm-book").addEventListener("click", function (e) {
    track("demo_booking_clicked", { industry: st.industry || "none", mode: st.mode || "none" });
    if (window.innerWidth >= 0 && !e.metaKey && !e.ctrlKey) { e.preventDefault(); var f = $("vdm-frame"); if (!f.src) f.src = bookingUrl; $("vdm-modal").hidden = false; $("vdm-x").focus(); }
  });
  $("vdm-x").addEventListener("click", function () { $("vdm-modal").hidden = true; $("vdm-book").focus(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !$("vdm-modal").hidden) $("vdm-x").click(); });
  window.addEventListener("pagehide", function () { if (st.conv || st.t0) stop("page_closed"); });
  return { stop: stop };
}

document.querySelectorAll("[data-808-voice-demo]").forEach(mountVoiceDemo);
