// Preserve links shared before the guides had individual URLs.
(() => {
  const lessons = [
    "printer-setup",
    "windows-installation",
    "app-tour",
    "settings",
    "qr-menu",
    "account",
    "troubleshooting",
  ];
  const params = new URLSearchParams(location.search);
  const number = params.get("lesson");
  const slug = /^[0-6]$/.test(number)
    ? lessons[Number(number)]
    : params.get("guide");
  if (!slug) return;
  if (!lessons.includes(slug)) {
    location.replace("/guides/");
    return;
  }
  const qr = slug === "windows-installation" && params.get("mode") === "qr";
  location.replace("/guides/" + slug + "/" + (qr ? "?mode=qr" : ""));
})();
