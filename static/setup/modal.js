(() => {
  const params = new URLSearchParams(location.search);
  if (params.has("panel") && parent !== window) return;

  const phone =
    /Android|iPhone|iPad/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const windows = !phone && /Windows NT/.test(navigator.userAgent);
  const installer =
    "https://github.com/Radot1/pospal-artifacts/releases/latest/download/POSPal-win-Setup.exe";
  const selector =
    'a[href^="/download/"],a[href*="POSPal-win-Setup.exe"],.cc-share,.save-link';
  const actions = new Set(document.querySelectorAll(selector));
  const root = document.documentElement;
  let active;

  if (!windows) root.classList.add("handoff", "cc-handoff");
  for (const action of actions) {
    if (action.matches("#retry,#manual,#scan")) {
      actions.delete(action);
      continue;
    }
    action.setAttribute("aria-haspopup", "dialog");
    if (windows && action.tagName === "A") {
      action.href = installer;
      action.target = "_blank";
      action.relList.add("noopener");
    } else if (!windows) {
      if (action.tagName === "A") action.href = "/download/";
      if (
        action.matches(".cc-share,.save-link") ||
        (!action.children.length &&
          /Κατέβασε|Λήψη|Ξεκίνα/.test(action.textContent))
      ) {
        action.textContent = "Πώς να ξεκινήσεις";
      }
    }
  }

  function openPanel(trigger) {
    if (active) return;
    const dialog = document.createElement("dialog");
    const frame = document.createElement("iframe");
    const y = scrollY,
      x = scrollX;
    const qr =
      /^\/(?:guides\/)?qr-menu\//.test(location.pathname) ||
      ((location.pathname.startsWith("/download/") || location.pathname === "/guides/windows-installation/") &&
        new URLSearchParams(location.search).get("mode") === "qr");
    const url = new URL("/download/", location.origin);
    url.searchParams.set("panel", "1");
    url.searchParams.set("mode", qr ? "qr" : "orders");
    if (windows) {
      url.searchParams.set("requested", "1");
      url.hash = "setup";
    }
    dialog.id = "pospal-setup";
    dialog.classList.toggle("sheet", phone);
    frame.title = "Οδηγίες εγκατάστασης POSPal";
    dialog.setAttribute("aria-label", frame.title);
    frame.allow = "autoplay; fullscreen; clipboard-write; web-share";
    frame.src = url.href;
    active = { dialog, frame, trigger };
    dialog.append(frame);
    document.body.append(dialog);
    dialog.addEventListener("close", () => {
      dialog.remove();
      active = null;
      trigger.focus({ preventScroll: true });
      window.scrollTo({ top: y, left: x, behavior: "instant" });
    });
    dialog.onclick = (event) => {
      if (event.target === dialog) dialog.close();
    };
    dialog.showModal();
  }

  // Show the existing consent controls above the active guide without losing its step.
  function openSettings() {
    const { dialog, frame } = active;
    const consent = document.getElementById("pospal-consent-root");
    const panel = consent?.querySelector(".pospal-consent-panel");
    if (!panel || !window.POSPALConsent || dialog.contains(consent)) return;
    const home = consent.parentNode;
    dialog.append(consent);
    const restore = () => {
      observer.disconnect();
      home.append(consent);
      frame.focus({ preventScroll: true });
    };
    const observer = new MutationObserver(() => {
      if (panel.classList.contains("pospal-consent-hidden")) restore();
    });
    observer.observe(panel, { attributes: true, attributeFilter: ["class"] });
    dialog.addEventListener(
      "close",
      () => {
        if (dialog.contains(consent)) restore();
      },
      { once: true },
    );
    window.POSPALConsent.openSettings();
  }

  window.addEventListener("message", (event) => {
    if (
      !active ||
      event.origin !== location.origin ||
      event.source !== active.frame.contentWindow
    )
      return;
    const data = event.data;
    if (data === "dismiss") active.dialog.close();
    if (data === "media-settings") openSettings();
    if (data?.handoff === "share" || data?.handoff === "copy") {
      active.trigger.dispatchEvent(
        new CustomEvent("qr-handoff", { detail: data.handoff }),
      );
    }
    if (Number.isFinite(data?.panelHeight)) {
      active.dialog.style.setProperty(
        "--content-height",
        Math.ceil(data.panelHeight) + "px",
      );
    }
  });

  // Mobile clicks open instructions and must not count as installer requests.
  window.addEventListener(
    "click",
    (event) => {
      const target = event.target.closest?.(selector);
      if (
        !actions.has(target) ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      if (!windows) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      openPanel(target);
    },
    true,
  );
})();
