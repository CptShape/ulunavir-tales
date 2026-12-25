let cinematic;
let imageViewer;
let nextCinematicChapter = "";
let animationObserver;
let animationsPaused = false;
const animationPlaceholders = new Map();

export function isAnimatedAssetUrl(url) {
  return /\.(gif|webp)(?:$|[?#])/i.test(String(url ?? ""));
}

function chapterImageSource(image) {
  return image?.dataset.readerAnimation || image?.currentSrc || image?.src || "";
}

function animationPlaceholder(width, height) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"/>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const defaultAnimationPlaceholder = animationPlaceholder(640, 480);

function observeChapterAnimations(root) {
  for (const image of animationPlaceholders.keys()) {
    if (image.isConnected) continue;
    animationObserver?.unobserve(image);
    animationPlaceholders.delete(image);
  }
  for (const image of root.querySelectorAll("img[data-reader-animation]")) {
    if (animationPlaceholders.has(image)) continue;
    animationPlaceholders.set(image, defaultAnimationPlaceholder);
    image.loading = "eager";
    image.src = defaultAnimationPlaceholder;
    image.addEventListener("load", () => {
      if (image.currentSrc !== image.dataset.readerAnimation || !image.naturalWidth) return;
      animationPlaceholders.set(image, animationPlaceholder(image.naturalWidth, image.naturalHeight));
    });
    animationObserver ??= new IntersectionObserver((entries) => {
      if (animationsPaused) return;
      for (const { target, isIntersecting } of entries) {
        if (!target.isConnected) continue;
        const source = isIntersecting ? target.dataset.readerAnimation : animationPlaceholders.get(target);
        if (source && target.getAttribute("src") !== source) target.src = source;
      }
    }, { rootMargin: "160px 0px" });
    if (!animationsPaused) animationObserver.observe(image);
  }
}

function pauseChapterAnimations(paused) {
  animationsPaused = paused;
  if (paused) animationObserver?.disconnect();
  for (const [image, placeholder] of animationPlaceholders) {
    if (paused) image.src = placeholder;
    else animationObserver?.observe(image);
  }
}

export function takeCinematicChapter() {
  const resume = nextCinematicChapter === window.location.hash;
  nextCinematicChapter = "";
  return resume;
}

function openDialog(className, label, content, parent = document.body) {
  const dialog = document.createElement("dialog");
  dialog.className = className;
  dialog.setAttribute("aria-label", label);
  dialog.innerHTML = content;
  parent.append(dialog);
  dialog.showModal();
  return dialog;
}

function exitFullscreen(element) {
  if (document.fullscreenElement === element) document.exitFullscreen().catch(() => {});
}

function enterFullscreen(element) {
  return element.requestFullscreen
    ? element.requestFullscreen({ navigationUI: "hide" })
    : Promise.reject(new Error("Fullscreen is unavailable"));
}

export function openChapterImage(image, trigger = image) {
  const source = chapterImageSource(image);
  if (!source || imageViewer) return;

  const parentFullscreen = cinematic && document.fullscreenElement === document.documentElement
    ? document.documentElement
    : undefined;
  const inCinema = Boolean(cinematic);
  const dialog = openDialog(`reader-overlay image-viewer${inCinema ? " cinematic-image-viewer" : ""}`, "Chapter image", `
    <div class="image-viewer-screen">
      <img alt="" />
      <div class="image-viewer-controls">
        <a class="image-original" target="_blank" rel="noopener noreferrer" hidden>Open original</a>
        <button type="button" class="overlay-button" autofocus>${inCinema ? '<span aria-hidden="true">×</span> ' : ""}Close image</button>
      </div>
      <p class="image-viewer-message" role="status" hidden></p>
    </div>`, parentFullscreen ? cinematic.screen : undefined);
  const screen = dialog.firstElementChild;
  const photo = screen.querySelector("img");
  const original = screen.querySelector(".image-original");
  const message = screen.querySelector(".image-viewer-message");
  let native = Boolean(parentFullscreen);
  const close = (restoreFocus = true) => {
    document.removeEventListener("fullscreenchange", onFullscreenChange);
    if (!document.fullscreenElement) cinematic?.preserveOnImageClose();
    exitFullscreen(screen);
    dialog.close();
    dialog.remove();
    imageViewer = undefined;
    if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
  };
  const onFullscreenChange = () => {
    if (document.fullscreenElement === screen || (parentFullscreen && document.fullscreenElement === parentFullscreen)) native = true;
    else if (native) close();
  };
  imageViewer = { close };
  screen.querySelector("button").addEventListener("click", () => close());
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  document.addEventListener("fullscreenchange", onFullscreenChange);
  photo.alt = image.alt || "";
  original.href = source;
  photo.addEventListener("error", () => {
    original.hidden = false;
    message.hidden = false;
    message.textContent = "This image could not be loaded.";
  }, { once: true });
  photo.src = source;
  if (!parentFullscreen) {
    enterFullscreen(screen).catch(() => {
      if (!dialog.isConnected) return;
      original.hidden = false;
      message.hidden = false;
      message.textContent = "Native fullscreen is unavailable in this browser view.";
    });
  }
}

function imageClick(event) {
  event.preventDefault();
  openChapterImage(event.currentTarget);
}

export function initializeChapterImages(root = document) {
  observeChapterAnimations(root);
  for (const image of root.querySelectorAll(".chapter-image-frame > img, .reader-assets .asset-item > img")) {
    if (image.dataset.fullscreenImage) continue;
    image.dataset.fullscreenImage = "true";
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    image.setAttribute("aria-label", image.alt ? `View fullscreen: ${image.alt}` : "View image fullscreen");
    image.addEventListener("click", imageClick);
    image.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") imageClick(event);
    });
  }
}

