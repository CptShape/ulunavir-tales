import { dialoguePattern, fencedCode } from "./dialogue.js";

const mediaAndBreaks = /!\[[^\]\n]*\]\([^)]+\)|\[(?:music|music-end|video):[^\]\n]+\]|(?:\r?\n){2,}/;
const tokens = new RegExp(`${fencedCode.source}|${dialoguePattern.source}|${mediaAndBreaks.source}`, "gim");

// Keep offsets in the original Markdown. Never serialize the rendered HTML back to the draft.
export function chapterParts(text) {
  const parts = [];
  let cursor = 0;
  function add(start, raw) {
    const value = raw.trim();
    if (!value) return;
    const offset = start + raw.indexOf(value);
    parts.push({ start: offset, end: offset + value.length, value });
  }
  for (const match of text.matchAll(tokens)) {
    add(cursor, text.slice(cursor, match.index));
    add(match.index, match[0]);
    cursor = match.index + match[0].length;
  }
  add(cursor, text.slice(cursor));
  return parts.length ? parts : [{ start: text.length, end: text.length, value: "" }];
}

export function openCinematicEditor({ source, title, cover, render, save }) {
  const dialog = document.createElement("dialog");
  dialog.className = "reader-overlay cinematic-editor";
  dialog.setAttribute("aria-label", "Cinematic Editor");
  dialog.innerHTML = `
    <div class="cinematic-screen">
      <header class="cinematic-bar">
        <strong>Cinematic Editor</strong>
        <span class="ce-title"></span>
        <span class="ce-status" role="status">Click text to edit</span>
        <button type="button" class="overlay-button" autofocus>Back to editor</button>
        <button type="button" class="primary-button">Save &amp; exit</button>
      </header>
      <div class="ce-layout">
        <figure class="ce-art">
          <img alt="">
          <figcaption>
            <button type="button" aria-label="Previous scene">‹</button>
            <span></span>
            <button type="button" aria-label="Next scene">›</button>
          </figcaption>
        </figure>
        <div class="cinematic-text ce-scroll" tabindex="0" aria-label="Chapter text">
          <div class="markdown-preview folio-prose" data-preview-mode="markdown"></div>
        </div>
      </div>
    </div>`;
  const find = selector => dialog.querySelector(selector);
  const scroll = find(".ce-scroll");
  const paper = find(".folio-prose");
  const figure = find(".ce-art");
  const photo = find(".ce-art img");
  const caption = find("figcaption span");
  const [previous, next] = figure.querySelectorAll("button");
  const status = find(".ce-status");
  find(".ce-title").textContent = title;
  const parts = chapterParts(source.value);
  const scenes = [];
  let current = -1;
  let jumpTop;
  let active;
  let changed = false;

  function showScene(index) {
    if (index === current || !scenes.length) return;
    current = index;
    const scene = scenes[index];
    photo.alt = scene.label;
    photo.src = scene.url;
    caption.textContent = (index + 1) + " / " + scenes.length + " · " + scene.label;
    previous.disabled = index === 0;
    next.disabled = index === scenes.length - 1;
  }

  function followText() {
    if (jumpTop !== undefined && Math.abs(scroll.scrollTop - jumpTop) < 2) return;
    jumpTop = undefined;
    const line = scroll.getBoundingClientRect().top + scroll.clientHeight * 0.42;
    let index = 0;
    while (index + 1 < scenes.length && scenes[index + 1].node.getBoundingClientRect().top <= line) index++;
    showScene(index);
  }

  function jump(index) {
    const scene = scenes[index];
    if (!scene) return;
    scroll.scrollTop += scene.node.getBoundingClientRect().top - scroll.getBoundingClientRect().top - 24;
    jumpTop = scroll.scrollTop;
    showScene(index);
  }
  previous.onclick = () => jump(current - 1);
  next.onclick = () => jump(current + 1);
  scroll.addEventListener("scroll", followText, { passive: true });

  function paint(part) {
    const node = part.node;
    node.innerHTML = render(part.value);
    const match = dialoguePattern.exec(part.value);
    const message = match && match[0] === part.value && node.querySelector(".dialog-message");
    part.prefix = message ? match.groups.prefix : "";
    part.target = message || node;
    node.setAttribute("aria-label", message ? "Edit dialogue" : "Edit paragraph");
    if (!part.value || (message && !message.textContent)) part.target.textContent = "Click to write…";
  }

  function edit(part, event) {
    if (active || !dialog.open) return;
    const target = part.target;
    const field = document.createElement("textarea");
    field.rows = 1;
    field.className = "ce-field";
    field.setAttribute("aria-label", part.node.getAttribute("aria-label"));
    field.value = part.value.slice(part.prefix.length);
    field.placeholder = "Write here…";
    const selection = window.getSelection();
    let caret = field.value.length;
    if (event.detail && selection.isCollapsed && target.contains(selection.anchorNode)) {
      const range = document.createRange();
      range.selectNodeContents(target);
      range.setEnd(selection.anchorNode, selection.anchorOffset);
      caret = range.toString().length;
    }
    target.replaceChildren(field);
    const resize = () => {
      field.style.height = "0";
      field.style.height = field.scrollHeight + "px";
    };
    const initialEnd = part.end;
    field.oninput = () => {
      const value = part.prefix + field.value;
      source.setRangeText(value, part.start, part.end, "end");
      part.end = part.start + value.length;
      part.value = value;
      changed = true;
      status.textContent = "Unsaved draft";
      resize();
    };
    field.onkeydown = e => {
      if (e.isComposing) return;
      if (e.key === "Escape" || (e.key === "Enter" && (part.prefix || e.ctrlKey || e.metaKey))) {
        e.preventDefault();
        field.blur();
        part.node.focus({ preventScroll: true });
      }
    };
    field.onblur = () => {
      active = null;
      const delta = part.end - initialEnd;
      if (delta) {
        for (const other of parts.slice(parts.indexOf(part) + 1)) {
          other.start += delta;
          other.end += delta;
        }
      }
      paint(part);
    };
    // Keep a pasted speech on its speaker's line in Markdown.
    field.onpaste = e => {
      if (!part.prefix || !e.clipboardData) return;
      const text = e.clipboardData.getData("text/plain");
      if (!/[\r\n]/.test(text)) return;
      e.preventDefault();
      field.setRangeText(text.replace(/[\r\n]+/g, " "), field.selectionStart, field.selectionEnd, "end");
      field.dispatchEvent(new Event("input"));
    };
    active = field;
    resize();
    field.focus({ preventScroll: true });
    field.setSelectionRange(caret, caret);
  }

  for (const part of parts) {
    const node = document.createElement("div");
    part.node = node;
    paper.append(node);
    if (part.value.startsWith("![")) {
      const template = document.createElement("template");
      template.innerHTML = render(part.value);
      const image = template.content.querySelector(".chapter-image-frame img");
      if (image) {
        const label = image.alt || "Scene " + (scenes.length + 1);
        scenes.push({ node, label, url: image.dataset.readerAnimation || image.src });
        node.className = "ce-marker";
        node.textContent = label;
        continue;
      }
    }
    if (/^\[(music|music-end|video):/i.test(part.value)) {
      node.className = "ce-cue";
      node.textContent = part.value;
      continue;
    }
    node.className = "ce-block";
    node.tabIndex = 0;
    node.setAttribute("role", "button");
    paint(part);
    node.onclick = e => {
      if (e.target.closest("textarea")) return;
      e.preventDefault();
      edit(part, e);
    };
    node.onkeydown = e => {
      if (e.target === node && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        edit(part, e);
      }
    };
  }
  if (cover && scenes[0]?.url !== cover && scenes[0]?.node !== paper.firstChild) {
    scenes.unshift({ node: paper.firstChild, label: "Cover", url: cover });
  }
  figure.hidden = !scenes.length;
  dialog.addEventListener("close", () => dialog.remove(), { once: true });
  const saveButton = find(".primary-button");
  const backButton = find(".overlay-button");
  async function finish(persist) {
    if (saveButton.disabled) return;
    active?.blur();
    if (changed) {
      source.dispatchEvent(new Event("input", { bubbles: true }));
      changed = false;
    }
    if (persist) {
      saveButton.disabled = backButton.disabled = scroll.inert = true;
      try {
        const saved = await save(message => {
          status.textContent = message;
          status.classList.add("ce-save-status");
        });
        if (!saved || !dialog.open) return;
      } finally {
        saveButton.disabled = backButton.disabled = scroll.inert = false;
      }
    }
    dialog.close();
    dialog.remove();
  }
  backButton.onclick = () => finish(false);
  saveButton.onclick = () => finish(true);
  dialog.oncancel = e => {
    e.preventDefault();
    finish(false);
  };
  document.body.append(dialog);
  dialog.showModal();
  const position = source.selectionStart;
  const start = parts.find(part => part.end >= position) ?? parts.at(-1);
  if (position && start) start.node.scrollIntoView({ block: "center" });
  followText();
}
