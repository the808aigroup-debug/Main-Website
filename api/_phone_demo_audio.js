
// Call recording upload for the 808 Agency Phone Demo -> Slack #ai-receptionist-summary (C0CT0ADDL6M).
// Fetches the MP3 from ElevenLabs and uploads it with Slack's external upload flow
// (files.getUploadURLExternal -> POST bytes -> files.completeUploadExternal), threaded under the
// call summary when the summary was posted with a bot token (chat.postMessage returns its ts).
// Every function here is non-fatal: failures return a short status and never throw.
//
// Env var NAMES (values live only in Vercel):
//   SLACK_BOT_TOKEN     Slack bot token with chat:write + files:write, bot invited to the channel
//   ELEVENLABS_API_KEY  reads the conversation recording

export const PHONE_DEMO_SLACK_CHANNEL = "C0CT0ADDL6M";
const SLACK_API = "https://slack.com/api/";
const ELEVENLABS_API = "https://api.elevenlabs.io/v1/convai/conversations/";
const MAX_AUDIO_BYTES = 40 * 1024 * 1024;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const envStr = (k) => String(process.env[k] || "").trim();

export function slackBotConfigured() {
  return Boolean(envStr("SLACK_BOT_TOKEN"));
}

async function slackApi(method, params, { json = false, timeoutMs = 6000 } = {}) {
  const token = envStr("SLACK_BOT_TOKEN");
  const res = await fetch(SLACK_API + method, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": json ? "application/json; charset=utf-8" : "application/x-www-form-urlencoded",
    },
    body: json ? JSON.stringify(params) : new URLSearchParams(params).toString(),
    signal: AbortSignal.timeout(timeoutMs),
  });
  let data = {};
  try { data = await res.json(); } catch (_) {}
  return { ok: res.ok && data && data.ok === true, status: res.status, data: data || {} };
}

// Posts with the bot token so we get the message ts for threading. Returns { status, ts }.
export async function postSummaryWithBot(text, channel = PHONE_DEMO_SLACK_CHANNEL) {
  if (!slackBotConfigured()) return { status: "not_configured", ts: null };
  try {
    const r = await slackApi("chat.postMessage", { channel, text, unfurl_links: false, unfurl_media: false }, { json: true });
    if (!r.ok) {
      console.error("Slack bot post failed: " + String((r.data && r.data.error) || r.status).slice(0, 80));
      return { status: "failed", ts: null };
    }
    return { status: "sent", ts: r.data.ts || null };
  } catch (e) {
    console.error("Slack bot post failed");
    return { status: "failed", ts: null };
  }
}

// Short follow-up note (e.g. why the recording could not be attached). Never throws.
export async function postNoteWithBot(text, { channel = PHONE_DEMO_SLACK_CHANNEL, threadTs = null } = {}) {
  if (!slackBotConfigured()) return "not_configured";
  try {
    const params = { channel, text, unfurl_links: false };
    if (threadTs) params.thread_ts = threadTs;
    const r = await slackApi("chat.postMessage", params, { json: true });
    return r.ok ? "sent" : "failed";
  } catch (_) {
    return "failed";
  }
}

// Downloads the MP3. Retries briefly while ElevenLabs is still finalizing the recording.
export async function fetchConversationAudio(conversationId, { deadline = Date.now() + 12000, delays = [0, 1500, 3000] } = {}) {
  const apiKey = envStr("ELEVENLABS_API_KEY");
  if (!apiKey) return { ok: false, reason: "elevenlabs_key_missing" };
  if (!/^conv_[A-Za-z0-9]{6,80}$/.test(String(conversationId || ""))) return { ok: false, reason: "bad_conversation_id" };
  let last = "unknown";
  for (const d of delays) {
    if (d) {
      if (Date.now() + d + 1500 > deadline) break;
      await sleep(d);
    }
    const remaining = deadline - Date.now();
    if (remaining < 1000) break;
    try {
      const res = await fetch(ELEVENLABS_API + encodeURIComponent(conversationId) + "/audio", {
        headers: { "xi-api-key": apiKey },
        signal: AbortSignal.timeout(Math.min(8000, remaining)),
      });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 1000 && buf.length <= MAX_AUDIO_BYTES) return { ok: true, buffer: buf };
        last = buf.length > MAX_AUDIO_BYTES ? "audio_too_large" : "audio_empty";
        continue;
      }
      last = "elevenlabs_" + res.status;
      if (![404, 409, 422, 425, 429, 500, 502, 503, 504].includes(res.status)) break;
    } catch (e) {
      last = e && e.name === "TimeoutError" ? "elevenlabs_timeout" : "elevenlabs_error";
    }
  }
  return { ok: false, reason: last };
}