function indexCinematicText(prose, frames) {
  const boundaries = new Set(frames);
  const excluded = new Set(prose.querySelectorAll(".chapter-image-frame, .music-cue, .music-end-cue, .chapter-video, button, iframe, video, audio, script, style"));
  const containers = new Set();
  const blocks = [];
  const wrappers = [];
  let scene = -1;

  for (const element of [...boundaries, ...excluded]) {
    for (let parent = element.parentElement; parent && parent !== prose; parent = parent.parentElement) containers.add(parent);
  }

  const visit = (node) => {
    if (boundaries.has(node)) {
      scene += 1;
    } else if (excluded.has(node)) {
      return;
    } else if (containers.has(node)) {
      [...node.childNodes].forEach(visit);
    } else if (node instanceof HTMLElement && node.textContent.trim()) {
      blocks.push({ node, scene });
    } else if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
      const wrapper = document.createElement("span");
      node.before(wrapper);
      wrapper.append(node);
      blocks.push({ node: wrapper, scene });
      wrappers.push(wrapper);
    }
  };

  [...prose.childNodes].forEach(visit);
  return {
    focus(activeScene) {
      for (const block of blocks) {
        block.node.classList.toggle("cinematic-inactive-text", block.scene !== activeScene);
        block.node.classList.toggle("cinematic-future-text", block.scene > activeScene);
      }
    },
    restore() {
      for (const { node } of blocks) node.classList.remove("cinematic-inactive-text", "cinematic-future-text");
      for (const wrapper of wrappers) wrapper.replaceWith(...wrapper.childNodes);
    },
  };
}

