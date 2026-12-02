import { useEffect } from "react";

/**
 * VoiceBotWidget — "Talk to 808 AI" voice receptionist (ElevenLabs agent).
 * Loads /voice-widget.js, which renders a floating button bottom-right and a
 * panel with a close (X). The agent id is public; no API key in the browser.
 * Source: scripts/voice-widget/.
 */
export const VOICE_AGENT_ID = "agent_6801m8vqmwdef34babdp536hd9na";

export default function VoiceBotWidget() {
  useEffect(() => {
    if (document.querySelector("script[data-808-voice]")) return;
    const s = document.createElement("script");
    s.src = "/voice-widget.js";
    s.defer = true;
    s.setAttribute("data-808-voice", "");
    s.setAttribute("data-agent-id", VOICE_AGENT_ID);
    document.body.appendChild(s);
  }, []);

  return null;
}
