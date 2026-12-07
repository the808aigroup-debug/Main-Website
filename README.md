# 808 AI Group website

The ElevenLabs post-call webhook is `api/elevenlabs-post-call.js`. It verifies the webhook signature, logs Mikey calls on the 808 GoHighLevel account, and posts a Slack notification for Mikey and for Caddie. It does not send texts, emails, or calls, and it does not write personal-line callers to GoHighLevel.

Set these names in the host environment. Values stay out of the repo. See `.env.example` for the same list.

- `ELEVENLABS_WEBHOOK_SECRET`
- `ELEVENLABS_MIKEY_AGENT_ID` (optional; defaults to the current Mikey agent)
- `ELEVENLABS_PERSONAL_AGENT_ID`
- `GHL_PRIVATE_TOKEN`
- `GHL_LOCATION_ID` (optional)
- `SLACK_808_CALLS_WEBHOOK_URL`
- `SLACK_PERSONAL_CALLS_WEBHOOK_URL`

Run the webhook tests with `node --test` or `pnpm test`.
