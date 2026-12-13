// 808 Voice Demo Module - conversion tracking. Sends to Umami (window.umami.track), dataLayer (GTM/GA4) and a debug log.
var fired = {};
export var EVENTS = ["demo_industry_selected", "demo_started", "demo_completed", "demo_booking_clicked", "strategy_call_booked"];
export function track(name, props, opts) {
  props = props || {};
  if (opts && opts.once) { if (fired[name]) return false; fired[name] = true; }
  var payload = Object.assign({ module: "808-voice-demo" }, props);
  try { if (window.umami && typeof window.umami.track === "function") window.umami.track(name, payload); } catch (e) {}
  try { if (Array.isArray(window.dataLayer)) window.dataLayer.push(Object.assign({ event: name }, payload)); } catch (e) {}
  window.__vdmEvents = window.__vdmEvents || [];
  window.__vdmEvents.push({ name: name, props: payload, t: Date.now() });
  try { window.dispatchEvent(new CustomEvent("vdm:track", { detail: { name: name, props: payload } })); } catch (e) {}
  return true;
}
// strategy_call_booked: the LeadConnector booking widget (iframe) posts messages to the parent window.
// We only count it when a message from a LeadConnector/808 origin looks like a completed booking.
var BOOKING_ORIGINS = /(^|\.)(leadconnectorhq\.com|msgsndr\.com|the808aigroup\.com|gohighlevel\.com)$/i;
var BOOKED = /(booking|appointment|calendar)[\s_\-:]*(complete|completed|success|successful|confirmed|booked|scheduled)|msgsndr-booking-complete|appointment_booked/i;
export function listenForBooking(extra) {
  window.addEventListener("message", function (ev) {
    var host = ""; try { host = new URL(ev.origin).hostname; } catch (e) { return; }
    if (!BOOKING_ORIGINS.test(host)) return;
    var s = ""; try { s = typeof ev.data === "string" ? ev.data : JSON.stringify(ev.data); } catch (e) { return; }
    if (BOOKED.test(s)) track("strategy_call_booked", Object.assign({ source: "ghl_booking_widget", origin: host }, extra ? extra() : {}), { once: true });
  });
  // Thank-you page fallback: if the calendar redirects to a page with ?vdm_booked=1 (or #booked), count it once.
  if (/[?&]vdm_booked=1/.test(location.search) || location.hash === "#booked") track("strategy_call_booked", { source: "thank_you_redirect" }, { once: true });
}
