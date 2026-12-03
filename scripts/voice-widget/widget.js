/*
 * 808 AI Group — "Talk to 808 AI" voice receptionist widget.
 * Floating button bottom-right. Opens a panel with a big close (X).
 * Uses the ElevenLabs Agents client SDK with a PUBLIC agent id (no API key in the browser).
 * The SDK is loaded only when the visitor presses "Start talking".
 */
(function () {
  if (window.__808VoiceWidget) return;
  window.__808VoiceWidget = true;

  var script = document.currentScript || document.querySelector('script[data-808-voice]');
  var AGENT_ID = (script && script.getAttribute('data-agent-id')) || window.VOICE_AGENT_ID || '';
  var BOOKING = window.BOOKING_URL || 'https://ai.the808aigroup.com/widget/booking/XGsxCvjIumZRsgBGU6eW';
  var PHONE = '+18084906238';
  var PHONE_LABEL = '(808) 490-6238';

  var css = `
  #v808-root{--navy:#0A1F2D;--ocean:#123455;--aqua:#16B3A6;--aqua2:#7FE3D8;font-family:Inter,'Helvetica Neue',Arial,sans-serif;}
  #v808-root *{box-sizing:border-box;}
  #v808-btn{position:fixed;right:max(20px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));z-index:2147483000;
    display:flex;align-items:center;gap:10px;height:56px;padding:0 20px 0 8px;border:0;border-radius:999px;cursor:pointer;
    background:var(--navy);color:#fff;font:600 15px/1 Inter,'Helvetica Neue',Arial,sans-serif;letter-spacing:.01em;
    box-shadow:0 10px 30px rgba(10,31,45,.35),0 0 0 2px rgba(22,179,166,.55);transition:transform .15s ease,box-shadow .15s ease;}
  #v808-btn:hover{transform:translateY(-2px);box-shadow:0 14px 34px rgba(10,31,45,.4),0 0 0 2px var(--aqua);}
  #v808-btn .v808-mic{width:40px;height:40px;border-radius:50%;background:var(--aqua);display:grid;place-items:center;position:relative;flex:none;}
  #v808-btn .v808-mic::after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 0 rgba(22,179,166,.6);animation:v808-pulse 2.4s ease-out infinite;}
  #v808-btn svg{width:20px;height:20px;fill:var(--navy);}
  @keyframes v808-pulse{0%{box-shadow:0 0 0 0 rgba(22,179,166,.6)}75%{box-shadow:0 0 0 14px rgba(22,179,166,0)}100%{box-shadow:0 0 0 0 rgba(22,179,166,0)}}
  #v808-root.open #v808-btn{display:none;}
  #v808-panel{position:fixed;right:max(20px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom));z-index:2147483001;width:370px;max-width:calc(100vw - 24px);
    background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 24px 60px rgba(10,31,45,.35);display:none;animation:v808-up .22s ease;}
  #v808-root.open #v808-panel{display:block;}
  @keyframes v808-up{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
  #v808-head{display:flex;align-items:center;gap:12px;padding:16px 14px 16px 18px;background:linear-gradient(135deg,var(--navy),var(--ocean));color:#fff;}
  #v808-head .v808-av{width:40px;height:40px;border-radius:50%;background:var(--aqua);color:var(--navy);display:grid;place-items:center;font:700 13px/1 Inter,Arial,sans-serif;flex:none;}
  #v808-head .v808-t{flex:1;min-width:0;}
  #v808-head .v808-t b{display:block;font-size:16px;font-weight:700;}
  #v808-head .v808-t span{display:block;font-size:12px;color:var(--aqua2);margin-top:3px;}
  #v808-close{width:44px;height:44px;flex:none;border-radius:50%;border:0;cursor:pointer;background:rgba(255,255,255,.14);color:#fff;display:grid;place-items:center;}
  #v808-close:hover{background:rgba(255,255,255,.26);}
  #v808-close svg{width:22px;height:22px;stroke:currentColor;stroke-width:2.6;fill:none;stroke-linecap:round;}
  #v808-body{padding:22px 20px 18px;text-align:center;color:var(--navy);}
  #v808-orb{width:112px;height:112px;margin:2px auto 14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--aqua2),var(--aqua) 55%,#0A5C68);
    box-shadow:0 10px 30px rgba(22,179,166,.35);transition:transform .2s ease;display:grid;place-items:center;}
  #v808-orb svg{width:40px;height:40px;fill:#fff;opacity:.95;}
  #v808-root.listening #v808-orb{animation:v808-breathe 1.8s ease-in-out infinite;}
  #v808-root.speaking #v808-orb{animation:v808-talk .45s ease-in-out infinite alternate;}
  @keyframes v808-breathe{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
  @keyframes v808-talk{from{transform:scale(1)}to{transform:scale(1.1)}}
  #v808-status{font-size:15px;font-weight:600;min-height:22px;}
  #v808-sub{font-size:13px;color:#3E5260;margin:6px 0 16px;min-height:18px;line-height:1.4;}
  #v808-go{width:100%;height:52px;border:0;border-radius:14px;cursor:pointer;background:var(--aqua);color:var(--navy);font:700 16px/1 Inter,Arial,sans-serif;}
  #v808-go:hover{filter:brightness(1.05);}
  #v808-go.end{background:#D64545;color:#fff;}
  #v808-go[disabled]{opacity:.6;cursor:wait;}
  #v808-alt{display:flex;gap:8px;margin-top:10px;}
  #v808-alt a{flex:1;height:42px;border-radius:12px;border:1.5px solid #D5E2E6;color:var(--navy);text-decoration:none;font:600 13px/40px Inter,Arial,sans-serif;}
  #v808-alt a:hover{border-color:var(--aqua);}
  #v808-fine{font-size:11px;color:#6B7C86;margin-top:12px;line-height:1.4;}
  @media (max-width:600px){
    #v808-btn{height:52px;font-size:14px;padding:0 16px 0 6px;right:14px;bottom:max(14px,env(safe-area-inset-bottom));}
    #v808-panel{right:0;left:0;bottom:0;width:100%;max-width:100%;border-radius:20px 20px 0 0;padding-bottom:env(safe-area-inset-bottom);}
  }`;

  var mic = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>';
  var x = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  var style = document.createElement('style');
  style.id = 'v808-styles';
  style.textContent = css;
  document.head.appendChild(style);

  var root = document.createElement('div');
  root.id = 'v808-root';
  root.innerHTML =
    '<button id="v808-btn" type="button" aria-label="Talk to 808 AI, our AI voice receptionist"><span class="v808-mic">' + mic + '</span><span>Talk to 808 AI</span></button>' +
    '<div id="v808-panel" role="dialog" aria-modal="false" aria-labelledby="v808-title">' +
      '<div id="v808-head"><div class="v808-av">808</div><div class="v808-t"><b id="v808-title">808 AI Receptionist</b><span>AI voice assistant · Aloha!</span></div>' +
      '<button id="v808-close" type="button" aria-label="Close">' + x + '</button></div>' +
      '<div id="v808-body">' +
        '<div id="v808-orb">' + mic + '</div>' +
        '<div id="v808-status">Talk with our AI receptionist</div>' +
        '<div id="v808-sub">Ask what we do, or leave your info for a free strategy call.</div>' +
        '<button id="v808-go" type="button">Start talking</button>' +
        '<div id="v808-alt"><a id="v808-book" href="#" target="_blank" rel="noopener">Book a Call</a><a href="tel:' + PHONE + '">Call ' + PHONE_LABEL + '</a></div>' +
        '<div id="v808-fine">You\u2019re talking to an AI assistant. Your browser will ask to use your microphone. Conversations may be recorded to follow up with you.</div>' +
      '</div>' +
    '</div>';
  (document.body || document.documentElement).appendChild(root);

  var $ = function (id) { return document.getElementById(id); };
  $('v808-book').href = BOOKING;
  var conv = null, starting = false;

  function setState(status, sub, cls) {
    $('v808-status').textContent = status;
    $('v808-sub').textContent = sub || '';
    root.classList.remove('listening', 'speaking');
    if (cls) root.classList.add(cls);
  }
  function setBtn(active) {
    var b = $('v808-go');
    b.disabled = false;
    b.classList.toggle('end', !!active);
    b.textContent = active ? 'End conversation' : 'Start talking';
  }

  async function start() {
    if (starting || conv) return;
    if (!AGENT_ID) { setState('Not connected yet', 'Please use Book a Call or call us below.'); return; }
    starting = true;
    var b = $('v808-go'); b.disabled = true; b.textContent = 'Connecting\u2026';
    setState('Connecting\u2026', 'Allow microphone access when your browser asks.');
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      var sdkUrl = new URL('voice-widget-sdk.js', (script && script.src) || (location.origin + '/')).href;
      var mod = await import(sdkUrl);
      conv = await mod.Conversation.startSession({
        agentId: AGENT_ID,
        connectionType: 'websocket',
        onConnect: function () { setBtn(true); setState('Connected', 'Go ahead and say Aloha.', 'listening'); },
        onDisconnect: function () { conv = null; setBtn(false); setState('Conversation ended', 'Mahalo! Tap Start talking to go again.'); },
        onError: function (m) { console.warn('[808 voice]', m); },
        onModeChange: function (p) {
          if (!conv) return;
          if (p.mode === 'speaking') setState('808 AI is talking\u2026', 'You can interrupt anytime.', 'speaking');
          else setState('Listening\u2026', 'Go ahead, I\u2019m listening.', 'listening');
        }
      });
    } catch (e) {
      console.warn('[808 voice]', e);
      conv = null; setBtn(false);
      var denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
      setState(denied ? 'Microphone is blocked' : 'Couldn\u2019t connect right now',
        denied ? 'Allow the microphone in your browser settings, or use the buttons below.' : 'Please try again, or use Book a Call below.');
    } finally { starting = false; }
  }
  async function stop() {
    var c = conv; conv = null;
    if (c) { try { await c.endSession(); } catch (e) {} }
    setBtn(false);
  }

  $('v808-btn').addEventListener('click', function () { root.classList.add('open'); $('v808-close').focus(); });
  $('v808-close').addEventListener('click', function () { root.classList.remove('open'); stop(); setState('Talk with our AI receptionist', 'Ask what we do, or leave your info for a free strategy call.'); });
  $('v808-go').addEventListener('click', function () { conv ? stop() : start(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('open')) $('v808-close').click(); });
})();
