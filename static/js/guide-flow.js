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