export function openCinematicReader(trigger, onMove) {
  const reader = trigger.closest(".chapter-reader");
  const prose = reader?.querySelector(".folio-prose");
  if (!prose || cinematic) return;

  const masthead = reader.querySelector(".chapter-masthead");
  const cover = masthead.querySelector(".archive-cover");
  const frames = [...prose.querySelectorAll(".chapter-image-frame")].filter((frame) => chapterImageSource(frame.querySelector("img")));
  const images = frames.map((frame) => frame.querySelector("img"));
  const openingImage = cover || images[0];
  const readerStyles = getComputedStyle(prose);
  const typography = ["--reader-font-size", "--reader-line-height", "--reader-width"]
    .map((property) => [property, readerStyles.getPropertyValue(property)]);
  const placement = document.createComment("chapter prose");
  const originalScroll = window.scrollY;
  const fromSidebar = Boolean(trigger.closest(".reader-aside"));
  const anchorLine = window.innerHeight * (fromSidebar ? 0.5 : 0.36);
  const wasReading = fromSidebar || anchorLine >= prose.getBoundingClientRect().top;
  const readingBlocks = [...prose.querySelectorAll("p, h2, h3, h4, li, .dialog-block, .chapter-image-frame")];
  const activeBlock = readingBlocks.find((block) => block.getBoundingClientRect().bottom > anchorLine)
    ?? (fromSidebar ? readingBlocks.at(-1) ?? prose : null);
  const bounds = activeBlock?.getBoundingClientRect();
  const blockFraction = fromSidebar && bounds?.height
    ? Math.max(0, Math.min(1, (anchorLine - bounds.top) / bounds.height))
    : 0;
  const dialog = openDialog("reader-overlay cinematic-reader", "Cinematic Mode", `
    <div class="cinematic-screen">
      <header class="cinematic-bar">
        <strong class="cinematic-identity"></strong>
        <div class="cinematic-actions">
          <button type="button" class="cinematic-focus-toggle" aria-pressed="false" title="Keep all scene text in focus">Clear text</button>
          <details class="cinematic-scenes" hidden>
            <summary>Scenes</summary>
            <ol aria-label="Jump to a scene"></ol>
          </details>
          <div class="cinematic-audio-slot"></div>
          <button type="button" class="cinematic-exit" aria-label="Exit cinematic mode" autofocus>
            <span class="cinematic-exit-icon" aria-hidden="true">×</span> Exit<span class="cinematic-exit-long"> cinematic mode</span>
          </button>
        </div>
        <progress max="100" value="0" aria-label="Cinematic reading progress"></progress>
      </header>
      <div class="cinematic-scroll" tabindex="0" aria-label="Chapter text">
        <header class="cinematic-overture">
          <img class="cinematic-opening-art" alt="" />
          <div class="cinematic-opening-copy">
            <button class="cinematic-start" type="button">Start reading <span aria-hidden="true"></span></button>
          </div>
        </header>
        <div class="cinematic-grid">
          <div class="cinematic-atmosphere" aria-hidden="true"></div>
          <figure class="cinematic-art">
            <button class="cinematic-photo" type="button" aria-label="View artwork fullscreen" title="View artwork fullscreen">
              <img alt="" />
              <span class="cinematic-expand" aria-hidden="true">⛶</span>
            </button>
            <figcaption>
              <span class="cinematic-caption"></span>
            </figcaption>
          </figure>
          <article class="cinematic-column" tabindex="-1" aria-label="Chapter text">
            <p class="cinematic-scene-status" role="status" hidden></p>
            <div class="cinematic-text"></div>
            <div class="cinematic-tail" aria-hidden="true"></div>
          </article>
        </div>
      </div>
    </div>`);
  const screen = dialog.firstElementChild;
  for (const [property, value] of typography) screen.style.setProperty(property, value);
  const scroll = dialog.querySelector(".cinematic-scroll");
  const spread = dialog.querySelector(".cinematic-grid");
  const column = dialog.querySelector(".cinematic-column");
  const overture = dialog.querySelector(".cinematic-overture");
  const openingArt = overture.querySelector("img");
  const startReading = overture.querySelector("button");
  const art = dialog.querySelector(".cinematic-art");
  const viewArtwork = art.querySelector("button");
  const artImage = viewArtwork.querySelector("img");
  const artLabel = art.querySelector(".cinematic-caption");
  const atmosphere = dialog.querySelector(".cinematic-atmosphere");
  const scenes = dialog.querySelector(".cinematic-scenes");
  const focusToggle = dialog.querySelector(".cinematic-focus-toggle");
  const sceneSummary = scenes.querySelector("summary");
  const sceneList = scenes.querySelector("ol");
  const sceneStatus = column.querySelector(".cinematic-scene-status");
  const progress = dialog.querySelector("progress");
  const exit = dialog.querySelector(".cinematic-exit");
  const breadcrumbLinks = reader.querySelectorAll(".breadcrumbs a");
  const storyTitle = breadcrumbLinks[1]?.textContent || "Ulunavir Tales";
  const identity = dialog.querySelector(".cinematic-identity");
  const heading = masthead.querySelector("h1").cloneNode(true);
  heading.id = "cinematic-chapter-title";
  identity.textContent = storyTitle;
  dialog.setAttribute("aria-labelledby", heading.id);
  startReading.before(masthead.querySelector(".folio-kicker").cloneNode(true), heading, masthead.querySelector(".archive-hero-content > p").cloneNode(true));
  overture.classList.toggle("has-opening-art", Boolean(openingImage));
  if (openingImage) {
    openingArt.addEventListener("error", () => overture.classList.remove("has-opening-art"), { once: true });
    openingArt.src = chapterImageSource(openingImage);
  }
  const pager = reader.querySelector(".folio-pager").cloneNode(true);
  pager.addEventListener("click", (event) => {
    const neighbor = event.target.closest(".folio-neighbor");
    if (neighbor && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      nextCinematicChapter = neighbor.hash;
    }
  });
  const tail = column.querySelector(".cinematic-tail");
  tail.before(pager);
  prose.before(placement);
  dialog.querySelector(".cinematic-text").append(prose);
  const audio = reader.querySelector(".reader-audio");
  const audioPlacement = document.createComment("chapter audio");
  if (audio) {
    audio.before(audioPlacement);
    const controls = document.createElement("details");
    controls.className = "cinematic-audio";
    const label = document.createElement("summary");
    label.textContent = "Audio";
    controls.append(label, audio);
    dialog.querySelector(".cinematic-audio-slot").append(controls);
  }
  const distinctCover = cover && chapterImageSource(cover) !== chapterImageSource(images[0]) ? cover : null;
  const lastTrigger = [...prose.querySelectorAll(".chapter-image-frame, .music-cue[data-music-trigger], .music-end-cue[data-music-end]")].at(-1);
  for (const frame of frames) frame.classList.add("cinematic-image-marker");
  pauseChapterAnimations(true);
  const sceneText = frames.length ? indexCinematicText(prose, frames) : null;
  if (!frames.length) focusToggle.hidden = true;
  let clearText = false;
  try { clearText = localStorage.getItem("ulunavir-cinema-clear-text") === "true"; } catch {}
  const setTextFocus = () => {
    screen.classList.toggle("cinematic-text-clear", clearText);
    focusToggle.setAttribute("aria-pressed", String(clearText));
  };
  setTextFocus();
  focusToggle.addEventListener("click", () => {
    clearText = !clearText;
    setTextFocus();
    try { localStorage.setItem("ulunavir-cinema-clear-text", String(clearText)); } catch {}
  });
  if (!cover && !images.length) art.hidden = true;

  // A single visual beat preserves the rhythm of an otherwise continuous reader.
  // Keep the existing figure marker as the boundary, including for sound cue timing.
  const eligibleCuts = frames.filter((frame) => frame.parentElement === prose);
  const preferredCut = eligibleCuts[Math.min(4, Math.floor(eligibleCuts.length / 2))];
  const cutFrame = eligibleCuts.length >= 3
    ? [preferredCut, ...eligibleCuts.slice(1)].find((frame) => !isAnimatedAssetUrl(chapterImageSource(frame.querySelector("img"))))
    : null;
  let cutButton;
  let cutOffset;
  let cutWidth;
  if (cutFrame) {
    const image = cutFrame.querySelector("img");
    cutFrame.classList.add("cinematic-featured-marker");
    cutButton = document.createElement("button");
    cutButton.type = "button";
    cutButton.className = "cinematic-featured-image";
    cutButton.setAttribute("aria-label", image.alt ? `View scene artwork: ${image.alt}` : "View featured artwork");
    const cutArtwork = document.createElement("img");
    cutArtwork.className = "cinematic-featured-artwork";
    cutArtwork.alt = "";
    cutArtwork.decoding = "async";
    cutArtwork.loading = "lazy";
    const label = document.createElement("span");
    label.className = "cinematic-featured-label";
    label.textContent = `Scene ${frames.indexOf(cutFrame) + 1}`;
    const expand = document.createElement("span");
    expand.className = "cinematic-expand";
    expand.setAttribute("aria-hidden", "true");
    expand.textContent = "⛶";
    cutButton.append(cutArtwork, label, expand);
    cutFrame.append(cutButton);
    cutButton.addEventListener("click", () => openChapterImage(image, cutButton));
    cutArtwork.addEventListener("error", () => {
      label.textContent = "View original artwork";
      cutButton.classList.add("has-no-art");
    });
    cutArtwork.src = chapterImageSource(image);
  }

  let currentImage;
  let ambientImage;
  const fullscreenRoot = document.documentElement;
  let native = document.fullscreenElement === fullscreenRoot;
  let frameRequest = 0;
  let startingScroll = 0;
  let selectedScene;
  let currentScene;
  let currentArtworkScene;
  let cueMargin;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isMobile = window.matchMedia("(max-width: 760px)");
  const scrollTo = (node, offset = 0, behavior = "instant") => {
    const top = scroll.scrollTop + node.getBoundingClientRect().top - scroll.getBoundingClientRect().top - offset;
    scroll.scrollTo({ top, behavior });
  };
  const refresh = () => {
    frameRequest = 0;
    const viewportHeight = scroll.clientHeight;
    const start = scroll.getBoundingClientRect().top;
    const screenBottom = screen.getBoundingClientRect().bottom;
    const cueBottom = Math.max(0, Math.round(screenBottom - screen.clientHeight * 0.33 - start));
    const cueTop = isMobile.matches && !art.hidden ? Math.min(art.offsetHeight, Math.max(0, cueBottom - 1)) : 0;
    if (lastTrigger) {
      const bottomPadding = parseFloat(getComputedStyle(column).paddingBottom);
      const afterTrigger = tail.getBoundingClientRect().top + bottomPadding - lastTrigger.getBoundingClientRect().top;
      const tailHeight = Math.max(0, Math.ceil(viewportHeight - cueBottom + 4 - afterTrigger));
      const height = `${tailHeight}px`;
      if (tail.style.height !== height) tail.style.height = height;
    }
    const margin = `-${cueTop}px 0px -${Math.max(0, viewportHeight - cueBottom)}px 0px`;
    if (margin !== cueMargin) {
      cueMargin = margin;
      onMove(scroll, margin);
    }
    const spreadBounds = spread.getBoundingClientRect();
    if (cutFrame) {
      const cutBounds = cutFrame.getBoundingClientRect();
      const artBounds = art.getBoundingClientRect();
      const artMiddle = (artBounds.top + artBounds.bottom) / 2;
      const cutOverArt = cutBounds.top <= artMiddle && cutBounds.bottom >= artMiddle;
      const offset = spreadBounds.left - cutBounds.left;
      if (cutOffset !== offset) {
        cutOffset = offset;
        cutButton.style.setProperty("--cinematic-cut-left", `${cutOffset}px`);
      }
      if (cutWidth !== spreadBounds.width) {
        cutWidth = spreadBounds.width;
        cutButton.style.setProperty("--cinematic-cut-width", `${cutWidth}px`);
      }
      viewArtwork.toggleAttribute("inert", cutOverArt);
      art.classList.toggle("cinematic-art-obscured", cutOverArt);
    }
    const spreadTop = spreadBounds.top;
    const isReading = spreadTop <= start + scroll.clientHeight * 0.24;
    const visibleTitle = isReading ? heading.textContent : storyTitle;
    if (identity.textContent !== visibleTitle) identity.textContent = visibleTitle;
    identity.title = visibleTitle;
    const line = start + cueBottom;
    let index = -1;
    for (let i = 0; i < frames.length; i++) {
      if (frames[i].getBoundingClientRect().top > line) break;
      index = i;
    }
    if (selectedScene && Math.abs(scroll.scrollTop - selectedScene.scrollTop) < 20) index = selectedScene.index;
    else selectedScene = undefined;
    const activeImage = images[index] || distinctCover || images[0];
    if (activeImage && activeImage !== currentImage) {
      currentImage = activeImage;
      const source = chapterImageSource(activeImage);
      const decoded = new Image();
      decoded.src = source;
      decoded.decode().then(() => {
        if (!dialog.isConnected || currentImage !== activeImage) return;
        const previousAtmosphere = ambientImage;
        ambientImage = null;
        // Static images can lend colour even when the remote host forbids pixel access.
        // Never run an extra copy of an animated illustration behind the reader.
        if (!isAnimatedAssetUrl(source)) {
          ambientImage = decoded.cloneNode();
          ambientImage.alt = "";
          ambientImage.draggable = false;
          atmosphere.append(ambientImage);
          if (!reducedMotion.matches) ambientImage.animate([{ opacity: 0 }, { opacity: 0.38 }], { duration: 640, easing: "ease-out" });
        }
        if (previousAtmosphere) {
          if (reducedMotion.matches) previousAtmosphere.remove();
          else previousAtmosphere.animate([{ opacity: 0.38 }, { opacity: 0 }], { duration: 640, easing: "ease-out", fill: "forwards" }).onfinish = () => previousAtmosphere.remove();
        }
        const outgoing = art.querySelector(".cinematic-dissolve");
        outgoing?.remove();
        if (artImage.naturalWidth && !reducedMotion.matches && !isAnimatedAssetUrl(artImage.src) && !isAnimatedAssetUrl(source)) {
          const previous = artImage.cloneNode();
          previous.className = "cinematic-dissolve";
          previous.setAttribute("aria-hidden", "true");
          artImage.after(previous);
          const transition = previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, easing: "ease-out", fill: "forwards" });
          transition.onfinish = () => previous.remove();
        }
        art.hidden = false;
        sceneStatus.hidden = true;
        viewArtwork.disabled = false;
        artImage.src = source;
        artImage.alt = activeImage.alt || "";
        const isCover = activeImage === cover;
        artLabel.textContent = isCover ? "Cover artwork" : activeImage.alt || "Chapter artwork";
      }).catch(() => {
        if (!dialog.isConnected || currentImage !== activeImage) return;
        ambientImage?.remove();
        ambientImage = undefined;
        artImage.removeAttribute("src");
        viewArtwork.disabled = true;
        artLabel.textContent = "Artwork unavailable";
        if (images.length < 2) {
          art.hidden = true;
          sceneStatus.hidden = false;
          sceneStatus.textContent = "The illustration for this scene could not be loaded.";
        }
      });
    }
    const scene = activeImage === cover ? -1 : Math.max(index, 0);
    if (currentScene !== index) {
      currentScene = index;
      sceneText?.focus(index);
    }
    if (images.length > 1 && currentArtworkScene !== scene) {
      currentArtworkScene = scene;
      sceneSummary.textContent = scene < 0 ? "Scenes" : `Scene ${scene + 1}/${images.length}`;
      sceneButtons.forEach((button, ordinal) => {
        if (ordinal === scene) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
    }
    const readingTop = scroll.scrollTop + spreadTop - start;
    const travel = scroll.scrollHeight - scroll.clientHeight - readingTop;
    const fraction = travel > 1 ? (scroll.scrollTop - readingTop) / travel : Number(scroll.scrollTop >= readingTop - 2);
    progress.value = Math.round(100 * Math.max(0, fraction));
  };
  const scheduleRefresh = () => {
    if (!frameRequest) frameRequest = requestAnimationFrame(refresh);
  };
  const resizeObserver = new ResizeObserver(scheduleRefresh);
  for (const element of [scroll, art, prose]) resizeObserver.observe(element);
  const sceneButtons = images.length > 1 ? images.map((image, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    const source = chapterImageSource(image);
    if (isAnimatedAssetUrl(source)) {
      const motion = document.createElement("span");
      motion.className = "cinematic-scene-motion";
      motion.setAttribute("aria-hidden", "true");
      motion.textContent = "▶";
      button.append(motion);
    } else {
      const thumbnail = document.createElement("img");
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      thumbnail.decoding = "async";
      thumbnail.src = source;
      thumbnail.addEventListener("error", () => { thumbnail.style.visibility = "hidden"; }, { once: true });
      button.append(thumbnail);
    }
    const title = document.createElement("span");
    title.textContent = image.alt || `Scene ${index + 1}`;
    button.append(title);
    button.addEventListener("click", () => {
      scenes.open = false;
      scrollTo(frames[index], frames[index] === cutFrame ? 0 : isMobile.matches ? art.offsetHeight + 16 : 28);
      selectedScene = { index, scrollTop: scroll.scrollTop };
      sceneSummary.focus({ preventScroll: true });
      scheduleRefresh();
    });
    sceneList.append(item);
    item.append(button);
    return button;
  }) : [];
  scenes.hidden = sceneButtons.length === 0;
  const close = (restoreFocus = true, preserveFullscreen = false) => {
    imageViewer?.close(false);
    const moved = Math.abs(scroll.scrollTop - startingScroll) > 16;
    const top = scroll.getBoundingClientRect().top + (isMobile.matches ? art.offsetHeight : 0);
    const resumeAt = moved && spread.getBoundingClientRect().top <= top
      ? readingBlocks.find((block) => block.getBoundingClientRect().bottom > top + 30)
      : null;
    cancelAnimationFrame(frameRequest);
    resizeObserver.disconnect();
    window.removeEventListener("resize", scheduleRefresh);
    document.removeEventListener("fullscreenchange", onFullscreenChange);
    if (!preserveFullscreen) exitFullscreen(fullscreenRoot);
    placement.replaceWith(prose);
    sceneText?.restore();
    if (audio) audioPlacement.replaceWith(audio);
    cutButton?.remove();
    cutFrame?.classList.remove("cinematic-featured-marker");
    for (const frame of frames) frame.classList.remove("cinematic-image-marker");
    dialog.close();
    dialog.remove();
    cinematic = undefined;
    if (restoreFocus && trigger.isConnected) {
      trigger.focus({ preventScroll: true });
      if (resumeAt) resumeAt.scrollIntoView({ block: "center" });
      else window.scrollTo(0, originalScroll);
      pauseChapterAnimations(false);
      onMove();
    }
  };
  const onFullscreenChange = () => {
    if (document.fullscreenElement === fullscreenRoot) native = true;
    else if (native && !imageViewer && !document.fullscreenElement) close();
  };
  // If the browser leaves fullscreen while the image is open, keep the chapter open.
  cinematic = { screen, close, preserveOnImageClose: () => { native = false; } };
  exit.addEventListener("click", () => close());
  startReading.addEventListener("click", () => {
    column.focus({ preventScroll: true });
    scrollTo(spread, 0, reducedMotion.matches ? "instant" : "smooth");
  });
  viewArtwork.addEventListener("click", () => openChapterImage(artImage, viewArtwork));
  artImage.addEventListener("error", () => {
    viewArtwork.disabled = true;
    artLabel.textContent = "Artwork unavailable";
    if (images.length < 2) {
      art.hidden = true;
      sceneStatus.hidden = false;
      sceneStatus.textContent = "The illustration for this scene could not be loaded.";
    }
  });
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  scroll.addEventListener("scroll", scheduleRefresh, { passive: true });
  document.addEventListener("fullscreenchange", onFullscreenChange);
  window.addEventListener("resize", scheduleRefresh);
  if (wasReading && activeBlock) {
    const inset = isMobile.matches ? art.offsetHeight + 18 : 30;
    // Keep the same part of a long paragraph visible after the column reflows.
    const offset = fromSidebar
      ? Math.max(inset, scroll.clientHeight / 2) - blockFraction * activeBlock.getBoundingClientRect().height
      : inset;
    scrollTo(activeBlock, offset);
  }
  scroll.focus({ preventScroll: true });
  startingScroll = scroll.scrollTop;
  refresh();
  if (!native) enterFullscreen(fullscreenRoot).then(() => scheduleRefresh()).catch(() => {});
}

export function closeReaderViews(preserveFullscreen = false) {
  imageViewer?.close(false);
  cinematic?.close(false, preserveFullscreen);
  animationObserver?.disconnect();
  animationObserver = undefined;
  animationPlaceholders.clear();
  animationsPaused = false;
  if (!preserveFullscreen) nextCinematicChapter = "";
}
