import { useEffect } from "react";

/**
 * VoiceBotWidget — 808 AI Group Voice Bot
 * Renders the gold pulsing microphone button in the bottom-right corner.
 * Injects the Vapi SDK and all widget logic dynamically.
 * Placeholder values YOUR_VAPI_PUBLIC_KEY and YOUR_ASSISTANT_ID are kept
 * as-is until the real keys are configured.
 */
export default function VoiceBotWidget() {
  useEffect(() => {
    // Prevent duplicate injection if component re-mounts
    if (document.getElementById("vapi-widget-container")) return;

    // ── 1. Inject widget CSS ──────────────────────────────────────
    const style = document.createElement("style");
    style.id = "vapi-widget-styles";
    style.textContent = `
      #vapi-widget-container {
        position: fixed;
        bottom: 28px;
        left: 28px;
        z-index: 99999;
        font-family: 'Inter', system-ui, sans-serif;
      }
      #vapi-trigger-btn {
        width: 64px;
        height: 64px;
        border-radius: 50%;
        background: linear-gradient(135deg, #16B3A6 0%, #7FE3D8 50%, #16B3A6 100%);
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow:
          0 0 0 0 rgba(22, 179, 166, 0.5),
          0 6px 24px rgba(22, 179, 166, 0.45),
          0 2px 8px rgba(0, 0, 0, 0.6);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
        animation: vapi-pulse-ring 2.5s ease-out infinite;
        position: relative;
      }
      #vapi-trigger-btn:hover {
        transform: scale(1.08);
        box-shadow:
          0 0 0 8px rgba(22, 179, 166, 0.2),
          0 8px 32px rgba(22, 179, 166, 0.55),
          0 2px 8px rgba(0, 0, 0, 0.7);
      }
      #vapi-trigger-btn:active { transform: scale(0.96); }
      #vapi-trigger-btn svg {
        width: 28px;
        height: 28px;
        fill: #0A1F2D;
        transition: opacity 0.2s ease;
      }
      @keyframes vapi-pulse-ring {
        0%   { box-shadow: 0 0 0 0 rgba(22, 179, 166,0.5), 0 6px 24px rgba(22, 179, 166,0.45), 0 2px 8px rgba(0,0,0,0.6); }
        70%  { box-shadow: 0 0 0 14px rgba(22, 179, 166,0), 0 6px 24px rgba(22, 179, 166,0.45), 0 2px 8px rgba(0,0,0,0.6); }
        100% { box-shadow: 0 0 0 0 rgba(22, 179, 166,0), 0 6px 24px rgba(22, 179, 166,0.45), 0 2px 8px rgba(0,0,0,0.6); }
      }
      #vapi-tooltip {
        position: absolute;
        bottom: 74px;
        left: 0;
        background: #0A1F2D;
        border: 1px solid #16B3A6;
        color: #16B3A6;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        padding: 6px 12px;
        border-radius: 6px;
        white-space: nowrap;
        opacity: 0;
        transform: translateY(6px);
        transition: opacity 0.25s ease, transform 0.25s ease;
        pointer-events: none;
      }
      #vapi-widget-container:hover #vapi-tooltip {
        opacity: 1;
        transform: translateY(0);
      }
      #vapi-panel {
        display: none;
        position: fixed;
        bottom: 104px;
        left: 28px;
        width: 340px;
        background: #0A1F2D;
        border: 1px solid #16B3A6;
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 16px 48px rgba(0,0,0,0.8), 0 0 0 1px rgba(22, 179, 166,0.2);
        z-index: 99998;
        animation: vapi-slideUp 0.3s ease;
      }
      @keyframes vapi-slideUp {
        from { opacity: 0; transform: translateY(20px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      #vapi-panel-header {
        background: linear-gradient(135deg, #071820 0%, #0A1F2D 100%);
        border-bottom: 1px solid rgba(22, 179, 166,0.3);
        padding: 16px 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      #vapi-panel-header-left { display: flex; align-items: center; gap: 12px; }
      #vapi-avatar {
        width: 40px; height: 40px; border-radius: 50%;
        background: linear-gradient(135deg, #16B3A6, #7FE3D8);
        display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      }
      #vapi-avatar svg { width: 20px; height: 20px; fill: #0A1F2D; }
      #vapi-panel-title { color: #16B3A6; font-size: 14px; font-weight: 700; letter-spacing: 0.02em; line-height: 1.2; }
      #vapi-panel-subtitle { color: rgba(22, 179, 166,0.6); font-size: 11px; font-weight: 400; margin-top: 2px; }
      #vapi-close-btn {
        background: none; border: none; cursor: pointer;
        color: rgba(22, 179, 166,0.6); padding: 4px; border-radius: 4px;
        display: flex; align-items: center; transition: color 0.2s ease;
      }
      #vapi-close-btn:hover { color: #16B3A6; }
      #vapi-close-btn svg { width: 18px; height: 18px; stroke: currentColor; fill: none; }
      #vapi-panel-body { padding: 20px 18px; background: #0A1F2D; }
      #vapi-status-area {
        display: flex; flex-direction: column; align-items: center;
        gap: 12px; padding: 8px 0 16px;
      }
      #vapi-waveform { display: flex; align-items: center; gap: 4px; height: 36px; }
      .vapi-bar {
        width: 4px; border-radius: 2px; background: #16B3A6;
        opacity: 0.3; transition: height 0.1s ease;
      }
      .vapi-bar.active { opacity: 1; animation: vapi-wave 0.8s ease-in-out infinite; }
      .vapi-bar:nth-child(1) { animation-delay: 0.0s; height: 8px; }
      .vapi-bar:nth-child(2) { animation-delay: 0.1s; height: 16px; }
      .vapi-bar:nth-child(3) { animation-delay: 0.2s; height: 24px; }
      .vapi-bar:nth-child(4) { animation-delay: 0.3s; height: 32px; }
      .vapi-bar:nth-child(5) { animation-delay: 0.4s; height: 24px; }
      .vapi-bar:nth-child(6) { animation-delay: 0.5s; height: 16px; }
      .vapi-bar:nth-child(7) { animation-delay: 0.6s; height: 8px; }
      @keyframes vapi-wave {
        0%, 100% { transform: scaleY(0.4); }
        50%       { transform: scaleY(1.2); }
      }
      #vapi-status-text { color: rgba(255,255,255,0.7); font-size: 13px; text-align: center; }
      #vapi-call-btn {
        width: 100%; padding: 14px 20px;
        background: linear-gradient(135deg, #16B3A6 0%, #7FE3D8 50%, #16B3A6 100%);
        background-size: 200% 200%;
        border: none; border-radius: 10px; color: #0A1F2D;
        font-size: 14px; font-weight: 700; letter-spacing: 0.04em;
        text-transform: uppercase; cursor: pointer;
        display: flex; align-items: center; justify-content: center; gap: 10px;
        transition: opacity 0.2s ease, transform 0.15s ease, background-position 0.4s ease;
        margin-bottom: 10px;
      }
      #vapi-call-btn:hover {
        background-position: right center;
        transform: translateY(-1px);
        box-shadow: 0 4px 16px rgba(22, 179, 166,0.4);
      }
      #vapi-call-btn:active { transform: translateY(0); }
      #vapi-call-btn svg { width: 18px; height: 18px; fill: #0A1F2D; }
      #vapi-call-btn.calling { background: linear-gradient(135deg, #8b0000, #cc0000); color: #fff; }
      #vapi-call-btn.calling svg { fill: #fff; }
      #vapi-panel-footer {
        padding: 10px 18px 14px;
        text-align: center;
        border-top: 1px solid rgba(22, 179, 166,0.1);
      }
      #vapi-panel-footer a {
        color: rgba(22, 179, 166,0.5); font-size: 10px; text-decoration: none;
        letter-spacing: 0.06em; text-transform: uppercase; transition: color 0.2s ease;
      }
      #vapi-panel-footer a:hover { color: #16B3A6; }
      @media (max-width: 480px) {
        #vapi-panel { width: calc(100vw - 32px); left: 16px; bottom: 96px; }
        #vapi-widget-container { bottom: 20px; left: 16px; }
      }
    `;
    document.head.appendChild(style);

    // ── 2. Inject widget HTML ─────────────────────────────────────
    const container = document.createElement("div");
    container.id = "vapi-widget-container";
    container.innerHTML = `
      <div id="vapi-tooltip">Talk to The 808 AI Asset</div>
      <div id="vapi-panel">
        <div id="vapi-panel-header">
          <div id="vapi-panel-header-left">
            <div id="vapi-avatar">
              <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm-6 9a6 6 0 0 0 12 0h2a8 8 0 0 1-7 7.93V21h2v2H9v-2h2v-3.07A8 8 0 0 1 4 10h2z"/>
              </svg>
            </div>
            <div>
              <div id="vapi-panel-title">The 808 AI Asset</div>
              <div id="vapi-panel-subtitle">808 AI Group · AI Receptionist</div>
            </div>
          </div>
          <button id="vapi-close-btn" aria-label="Close">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        <div id="vapi-panel-body">
          <div id="vapi-status-area">
            <div id="vapi-waveform">
              <div class="vapi-bar"></div>
              <div class="vapi-bar"></div>
              <div class="vapi-bar"></div>
              <div class="vapi-bar"></div>
              <div class="vapi-bar"></div>
              <div class="vapi-bar"></div>
              <div class="vapi-bar"></div>
            </div>
            <div id="vapi-status-text">Click below to start your AI consultation</div>
          </div>
          <button id="vapi-call-btn">
            <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
            </svg>
            <span id="vapi-call-btn-text">Start AI Consultation</span>
          </button>
        </div>
        <div id="vapi-panel-footer">
          <a href="https://www.the808aigroup.com" target="_blank" rel="noopener">808aigroup.com · Powered by Vapi + ElevenLabs</a>
        </div>
      </div>
      <button id="vapi-trigger-btn" aria-label="Open AI Voice Assistant">
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 1a4 4 0 0 1 4 4v6a4 4 0 0 1-8 0V5a4 4 0 0 1 4-4zm-6 9a6 6 0 0 0 12 0h2a8 8 0 0 1-7 7.93V21h2v2H9v-2h2v-3.07A8 8 0 0 1 4 10h2z"/>
        </svg>
      </button>
    `;
    document.body.appendChild(container);

    // ── 3. Inject widget JS ───────────────────────────────────────
    const script = document.createElement("script");
    script.id = "vapi-widget-script";
    script.textContent = `
      (function() {
        var VAPI_PUBLIC_KEY  = "YOUR_VAPI_PUBLIC_KEY";
        var VAPI_ASSISTANT_ID = "YOUR_ASSISTANT_ID";

        var vapiInstance = null;
        var isCallActive = false;
        var panelOpen = false;

        function loadVapiSDK() {
          return new Promise(function(resolve, reject) {
            if (window.Vapi) { resolve(window.Vapi); return; }
            var s = document.createElement("script");
            s.src = "https://cdn.jsdelivr.net/npm/@vapi-ai/web@latest/dist/vapi.js";
            s.onload = function() { resolve(window.Vapi); };
            s.onerror = function() { reject(new Error("Failed to load Vapi SDK")); };
            document.head.appendChild(s);
          });
        }

        async function initVapi() {
          if (vapiInstance) return vapiInstance;
          try {
            var VapiSDK = await loadVapiSDK();
            vapiInstance = new VapiSDK(VAPI_PUBLIC_KEY);
            vapiInstance.on("call-start", function() { isCallActive = true; updateCallUI(true); });
            vapiInstance.on("call-end",   function() { isCallActive = false; updateCallUI(false); });
            vapiInstance.on("speech-start", function() {
              activateWaveform(true);
              document.getElementById("vapi-status-text").textContent = "The 808 AI Asset is speaking...";
            });
            vapiInstance.on("speech-end", function() {
              activateWaveform(false);
              document.getElementById("vapi-status-text").textContent = "Listening...";
            });
            vapiInstance.on("error", function(err) {
              console.error("Vapi error:", err);
              isCallActive = false;
              updateCallUI(false);
              document.getElementById("vapi-status-text").textContent = "Connection error. Please try again.";
            });
            return vapiInstance;
          } catch(err) {
            console.error("Vapi init error:", err);
            return null;
          }
        }

        window.vapiTogglePanel = function() {
          panelOpen = !panelOpen;
          document.getElementById("vapi-panel").style.display = panelOpen ? "block" : "none";
        };

        window.vapiToggleCall = async function() {
          var vapi = await initVapi();
          if (!vapi) {
            document.getElementById("vapi-status-text").textContent = "Unable to connect. Please refresh and try again.";
            return;
          }
          if (!isCallActive) {
            document.getElementById("vapi-status-text").textContent = "Connecting to The 808 AI Asset...";
            try { await vapi.start(VAPI_ASSISTANT_ID); }
            catch(err) {
              console.error("Call start error:", err);
              document.getElementById("vapi-status-text").textContent = "Failed to connect. Please try again.";
            }
          } else {
            vapi.stop();
            document.getElementById("vapi-status-text").textContent = "Call ended. Click below to start a new consultation.";
          }
        };

        function updateCallUI(active) {
          var btn = document.getElementById("vapi-call-btn");
          var btnText = document.getElementById("vapi-call-btn-text");
          var triggerBtn = document.getElementById("vapi-trigger-btn");
          if (active) {
            btn.classList.add("calling");
            btnText.textContent = "End Call";
            triggerBtn.style.background = "linear-gradient(135deg, #8b0000, #cc0000)";
            triggerBtn.querySelector("svg").style.fill = "#fff";
            document.getElementById("vapi-status-text").textContent = "Connected — say 'Aloha' to begin!";
            activateWaveform(true);
          } else {
            btn.classList.remove("calling");
            btnText.textContent = "Start AI Consultation";
            triggerBtn.style.background = "";
            triggerBtn.querySelector("svg").style.fill = "#0A1F2D";
            activateWaveform(false);
          }
        }

        function activateWaveform(active) {
          document.querySelectorAll(".vapi-bar").forEach(function(bar) {
            active ? bar.classList.add("active") : bar.classList.remove("active");
          });
        }

        // Wire up buttons after DOM is ready
        document.getElementById("vapi-trigger-btn").addEventListener("click", window.vapiTogglePanel);
        document.getElementById("vapi-call-btn").addEventListener("click", window.vapiToggleCall);
        document.getElementById("vapi-close-btn").addEventListener("click", function(e) {
          e.stopPropagation();
          panelOpen = false;
          document.getElementById("vapi-panel").style.display = "none";
          if (isCallActive && vapiInstance) vapiInstance.stop();
        });

        // Pre-load SDK 2 s after page load for faster first-call
        window.addEventListener("load", function() {
          setTimeout(loadVapiSDK, 2000);
        });
      })();
    `;
    document.body.appendChild(script);

    // ── 4. Cleanup on unmount ─────────────────────────────────────
    return () => {
      document.getElementById("vapi-widget-container")?.remove();
      document.getElementById("vapi-widget-styles")?.remove();
      document.getElementById("vapi-widget-script")?.remove();
    };
  }, []);

  return null; // renders nothing — all DOM is injected imperatively
}
