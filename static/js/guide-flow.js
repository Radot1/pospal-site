(() => {
  document
    .querySelector("[data-guide-consent]")
    ?.addEventListener("click", () => window.POSPALConsent.openSettings());
  const root = document.documentElement;
  const banner = document.querySelector(".pospal-consent-banner");
  const choices = document.querySelector(".next-choice");
  if (root.classList.contains("qr-start") && choices)
    choices.prepend(choices.querySelector(".q"));
  if (!banner) return;
  // Keep keyboard focus clear of the first-visit banner and sticky header.
  const adjust = () => {
    const r = banner.getBoundingClientRect();
    const overlap = r.height ? Math.max(0, innerHeight - r.top + 10) : 0;
    root.style.setProperty("--covered", overlap + "px");
    const a = document.activeElement;
    if (!a?.closest("main")) return;
    const box = a.getBoundingClientRect(),
      top =
        document.getElementById("classic-head").getBoundingClientRect().bottom +
        8;
    if (box.bottom > innerHeight - overlap || box.top < top)
      window.scrollBy({
        top:
          box.top -
          top -
          Math.max(0, (innerHeight - overlap - top - box.height) / 2),
        behavior: "instant",
      });
  };
  new ResizeObserver(adjust).observe(banner);
  document.addEventListener("focusin", () => requestAnimationFrame(adjust));
  window.addEventListener("resize", adjust);
  adjust();
})();

// A cross-origin iframe can fire "load" even when the embed is blocked.
// Keep the original links and player usable while waiting for a real response.
(() => {
  const help = document.querySelector(".video-help");
  if (!help) return;

  let frame = document.querySelector("iframe[data-pospal-youtube-src]");
  let player;
  let timer;
  let active = false;
  let apiRequested = false;

  function showHelp() {
    if (!active) return;
    help.hidden = false;
    help.textContent = "Δεν φορτώνει το βίντεο; Μπορείς να συνεχίσεις με τις γραπτές οδηγίες ή να ανοίξεις το βίντεο στο YouTube.";
  }

  function clearHelp() {
    clearTimeout(timer);
    help.hidden = true;
    help.textContent = "";
  }

  function connect() {
    if (!active || player || !window.YT?.Player) return;
    const source = frame;
    player = new YT.Player(source, {
      events: {
        onReady: () => { if (source === frame) clearHelp(); },
        onError: () => { if (source === frame) showHelp(); },
        onStateChange: ({ data }) => {
          if (source === frame && data === YT.PlayerState.PLAYING) clearHelp();
        },
      },
    });
  }

  function sync() {
    const allowed = !!window.POSPALConsent?.getState().externalMedia;
    if (active === allowed) return;
    active = allowed;
    if (!active) {
      clearHelp();
      if (player) {
        // Consent code has already reset the iframe. Preserve that placeholder.
        const placeholder = frame.cloneNode(false);
        frame.replaceWith(placeholder);
        frame = placeholder;
        player.destroy();
        player = null;
      }
      return;
    }

    timer = setTimeout(showHelp, 10000);
    if (window.YT?.Player) return connect();
    if (apiRequested) return;
    apiRequested = true;
    window.onYouTubeIframeAPIReady = connect;
    const api = document.createElement("script");
    api.src = "https://www.youtube.com/iframe_api";
    api.onerror = () => { apiRequested = false; };
    document.head.append(api);
  }

  window.addEventListener("pospal:consentchange", sync);
  sync();
})();
