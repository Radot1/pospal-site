(() => {
  const consent = window.POSPALConsent;
  if (!consent) return;

  for (const link of document.querySelectorAll("a[data-pospal-cookie-settings]")) {
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      consent.openSettings();
    });
  }

  if (location.hash === "#cookie-settings" && document.getElementById("cookie-settings")) {
    consent.openSettings();
  }
})();
