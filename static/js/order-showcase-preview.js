(() => {
  const video = document.querySelector("#order-showcase-video");
  const controls = document.querySelector("[data-showcase-controls]");
  const toggle = controls.querySelector("[data-video-toggle]");
  const status = controls.querySelector("[data-video-status]");
  const chapterRail = controls.querySelector(".order-video-chapters");
  const chapters = [...controls.querySelectorAll("[data-video-time]")].map(button => ({
    button,
    time: Number(button.dataset.videoTime),
  }));
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 760px)");
  const startThreshold = .15;

  let visible = false;
  let hasScrolled = window.scrollY > 0;
  let manuallyPaused = false;
  let manuallyStarted = false;
  let autoplayBlocked = false;
  let failed = false;
  let pendingSeek = null;
  let wantsPlayback = false;
  let activeChapter = chapters[0];
  let progressFrame = 0;
  let mobileNavigation;
  let chapterBrowseUntil = 0;

  function revealChapter() {
    if (!mobile.matches) return;
    const rail = chapterRail.getBoundingClientRect();
    const chapter = activeChapter.button.getBoundingClientRect();
    const inset = parseFloat(getComputedStyle(chapterRail).paddingInlineStart);
    if (chapter.left >= rail.left + inset - 1 && chapter.right <= rail.right - inset + 1) return;
    chapterRail.scrollLeft += chapter.left - rail.left - (rail.width - chapter.width) / 2;
  }

  function updateMobileNavigation() {
    if (!mobileNavigation) return;
    const index = chapters.indexOf(activeChapter);
    mobileNavigation.previous.setAttribute("aria-disabled", String(failed || index === 0));
    mobileNavigation.next.setAttribute("aria-disabled", String(failed || index === chapters.length - 1));
    mobileNavigation.positions.forEach((dot, position) => dot.toggleAttribute("data-current", position === index));
  }

  function syncMobileNavigation() {
    if (!mobile.matches) {
      mobileNavigation?.element.remove();
      mobileNavigation = undefined;
      return;
    }
    if (mobileNavigation) return;
    const element = document.createElement("div");
    element.className = "order-video-navigation";
    const indicator = document.createElement("span");
    indicator.className = "order-video-positions";
    indicator.setAttribute("aria-hidden", "true");
    const positions = chapters.map(() => indicator.appendChild(document.createElement("span")));
    const makeArrow = (offset, label) => {
      const arrow = document.createElement("button");
      arrow.type = "button";
      arrow.setAttribute("aria-label", label);
      arrow.setAttribute("aria-controls", video.id);
      arrow.addEventListener("click", () => {
        const target = chapters[chapters.indexOf(activeChapter) + offset];
        if (target && !failed) startAt(target.time);
      });
      return arrow;
    };
    const previous = makeArrow(-1, "Προηγούμενη σκηνή");
    const next = makeArrow(1, "Επόμενη σκηνή");
    element.append(previous, indicator, next);
    toggle.before(element);
    mobileNavigation = { element, previous, next, positions };
    updateMobileNavigation();
    revealChapter();
  }

  function showPlaybackAction(playing) {
    toggle.toggleAttribute("data-video-playing", playing);
    toggle.setAttribute("aria-label", playing ? "Παύση" : "Αναπαραγωγή");
  }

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
    showPlaybackAction(true);
    video.play().catch(error => {
      if (error.name === "AbortError" || failed) return;
      wantsPlayback = false;
      autoplayBlocked = true;
      showPlaybackAction(false);
    });
  }

  function pause() {
    wantsPlayback = false;
    video.pause();
    showPlaybackAction(false);
  }

  function syncViewport() {
    const canAutoplay = !reducedMotion.matches && hasScrolled;
    if (!visible || document.hidden || (!manuallyStarted && !canAutoplay)) {
      if (wantsPlayback) pause();
    } else if (!manuallyPaused && !autoplayBlocked && !video.ended) {
      play();
    }
  }

  function showChapterProgress(time) {
    let index = 0;
    while (index + 1 < chapters.length && time >= chapters[index + 1].time) index++;
    const active = chapters[index];
    if (active !== activeChapter) {
      activeChapter.button.removeAttribute("aria-current");
      activeChapter.button.style.removeProperty("--order-chapter-progress");
      active.button.setAttribute("aria-current", "true");
      activeChapter = active;
      updateMobileNavigation();
      if (performance.now() >= chapterBrowseUntil) revealChapter();
    }

    const end = chapters[index + 1]?.time ?? video.duration;
    const progress = end > active.time ? Math.min(1, Math.max(0, (time - active.time) / (end - active.time))) : 0;
    active.button.style.setProperty("--order-chapter-progress", progress.toFixed(4));
  }

  function updateChapterProgress() {
    if (pendingSeek === null) showChapterProgress(video.currentTime);
  }

  function animateChapterProgress() {
    updateChapterProgress();
    progressFrame = requestAnimationFrame(animateChapterProgress);
  }

  function stopChapterProgress() {
    cancelAnimationFrame(progressFrame);
    progressFrame = 0;
    updateChapterProgress();
  }

  function startAt(time) {
    manuallyStarted = true;
    manuallyPaused = false;
    autoplayBlocked = false;
    if (time !== undefined) {
      if (video.readyState >= 1) video.currentTime = time;
      else pendingSeek = time;
      showChapterProgress(time);
      revealChapter();
    }
    play();
  }

  toggle.addEventListener("click", () => {
    if (failed) {
      failed = false;
      toggle.removeAttribute("data-video-retry");
      toggle.textContent = "";
      status.textContent = "";
      status.classList.add("order-visually-hidden");
      for (const { button } of chapters) button.disabled = false;
      updateMobileNavigation();
    }

    if (wantsPlayback) {
      manuallyPaused = true;
      pause();
    } else {
      startAt(video.ended ? 0 : undefined);
    }
  });
  for (const { button, time } of chapters) {
    const fill = document.createElement("span");
    fill.className = "order-video-chapter-fill";
    fill.setAttribute("aria-hidden", "true");
    fill.textContent = button.textContent;
    button.append(fill);
    button.addEventListener("click", () => startAt(time));
  }

  video.addEventListener("loadedmetadata", () => {
    if (pendingSeek === null) return;
    video.currentTime = pendingSeek;
    pendingSeek = null;
  });
  video.addEventListener("timeupdate", updateChapterProgress);
  video.addEventListener("durationchange", updateChapterProgress);
  video.addEventListener("waiting", stopChapterProgress);
  video.addEventListener("playing", () => {
    if (!progressFrame && !reducedMotion.matches) animateChapterProgress();
  });
  video.addEventListener("ended", () => {
    stopChapterProgress();
    wantsPlayback = false;
    showPlaybackAction(false);
  });
  video.addEventListener("pause", () => {
    stopChapterProgress();
    if (!video.paused || video.ended || !wantsPlayback) return;
    manuallyPaused = true;
    wantsPlayback = false;
    showPlaybackAction(false);
  });
  video.addEventListener("play", () => {
    if (video.paused) return;
    manuallyPaused = false;
    wantsPlayback = true;
    showPlaybackAction(true);
  });
  video.addEventListener("error", () => {
    if (!video.hasAttribute("src")) return;
    pendingSeek = null;
    stopChapterProgress();
    failed = true;
    pause();
    video.removeAttribute("src");
    video.load();
    for (const { button } of chapters) button.disabled = true;
    updateMobileNavigation();
    toggle.setAttribute("data-video-retry", "");
    toggle.setAttribute("aria-label", "Δοκίμασε ξανά");
    toggle.textContent = "Δοκίμασε ξανά";
    status.classList.remove("order-visually-hidden");
    status.textContent = "Το βίντεο δεν είναι διαθέσιμο αυτή τη στιγμή.";
  });

  for (const group of controls.querySelectorAll("[role='group']")) group.hidden = false;
  chapterRail.addEventListener("touchmove", () => { chapterBrowseUntil = performance.now() + 1800; }, { passive: true });
  mobile.addEventListener("change", syncMobileNavigation);
  syncMobileNavigation();
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      manuallyStarted = false;
      stopChapterProgress();
    }
    syncViewport();
  });
  document.addEventListener("visibilitychange", syncViewport);

  function armAutoplayOnScroll() {
    if (window.scrollY <= 0) return;
    hasScrolled = true;
    window.removeEventListener("scroll", armAutoplayOnScroll);
    syncViewport();
  }

  if ("IntersectionObserver" in window) {
    if (!hasScrolled) window.addEventListener("scroll", armAutoplayOnScroll, { passive: true });

    const approaching = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || reducedMotion.matches || failed) return;
      prepareVideo();
      approaching.disconnect();
    }, { rootMargin: "0px 0px 320px" });
    approaching.observe(video);

    new IntersectionObserver(([entry]) => {
      // Start when enough of the frame enters view, then keep playing until it leaves.
      if (entry.intersectionRatio >= startThreshold) visible = true;
      else if (!entry.isIntersecting) visible = false;
      syncViewport();
    }, { threshold: [0, startThreshold] }).observe(video);
  }
})();
