#!/usr/bin/env node
/**
 * inject-widget.mjs
 * Adds the "Talk to 808 AI" voice receptionist (ElevenLabs) script tag to every
 * static GEO HTML file in geo-pages-source/. Safe to re-run.
 * Widget source: scripts/voice-widget/. Output: client/public/voice-widget.js.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const geoDir = path.resolve(__dirname, '..', 'geo-pages-source');
const AGENT_ID = 'agent_6801m8vqmwdef34babdp536hd9na';
const TAG = `<script src="/voice-widget.js" defer data-808-voice data-agent-id="${AGENT_ID}"></script>`;

for (const f of fs.readdirSync(geoDir).filter((n) => n.endsWith('.html'))) {
  const p = path.join(geoDir, f);
  let html = fs.readFileSync(p, 'utf8');
  if (html.includes('data-808-voice')) { console.log(`skip ${f}`); continue; }
  html = html.replace('</body>', `${TAG}\n</body>`);
  fs.writeFileSync(p, html, 'utf8');
  console.log(`injected ${f}`);
}
