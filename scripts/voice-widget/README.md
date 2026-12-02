# "Talk to 808 AI" voice receptionist widget

Source for `client/public/voice-widget.js` (button + panel, ~8 KB) and
`client/public/voice-widget-sdk.js` (ElevenLabs Agents client SDK, loaded only
when a visitor taps "Start talking").

The agent id is public (set `data-agent-id` on the script tag). No API key is
used in the browser. Lock the agent to the site's domains in ElevenLabs
(Agent > Security > Allowlist) before going live.

Rebuild:

```bash
npm i @elevenlabs/client esbuild
npx esbuild sdk-entry.js --bundle --format=esm --minify --target=es2020 --outfile=../../client/public/voice-widget-sdk.js
npx esbuild widget.js --minify --target=es2020 --outfile=../../client/public/voice-widget.js
```
