(() => {
  const desktopMotion = window.matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)");
  const desktop = window.matchMedia("(min-width: 761px)");
  const hoverMotion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  // Show the full effect during local design review, even with reduced motion enabled.
  const localPreview = ["127.0.0.1", "localhost", "[::1]"].includes(window.location.hostname);
  const trailPalette = ["--order-action", "--order-accent", "--order-divider-amber", "--order-divider-blue"];
  const trailSizes = [0.75, 0.5, 0.25];

  function setupReadingPaths(grid) {
    const tiles = Array.from(grid.children);
    let hoveredLink;
    let focusedLink;
    let activeLink;
    let highlightedTiles = [];

    function readingLink(target) {
      const link = target instanceof Element && target.closest("a[data-reading-path]");
      return link && grid.contains(link) ? link : null;
    }

    function updatePath() {
      const link = focusedLink || hoveredLink;
      if (link === activeLink) return;
      activeLink = link;
      for (const tile of highlightedTiles) tile.removeAttribute("data-reading-highlight");
      highlightedTiles = [];
      if (!link) return;

      const accent = getComputedStyle(link).getPropertyValue("--order-reading-accent");
      const steps = link.dataset.readingPath.split(" ");
      highlightedTiles = steps.map((step, index) => {
        const tile = tiles[Number(step) - 1];
        tile.style.setProperty("--order-path-accent", accent);
        tile.style.setProperty("--order-path-delay", `${index * 45}ms`);
        tile.setAttribute("data-reading-highlight", "");
        return tile;
      });
    }

    grid.addEventListener("pointerover", event => {
      if (event.pointerType === "touch") return;
      hoveredLink = readingLink(event.target);
      updatePath();
    });
    grid.addEventListener("pointerout", event => {
      if (event.pointerType === "touch") return;
      hoveredLink = readingLink(event.relatedTarget);
      updatePath();
    });
    grid.addEventListener("focusin", event => {
      focusedLink = readingLink(event.target);
      if (!focusedLink?.matches(":focus-visible")) focusedLink = null;
      updatePath();
    });
    grid.addEventListener("focusout", () => {
      focusedLink = null;
      updatePath();
    });
  }

  document.querySelectorAll(".order-reading-grid").forEach(setupReadingPaths);

  function gridMotionEnabled() {
    return desktop.matches && (desktopMotion.matches || localPreview);
  }

  function makeOrderGridCell(column, row, cellSize, color = trailPalette[(column + row) % trailPalette.length]) {
    const cell = document.createElement("span");
    cell.className = "order-stage-trail-cell";
    cell.style.translate = `${column * cellSize}px ${row * cellSize}px`;
    cell.style.setProperty("--order-trail-color", `var(${color})`);
    return cell;
  }

  function setupOrderGrid(stage) {
    const foreground = stage.querySelector("[data-order-grid-foreground], .order-video-space, .order-dispatch-table");
    if (localPreview) stage.setAttribute("data-local-grid-preview", "");
    let trail = stage.querySelector(".order-stage-trail");
    if (!trail) {
      trail = document.createElement("div");
      trail.className = "order-stage-trail";
      trail.setAttribute("aria-hidden", "true");
      stage.prepend(trail);
    }
    const cellSize = Number.parseFloat(window.getComputedStyle(trail).getPropertyValue("--order-grid-cell"));
    const activeCells = new Map();
    let previousCell;

    function colorCell(column, row) {
      const key = `${column},${row}`;
      const existing = activeCells.get(key);
      if (existing) {
        const [fade] = existing.getAnimations();
        if (fade) fade.currentTime = 0;
        return;
      }

      const cell = makeOrderGridCell(column, row, cellSize);
      const size = trailSizes[Math.floor(Math.random() * trailSizes.length)];
      cell.style.setProperty("--order-trail-scale", size);
      cell.addEventListener("animationend", () => {
        activeCells.delete(key);
        cell.remove();
      }, { once: true });
      activeCells.set(key, cell);
      trail.append(cell);
    }

    function paintTrail(event) {
      if ((!hoverMotion.matches && !localPreview) || event.pointerType !== "mouse" || foreground?.contains(event.target)) {
        previousCell = undefined;
        return;
      }

      const bounds = trail.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      if (x < 0 || y < 0 || x >= bounds.width || y >= bounds.height) {
        previousCell = undefined;
        return;
      }

      const column = Math.floor(x / cellSize);
      const row = Math.floor(y / cellSize);
      if (previousCell) {
        const columns = column - previousCell.column;
        const rows = row - previousCell.row;
        const steps = Math.max(Math.abs(columns), Math.abs(rows));
        for (let step = 1; step <= steps; step++) {
          colorCell(previousCell.column + Math.round(columns * step / steps),
            previousCell.row + Math.round(rows * step / steps));
        }
      } else {
        colorCell(column, row);
      }
      previousCell = { column, row };
    }

    stage.addEventListener("pointermove", paintTrail, { passive: true });
    stage.addEventListener("pointerleave", () => { previousCell = undefined; });
    function clearInactiveGridMotion() {
      if (hoverMotion.matches || localPreview) return;

      previousCell = undefined;
      activeCells.clear();
      trail.replaceChildren();
    }

    hoverMotion.addEventListener("change", clearInactiveGridMotion);
  }

  document.querySelectorAll("[data-order-grid]").forEach(setupOrderGrid);

  function setupHeroPrint(stage) {
    const template = stage.querySelector("[data-hero-print]");
    const stripe = stage.querySelector(".order-hero-print-watch");
    const intro = stage.previousElementSibling;
    const poster = stage.querySelector(".order-video-hero");
    const trail = stage.querySelector(".order-stage-trail");
    const printWidth = window.matchMedia("(min-width: 1200px)");
    const cellSize = Number.parseFloat(window.getComputedStyle(trail).getPropertyValue("--order-grid-cell"));
    const samples = [
      ["Τραπέζι 4", "2 × Καφές", "Χωρίς ζάχαρη"],
      ["Τραπέζι 7", "1 × Τοστ", "Χωρίς ντομάτα"],
      ["Τραπέζι 2", "2 × Λεμονάδα", "Χωρίς πάγο"]
    ];
    const perspective = 560;
    // Flight points give progress, lateral travel, lift, depth, then pitch/yaw/roll and opacity.
    const winds = [
      {
        height: [76, 110], travel: [48, 77], duration: [1640, 1870], depth: [650, 860],
        points: [
          [.17, -.12, .28, .03, -7, 5, -2, 1],
          [.38, .27, .70, .14, 3, 10, 4, 1],
          [.58, .69, .64, .34, 6, 12, 6, .96],
          [.78, 1, .92, .63, 2, 7, 4, .76]
        ]
      },
      {
        height: [140, 188], travel: [36, 66], duration: [1830, 2180], depth: [790, 1060],
        points: [
          [.16, .21, .22, .03, -6, -6, 3, 1],
          [.34, .52, .51, .12, -2, -11, 6, 1],
          [.54, .44, .75, .29, 5, -4, 3, 1],
          [.76, .87, .88, .61, 8, 8, 7, .78]
        ]
      },
      {
        height: [220, 280], travel: [58, 105], duration: [2110, 2420], depth: [920, 1220],
        points: [
          [.12, -.1, .16, .02, -8, 4, -2, 1],
          [.30, .26, .45, .08, -5, 9, 3, 1],
          [.51, .72, .67, .27, 4, 13, 8, 1],
          [.77, .64, .93, .64, 7, 5, 5, .8]
        ]
      }
    ];
    let remainingWinds = [];
    let previousWind;
    let order = 0;
    let lastColumn;
    let inView = false;
    let pastIntro = false;
    let timer;
    const activePrints = new Set();
    const maxPrints = 3;

    const randomBetween = (min, max) => min + Math.random() * (max - min);
    const randomCell = (min, max) => Math.round(randomBetween(min, max));
    const pick = items => items[Math.floor(Math.random() * items.length)];

    function nextWind() {
      if (!remainingWinds.length) remainingWinds = [...winds];
      const candidates = remainingWinds.filter(wind => wind !== previousWind);
      const wind = pick(candidates.length ? candidates : remainingWinds);
      remainingWinds.splice(remainingWinds.indexOf(wind), 1);
      previousWind = wind;
      return wind;
    }

    function flyTicket(carrier, fold, slot, { height, center, gutter }) {
      const wind = nextWind();
      const cutAt = randomBetween(1180, 1390);
      const flightTime = randomBetween(...wind.duration);
      const duration = cutAt + flightTime;
      const peak = randomBetween(...wind.height);
      const depth = randomBetween(...wind.depth);
      const travel = randomBetween(...wind.travel) * (Math.random() < .5 ? -1 : 1);
      const limits = [gutter[0] - center, gutter[1] - center];
      const inSpace = (x, y, z, pitch, yaw, roll) =>
        `perspective(${perspective}px) translate3d(${x}px, ${y}px, ${z}px) rotateX(${pitch}deg) rotateY(${yaw}deg) rotateZ(${roll}deg)`;
      const tucked = inSpace(0, height + 5, 0, 0, 0, 0);
      const printed = inSpace(0, 0, 0, 0, 0, 0);
      const side = Math.sign(travel);
      const flight = [...wind.points, [1, 1.18, 1, 1, 6, 8, 7, 0]].map(
        ([progress, across, y, z, pitch, yaw, roll, opacity]) => {
          // Project the wind path into screen space while perspective shrinks the receding paper.
          const distance = depth * z;
          const projection = perspective / (perspective + distance);
          const allowance = distance / 19;
          const x = Math.min(limits[1] + allowance, Math.max(limits[0] - allowance, travel * across));
          return {
            transform: inSpace(x / projection, -peak * y / projection, -distance, pitch, yaw * side, roll * side),
            opacity,
            offset: (cutAt + flightTime * progress) / duration,
            easing: "cubic-bezier(.33, .24, .67, .76)"
          };
        }
      );
      const feed = carrier.animate([
        { opacity: 1, transform: tucked, offset: 0 },
        { opacity: 1, transform: tucked, offset: 670 / duration, easing: "steps(10, end)" },
        { opacity: 1, transform: printed, offset: (cutAt - 155) / duration },
        { opacity: 1, transform: printed, offset: cutAt / duration, easing: "cubic-bezier(.28, .1, .62, .78)" },
        ...flight
      ], { duration, fill: "both" });
      const foldAngle = randomBetween(10, 17);
      const flex = fold.animate([
        { transform: "perspective(220px) rotateX(0deg)", offset: 0 },
        { transform: `perspective(220px) rotateX(${-foldAngle}deg)`, offset: .19 },
        { transform: `perspective(220px) rotateX(${foldAngle * .28}deg)`, offset: .54 },
        { transform: "perspective(220px) rotateX(0deg)" }
      ], { delay: cutAt, duration: flightTime, easing: "ease-in-out", fill: "both" });
      const slotFlash = slot.animate([
        { opacity: 0, offset: 0 },
        { opacity: .8, offset: 620 / duration },
        { opacity: .9, offset: cutAt / duration },
        { opacity: 0, offset: (cutAt + 165) / duration },
        { opacity: 0 }
      ], { duration, fill: "both" });
      return { cutAt, feed, flex, slotFlash };
    }

    function printMotionAvailable() {
      return !document.hidden && printWidth.matches && gridMotionEnabled();
    }

    function gridHasFocus() {
      return window.scrollY > 24 && stripe.getBoundingClientRect().top <= window.innerHeight * .34;
    }

    function canPrint() {
      return inView && !pastIntro && printMotionAvailable() && !gridHasFocus();
    }

    function clearPrint(run) {
      activePrints.delete(run);
      run.animations.forEach(animation => animation.cancel());
      run.elements.forEach(element => element.remove());
    }

    function schedulePrint(delay) {
      window.clearTimeout(timer);
      if (canPrint()) timer = window.setTimeout(printTicket, delay);
    }

    function scheduleNextPrint() {
      const gap = Math.random();
      const delay = gap < .25 ? randomBetween(880, 1130)
        : gap < .75 ? randomBetween(1400, 2100)
          : randomBetween(2450, 3350);
      schedulePrint(delay);
    }

    function printTicket() {
      if (!canPrint()) return;
      if (activePrints.size >= maxPrints) {
        scheduleNextPrint();
        return;
      }

      const bounds = stage.getBoundingClientRect();
      const grid = trail.getBoundingClientRect();
      const media = poster.getBoundingClientRect();
      const headline = intro.querySelector("h1").getBoundingClientRect();
      const ticket = template.content.firstElementChild.cloneNode(true);
      const carrier = ticket.querySelector(".order-hero-print-carrier");
      const paper = ticket.querySelector(".order-hero-print-ticket");
      const fold = ticket.querySelector(".order-hero-print-fold");
      const slot = ticket.querySelector(".order-hero-print-slot");
      const [table, item, note] = samples[order % samples.length];
      ticket.querySelector("strong").textContent = table;
      ticket.querySelector("[data-print-item]").textContent = item;
      ticket.querySelector("[data-print-note]").textContent = note;
      stage.append(ticket);
      const { width, height } = carrier.getBoundingClientRect();
      const margin = width / 2 + 22;
      const gutters = [
        [bounds.left + margin, Math.min(media.left, headline.left) - margin],
        [Math.max(media.right, headline.right) + margin, bounds.right - margin]
      ];
      const lanes = [];
      for (const [left, right] of gutters) {
        const first = Math.ceil((left - grid.left) / cellSize);
        const last = Math.floor((right - grid.left) / cellSize);
        for (let column = first; column <= last; column++) lanes.push(column);
      }
      if (!lanes.length) {
        ticket.remove();
        return;
      }

      // Give a fresh ticket enough room beside print runs that are still in flight.
      const occupied = Array.from(activePrints, run => run.column);
      const clearLanes = lanes.filter(lane =>
        occupied.every(other => Math.abs(lane - other) * cellSize >= width + 48)
      );
      if (!clearLanes.length) {
        ticket.remove();
        scheduleNextPrint();
        return;
      }

      const movedLanes = clearLanes.filter(lane => lastColumn === undefined || Math.abs(lane - lastColumn) >= 3);
      const choices = movedLanes.length ? movedLanes : clearLanes;
      const column = pick(choices);
      lastColumn = column;
      const center = grid.left + column * cellSize;
      const gutter = gutters.find(([left, right]) => center >= left && center <= right);
      ticket.style.left = `${center - bounds.left - width / 2}px`;
      const run = { column, carrier, paper, animations: [], elements: [ticket] };
      activePrints.add(run);
      order++;

      const pixelCount = randomCell(8, 12);
      for (let index = 0; index < pixelCount; index++) {
        const row = randomCell(5, 12);
        const offset = randomCell(-4, 4);
        const pixel = makeOrderGridCell(column + offset, row, cellSize, trailPalette[index % trailPalette.length]);
        pixel.classList.add("order-hero-print-pixel");
        trail.append(pixel);
        run.elements.push(pixel);
        const move = (columnOffset, moveRows) => `translate(${columnOffset * cellSize}px, ${-moveRows * cellSize}px)`;
        const delay = randomCell(0, 250);
        const arrival = randomCell(750, 955);
        run.animations.push(pixel.animate([
          { opacity: 0, transform: move(0, 0), offset: 0 },
          { opacity: .88, transform: move(randomCell(-2, 2), 1), offset: .2 },
          { opacity: .98, transform: move(randomCell(-2, 2) - Math.round(offset / 2), Math.round(row * .58)), offset: randomBetween(.45, .68) },
          { opacity: 1, transform: move(randomCell(-1, 1) - offset, row - 1), offset: .88 },
          { opacity: 0, transform: move(-offset, row) }
        ], { delay, duration: arrival - delay, easing: "steps(12, end)", fill: "both" }));
      }

      const { cutAt, feed, flex, slotFlash } = flyTicket(carrier, fold, slot, { height, center, gutter });
      run.feed = feed;
      run.cutAt = cutAt;
      run.animations.push(feed, flex, slotFlash);

      feed.finished.then(() => {
        clearPrint(run);
      }, () => {});
      scheduleNextPrint();
    }

    stage.parentElement.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      for (const { carrier, paper, feed, cutAt } of activePrints) {
        const rect = carrier.getBoundingClientRect();
        const near = event.clientX >= rect.left - 10 && event.clientX <= rect.right + 10
          && event.clientY >= rect.top - 10 && event.clientY <= rect.bottom + 10;
        const nudge = event.clientX < rect.left + rect.width / 2 ? 1 : -1;
        paper.style.transform = near && feed.currentTime >= cutAt
          ? `translateX(${nudge * 4}px) rotate(${nudge * 2}deg)` : "";
      }
    }, { passive: true });

    function syncPrint() {
      if (!printMotionAvailable()) activePrints.forEach(clearPrint);
      schedulePrint(500);
    }

    function syncPrintScroll() {
      const next = window.scrollY > 0 && (pastIntro || gridHasFocus());
      if (next === pastIntro) return;
      pastIntro = next;
      schedulePrint(500);
    }

    poster.querySelector("video").addEventListener("play", () => {
      pastIntro = true;
      window.clearTimeout(timer);
    });

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPrint();
    }, { rootMargin: "-80px 0px 0px" });
    visibility.observe(stripe);
    window.addEventListener("scroll", syncPrintScroll, { passive: true });
    syncPrintScroll();
    printWidth.addEventListener("change", syncPrint);
    desktopMotion.addEventListener("change", syncPrint);
    document.addEventListener("visibilitychange", syncPrint);
    window.addEventListener("resize", () => {
      activePrints.forEach(clearPrint);
      schedulePrint(500);
    });
  }

  setupHeroPrint(document.querySelector(".order-stage"));

  function setupOrderDispatch(stage) {
    const source = stage.querySelector(".order-dispatch-source");
    const paper = stage.querySelector(".order-dispatch-paper");
    const trail = stage.querySelector(".order-stage-trail");
    const cellSize = Number.parseFloat(window.getComputedStyle(trail).getPropertyValue("--order-grid-cell"));
    const replayDelay = 700;
    let inView = false;
    let replayTimer;
    let playback;

    function traceGridLeg(from, to, moveTo) {
      const columns = to.x - from.x;
      const rows = to.y - from.y;
      const steps = Math.max(1, Math.abs(columns), Math.abs(rows));
      return Array.from({ length: steps }, (_, step) => {
        const progress = step / steps;
        return {
          transform: moveTo(from.x + Math.round(columns * progress), from.y + Math.round(rows * progress)),
          offset: from.offset + (to.offset - from.offset) * progress,
          easing: "steps(1, end)"
        };
      });
    }

    function clearPlayback() {
      if (!playback) return;
      playback.animations.forEach(animation => animation.cancel());
      playback.pixels.forEach(pixel => pixel.remove());
      playback = undefined;
      stage.dataset.dispatchState = "arrived";
    }

    function canPlayDispatch() {
      return inView && !document.hidden && gridMotionEnabled();
    }

    function playDispatch() {
      if (playback || !canPlayDispatch()) return;
      window.clearTimeout(replayTimer);

      const gridBounds = trail.getBoundingClientRect();
      const sender = source.getBoundingClientRect();
      const receiver = paper.getBoundingClientRect();
      const columnAt = x => Math.round((x - gridBounds.left) / cellSize);
      const rowAt = y => Math.round((y - gridBounds.top) / cellSize);
      const startColumn = columnAt(sender.left);
      const startRow = rowAt(sender.top);
      const finishColumn = columnAt(receiver.left + receiver.width / 2);
      const finishRow = rowAt(receiver.top + receiver.height / 2 - 22);
      const distance = finishColumn - startColumn;
      const crestRow = Math.min(startRow, finishRow) - 4;
      const dipRow = Math.min(startRow + 1, finishRow + 3);
      const run = { animations: [], pixels: [] };
      playback = run;
      stage.dataset.dispatchState = "sending";
      run.animations.push(source.animate([
        { opacity: 1 },
        { opacity: .18, offset: .24 },
        { opacity: .18, offset: .66 },
        { opacity: 1 }
      ], { duration: 2070, easing: "ease-in-out" }));

      // Send two waves along the grid, then align the pixels in reading order.
      for (let row = 0; row < 4; row++) {
        for (let column = 0; column < 8; column++) {
          const launchRow = startRow + row;
          const color = trailPalette[(row + column) % trailPalette.length];
          const pixel = makeOrderGridCell(startColumn, launchRow, cellSize, color);
          pixel.classList.add("order-dispatch-pixel");
          trail.append(pixel);
          run.pixels.push(pixel);

          const moveTo = (x, y) => `translate(${(x - startColumn) * cellSize}px, ${(y - launchRow) * cellSize}px)`;
          const wave = Math.floor(column / 4);
          const delay = wave * 195 + (column % 4) * 36 + row * 27;
          const travel = 1210 + row * 48 + wave * 90 - delay;
          const duration = travel + 240;
          const arrival = travel / duration;
          const stops = [
            { x: startColumn, y: launchRow, offset: 0 },
            { x: startColumn + Math.round(distance * .16), y: launchRow - 1, offset: arrival * .23 },
            { x: startColumn + Math.round(distance * .43), y: crestRow + (wave ? row + 2 : 3 - row), offset: arrival * .47 },
            { x: startColumn + Math.round(distance * .69), y: dipRow + row - 2, offset: arrival * .72 },
            { x: finishColumn + column - 4, y: finishRow + row - 2, offset: arrival }
          ];
          const path = stops.slice(0, -1).flatMap((point, index) => traceGridLeg(point, stops[index + 1], moveTo));
          const lastStop = stops.at(-1);
          const finalPosition = moveTo(lastStop.x, lastStop.y);
          run.animations.push(pixel.animate([
            { ...path[0], opacity: 0 },
            { opacity: wave ? .82 : 1, offset: arrival * .08 },
            ...path.slice(1),
            { transform: finalPosition, opacity: 1, backgroundColor: `var(${color})`, offset: arrival },
            { transform: finalPosition, opacity: 1, backgroundColor: "var(--order-stage-paper)", offset: arrival + (1 - arrival) * .45 },
            { transform: finalPosition, opacity: 0, backgroundColor: "var(--order-stage-paper)", offset: 1 }
          ].sort((a, b) => a.offset - b.offset), { delay, duration, fill: "both" }));
        }
      }

      run.animations.push(paper.animate([
        { opacity: 0, transform: "translateY(-22px) scale(.43, .32)", offset: 0 },
        { opacity: 1, transform: "translateY(-22px) scale(.56, .48)", offset: .29 },
        { opacity: 1, transform: "translateY(-11px) rotate(-1.5deg) scale(1, .98)", offset: .7 },
        { opacity: 1, transform: "translateY(0)", offset: 1 }
      ], { delay: 1400, duration: 670, easing: "cubic-bezier(.2, 0, 0, 1)", fill: "both" }));

      Promise.allSettled(run.animations.map(animation => animation.finished)).then(() => {
        if (playback !== run) return;
        clearPlayback();
        if (canPlayDispatch()) replayTimer = window.setTimeout(playDispatch, replayDelay);
      });
    }

    function syncDispatch() {
      if (canPlayDispatch()) {
        playDispatch();
        return;
      }

      window.clearTimeout(replayTimer);
      clearPlayback();
      if (inView && !gridMotionEnabled()) stage.dataset.dispatchState = "arrived";
    }

    syncDispatch();
    desktop.addEventListener("change", syncDispatch);
    desktopMotion.addEventListener("change", syncDispatch);
    document.addEventListener("visibilitychange", syncDispatch);
    window.addEventListener("resize", () => {
      if (!playback) return;
      clearPlayback();
      replayTimer = window.setTimeout(playDispatch, replayDelay);
    });
    const introVisibility = .01;
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= introVisibility;
      syncDispatch();
    }, { threshold: introVisibility });
    visibility.observe(stage);
  }

  setupOrderDispatch(document.querySelector("[data-order-dispatch]"));

  const bannerMotion = window.matchMedia("(prefers-reduced-motion: no-preference)");
  const mobileBanner = window.matchMedia("(max-width: 760px)");
  const banner = document.querySelector("[data-feature-banner]");
  const bannerWindow = banner.querySelector(".order-banner-window");
  const featureList = banner.querySelector(".order-banner-list");
  const bannerToggle = banner.querySelector(".order-banner-toggle");
  const repeatedList = featureList.cloneNode(true);
  repeatedList.setAttribute("aria-hidden", "true");
  repeatedList.hidden = true;
  featureList.after(repeatedList);

  let bannerFrame = 0;
  let previousBannerTime;
  let bannerPosition = 0;
  let bannerVisible = false;
  let bannerTouchPaused = false;
  let bannerTouchStart;
  const playbackKey = "pospal-feature-banner-playback";
  let bannerPlayback;
  try {
    const savedPlayback = window.localStorage.getItem(playbackKey);
    if (savedPlayback === "play" || savedPlayback === "pause") bannerPlayback = savedPlayback === "play";
  } catch {
    // Playback controls still work in this page when storage is disabled.
  }

  function scrollBanner(now) {
    if (previousBannerTime !== undefined && featureList.offsetWidth) {
      const elapsed = Math.min(now - previousBannerTime, 50);
      bannerPosition = (bannerPosition + elapsed * 0.055) % featureList.offsetWidth;
      bannerWindow.scrollLeft = bannerPosition;
    }
    previousBannerTime = now;
    bannerFrame = window.requestAnimationFrame(scrollBanner);
  }

  function bannerIsPlaying() {
    return !(mobileBanner.matches && bannerTouchPaused) && (bannerPlayback ?? bannerMotion.matches);
  }

  function updateBanner() {
    const playing = bannerIsPlaying();
    bannerToggle.hidden = false;
    const label = playing ? "Παύση κίνησης" : "Έναρξη κίνησης";
    bannerToggle.setAttribute("aria-label", label);
    bannerToggle.title = label;
    if (playing) repeatedList.hidden = false;
    banner.toggleAttribute("data-rolling", playing);
    const keyboardReading = bannerWindow.matches(":focus-visible");
    if (!playing || !bannerVisible || banner.hasAttribute("data-hover-paused") || keyboardReading) {
      window.cancelAnimationFrame(bannerFrame);
      bannerFrame = 0;
      previousBannerTime = undefined;
    } else if (!bannerFrame) {
      bannerPosition = bannerWindow.scrollLeft;
      bannerFrame = window.requestAnimationFrame(scrollBanner);
    }
  }

  // Scrolling can move the strip under a stationary pointer without an intentional hover.
  let pointerX;
  let pointerY;
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch" || (event.clientX === pointerX && event.clientY === pointerY)) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!bannerWindow.contains(event.target) || banner.hasAttribute("data-hover-paused")) return;
    banner.setAttribute("data-hover-paused", "");
    updateBanner();
  }, { passive: true });
  bannerWindow.addEventListener("pointerleave", () => {
    banner.removeAttribute("data-hover-paused");
    updateBanner();
  });
  bannerWindow.addEventListener("focus", updateBanner);
  bannerWindow.addEventListener("blur", updateBanner);
  bannerWindow.addEventListener("touchstart", (event) => {
    if (!mobileBanner.matches) return;
    const { clientX, clientY } = event.touches[0];
    bannerTouchStart = { clientX, clientY };
  }, { passive: true });
  bannerWindow.addEventListener("touchmove", (event) => {
    if (!mobileBanner.matches || !bannerTouchStart || !bannerIsPlaying()) return;
    const { clientX, clientY } = event.touches[0];
    const horizontal = Math.abs(clientX - bannerTouchStart.clientX);
    if (horizontal < 8 || horizontal <= Math.abs(clientY - bannerTouchStart.clientY)) return;
    bannerTouchPaused = true;
    updateBanner();
  }, { passive: true });
  bannerToggle.addEventListener("click", () => {
    bannerPlayback = !bannerIsPlaying();
    bannerTouchPaused = false;
    try {
      window.localStorage.setItem(playbackKey, bannerPlayback ? "play" : "pause");
    } catch {
      // The current page still uses the explicit playback choice.
    }
    updateBanner();
  });
  bannerMotion.addEventListener("change", updateBanner);
  mobileBanner.addEventListener("change", updateBanner);
  const bannerObserver = new IntersectionObserver(([entry]) => {
    bannerVisible = entry.isIntersecting;
    updateBanner();
  });
  bannerObserver.observe(banner);
  updateBanner();

  if (desktopMotion.matches) {
    const reveal = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-order-appeared", "");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.2 });
    document.querySelectorAll("[data-order-reveal]").forEach(panel => reveal.observe(panel));
  }

  const offlineIllustration = document.querySelector(".order-offline-illustration");
  if (offlineIllustration && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    const visibleRatio = 0.45;
    const offlineObserver = new IntersectionObserver(([entry], observer) => {
      if (entry.intersectionRatio < visibleRatio) return;
      offlineIllustration.dataset.offlineMotion = "played";
      observer.disconnect();
    }, { threshold: visibleRatio });

    offlineIllustration.dataset.offlineMotion = "ready";
    offlineObserver.observe(offlineIllustration);
  }

  const modeIllustration = document.querySelector(".order-mode-illustration");
  if (modeIllustration && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
    const visibleRatio = 0.45;
    const modeObserver = new IntersectionObserver(([entry], observer) => {
      if (entry.intersectionRatio < visibleRatio) return;
      modeIllustration.dataset.modeMotion = "played";
      observer.disconnect();
    }, { threshold: visibleRatio });

    modeIllustration.dataset.modeMotion = "ready";
    modeObserver.observe(modeIllustration);
  }

  const copy = document.querySelector("[data-copy-download]");
  const download = document.querySelector("[data-download-url]");
  const copyStatus = document.querySelector("[data-copy-status]");
  if (!navigator.clipboard?.writeText) return;

  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(download.href);
      copy.textContent = "Ο σύνδεσμος αντιγράφηκε";
      copyStatus.textContent = "Ο σύνδεσμος λήψης αντιγράφηκε.";
    } catch {
      download.hidden = false;
      download.focus();
      copyStatus.textContent = "Η αντιγραφή δεν έγινε. Ο σύνδεσμος λήψης είναι διαθέσιμος.";
    }
  });

  download.hidden = true;
  copy.hidden = false;
})();
