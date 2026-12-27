// ga-events.js owns downloads, trial starts and FAQs. Only send fixed labels
// for visitor actions here. Never read venue names, files, colours or prices.
(() => {
  function track(event, fields) {
    if (!window.POSPALConsent?.getState().measurement || typeof window.gtag !== 'function') return;
    window.gtag('event', event, {
      page_path: location.pathname,
      page_type: window.POSPAL_GA_CONTEXT.page_type,
      event_version: window.POSPAL_GA_CONTEXT.event_version,
      transport_type: 'beacon',
      ...fields
    });
  }

  for (const button of document.querySelectorAll('.save-link')) {
    button.addEventListener('qr-handoff', ({detail}) => {
      track('qr_menu_handoff', {cta_id: button.id, method: detail});
    });
  }
  document.querySelector('#qr-guide').addEventListener('click', () => {
    track('qr_menu_guide_click', {cta_id:'qr-guide'});
  });
  document.querySelector('.editor form').addEventListener('submit', () => {
    track('qr_menu_price_submit');
  });
  document.addEventListener('click', event => {
    // The table preview forwards a synthetic click to the original QR.
    if (!event.isTrusted) return;
    const target = event.target;
    if (target.closest('.swatches button')) {
      track('qr_menu_preset_select', {placement:target.closest('#looks') ? 'cafe' : 'phone'});
    } else if (target.closest('.souvenir .code, .table-code')) {
      track('qr_menu_preview_open', {placement:target.closest('.table-code') ? 'table' : 'day31'});
    }
  }, true);
})();
