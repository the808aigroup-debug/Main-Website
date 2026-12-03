/**
 * Hero "Talk to Mikey" panel on the AI Receptionist page.
 * Same public ElevenLabs agent as the corner widget. No API key in the browser.
 * Session starts only after the visitor clicks Talk to Mikey.
 */
(function () {
  if (window.__808TalkToMikey) return;
  window.__808TalkToMikey = true;

  var AGENT_ID = window.VOICE_AGENT_ID || "agent_6801m8vqmwdef34babdp536hd9na";
  var root = document.getElementById("mikey-hero");
  if (!root) return;

  var talkBtn = document.getElementById("mikey-talk");
  var closeBtn = document.getElementById("mikey-close");
  var endBtn = document.getElementById("mikey-end");
  var statusEl = document.getElementById("mikey-status");
  var timerEl = document.getElementById("mikey-timer");
  var logEl = document.getElementById("mikey-log");
  var orb = document.getElementById("mikey-orb");
  var conv = null, starting = false, live = false, timer = null, startedAt = 0;

  function setStatus(text, mode) {
    if (statusEl) statusEl.textContent = text;
    root.classList.remove("is-connecting", "is-listening", "is-speaking", "is-live");
    // classList.add throws on a string with spaces, so add each class on its own.
    if (mode) mode.split(/\s+/).forEach(function (c) { if (c) root.classList.add(c); });
  }
  function addLine(who, text) {
    if (!logEl || !text) return;
    var empty = logEl.querySelector(".mikey-empty");
    if (empty) empty.remove();
    var row = document.createElement("div");
    row.className = "mikey-line mikey-line-" + who;
    row.innerHTML = "<b>" + (who === "ai" ? "Mikey" : "You") + "</b><span></span>";
    row.querySelector("span").textContent = text;
    logEl.appendChild(row);
    logEl.scrollTop = logEl.scrollHeight;
  }
  function tick() {
    if (!timerEl || !startedAt) return;
    var s = Math.floor((Date.now() - startedAt) / 1000);
    var m = String(Math.floor(s / 60)).padStart(2, "0");
    timerEl.textContent = m + ":" + String(s % 60).padStart(2, "0");
  }
  function startTimer() {
    startedAt = Date.now();
    tick();
    if (timer) clearInterval(timer);
    timer = setInterval(tick, 500);
  }
  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }
  function resetLog() {
    if (!logEl) return;
    logEl.innerHTML = '<p class="mikey-empty">Press Talk to Mikey and say aloha. Mikey answers, and the conversation shows up here.</p>';
    if (timerEl) timerEl.textContent = "00:00";
  }

  async function stop() {
    var c = conv; conv = null; live = false;
    stopTimer();
    root.classList.remove("is-live", "is-listening", "is-speaking", "is-connecting");
    if (talkBtn) { talkBtn.disabled = false; talkBtn.setAttribute("aria-pressed", "false"); }
    if (c) { try { await c.endSession(); } catch (e) {} }
    setStatus("Ready", "");
  }

  async function start() {
    if (starting || conv) return;
    starting = true;
    if (talkBtn) talkBtn.disabled = true;
    setStatus("Connecting…", "is-connecting");
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      var mod = await import("/voice-widget-sdk.js");
      conv = await mod.Conversation.startSession({
        agentId: AGENT_ID,
        connectionType: "websocket",
        onConnect: function () {
          live = true;
          startTimer();
          if (talkBtn) talkBtn.setAttribute("aria-pressed", "true");
          setStatus("Connected — say aloha", "is-live is-listening");
        },
        onDisconnect: function () {
          conv = null; live = false;
          stopTimer();
          setStatus("Call ended", "");
          if (talkBtn) { talkBtn.disabled = false; talkBtn.setAttribute("aria-pressed", "false"); }
        },
        onError: function (m) { console.warn("[Talk to Mikey]", m); },
        onModeChange: function (p) {
          if (!live) return;
          if (p.mode === "speaking") setStatus("Mikey is talking…", "is-live is-speaking");
          else setStatus("Listening…", "is-live is-listening");
        },
        onMessage: function (payload) {
          try {
            var msg = payload && (payload.message || payload.text || "");
            var src = (payload && (payload.source || payload.role || "")).toString().toLowerCase();
            var who = (src === "ai" || src === "agent" || src === "assistant") ? "ai" : "you";
            if (typeof msg === "string" && msg.trim()) addLine(who, msg.trim());
          } catch (e) {}
        }
      });
    } catch (e) {
      console.warn("[Talk to Mikey]", e);
      conv = null;
      if (talkBtn) talkBtn.disabled = false;
      var denied = e && (e.name === "NotAllowedError" || e.name === "SecurityError");
      setStatus(denied ? "Microphone is blocked" : "Couldn’t connect right now", "");
      addLine("ai", denied
        ? "Your browser blocked the microphone. Allow it for this site, or book a call and we’ll walk you through a live demo."
        : "We couldn’t start the demo just now. Try again, or book a call and we’ll show you Mikey live.");
    } finally {
      starting = false;
    }
  }

  function toggle(){ conv ? stop() : start(); }
  if (talkBtn) talkBtn.addEventListener("click", toggle);
  if (orb) orb.addEventListener("click", toggle);
  if (closeBtn) closeBtn.addEventListener("click", function () { stop(); });
  if (endBtn) endBtn.addEventListener("click", function () { stop(); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && conv) stop();
  });
})();
