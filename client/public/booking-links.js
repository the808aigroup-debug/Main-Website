(function () {
  function apply() {
    var url = window.BOOKING_URL;
    if (!url) return;
    var nodes = document.querySelectorAll('a[href="#booking"]');
    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      if (a.dataset.bookingBound === "1") continue;
      a.dataset.bookingBound = "1";
      a.href = url;
      a.removeAttribute("target");
      a.rel = "noopener";
    }
  }
  window.applyBookingLinks = apply;
  apply();
  document.addEventListener("DOMContentLoaded", apply);
  window.addEventListener("load", apply);
  if (window.MutationObserver) {
    new MutationObserver(apply).observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }
})();
