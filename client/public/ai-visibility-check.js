(function () {
  if (window.__aiVisibilityCheck) return;
  window.__aiVisibilityCheck = true;

  var LABEL = "Free listing media check";
  var config = {
    areaLabel: "Region",
    areas: ["Coast", "Harbor", "Inland", "Metro", "Not sure yet"],
    privacyUrl: "/privacy-policy",
    smsTermsUrl: "/sms-terms",
    consentText: "I agree to receive text messages from Salty Trades Media at the mobile number above, including updates about my request, appointment reminders, and occasional offers. Message frequency varies. Message and data rates may apply. Reply STOP to opt out at any time or HELP for help. Consent is not a condition of any purchase. Checking this box does not send a text from this website.",
    accent: "#F2C230",
    ink: "#0A1F2D",
    color: "#0A1F2D",
    salt: "#F7F3E6",
    agencyName: "Salty Trades Media",
  };
  var variant = "";
  var lastFocus = null;
  var root = null;

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === "text") node.textContent = attrs[key];
      else if (key === "html") node.innerHTML = attrs[key];
      else node.setAttribute(key, attrs[key]);
    });
    (children || []).forEach(function (child) {
      if (child) node.appendChild(child);
    });
    return node;
  }

  function makeButton() {
    var button = el("button", { type: "button", class: "btn-gold aiv-cta", "data-ai-visibility-cta": "1" });
    button.textContent = LABEL;
    button.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      openModal();
    });
    return button;
  }

  function isNarrow() {
    return window.matchMedia("(max-width: 800px)").matches;
  }

  function saltyOn() {
    return document.documentElement.getAttribute("data-site") === "salty";
  }

  function clearInjected() {
    document.querySelectorAll("[data-ai-visibility-bar]").forEach(function (node) { node.remove(); });
    document.querySelectorAll("[data-ai-visibility-cta]").forEach(function (node) {
      if (!node.hasAttribute("data-ai-visibility-open")) node.remove();
    });
  }

  function inject() {
    if (!saltyOn()) {
      clearInjected();
      return;
    }
    if (document.querySelector("[data-ai-visibility-open]")) {
      document.querySelectorAll("[data-ai-visibility-bar]").forEach(function (node) { node.remove(); });
      document.querySelectorAll("[data-ai-visibility-cta]").forEach(function (node) {
        if (!node.hasAttribute("data-ai-visibility-open")) node.remove();
      });
      return;
    }
    ensureStyles();
    var links = document.querySelectorAll('a[href="/free-ai-answer-snapshot"]');
    if (isNarrow()) {
      document.querySelectorAll(".nav-cta > [data-ai-visibility-cta]").forEach(function (node) { node.remove(); });
      placeNextToLinks(links);
      ensureMobileBar();
      return;
    }
    document.querySelectorAll("[data-ai-visibility-bar]").forEach(function (node) { node.remove(); });
    placeNextToLinks(links);
    if (!document.querySelector("header [data-ai-visibility-cta], .site-header [data-ai-visibility-cta], .bar [data-ai-visibility-cta]")) {
      var headerSlot = document.querySelector("header .nav-buttons, header .nav-cta, header .nav-inner, .site-header .nav-buttons, .site-header .nav-inner");
      if (headerSlot && !headerSlot.querySelector("[data-ai-visibility-cta]")) headerSlot.appendChild(makeButton());
    }
    ensureHero();
  }

  function placeNextToLinks(links) {
    var placed = 0;
    links.forEach(function (anchor) {
      if (placed >= 4 || anchor.closest("footer") || anchor.closest(".nav-cta")) return;
      var parent = anchor.parentElement;
      if (!parent || parent.querySelector("[data-ai-visibility-cta]")) return;
      var button = makeButton();
      if (isNarrow()) button.style.width = "100%";
      parent.insertBefore(button, anchor);
      placed += 1;
    });
  }

  function ensureMobileBar() {
    if (document.querySelector("[data-ai-visibility-bar]")) return;
    if (document.querySelector("header [data-ai-visibility-cta]")) return;
    var header = document.querySelector("header.site-header, header");
    if (!header) return;
    var bar = document.createElement("div");
    bar.setAttribute("data-ai-visibility-bar", "1");
    var button = makeButton();
    button.style.width = "100%";
    bar.appendChild(button);
    var fixed = window.getComputedStyle(header).position === "fixed";
    if (!fixed) {
      bar.style.cssText = "background:var(--aiv-color,#1A2C30);padding:12px 16px;";
      header.insertAdjacentElement("afterend", bar);
      return;
    }
    var top = Math.round(header.getBoundingClientRect().bottom);
    bar.style.cssText = "position:fixed;left:0;right:0;z-index:1001;background:var(--aiv-color,#1A2C30);padding:8px 16px;box-sizing:border-box;top:" + top + "px;";
    document.body.appendChild(bar);
  }

  function ensureHero() {
    var hero = document.querySelector(".hero .in, .hero-content");
    if (!hero) return;
    if (hero.querySelector("[data-ai-visibility-cta], [data-ai-visibility-open]")) return;
    var button = makeButton();
    button.style.marginTop = "16px";
    if (isNarrow()) button.style.width = "100%";
    hero.appendChild(button);
  }

  function ensureStyles() {
    if (document.getElementById("aiv-styles")) return;
    var style = el("style", { id: "aiv-styles" });
    style.textContent = [
      ".aiv-cta{font-family:Inter,system-ui,sans-serif;font-weight:700;letter-spacing:.08em;text-transform:uppercase;background:var(--aiv-accent,#F2C230);color:#0A1F2D;border:0;padding:12px 14px;cursor:pointer;max-width:100%;white-space:normal;text-align:center !important;line-height:1.3;font-size:13px;display:inline-flex;align-items:center;justify-content:center}",
      ".aiv-cta:hover{filter:brightness(.96)}",
      ".aiv-cta:focus-visible{outline:3px solid var(--aiv-salt,#F4EFE6);outline-offset:3px}",
      ".aiv-root{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;background:rgba(26,44,48,.72)}",
      "html.aiv-lock #v808-root{display:none !important}",
      ".aiv-dialog{width:min(560px,100%);max-width:100%;margin:auto;background:#fff;color:var(--aiv-ink,#0A1F2D);padding:22px 18px 18px;box-shadow:0 24px 70px rgba(10,31,45,.28);max-height:calc(100dvh - 24px);overflow:auto;overflow-x:hidden;font-family:Inter,system-ui,sans-serif;border-top:4px solid var(--aiv-accent,#F2C230)}",
      ".aiv-dialog *{box-sizing:border-box;max-width:100%}",
      ".aiv-kicker{font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;margin:0 0 6px;color:var(--aiv-accent,#3F5C49)}",
      ".aiv-dialog h2{font-family:Anton,Impact,sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:.01em;font-size:clamp(32px,6vw,44px);line-height:1.05;margin:0 0 8px}",
      ".aiv-dialog p{margin:0 0 12px;line-height:1.5}",
      ".aiv-choice{display:flex;flex-direction:column;gap:10px}",
      ".aiv-choice button,.aiv-submit{width:100%;text-align:left;background:var(--aiv-color,#1A2C30);color:#F7F3EB;border:0;border-left:4px solid var(--aiv-accent,#3F5C49);padding:14px;font:inherit;font-weight:700;cursor:pointer}",
      ".aiv-choice button:hover,.aiv-choice button:focus-visible{background:var(--aiv-accent,#F2C230);color:#0A1F2D}",
      ".aiv-choice button small{display:block;font-weight:400;opacity:.85;margin-top:4px}",
      ".aiv-submit{text-align:center;text-transform:uppercase;letter-spacing:.08em;background:var(--aiv-accent,#F2C230);color:#0A1F2D;border-left:0}",
      ".aiv-submit:focus-visible,.aiv-choice button:focus-visible,.aiv-x:focus-visible,.aiv-back:focus-visible{outline:3px solid var(--aiv-color,#1A2C30);outline-offset:2px}",
      ".aiv-field{display:block;margin:0 0 12px}",
      ".aiv-field span{display:block;font-weight:700;font-size:14px;margin-bottom:4px}",
      ".aiv-field input,.aiv-field select{width:100%;font:inherit;padding:12px;border:1px solid #C9C1B4;background:#fff;color:var(--aiv-ink,#1C2421)}",
      ".aiv-field input:focus-visible,.aiv-field select:focus-visible{outline:3px solid var(--aiv-accent,#3F5C49);outline-offset:1px}",
      ".aiv-consent{display:flex;gap:10px;align-items:flex-start;background:#fff;border:1px solid #DDD8CE;padding:12px;margin:0 0 14px}",
      ".aiv-consent input{width:22px;height:22px;flex:0 0 auto;margin-top:2px;accent-color:var(--aiv-ink,#1C2421)}",
      ".aiv-consent label{font-size:14px;line-height:1.45}",
      ".aiv-back,.aiv-x{background:transparent;border:0;color:var(--aiv-ink,#1C2421);font:inherit;cursor:pointer;padding:0}",
      ".aiv-x{float:right;font-size:28px;line-height:1}",
      ".aiv-error{background:#F3E4E1;color:#3A1212;padding:10px;margin:0 0 12px}",
      ".aiv-hp{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}",
      "html.aiv-lock,html.aiv-lock body{overflow:hidden;max-width:100%}",
      "@media (prefers-reduced-motion: reduce){.aiv-choice button,.aiv-submit,.aiv-cta{transition:none}}",
    ].join("");
    document.head.appendChild(style);
  }

  function openModal() {
    ensureStyles();
    if (!root) root = buildModal();
    variant = "";
    showStep("choose");
    lastFocus = document.activeElement;
    root.hidden = false;
    document.documentElement.classList.add("aiv-lock");
    setWidgetHidden(true);
    var first = root.querySelector("[data-aiv-choice]");
    if (first) first.focus();
  }

  function closeModal() {
    if (!root) return;
    root.hidden = true;
    document.documentElement.classList.remove("aiv-lock");
    setWidgetHidden(false);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function setWidgetHidden(hidden) {
    var widget = document.getElementById("v808-root");
    if (widget) widget.style.display = hidden ? "none" : "";
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: "aiv-lock", open: hidden }, window.location.origin);
      }
    } catch (err) {}
  }

  function buildModal() {
    var dialog = el("div", { class: "aiv-dialog", role: "dialog", "aria-modal": "true", "aria-labelledby": "aiv-title", tabindex: "-1" });
    var close = el("button", { type: "button", class: "aiv-x", "aria-label": "Close" });
    close.textContent = "×";
    close.addEventListener("click", closeModal);
    var kicker = el("p", { class: "aiv-kicker", "data-aiv-kicker": "1" });
    kicker.textContent = config.agencyName || "AI Visibility Check";
    var title = el("h2", { id: "aiv-title" });
    title.textContent = "See your listing media check";
    var choose = el("div", { "data-aiv-step": "choose" });
    choose.appendChild(el("p", { text: "Which sample do you want? This is the version we will save with your request. It is a labeled sample, not a live look at a listing." }));
    var choices = el("div", { class: "aiv-choice" });
    choices.appendChild(choiceButton("A", "See how the photos read", "A labeled sample of a photo pass. Not a live listing."));
    choices.appendChild(choiceButton("B", "See what the first cut shows", "A labeled sample of a tour pass. Not a promise of more showings."));
    choose.appendChild(choices);
    var formStep = el("div", { "data-aiv-step": "form", hidden: "" });
    var back = el("button", { type: "button", class: "aiv-back" });
    back.textContent = "Back";
    back.addEventListener("click", function () { showStep("choose"); });
    var picked = el("p", { "data-aiv-picked": "1" });
    var form = el("form", { id: "aiv-form", novalidate: "novalidate" });
    form.appendChild(field("text", "aiv-name", "Name", "name"));
    form.appendChild(field("email", "aiv-email", "Email", "email"));
    form.appendChild(field("tel", "aiv-phone", "Phone", "tel"));
    form.appendChild(field("text", "aiv-business", "Property address", "street-address"));
    form.appendChild(areaField());
    var consent = el("div", { class: "aiv-consent" });
    var box = el("input", { type: "checkbox", id: "aiv-sms", name: "smsConsent" });
    var consentLabel = el("label", { for: "aiv-sms", "data-aiv-consent": "1" });
    consent.appendChild(box);
    consent.appendChild(consentLabel);
    form.appendChild(consent);
    var honey = el("div", { class: "aiv-hp", "aria-hidden": "true" });
    honey.appendChild(el("label", { for: "aiv-company", text: "Leave this empty" }));
    honey.appendChild(el("input", { type: "text", id: "aiv-company", name: "companyWebsite", tabindex: "-1", autocomplete: "off" }));
    form.appendChild(honey);
    var error = el("div", { class: "aiv-error", "data-aiv-error": "1", role: "alert", hidden: "" });
    form.appendChild(error);
    var submit = el("button", { type: "submit", class: "aiv-submit" });
    submit.textContent = "Build my report";
    form.appendChild(submit);
    form.addEventListener("submit", onSubmit);
    formStep.appendChild(back);
    formStep.appendChild(picked);
    formStep.appendChild(form);
    dialog.appendChild(close);
    dialog.appendChild(kicker);
    dialog.appendChild(title);
    dialog.appendChild(choose);
    dialog.appendChild(formStep);
    dialog.addEventListener("keydown", trap);
    var wrap = el("div", { class: "aiv-root", hidden: "" });
    wrap.addEventListener("click", function (event) {
      if (event.target === wrap) closeModal();
    });
    wrap.appendChild(dialog);
    document.body.appendChild(wrap);
    fillConsent();
    fillAreas();
    return wrap;
  }

  function choiceButton(value, label, detail) {
    var button = el("button", { type: "button", "data-aiv-choice": value });
    button.appendChild(document.createTextNode(label));
    button.appendChild(el("small", { text: detail }));
    button.addEventListener("click", function () {
      variant = value;
      var picked = root.querySelector("[data-aiv-picked]");
      picked.textContent = value === "A" ? "Photo sample. Same form either way." : "Tour sample. Same form either way.";
      showStep("form");
      var name = document.getElementById("aiv-name");
      if (name) name.focus();
    });
    return button;
  }

  function field(type, id, label, auto) {
    var wrap = el("label", { class: "aiv-field" });
    wrap.appendChild(el("span", { text: label }));
    wrap.appendChild(el("input", { type: type, id: id, name: id, autocomplete: auto, required: "required" }));
    return wrap;
  }

  function areaField() {
    var wrap = el("label", { class: "aiv-field" });
    wrap.appendChild(el("span", { text: config.areaLabel, "data-aiv-area-label": "1" }));
    var select = el("select", { id: "aiv-island", name: "island", required: "required" });
    select.appendChild(el("option", { value: "", text: "Choose" }));
    wrap.appendChild(select);
    return wrap;
  }

  function fillAreas() {
    var select = document.getElementById("aiv-island");
    var label = document.querySelector("[data-aiv-area-label]");
    if (label) label.textContent = config.areaLabel;
    if (!select) return;
    var current = select.value;
    select.replaceChildren();
    select.appendChild(el("option", { value: "", text: "Choose" }));
    config.areas.forEach(function (area) {
      select.appendChild(el("option", { value: area, text: area }));
    });
    if (current) select.value = current;
  }

  function fillConsent() {
    var label = document.querySelector("[data-aiv-consent]");
    if (!label) return;
    label.replaceChildren();
    label.appendChild(document.createTextNode(config.consentText + " "));
    var privacy = el("a", { href: config.privacyUrl });
    privacy.textContent = "Privacy Policy";
    var terms = el("a", { href: config.smsTermsUrl });
    terms.textContent = "SMS Terms";
    label.appendChild(privacy);
    label.appendChild(document.createTextNode(" · "));
    label.appendChild(terms);
    label.appendChild(document.createTextNode("."));
  }

  function showStep(name) {
    root.querySelectorAll("[data-aiv-step]").forEach(function (step) {
      if (step.getAttribute("data-aiv-step") === name) step.removeAttribute("hidden");
      else step.setAttribute("hidden", "");
    });
    var error = root.querySelector("[data-aiv-error]");
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }
  }

  function trap(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeModal();
      return;
    }
    if (event.key !== "Tab") return;
    var dialog = root.querySelector(".aiv-dialog");
    var nodes = Array.prototype.filter.call(dialog.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])"), function (node) {
      return !node.closest("[hidden]") && node.tabIndex !== -1 && node.offsetParent !== null;
    });
    if (!nodes.length) return;
    var first = nodes[0];
    var last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function onSubmit(event) {
    event.preventDefault();
    var error = root.querySelector("[data-aiv-error]");
    var button = root.querySelector(".aiv-submit");
    function say(message) {
      error.hidden = false;
      error.textContent = message;
    }
    var payload = {
      variant: variant,
      firstName: valueOf("aiv-name"),
      email: valueOf("aiv-email"),
      phone: valueOf("aiv-phone"),
      businessName: valueOf("aiv-business"),
      island: valueOf("aiv-island"),
      smsConsent: document.getElementById("aiv-sms").checked,
      companyWebsite: valueOf("aiv-company"),
    };
    if (!payload.variant) return say("Choose a photo pass or a tour pass first.");
    if (payload.firstName.length < 2 || !payload.email || payload.phone.replace(/\D/g, "").length < 10 || payload.businessName.length < 2 || !payload.island) {
      return say("Add your name, email, phone, property address, and " + config.areaLabel.toLowerCase() + ".");
    }
    button.disabled = true;
    say("Building your report…");
    fetch("/api/ai-visibility", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (json) {
          return { ok: response.ok && json.ok, json: json };
        });
      })
      .then(function (result) {
        if (!result.ok) {
          button.disabled = false;
          say((result.json && result.json.error) || "Something went wrong. Please try again.");
          return;
        }
        var done = root.querySelector("[data-aiv-step='done']");
        if (!done) {
          done = el("div", { "data-aiv-step": "done" });
          done.appendChild(el("p", { text: "We have your name, email, and property address. Your sample is a labeled example." }));
          var book = el("a", { class: "aiv-submit", href: "/book", style: "display:block;text-align:center;text-decoration:none" });
          book.textContent = "Book the Shoot";
          done.appendChild(book);
          root.querySelector(".aiv-dialog").appendChild(done);
        }
        showStep("done");
      })
      .catch(function () {
        button.disabled = false;
        say("Something went wrong. Please try again.");
      });
  }

  function valueOf(id) {
    var node = document.getElementById(id);
    return node ? String(node.value || "").trim() : "";
  }

  function applyTheme() {
    var rootStyle = document.documentElement.style;
    rootStyle.setProperty("--aiv-accent", config.accent || "#F2C230");
    rootStyle.setProperty("--aiv-ink", config.ink || "#0A1F2D");
    rootStyle.setProperty("--aiv-color", config.color || "#0A1F2D");
    rootStyle.setProperty("--aiv-salt", config.salt || "#F7F3E6");
  }

  function boot() {
    applyTheme();
    inject();
    var observer = new MutationObserver(function () { inject(); });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    fetch("/api/ai-visibility-config")
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (json) {
        if (!json) return;
        if (Array.isArray(json.areas) && json.areas.length) config.areas = json.areas;
        if (json.areaLabel) config.areaLabel = json.areaLabel;
        if (json.consentText) config.consentText = json.consentText;
        if (json.privacyUrl) config.privacyUrl = json.privacyUrl;
        if (json.smsTermsUrl) config.smsTermsUrl = json.smsTermsUrl;
        if (json.accent) config.accent = json.accent;
        if (json.ink) config.ink = json.ink;
        if (json.color) config.color = json.color;
        if (json.salt) config.salt = json.salt;
        if (json.agencyName) config.agencyName = json.agencyName;
        applyTheme();
        var kickerNode = document.querySelector("[data-aiv-kicker]");
        if (kickerNode) kickerNode.textContent = config.agencyName;
        if (root) {
          fillAreas();
          fillConsent();
        }
      })
      .catch(function () {});
    document.addEventListener("click", function (event) {
      var opener = event.target && event.target.closest && event.target.closest("[data-ai-visibility-open]");
      if (!opener) return;
      event.preventDefault();
      openModal();
    });
    window.addEventListener("message", function (event) {
      if (event.origin !== window.location.origin) return;
      if (!event.data || event.data.type !== "aiv-lock") return;
      document.documentElement.classList.toggle("aiv-lock", !!event.data.open);
      var widget = document.getElementById("v808-root");
      if (widget) widget.style.display = event.data.open ? "none" : "";
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
