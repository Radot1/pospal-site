(() => {
  const shell = document.querySelector("#setup-shell");
  const $ = (selector) => shell.querySelector(selector);
  const guides = [
    "printer-setup",
    "windows-installation",
    "app-tour",
    "qr-menu",
  ];
  const videos = ["p0FNRfv0vVo", "2XJvWmfJWwk", "POZUAfynPYE", "AvokJphL4zk"];
  const query = new URLSearchParams(location.search);
  let qr = query.get("mode") === "qr",
    step = Number(query.get("step") || 0);
  const titles = [
    "Σύνδεση εκτυπωτή",
    "Εγκατάσταση POSPal",
    "Πρώτη παραγγελία",
    "Δημιουργία QR καταλόγου",
  ];
  const times = ["2:52", "9:47", "8:39", "13:40"];
  const heads = [
    "Σύνδεσε τον θερμικό εκτυπωτή",
    "Εγκατάστησε το POSPal",
    "Στείλε την πρώτη σου παραγγελία",
    "Δημοσίευσε τον QR κατάλογό σου",
  ];
  const body = [
    "Τύπωσε μια δοκιμαστική σελίδα από τα Windows πριν στείλεις την πρώτη παραγγελία στην κουζίνα.",
    "Άνοιξε το POSPal-win-Setup.exe. Στη ρύθμιση εκτυπωτών, διάλεξε πού θα τυπώνεται το χαρτάκι της κουζίνας.",
    "Διάλεξε τραπέζι, πρόσθεσε προϊόντα και στείλε την παραγγελία. Έλεγξε αν το χαρτάκι γράφει το σωστό τραπέζι και τα προϊόντα.",
    "Δημοσίευσε τον κατάλογο και σκάναρε τον κωδικό με το κινητό. Έλεγξε τα προϊόντα και τις τιμές όπως τα βλέπει ο πελάτης.",
  ];

  const panel =
    query.has("panel") &&
    parent !== window &&
    window.frameElement?.closest("#pospal-setup") != null;
  const other =
    !/Windows NT|Android|iPhone|iPad/.test(navigator.userAgent) &&
    !(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const phoneMode =
    other ||
    query.has("phone") ||
    /Android|iPhone|iPad/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const host = panel ? parent : window;
  const controller = new AbortController();
  host.addEventListener(
    "pospal:consentchange",
    (event) => {
      if (event.detail.externalMedia) {
        const note = $(".media-note");
        if (note && !note.hidden) {
          note.hidden = true;
          $("#play")?.focus();
        }
      } else if ($(".film iframe")) render();
    },
    { signal: controller.signal },
  );
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) controller.abort();
  });
  const stack = [];
  const dismiss = () => parent.postMessage("dismiss", location.origin);
  if (panel) {
    shell.classList.add("panel");
    if (phoneMode && !other) shell.classList.add("sheet");
    $("#dismiss").hidden = false;
    $("#dismiss").onclick = dismiss;
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("#qrDialog").open) {
        e.preventDefault();
        dismiss();
      }
    });
    const updateSize = () =>
      parent.postMessage(
        { panelHeight: shell.getBoundingClientRect().height },
        location.origin,
      );
    new ResizeObserver(updateSize).observe(shell);
    let start;
    const head = $("header");
    head.addEventListener("pointerdown", (e) => {
      if (!shell.classList.contains("sheet") || e.target !== head) return;
      start = e.clientY;
      head.setPointerCapture(e.pointerId);
    });
    head.addEventListener("pointerup", (e) => {
      if (start != null && e.clientY - start > 60) dismiss();
      start = null;
    });
    head.addEventListener("pointercancel", () => (start = null));
  }
  const installer =
    "https://github.com/Radot1/pospal-artifacts/releases/latest/download/POSPal-win-Setup.exe";
  const url = () =>
    "/download/?mode=" + (qr ? "qr" : "orders") + "&step=" + step;
  if (other)
    $("#mobile h1").innerHTML =
      "Το POSPal χρειάζεται Windows.<strong>pospal.gr</strong>Άνοιξε τη σελίδα σε υπολογιστή Windows και πάτησε «Κατέβασε για Windows».";
  $("#manual").hidden = !other;
  $("#manual").href = $("#download").href = $("#retry").href = installer;
  $("#jump").onclick = () => go(qr ? 1 : 0);
  function go(n) {
    step = n;
    if (panel) {
      stack.push(location.href);
      history.replaceState(
        null,
        "",
        url() + "&panel=1" + (phoneMode ? "&phone=1" : "") + "#setup",
      );
    } else
      history.pushState(
        { guide: true },
        "",
        url() + (query.has("phone") ? "&phone=1" : "") + "#setup",
      );
    render(true);
  }
  function render(focus = false) {
    const params = new URLSearchParams(location.search);
    qr = params.get("mode") === "qr";
    const path = qr ? [1, 3] : [0, 1, 2];
    step = Number(params.get("step"));
    if (!path.includes(step)) step = path[0];
    const guide = location.hash === "#setup";
    $("#landing").hidden = guide;
    $("#mobile").hidden = !phoneMode;
    $("#desktop").hidden = phoneMode;
    $("#setup").hidden = !guide;
    $("#back").hidden = panel ? !stack.length : !guide;
    $("#copy").hidden = !guide || !phoneMode;
    $("#share").hidden = !guide || !phoneMode || !navigator.share;
    $("#copied").replaceChildren();
    $("#lesson").replaceChildren();
    $("#receipt").hidden = phoneMode || !params.has("requested");
    $("#handoff").hidden = phoneMode;
    $("#switch").hidden = step !== path[0];
    $("#switch").textContent = qr
      ? "Θέλω και παραγγελιοληψία"
      : "Θέλεις μόνο QR κατάλογο;";
    if (!guide) {
      if (focus) $(phoneMode ? "#jump" : "#download").focus();
      return;
    }
    const next = path[path.indexOf(step) + 1],
      src = "https://www.youtube-nocookie.com/embed/" + videos[step];
    const qrInstall = qr && step === 1;
    const note = qrInstall
      ? "Για τον QR κατάλογο δεν χρειάζεσαι εκτυπωτή. Στο βίντεο, μετά τη σύνδεση του κινητού, συνέχισε στο πρώτο είδος."
      : body[step];
    $("#lesson").innerHTML =
      '<h1 tabindex="-1">' +
      heads[step] +
      "</h1><p>" +
      note +
      "</p>" +
      '<div class="film"><button id="play"><span class="caption">Δες το βίντεο<small>YouTube · ' +
      times[step] +
      '</small></span><img alt="" fetchpriority="high" src="/static/setup/' +
      (innerWidth < 500 ? "small" : "lesson") +
      step +
      '.webp"></button></div>' +
      '<div class="links"><button id="read" aria-expanded="false" aria-controls="written">Γραπτές οδηγίες +</button><a target="_blank" rel="noopener" href="https://youtu.be/' +
      src.split("/").pop() +
      '">Άνοιγμα στο YouTube</a></div>' +
      '<div hidden id="written"></div><div class="after"></div>';
    if (next !== undefined) {
      $(".after").innerHTML =
        (step === 0
          ? "<span>Μπορείς να συνεχίσεις και χωρίς εκτυπωτή.</span>"
          : "") +
        '<button class="primary" data-n="' +
        next +
        '">' +
        (step === 0 ? "Συνέχισε στην εγκατάσταση" : heads[next]) +
        "</button>";
    } else if (step === 2) {
      $(".after").innerHTML =
        '<strong>Αν το χαρτάκι είναι σωστό, η πρώτη δοκιμή πέτυχε.</strong><details><summary>Δεν τυπώνει;</summary><p>Δοκίμασε πρώτα μια <button data-n="0">δοκιμαστική σελίδα στα Windows</button>. Αν τυπώνει, έλεγξε ποιον εκτυπωτή έχεις επιλέξει για την κουζίνα στις <a href="/guides/settings/#guide-steps" target="_blank" rel="noopener">ρυθμίσεις του POSPal</a>.</p><p>Χωρίς εκτυπωτή μπορείς να ελέγξεις την παραγγελία στο ιστορικό.</p></details>';
    } else
      $(".after").innerHTML =
        "<strong>Αν βλέπεις τον κατάλογο στο κινητό, μπορείς να μοιραστείς τον κωδικό με τους πελάτες σου.</strong>";
    const replay = document.createElement("button");
    replay.id = "replay";
    replay.textContent = "Επανάληψη φόρτωσης βίντεο";
    replay.hidden = true;
    $(".links").after(replay);
    const noteBox = document.createElement("div");
    noteBox.className = "media-note";
    noteBox.hidden = true;
    noteBox.innerHTML =
      "<p>Για το βίντεο του YouTube, ενεργοποίησε τα εξωτερικά μέσα. Οι γραπτές οδηγίες είναι διαθέσιμες αμέσως.</p><button>Ρυθμίσεις cookies</button>";
    $(".film").after(noteBox);
    noteBox.querySelector("button").onclick = () => {
      if (panel) parent.postMessage("media-settings", location.origin);
      else window.POSPALConsent?.openSettings();
    };
    replay.onclick = $("#play").onclick = () => {
      if (!host.POSPALConsent?.getState().externalMedia) {
        noteBox.hidden = false;
        noteBox.querySelector("button").focus();
        return;
      }
      noteBox.hidden = true;
      replay.hidden = false;
      const player = document.createElement("iframe");
      player.title = titles[step];
      player.src = src + "?autoplay=1";
      player.allow = "autoplay; fullscreen";
      player.allowFullscreen = true;
      $(".film").replaceChildren(player);
      player.focus({ preventScroll: true });
      if (!panel) player.scrollIntoView({ block: "center" });
    };
    const written = $("#written");
    const guidePath = "/guides/" + guides[step] + "/" + (qrInstall ? "?mode=qr" : "");
    $("#read").onclick = async () => {
      written.hidden = !written.hidden;
      $("#read").textContent = written.hidden
        ? "Γραπτές οδηγίες +"
        : "Κλείσιμο οδηγιών −";
      $("#read").setAttribute("aria-expanded", !written.hidden);
      if (written.hidden || written.childNodes.length) return;
      written.textContent = "Φόρτωση οδηγιών…";
      try {
        const response = await fetch(guidePath);
        if (!response.ok) throw Error();
        // Template contents remain inert. Import only the published list of steps.
        const template = document.createElement("template");
        template.innerHTML = await response.text();
        const list = template.content.querySelector("ol.guide-steps");
        if (!list) throw Error();
        if (qrInstall)
          for (const li of list.children) {
            if (li.textContent.includes("Ρύθμισε τους εκτυπωτές"))
              li.innerHTML =
                "<strong>Παράλειψε τους εκτυπωτές.</strong><p>Συνέχισε με το πρώτο είδος.</p>";
            if (li.textContent.includes("Συμπλήρωσε τα στοιχεία"))
              li.innerHTML =
                "<strong>Συμπλήρωσε τα στοιχεία της επιχείρησης.</strong><p>Πρόσθεσε το όνομα του καταστήματος.</p>";
          }
        written.replaceChildren(list);
      } catch {
        written.innerHTML =
          '<a target="_blank" rel="noopener" href="' +
          guidePath +
          '">Άνοιξε τον πλήρη οδηγό</a>';
      }
    };
    if (focus) {
      scrollTo(0, 0);
      $("#lesson h1").focus({ preventScroll: true });
    }
  }
  $("#back").onclick = () => {
    if (panel) {
      if (!stack.length) return dismiss();
      history.replaceState(null, "", stack.pop());
      render(true);
      return;
    }
    if (history.state?.guide) history.back();
    else if (step !== (qr ? 1 : 0)) {
      step = step === 3 ? 1 : step - 1;
      history.replaceState(
        null,
        "",
        url() + (query.has("phone") ? "&phone=1" : "") + "#setup",
      );
      render(true);
    } else if (document.referrer.startsWith(location.origin + "/"))
      history.back();
    else location.assign("/");
  };
  window.addEventListener("popstate", () => render(true));
  $("#lesson").onclick = (e) => {
    const b = e.target.closest("[data-n]");
    if (b) go(+b.dataset.n);
  };
  $("#switch").onclick = () => {
    qr = !qr;
    go(qr ? 1 : 0);
  };
  function link() {
    return location.origin + url() + "#setup";
  }
  $("#handoff").onclick = async () => {
    const scan = $("#scan");
    scan.href = link();
    const code = $("#code");
    code.textContent = "Άνοιξε τον οδηγό";
    $("#qrDialog").showModal();
    if (!window.QRCode) {
      const script = document.createElement("script");
      script.src = "/static/js/qrcode.min.js";
      const loaded = new Promise(
        (resolve) => (script.onload = script.onerror = resolve),
      );
      document.head.append(script);
      await loaded;
    }
    if (window.QRCode) {
      code.replaceChildren();
      new QRCode(code, {
        text: scan.href,
        width: 192,
        height: 192,
        correctLevel: QRCode.CorrectLevel.M,
      });
    }
  };
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(link());
      if (panel) parent.postMessage({ handoff: "copy" }, location.origin);
      $("#copied").textContent = "Ο σύνδεσμος αντιγράφηκε.";
    } catch {
      const field = document.createElement("input");
      field.readOnly = true;
      field.value = link();
      field.setAttribute("aria-label", "Σύνδεσμος οδηγού");
      $("#copied").replaceChildren("Αντέγραψε τον σύνδεσμο.", field);
      field.focus();
      field.select();
    }
  };
  $("#share").hidden = !navigator.share;
  $("#share").onclick = async () => {
    try {
      await navigator.share({ title: titles[step], url: link() });
      if (panel) parent.postMessage({ handoff: "share" }, location.origin);
    } catch (e) {
      if (e.name !== "AbortError") $("#copy").click();
    }
  };

  render();

  if (panel) {
    const title = $("#landing[hidden]") ? $("#lesson h1") : $("#mobile h1");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
})();