export async function uploadAudioToSlack(buffer, { filename, title, channel = PHONE_DEMO_SLACK_CHANNEL, threadTs = null, deadline = Date.now() + 12000 } = {}) {
  if (!slackBotConfigured()) return { ok: false, reason: "slack_bot_token_missing" };
  const left = () => Math.max(1000, Math.min(10000, deadline - Date.now()));
  try {
    const u = await slackApi("files.getUploadURLExternal", { filename, length: String(buffer.length) }, { timeoutMs: left() });
    if (!u.ok || !u.data.upload_url || !u.data.file_id) {
      return { ok: false, reason: "slack_" + String(u.data.error || u.status) };
    }
    const put = await fetch(u.data.upload_url, {
      method: "POST",
      headers: { "Content-Type": "audio/mpeg" },
      body: buffer,
      signal: AbortSignal.timeout(left()),
    });
    if (!put.ok) return { ok: false, reason: "slack_upload_" + put.status };
    const done = { files: [{ id: u.data.file_id, title: title || filename }], channel_id: channel };
    if (threadTs) done.thread_ts = threadTs;
    const c = await slackApi("files.completeUploadExternal", done, { json: true, timeoutMs: left() });
    if (!c.ok) return { ok: false, reason: "slack_" + String(c.data.error || c.status) };
    return { ok: true, fileId: u.data.file_id };
  } catch (e) {
    return { ok: false, reason: e && e.name === "TimeoutError" ? "slack_timeout" : "slack_error" };
  }
}

export function audioFailureNote(reason) {
  const r = String(reason || "");
  let why = "upload failed";
  if (r === "slack_bot_token_missing") why = "Slack bot token not configured";
  else if (r === "elevenlabs_key_missing") why = "ElevenLabs API key not configured";
  else if (/missing_scope/.test(r)) why = "Slack bot is missing the files:write permission";
  else if (/not_in_channel|channel_not_found/.test(r)) why = "Slack bot is not in this channel";
  else if (/invalid_auth|not_authed|token_revoked/.test(r)) why = "Slack bot token was rejected";
  else if (/^elevenlabs_/.test(r) || r === "audio_empty") why = "recording not available from ElevenLabs yet";
  return ":studio_microphone: Recording not attached (" + why + "). Use the ElevenLabs link in the summary above.";
}

// Full non-fatal flow. Returns a status object for the webhook response.
export async function attachRecording({ conversationId, label = "", threadTs = null, budgetMs = 20000 }) {
  const deadline = Date.now() + budgetMs;
  try {
    if (!slackBotConfigured()) return { audio: "skipped", reason: "slack_bot_token_missing" };
    const a = await fetchConversationAudio(conversationId, { deadline: deadline - 6000 });
    if (!a.ok) return { audio: "failed", reason: a.reason };
    const safeId = String(conversationId).replace(/[^A-Za-z0-9_]/g, "");
    const up = await uploadAudioToSlack(a.buffer, {
      filename: "808-phone-demo-" + safeId + ".mp3",
      title: "Call recording" + (label ? " - " + label : ""),
      threadTs,
      deadline,
    });
    return up.ok ? { audio: "uploaded", bytes: a.buffer.length } : { audio: "failed", reason: up.reason };
  } catch (_) {
    return { audio: "failed", reason: "unexpected" };
  }
}
