// Booking URL comes from the snapshot brand. Empty stays empty.
// This demo does not point buttons at a live calendar.
window.BOOKING_URL = "";
fetch("/api/ai-visibility-config")
  .then(function (response) { return response.ok ? response.json() : null; })
  .then(function (json) {
    if (!json || !json.bookingUrl) return;
    window.BOOKING_URL = json.bookingUrl;
    if (typeof window.applyBookingLinks === "function") window.applyBookingLinks();
  })
  .catch(function () {});
