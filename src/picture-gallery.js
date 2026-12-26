// A run of stills and soundtrack markers has no scrollable text to anchor cinematic scenes.
export function isPictureGallery(chapter) {
  if (chapter.renderMode === "html") return false;
  let count = 0;
  for (const raw of (chapter.body || "").split("\n")) {
    const line = raw.trim();
    if (!line || /^\[music:\s*[^\]]+\]$/i.test(line)) continue;
    if (!/^!\[[^\]]*\]\(https?:\/\/[^)\s]+\.(png|jpe?g|avif)(?:[?#][^)]*)?\)$/i.test(line)) return false;
    count++;
  }
  return count > 1;
}

export function mountPictureGallery(root, playCue) {
  const prose = root.querySelector(".chapter-folio .folio-prose");
  const steps = [];
  let cue;
  for (const node of prose.querySelectorAll(".chapter-image-frame img, .music-cue")) {
    if (node.matches("img")) {
      steps.push({ url: node.src, alt: node.alt, cue });
    } else {
      cue = node.dataset;
      if (steps.length) steps.at(-1).cue = cue;
    }
  }
  if (steps.length < 2) return null;
  const reader = prose.closest(".chapter-reader");
  reader.classList.add("has-picture-gallery");
  const progress = reader.querySelector("#reader-progress");
  const percent = reader.querySelector("[data-reader-percent]");
  const gallery = document.createElement("section");
  gallery.className = "picture-gallery";
  gallery.tabIndex = 0;
  gallery.setAttribute("aria-label", "Chapter gallery");
  gallery.setAttribute("aria-roledescription", "carousel");
  gallery.innerHTML = `
    <div class="picture-stage">
      <img alt="" draggable="false" />
      <button type="button" class="picture-retry" hidden>Retry image</button>
    </div>
    <div class="picture-rail">
      <button type="button" class="picture-back" aria-label="Previous image" title="Previous (←)">‹</button>
      <output aria-live="polite" aria-atomic="true"></output>
      <button type="button" class="picture-next" aria-label="Next image" title="Next (→)">›</button>
      <button type="button" class="picture-expand"></button>
    </div>`;
  prose.replaceChildren(gallery);
  const photo = gallery.querySelector("img");
  const retry = gallery.querySelector(".picture-retry");
  const previous = gallery.querySelector(".picture-back");
  const next = gallery.querySelector(".picture-next");
  const count = gallery.querySelector("output");
  const expand = gallery.querySelector(".picture-expand");
  const modal = document.createElement("dialog");
  modal.className = "reader-overlay picture-overlay";
  modal.setAttribute("aria-label", reader.querySelector("h1").textContent);
  document.body.append(modal);
  let index = -1;
  let activeCue;
  let visible = false;
  let opener;
  const syncCue = () => {
    const marker = steps[index].cue;
    if (marker && marker !== activeCue && (visible || modal.open)) {
      activeCue = marker;
      playCue(marker.musicTrigger, { source: "scroll", cueIndex: Number(marker.musicCueIndex) });
    }
  };
  const preload = new Image();
  const show = (position) => {
    if (position === index && retry.hidden) return;
    if (position < 0 || position >= steps.length) return;
    index = position;
    retry.hidden = true;
    photo.alt = steps[index].alt;
    photo.src = steps[index].url;
    previous.disabled = index === 0;
    next.disabled = index === steps.length - 1;
    count.textContent = (index + 1) + " / " + steps.length;
    progress.value = Math.round(100 * (index + 1) / steps.length);
    percent.textContent = progress.value + "%";
    if (steps[index + 1]) preload.src = steps[index + 1].url;
    syncCue();
  };
  photo.onerror = () => { retry.hidden = false; };
  retry.onclick = () => show(index);
  previous.onclick = () => show(index - 1);
  next.onclick = () => show(index + 1);

  function updateExpand() {
    const label = modal.open ? "Exit gallery (Esc)" : "Full screen";
    expand.title = label;
    expand.setAttribute("aria-label", label);
    expand.textContent = modal.open ? "×" : "⛶";
  }
  function open(trigger) {
    if (modal.open) return;
    opener = trigger;
    prose.style.minHeight = gallery.offsetHeight + "px";
    modal.append(gallery);
    modal.showModal();
    updateExpand();
    gallery.focus({ preventScroll: true });
    syncCue();
  }
  modal.onclose = () => {
    prose.append(gallery);
    prose.style.minHeight = "";
    updateExpand();
    opener?.focus({ preventScroll: true });
  };
  expand.onclick = () => modal.open ? modal.close() : open(expand);
  let touch;
  let swiped = false;
  photo.addEventListener("touchstart", (event) => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
    swiped = false;
  }, { passive: true });
  photo.addEventListener("touchend", (event) => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
    swiped = true;
    show(index + (dx < 0 ? 1 : -1));
  }, { passive: true });
  photo.onclick = (event) => {
    if (swiped && event.sourceCapabilities?.firesTouchEvents) return;
    if (!modal.open) open(gallery);
    else show(index + (event.clientX < photo.getBoundingClientRect().left + photo.clientWidth / 2 ? -1 : 1));
  };
  const keys = (event) => {
    if ((!modal.open && !visible) || event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.target.closest("input, textarea, select, [contenteditable], dialog:not(.picture-overlay)")) return;
    const to = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: steps.length - 1 };
    if (Object.hasOwn(to, event.key)) {
      event.preventDefault();
      show(to[event.key]);
    }
  };
  updateExpand();
  show(0);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.35;
    syncCue();
  }, { threshold: 0.35 });
  observer.observe(prose);
  document.addEventListener("keydown", keys);
  return {
    open,
    dispose() {
      document.removeEventListener("keydown", keys);
      observer.disconnect();
      modal.onclose = null;
      modal.remove();
    },
  };
}
