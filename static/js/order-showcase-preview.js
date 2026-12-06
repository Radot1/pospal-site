(() => {
  const video = document.querySelector("#order-showcase-video");
  const stage = video.closest(".order-stage");
  const controls = document.querySelector("[data-showcase-controls]");
  const toggle = controls.querySelector("[data-video-toggle]");
  const replay = controls.querySelector("[data-video-replay]");
  const fullscreen = controls.querySelector("[data-video-fullscreen]");
  const status = controls.querySelector("[data-video-status]");
  const chapters = [...controls.querySelectorAll("[data-video-time]")].map(button => ({
    button,
    time: Number(button.dataset.videoTime),
  }));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let visible = false;
  let manuallyPaused = false;
  let manuallyStarted = false;
  let autoplayBlocked = false;
  let failed = false;
  let pendingSeek = null;
  let wantsPlayback = false;
  let activeChapter = chapters[0];

  function prepareVideo() {
    if (video.hasAttribute("src")) return;
    video.muted = true;
    video.preload = "metadata";
    video.src = video.dataset.src;
  }

  function play() {
    if (failed || wantsPlayback) return;
    prepareVideo();
    wantsPlayback = true;
    toggle.textContent = "Παύση";
    video.play().catch(error => {
      if (error.name === "AbortError" || failed) return;
      wantsPlayback = false;
      autoplayBlocked = true;
      toggle.textContent = "Αναπαραγωγή";
    });
  }

  function pause() {
    wantsPlayback = false;
    video.pause();
    toggle.textContent = "Αναπαραγωγή";
  }

  function syncViewport() {
    const canAutoplay = !reducedMotion.matches && stage.hasAttribute("data-showcase-ready");
    if (!visible || document.hidden || (!manuallyStarted && !canAutoplay)) {
      if (wantsPlayback) pause();
    } else if (!manuallyPaused && !autoplayBlocked && !video.ended) {
      play();
    }
  }

  function highlightChapter(time) {
    let active = chapters[0];
    for (const chapter of chapters) {
      if (chapter.time > time + .001) break;
      active = chapter;
    }
    if (active === activeChapter) return;
    activeChapter.button.removeAttribute("aria-current");
    active.button.setAttribute("aria-current", "true");
    activeChapter = active;
  }

  function startAt(time) {
    manuallyStarted = true;
    manuallyPaused = false;
    autoplayBlocked = false;
    if (time !== undefined) {
      if (video.readyState >= 1) video.currentTime = time;
      else pendingSeek = time;
      highlightChapter(time);
    }
    play();
  }

  toggle.addEventListener("click", () => {
    if (wantsPlayback) {
      manuallyPaused = true;
      pause();
    } else {
      startAt(video.ended ? 0 : undefined);
    }
  });
  replay.addEventListener("click", () => startAt(0));
  if (document.fullscreenEnabled || typeof video.webkitEnterFullscreen === "function") {
    fullscreen.hidden = false;
    fullscreen.disabled = true;
    video.addEventListener("loadeddata", () => { fullscreen.disabled = false; });
    fullscreen.addEventListener("click", async () => {
      try {
        if (document.fullscreenEnabled) {
          video.controls = true;
          await video.requestFullscreen();
        } else {
          video.webkitEnterFullscreen();
        }
      } catch {
        video.controls = false;
        status.textContent = "Η πλήρης οθόνη δεν είναι διαθέσιμη.";
      }
    });
    document.addEventListener("fullscreenchange", () => {
      video.controls = document.fullscreenElement === video;
    });
  }
  for (const { button, time } of chapters) {
    button.addEventListener("click", () => startAt(time));
  }

  video.addEventListener("loadedmetadata", () => {
    if (pendingSeek === null) return;
    video.currentTime = pendingSeek;
    pendingSeek = null;
  });
  video.addEventListener("timeupdate", () => {
    if (pendingSeek === null) highlightChapter(video.currentTime);
  });
  video.addEventListener("ended", () => {
    wantsPlayback = false;
    toggle.textContent = "Αναπαραγωγή";
  });
  video.addEventListener("pause", () => {
    if (!video.paused || video.ended || !wantsPlayback) return;
    manuallyPaused = true;
    wantsPlayback = false;
    toggle.textContent = "Αναπαραγωγή";
  });
  video.addEventListener("play", () => {
    if (video.paused) return;
    manuallyPaused = false;
    wantsPlayback = true;
    toggle.textContent = "Παύση";
  });
  video.addEventListener("error", () => {
    if (!video.hasAttribute("src")) return;
    failed = true;
    pause();
    video.removeAttribute("src");
    video.load();
    for (const button of controls.querySelectorAll("button")) button.disabled = true;
    status.classList.remove("order-visually-hidden");
    status.textContent = "Το βίντεο δεν είναι διαθέσιμο αυτή τη στιγμή.";
  });

  for (const group of controls.querySelectorAll("[role='group']")) group.hidden = false;
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) manuallyStarted = false;
    syncViewport();
  });
  document.addEventListener("visibilitychange", syncViewport);
  stage.addEventListener("showcasehandoff", syncViewport);

  if ("IntersectionObserver" in window) {
    const approaching = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || reducedMotion.matches || failed) return;
      prepareVideo();
      approaching.disconnect();
    }, { rootMargin: "160px 0px" });
    approaching.observe(video);

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .35;
      syncViewport();
    }, { threshold: .35 }).observe(video);
  }
})();
