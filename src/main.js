import { npcName, renameSpeaker, speakerKey as normalizeCharacterKey, splitSpeakers } from "./dialogue.js";
import "./shared-dialogue.css";
import { openCinematicEditor } from "./cinematic-editor.js";
import "./cinematic-editor.css";
import { NPC_STYLE, npcMarker } from "./npc.js";
import { libraryLink, resolveRecord } from "./character-library.js";
import { openLibrary } from "./library-dialog.js";
import { createDataAdapter } from "./data.js";
import { isPictureGallery, mountPictureGallery } from "./picture-gallery.js";
import "./picture-gallery.css";
import { closeReaderViews, initializeChapterImages, isAnimatedAssetUrl, openCinematicReader, takeCinematicChapter } from "./reader-view.js";
import { MAX_CHAPTER_FILES, MAX_CHAPTER_FILE_BYTES, parseChapterFile } from "./chapter-import.js";
import { getRuntimeConfig, initializeFirebase } from "./firebase.js";
import { isAdminEmail } from "../shared/permissions.js";

const appRoot = document.querySelector("#app");
let disconnectReaderProgress;
let pictureGallery;
let editorAssetObserver;

const AUDIO_CHANNEL_CONFIG = {
  soundtrack: { label: "Soundtrack", shortLabel: "Music", loop: true, autoCue: true },
  ambience: { label: "Ambience", shortLabel: "Ambience", loop: true, autoCue: true },
  "sound-effect": { label: "Sound Effect", shortLabel: "Effect", loop: false, autoCue: false },
};

function createAudioChannelState(type) {
  return {
    type,
    currentIndex: 0,
    paused: true,
    volume: type === "sound-effect" ? 85 : 70,
    mode: "idle",
    ready: false,
    activeKey: "",
    nativeAudio: null,
    nativePositions: new Map(),
    youtubePlayer: null,
    youtubePlayerHost: "",
    standbyPlayer: null,
    standbyPlayerHost: "",
    standbyTrackId: "",
    standbyStartSeconds: 0,
    standbyReady: false,
    standbyWarming: false,
    standbyToken: 0,
    standbyPauseTimer: null,
    currentCueIndex: -1,
    syncToken: 0,
    manualPause: false,
    recoveryTimer: null,
    recoveryAttempts: 0,
    cueMode: false,
  };
}

const state = {
  adapter: null,
  authClient: null,
  currentUser: JSON.parse(localStorage.getItem("storyforge-session") ?? "null"),
  route: { name: "home", params: {} },
  dragActive: false,
  saveStatus: "",
  authError: "",
  authErrorCode: "",
  loadError: "",
  editorCharacters: [],
  soundtrack: {
    chapterId: "",
    queues: { soundtrack: [], ambience: [], "sound-effect": [] },
    cueTimelines: { soundtrack: [], ambience: [] },
    channels: {
      soundtrack: createAudioChannelState("soundtrack"),
      ambience: createAudioChannelState("ambience"),
      "sound-effect": createAudioChannelState("sound-effect"),
    },
    masterVolume: 100,
    volumeOpen: "",
    cueObserver: null,
    editorMode: false,
  },
};

const SOUNDTRACK_STORAGE_KEY = "storyforge-soundtrack-state";

function loadStoredSoundtrackState() {
  try {
    const raw = localStorage.getItem(SOUNDTRACK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredSoundtrackState() {
  const channels = Object.fromEntries(Object.entries(state.soundtrack.channels).map(([type, channel]) => [type, {
    currentIndex: channel.currentIndex,
    paused: channel.paused,
    volume: channel.volume,
  }]));
  localStorage.setItem(SOUNDTRACK_STORAGE_KEY, JSON.stringify({
    chapterId: state.soundtrack.chapterId,
    masterVolume: state.soundtrack.masterVolume,
    channels,
  }));
}

function getDisplayName(user = getUser()) {
  if (!user) {
    return "Guest";
  }

  return user.penName?.trim() || user.name || "Creator";
}

function getPublicChapterUrl(storyId, arcId, chapterId) {
  const configuredBase = getRuntimeConfig().publicAppUrl?.trim();
  const runtimeBase = `${window.location.origin}${window.location.pathname}`;
  const base = (configuredBase || runtimeBase).replace(/#.*$/, "").replace(/\/?$/, "/");
  return `${base}#/stories/${encodeURIComponent(storyId)}/arcs/${encodeURIComponent(arcId)}/chapters/${encodeURIComponent(chapterId)}?view=browser`;
}

async function sendChapterAnnouncement({ storyId, arcId, chapterId }) {
  const apiUrl = getRuntimeConfig().announcementApiUrl?.trim();
  if (!apiUrl) {
    return { skipped: true, reason: "Announcement API is not configured." };
  }

  const authUser = state.authClient?.auth?.currentUser;
  if (!authUser?.getIdToken) {
    throw new Error("A Firebase sign-in is required for Discord announcements.");
  }

  const token = await authUser.getIdToken();
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      storyId,
      arcId,
      chapterId,
      chapterUrl: getPublicChapterUrl(storyId, arcId, chapterId),
    }),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || `Announcement request failed (${response.status}).`);
  }

  return result;
}

function getBackendApiUrl(endpointName) {
  const announcementApiUrl = getRuntimeConfig().announcementApiUrl?.trim();
  if (!announcementApiUrl) {
    return "";
  }

  const url = new URL(announcementApiUrl, window.location.href);
  url.pathname = `/api/${endpointName}`;
  url.search = "";
  url.hash = "";
  return url.toString();
}

async function sendChapterEngagement(action, payload) {
  const apiUrl = getBackendApiUrl("chapter-engagement");
  if (!apiUrl) {
    throw new Error("Chapter engagement API is not configured.");
  }

  const authUser = state.authClient?.auth?.currentUser;
  if (!authUser?.getIdToken) {
    throw new Error("A Firebase sign-in is required for comments and reactions.");
  }

  const token = await authUser.getIdToken();
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action,
      storyId: state.route.params.storyId,
      arcId: state.route.params.arcId,
      ...payload,
    }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || `Chapter engagement request failed (${response.status}).`);
  }
  return result;
}

function getReaderSettings(user = getUser()) {
  const settings = user?.readerSettings ?? {};
  return {
    fontSize: Math.max(14, Math.min(24, Number(settings.fontSize) || 17)),
    lineHeight: Math.max(1.4, Math.min(2.4, Number(settings.lineHeight) || 1.85)),
    width: Math.max(620, Math.min(1200, Number(settings.width) || 920)),
  };
}

function isChapterPublished(chapter) {
  return chapter?.published !== false;
}

function canReadChapter(chapter, editable) {
  return editable || isChapterPublished(chapter);
}

function persistSession(user) {
  state.currentUser = user;
  localStorage.setItem("storyforge-session", JSON.stringify(user));
}

function clearLingeringModals() {
  document.querySelectorAll(".modal-backdrop").forEach((node) => node.remove());
}

function navigate(hash) {
  const nextHash = `#${hash}`;
  if (window.location.hash === nextHash) {
    safeRender();
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    return;
  }

  window.location.hash = hash;
}

function parseRoute() {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [pathOnly] = raw.split("?");
  const parts = pathOnly.split("/").filter(Boolean);

  if (parts.length === 0) {
    return { name: "home", params: {} };
  }

  if (parts[0] === "creator") {
    return { name: "creator", params: {} };
  }

  if (parts[0] === "browser") {
    return { name: "browser", params: {} };
  }

  if (parts[0] === "settings") {
    return { name: "settings", params: {} };
  }

  if (parts[0] === "stories" && parts[1]) {
    if (parts[2] === "arcs" && parts[3] && parts[4] === "chapters" && parts[5]) {
      return { name: "chapter", params: { storyId: parts[1], arcId: parts[3], chapterId: parts[5] } };
    }

    if (parts[2] === "arcs" && parts[3]) {
      return { name: "arc", params: { storyId: parts[1], arcId: parts[3] } };
    }

    return { name: "story", params: { storyId: parts[1] } };
  }

  return { name: "not-found", params: {} };
}

function getRouteQuery() {
  return new URLSearchParams(window.location.hash.split("?")[1] ?? "");
}

function getUser() {
  if (state.currentUser) {
    return state.currentUser;
  }

  if (state.authClient?.mode === "firebase") {
    return null;
  }

  return {
    id: "demo-user",
    name: "Demo Creator",
    email: "demo@storyforge.local",
    mode: "demo",
    structureView: "list",
  };
}

function isOwner(story) {
  return Boolean(story?.creatorId && getUser()?.id && story.creatorId === getUser().id);
}

function isAdmin() {
  const authUser = state.authClient?.auth?.currentUser;
  return Boolean(authUser?.emailVerified && isAdminEmail(authUser.email));
}

function canManageStory(story) {
  return isOwner(story) || isAdmin();
}

function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

async function resolveCurrentUserEmail() {
  const user = getUser();
  const sessionEmail = normalizeEmail(user?.email);
  if (sessionEmail) {
    return sessionEmail;
  }

  if (!user?.id || !state.adapter?.getUserProfile) {
    return "";
  }

  const profile = await state.adapter.getUserProfile(user.id);
  const profileEmail = normalizeEmail(profile?.email);
  if (profileEmail) {
    persistSession({
      ...user,
      email: profile.email,
      name: profile.name || user.name,
      penName: profile.penName ?? user.penName ?? "",
      structureView: profile.structureView ?? user.structureView ?? "list",
      readerSettings: profile.readerSettings ?? user.readerSettings ?? getReaderSettings(user),
    });
  }

  return profileEmail;
}

function isStoryEditor(story) {
  const email = normalizeEmail(getUser()?.email);
  return Boolean(email && (story?.editorEmails ?? []).includes(email));
}

function canEditStory(story) {
  return canManageStory(story) || isStoryEditor(story);
}

function canReadStory(story) {
  return story?.visibility !== "private" || canEditStory(story);
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

const SAFE_HTML_TAGS = new Set([
  "a",
  "blockquote",
  "br",
  "code",
  "em",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "hr",
  "img",
  "li",
  "ol",
  "p",
  "pre",
  "s",
  "span",
  "strong",
  "table",
  "tbody",
  "td",
  "th",
  "thead",
  "tr",
  "u",
  "ul",
]);

const VOID_HTML_TAGS = new Set(["br", "hr", "img"]);
const SAFE_STYLE_PROPERTIES = new Set([
  "background-color",
  "color",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "line-height",
  "text-align",
  "text-decoration",
]);

function isSafeUrl(value, { image = false } = {}) {
  const raw = String(value ?? "").trim();
  if (!raw) {
    return false;
  }

  if (raw.startsWith("#") || raw.startsWith("/")) {
    return true;
  }

  if (image && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(raw)) {
    return true;
  }

  try {
    const parsed = new URL(raw, window.location.origin);
    return ["http:", "https:", "mailto:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

function sanitizeStyle(value) {
  return String(value ?? "")
    .split(";")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const [property, ...rest] = entry.split(":");
      const name = property?.trim().toLowerCase();
      const styleValue = rest.join(":").trim();

      if (!SAFE_STYLE_PROPERTIES.has(name) || !styleValue) {
        return "";
      }

      if (/url\s*\(|expression\s*\(|javascript:/i.test(styleValue)) {
        return "";
      }

      return `${name}: ${styleValue.replace(/[<>"']/g, "")}`;
    })
    .filter(Boolean)
    .join("; ");
}

function sanitizeHtmlAttributes(tagName, rawAttributes = "") {
  const attrs = [];
  const attrPattern = /([a-zA-Z:-]+)(?:\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>`]+)))?/g;
  let match;

  while ((match = attrPattern.exec(rawAttributes)) !== null) {
    const name = match[1].toLowerCase();
    const value = match[3] ?? match[4] ?? match[5] ?? "";

    if (name.startsWith("on")) {
      continue;
    }

    if (name === "style") {
      const style = sanitizeStyle(value);
      if (style) {
        attrs.push(`style="${escapeHtml(style)}"`);
      }
      continue;
    }

    if (["title", "alt"].includes(name)) {
      attrs.push(`${name}="${escapeHtml(value)}"`);
      continue;
    }

    if (tagName === "a" && name === "href" && isSafeUrl(value)) {
      attrs.push(`href="${escapeHtml(value)}"`);
      continue;
    }

    if (tagName === "img" && name === "src" && isSafeUrl(value, { image: true })) {
      attrs.push(`src="${escapeHtml(value)}"`);
      continue;
    }
  }

  if (tagName === "a" && attrs.some((attr) => attr.startsWith("href="))) {
    attrs.push('target="_blank"', 'rel="noreferrer"');
  }

  return attrs.length ? ` ${attrs.join(" ")}` : "";
}

function protectSafeHtml(markdown) {
  const tokens = [];
  const source = String(markdown ?? "");
  const protectedSource = source.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (raw, tag, attrs) => {
    const tagName = tag.toLowerCase();
    if (!SAFE_HTML_TAGS.has(tagName)) {
      return raw;
    }

    const isClosing = /^<\s*\//.test(raw);
    if (isClosing) {
      if (VOID_HTML_TAGS.has(tagName)) {
        return "";
      }
      const token = `ULUNAVIR_SAFE_HTML_${tokens.length}`;
      tokens.push(`</${tagName}>`);
      return token;
    }

    const token = `ULUNAVIR_SAFE_HTML_${tokens.length}`;
    const sanitizedAttrs = sanitizeHtmlAttributes(tagName, attrs);
    const close = VOID_HTML_TAGS.has(tagName) ? " />" : ">";
    tokens.push(`<${tagName}${sanitizedAttrs}${close}`);
    return token;
  });

  return { protectedSource, tokens };
}

function makeClientId(prefix) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function normalizeTrackLabel(value, fallback = "Soundtrack") {
  return value?.trim() || fallback;
}

function extractYouTubeVideoId(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "youtu.be") {
      return parsed.pathname.replace(/\//g, "") || null;
    }

    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname === "/watch") {
        return parsed.searchParams.get("v");
      }

      const parts = parsed.pathname.split("/").filter(Boolean);
      if (["embed", "shorts", "live"].includes(parts[0])) {
        return parts[1] ?? null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

function parseYouTubeStartSeconds(url) {
  try {
    const parsed = new URL(url);
    const rawTime =
      parsed.searchParams.get("t")
      ?? parsed.searchParams.get("start")
      ?? parsed.searchParams.get("time_continue");

    if (!rawTime) {
      return 0;
    }

    if (/^\d+$/.test(rawTime)) {
      return Math.max(0, Number(rawTime));
    }

    const match = rawTime.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/i);
    if (!match) {
      return 0;
    }

    const hours = Number(match[1] ?? 0);
    const minutes = Number(match[2] ?? 0);
    const seconds = Number(match[3] ?? 0);
    return (hours * 3600) + (minutes * 60) + seconds;
  } catch {
    return 0;
  }
}

function parseSoundtrackEntry(entry) {
  const rawUrl = entry?.url?.trim();
  const url = rawUrl && !/^https?:\/\//i.test(rawUrl) ? `https://${rawUrl}` : rawUrl;
  if (!url) {
    return null;
  }

  const youtubeId = extractYouTubeVideoId(url);
  if (youtubeId) {
    return {
      id: entry.id ?? makeClientId("soundtrack"),
      label: normalizeTrackLabel(entry.label, "YouTube track"),
      url,
      source: "youtube",
      videoId: youtubeId,
      startSeconds: parseYouTubeStartSeconds(url),
      trackType: normalizeAudioTrackType(entry.trackType),
      volumeMultiplier: clampVolumeMultiplier(entry.volumeMultiplier),
    };
  }

  if (/^https?:\/\//i.test(url) && /\.mp3(?:[?#]|$)/i.test(url) && isSafeUrl(url)) {
    return {
      id: entry.id ?? makeClientId("soundtrack"),
      label: normalizeTrackLabel(entry.label, "MP3 track"),
      url,
      source: "mp3",
      trackType: normalizeAudioTrackType(entry.trackType),
      volumeMultiplier: clampVolumeMultiplier(entry.volumeMultiplier),
      startSeconds: Number.isFinite(entry.startSeconds) ? Math.max(0, entry.startSeconds) : 0,
      nextTrackId: entry.nextTrackId,
      resumeOnReturn: entry.resumeOnReturn === true,
    };
  }
  return null;
}

function parseVideoEntry(entry) {
  const rawUrl = entry?.url?.trim();
  const url = rawUrl && !/^https?:\/\//i.test(rawUrl) ? `https://${rawUrl}` : rawUrl;
  if (!url) {
    return null;
  }

  const youtubeId = extractYouTubeVideoId(url);
  if (!youtubeId) {
    return null;
  }

  return {
    id: entry.id ?? makeClientId("video"),
    label: normalizeTrackLabel(entry.label, "YouTube video"),
    url,
    source: "youtube",
    videoId: youtubeId,
    startSeconds: parseYouTubeStartSeconds(url),
  };
}

function buildSoundtrackQueue(soundtracks = []) {
  return soundtracks.map(parseSoundtrackEntry).filter(Boolean);
}

function buildSoundtrackLabelMap(soundtracks = []) {
  return new Map(buildSoundtrackQueue(soundtracks).map((track) => [track.id, {
    label: track.label,
    trackType: track.trackType,
  }]));
}

function buildVideoMap(videos = []) {
  return new Map(videos.map(parseVideoEntry).filter(Boolean).map((video) => [video.id, video]));
}

function hasMarkdownMusicMarkers(chapter) {
  return getChapterRenderMode(chapter) === "markdown" && /\[music:\s*[^\]]+\]/i.test(chapter?.body ?? "");
}

function buildAudioCueTimelines(body, queue) {
  const trackById = new Map(queue.map((track) => [track.id, track]));
  const timelines = { soundtrack: [], ambience: [] };
  const markerPattern = /\[(music|music-end):\s*([^\]]+)\]/gi;

  for (const match of String(body ?? "").matchAll(markerPattern)) {
    const markerType = match[1].toLowerCase();
    const value = match[2].trim();
    const offset = match.index ?? -1;
    if (markerType === "music-end") {
      const trackType = value.toLowerCase();
      if (trackType === "soundtrack" || trackType === "ambience") {
        timelines[trackType].push({ kind: "end", trackType, offset });
      }
      continue;
    }

    const track = trackById.get(value);
    if (track && AUDIO_CHANNEL_CONFIG[track.trackType]?.autoCue) {
      timelines[track.trackType].push({ kind: "track", trackType: track.trackType, trackId: track.id, offset });
    }
  }

  return timelines;
}

function getNextCueTrack(type, afterIndex = -1) {
  const nextEvent = (state.soundtrack.cueTimelines[type] ?? [])[afterIndex + 1];
  if (!nextEvent || nextEvent.kind === "end") {
    return null;
  }
  return getAudioQueue(type).find((track) => track.id === nextEvent.trackId)
    ? { ...nextEvent, track: getAudioQueue(type).find((track) => track.id === nextEvent.trackId) }
    : null;
}

function normalizeAudioTrackType(value) {
  return Object.hasOwn(AUDIO_CHANNEL_CONFIG, value) ? value : "soundtrack";
}

function clampVolume(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

function clampVolumeMultiplier(value) {
  const number = Number(value);
  return Math.max(0, Math.min(200, Number.isFinite(number) ? Math.round(number) : 100));
}

function normalizeAudioSettings(settings = {}) {
  return {
    masterVolume: settings.masterVolume === undefined ? 100 : clampVolume(settings.masterVolume),
    soundtrackVolume: settings.soundtrackVolume === undefined ? 70 : clampVolume(settings.soundtrackVolume),
    ambienceVolume: settings.ambienceVolume === undefined ? 70 : clampVolume(settings.ambienceVolume),
    soundEffectVolume: settings.soundEffectVolume === undefined ? 85 : clampVolume(settings.soundEffectVolume),
  };
}

function getCurrentAudioSettings(chapter = {}) {
  if (state.soundtrack.chapterId !== chapter.id) {
    return normalizeAudioSettings(chapter.audioSettings);
  }

  return {
    masterVolume: clampVolume(state.soundtrack.masterVolume),
    soundtrackVolume: clampVolume(state.soundtrack.channels.soundtrack.volume),
    ambienceVolume: clampVolume(state.soundtrack.channels.ambience.volume),
    soundEffectVolume: clampVolume(state.soundtrack.channels["sound-effect"].volume),
  };
}

function clearSoundtrackCueObserver() {
  if (state.soundtrack.cueObserver) {
    state.soundtrack.cueObserver.disconnect();
    state.soundtrack.cueObserver = null;
  }
}

function getSoundtrackLayer() {
  let layer = document.querySelector("#soundtrack-layer");
  if (layer) {
    return layer;
  }

  layer = document.createElement("div");
  layer.id = "soundtrack-layer";
  layer.innerHTML = Object.keys(AUDIO_CHANNEL_CONFIG)
    .flatMap((type) => [
      `<div id="youtube-audio-${type}-host"></div>`,
      ...(AUDIO_CHANNEL_CONFIG[type].loop ? [`<div id="youtube-audio-${type}-standby-host"></div>`] : []),
    ])
    .join("");
  document.body.append(layer);
  return layer;
}

const externalScriptLoads = new Map();
function loadExternalScript(src, readyCheck) {
  if (readyCheck()) return Promise.resolve();
  if (externalScriptLoads.has(src)) return externalScriptLoads.get(src);

  const pending = new Promise((resolve, reject) => {
    const existing = [...document.scripts].find((node) => node.src === src);
    const script = existing || document.createElement("script");
    let interval, deadline;
    const done = (error) => {
      clearInterval(interval);
      clearTimeout(deadline);
      script.removeEventListener("error", failed);
      if (error) {
        if (!existing) script.remove();
        reject(error);
      } else resolve();
    };
    const failed = () => done(new Error("The audio service could not load."));
    interval = setInterval(() => { if (readyCheck()) done(); }, 50);
    deadline = setTimeout(failed, 12000);
    script.addEventListener("error", failed, { once: true });
    if (!existing) {
      script.src = src;
      script.async = true;
      document.head.append(script);
    }
  }).finally(() => externalScriptLoads.delete(src));
  externalScriptLoads.set(src, pending);
  return pending;
}

function getAudioChannel(type) {
  return state.soundtrack.channels[normalizeAudioTrackType(type)];
}

function getAudioQueue(type) {
  return state.soundtrack.queues[normalizeAudioTrackType(type)] ?? [];
}

function getActiveSoundtrack(type = "soundtrack") {
  const channel = getAudioChannel(type);
  const queue = getAudioQueue(type);
  if (!queue.length) {
    return null;
  }

  const index = Math.max(0, Math.min(channel.currentIndex, queue.length - 1));
  return queue[index] ?? null;
}

function updateQuickToolButton() {
  Object.keys(AUDIO_CHANNEL_CONFIG).forEach((type) => {
    const channel = getAudioChannel(type);
    const active = getActiveSoundtrack(type);
    const playButton = document.querySelector(`[data-action='toggle-audio-channel'][data-audio-channel='${type}']`);
    if (playButton) {
      playButton.disabled = !active;
      playButton.classList.toggle("is-active", Boolean(active) && !channel.paused);
      playButton.setAttribute("aria-pressed", String(Boolean(active) && !channel.paused));
      playButton.setAttribute("title", active ? `${channel.paused ? "Resume" : "Pause"} ${AUDIO_CHANNEL_CONFIG[type].label}` : `No ${AUDIO_CHANNEL_CONFIG[type].label.toLowerCase()} available`);
    }

    const volumeButton = document.querySelector(`[data-action='toggle-audio-volume'][data-audio-volume='${type}']`);
    if (volumeButton) {
      volumeButton.disabled = !getAudioQueue(type).length;
      volumeButton.classList.toggle("is-open", state.soundtrack.volumeOpen === type);
      volumeButton.setAttribute("aria-expanded", String(state.soundtrack.volumeOpen === type));
      volumeButton.style.setProperty("--volume-fill", `${channel.volume}%`);
      volumeButton.setAttribute("title", `${AUDIO_CHANNEL_CONFIG[type].label} volume ${channel.volume}%`);
    }

    const slider = document.querySelector(`[data-action='set-audio-volume'][data-audio-volume='${type}']`);
    if (slider) slider.value = String(channel.volume);
    const value = document.querySelector(`[data-audio-volume-value='${type}']`);
    if (value) value.textContent = `${channel.volume}%`;
  });

  const masterButton = document.querySelector(`[data-action='toggle-audio-volume'][data-audio-volume='master']`);
  if (masterButton) {
    masterButton.classList.toggle("is-open", state.soundtrack.volumeOpen === "master");
    masterButton.setAttribute("aria-expanded", String(state.soundtrack.volumeOpen === "master"));
    masterButton.style.setProperty("--volume-fill", `${state.soundtrack.masterVolume}%`);
    masterButton.setAttribute("title", `Master volume ${state.soundtrack.masterVolume}%`);
  }
  const masterSlider = document.querySelector(`[data-action='set-audio-volume'][data-audio-volume='master']`);
  if (masterSlider) masterSlider.value = String(state.soundtrack.masterVolume);
  const masterValue = document.querySelector(`[data-audio-volume-value='master']`);
  if (masterValue) masterValue.textContent = `${state.soundtrack.masterVolume}%`;

  document.querySelectorAll("[data-volume-popout]").forEach((popout) => {
    popout.hidden = popout.dataset.volumePopout !== state.soundtrack.volumeOpen;
  });

  document.querySelectorAll("[data-action='preview-soundtrack']").forEach((button) => {
    const track = Object.values(state.soundtrack.queues).flat().find((entry) => entry.id === button.dataset.soundtrackId);
    const channel = track ? getAudioChannel(track.trackType) : null;
    const playing = Boolean(track && channel && channel.activeKey === track.id && !channel.paused);
    button.classList.toggle("is-active", playing);
    button.textContent = playing ? "Stop preview" : "Preview";
    button.setAttribute("aria-pressed", String(playing));
  });
}

function persistSoundtrackUi() {
  saveStoredSoundtrackState();
  updateQuickToolButton();
}

function clearSoundtrackUi() {
  Object.keys(AUDIO_CHANNEL_CONFIG).forEach((type) => setSoundtrackStatus(type, `No ${AUDIO_CHANNEL_CONFIG[type].label.toLowerCase()} loaded.`));
  updateQuickToolButton();
}

function setSoundtrackStatus(type, message) {
  const host = document.querySelector(`[data-audio-status='${type}']`);
  if (host) {
    host.textContent = message;
  }
}

function clearSoundtrackRecovery(type) {
  const channel = getAudioChannel(type);
  if (channel.recoveryTimer) {
    clearTimeout(channel.recoveryTimer);
    channel.recoveryTimer = null;
  }
}

function requestSoundtrackRecovery(type, reason = "Playback interrupted", delay = 2200) {
  const channel = getAudioChannel(type);
  const active = getActiveSoundtrack(type);
  if (!active || channel.paused || channel.manualPause) {
    return;
  }

  clearSoundtrackRecovery(type);
  const expectedTrackId = active.id;
  const expectedToken = channel.syncToken;
  setSoundtrackStatus(type, `${reason}. Trying to resume...`);

  channel.recoveryTimer = setTimeout(() => {
    const current = getActiveSoundtrack(type);
    if (
      !current
      || current.id !== expectedTrackId
      || expectedToken !== channel.syncToken
      || channel.paused
      || channel.manualPause
      || !channel.youtubePlayer
    ) {
      return;
    }

    channel.recoveryAttempts += 1;
    try {
      if (channel.recoveryAttempts % 4 === 0 && current.videoId) {
        loadYouTubeTrack(type, current);
      } else {
        channel.youtubePlayer.playVideo();
      }
      setSoundtrackStatus(type, `Resuming: ${current.label}`);
    } catch (error) {
      setSoundtrackStatus(type, `Playback recovery failed: ${String(error.message || error)}`);
    }
  }, delay);
}

function pauseCurrentSoundtrack(type) {
  const channel = getAudioChannel(type);
  const active = getActiveSoundtrack(type);
  clearSoundtrackRecovery(type);
  channel.manualPause = true;
  if (channel.mode === "youtube" && channel.youtubePlayer?.pauseVideo) {
    channel.youtubePlayer.pauseVideo();
  }
  channel.nativeAudio?.pause();

  channel.paused = true;
  if (active) {
    setSoundtrackStatus(type, `Paused: ${active.label}`);
  }
  persistSoundtrackUi();
}

function stopSoundtrackAtMarker(type, cueIndex = -1) {
  const channel = getAudioChannel(type);
  channel.currentCueIndex = cueIndex;
  cancelStandbyPreload(type);
  if (!getActiveSoundtrack(type) || channel.paused) {
    return;
  }

  pauseCurrentSoundtrack(type);
  setSoundtrackStatus(type, `${AUDIO_CHANNEL_CONFIG[type].label} ended by chapter cue.`);
}

function playCurrentSoundtrack(type) {
  const channel = getAudioChannel(type);
  const active = getActiveSoundtrack(type);
  if (!active) {
    return;
  }

  clearSoundtrackRecovery(type);
  channel.manualPause = false;
  channel.recoveryAttempts = 0;
  channel.paused = false;
  if (channel.mode === "youtube" && channel.activeKey === active.id && channel.youtubePlayer?.playVideo) {
    channel.youtubePlayer.playVideo();
  } else {
    syncSoundtrackPlayback(type);
  }

  setSoundtrackStatus(type, `Now playing: ${active.label}`);
  persistSoundtrackUi();
}

function loopCurrentSoundtrack(type) {
  const channel = getAudioChannel(type);
  const active = getActiveSoundtrack(type);
  if (!active || channel.manualPause || !AUDIO_CHANNEL_CONFIG[type].loop) {
    return;
  }

  clearSoundtrackRecovery(type);
  channel.paused = false;
  channel.recoveryAttempts = 0;

  try {
    if (channel.youtubePlayer?.seekTo) {
      channel.youtubePlayer.seekTo(0, true);
      channel.youtubePlayer.playVideo();
    } else if (channel.youtubePlayer?.loadVideoById && active.videoId) {
      loadYouTubeTrack(type, active, 0);
    }
    setSoundtrackStatus(type, `Looping: ${active.label}`);
    requestSoundtrackRecovery(type, "Loop did not restart", 5000);
  } catch (error) {
    setSoundtrackStatus(type, `Loop failed: ${String(error.message || error)}`);
  }
}

function isTrackAlreadyActive(type, trackId) {
  const channel = getAudioChannel(type);
  const current = getActiveSoundtrack(type);
  return current?.id === trackId && channel.activeKey === trackId;
}

function playSoundtrackById(trackId, options = {}) {
  const allTracks = Object.values(state.soundtrack.queues).flat();
  const selected = allTracks.find((track) => track.id === trackId);
  if (!selected) {
    setSoundtrackStatus("soundtrack", "Music cue points to a missing track.");
    return;
  }

  const type = selected.trackType;
  const config = AUDIO_CHANNEL_CONFIG[type];
  if (options.source !== "button" && !config.autoCue) {
    return;
  }

  const channel = getAudioChannel(type);
  const queue = getAudioQueue(type);
  const index = queue.findIndex((track) => track.id === trackId);
  if (index < 0) {
    setSoundtrackStatus(type, "Music cue points to a missing track.");
    return;
  }

  if (Number.isFinite(Number(options.cueIndex))) {
    channel.currentCueIndex = Number(options.cueIndex);
  }

  if (isTrackAlreadyActive(type, trackId)) {
    if (!config.loop && options.source === "button") {
      channel.paused = false;
      channel.manualPause = false;
      if (selected.source === "mp3" && channel.nativeAudio) {
        channel.nativeAudio.currentTime = 0;
        syncSoundtrackPlayback(type);
      } else {
        loadYouTubeTrack(type, selected);
      }
      setSoundtrackStatus(type, `Playing: ${selected.label}`);
      persistSoundtrackUi();
      return;
    }

    if (channel.paused) {
      if (config.loop) {
        playCurrentSoundtrack(type);
      }
    }
    if (config.loop && !state.soundtrack.editorMode) preloadNextCue(type, channel.currentCueIndex);
    return;
  }

  const previous = getActiveSoundtrack(type);
  if (previous?.resumeOnReturn && channel.mode === "mp3" && channel.activeKey === previous.id) {
    channel.nativePositions.set(previous.id, channel.nativeAudio.currentTime);
  }
  channel.currentIndex = index;
  channel.paused = false;
  channel.manualPause = false;
  channel.ready = false;
  channel.activeKey = "";
  channel.recoveryAttempts = 0;
  clearSoundtrackRecovery(type);
  persistSoundtrackUi();
  syncSoundtrackPlayback(type);

  if (options.source === "button") {
    setSoundtrackStatus(type, `Cue selected: ${queue[index].label}`);
  }
}

function applySoundtrackVolume(type) {
  const channel = getAudioChannel(type);
  const track = getActiveSoundtrack(type);
  channel.volume = clampVolume(channel.volume);
  const multiplier = clampVolumeMultiplier(track?.volumeMultiplier);
  const effectiveVolume = clampVolume((state.soundtrack.masterVolume * channel.volume * multiplier) / 10000);
  if (channel.youtubePlayer?.setVolume) {
    channel.youtubePlayer.setVolume(effectiveVolume);
  }
  if (channel.nativeAudio) channel.nativeAudio.volume = effectiveVolume / 100;
  persistSoundtrackUi();
}

function setAudioVolume(scope, value) {
  if (scope === "master") {
    state.soundtrack.masterVolume = clampVolume(value);
    Object.keys(AUDIO_CHANNEL_CONFIG).forEach(applySoundtrackVolume);
    return;
  }

  const type = normalizeAudioTrackType(scope);
  getAudioChannel(type).volume = clampVolume(value);
  applySoundtrackVolume(type);
}

function adjustAudioVolume(scope, delta) {
  const current = scope === "master" ? state.soundtrack.masterVolume : getAudioChannel(scope).volume;
  setAudioVolume(scope, current + delta);
}

function handleYouTubePlayerState(type, event) {
  const channel = getAudioChannel(type);
  const player = event.target;
  if (player === channel.standbyPlayer) {
    if (event.data === window.YT.PlayerState.PLAYING && channel.standbyWarming) {
      const token = channel.standbyToken;
      if (channel.standbyPauseTimer) clearTimeout(channel.standbyPauseTimer);
      channel.standbyPauseTimer = setTimeout(() => {
        if (token !== channel.standbyToken || player !== channel.standbyPlayer) return;
        player.pauseVideo?.();
        player.seekTo?.(channel.standbyStartSeconds, true);
      }, 450);
    }
    if (event.data === window.YT.PlayerState.PAUSED && channel.standbyWarming) {
      channel.standbyWarming = false;
      channel.standbyReady = true;
      player.seekTo?.(channel.standbyStartSeconds, true);
    }
    return;
  }

  if (player !== channel.youtubePlayer) return;

  if (event.data === window.YT.PlayerState.ENDED) {
    clearSoundtrackRecovery(type);
    channel.recoveryAttempts = 0;
    if (AUDIO_CHANNEL_CONFIG[type].loop) {
      loopCurrentSoundtrack(type);
      return;
    }
    channel.paused = true;
    channel.manualPause = true;
    setSoundtrackStatus(type, `Finished: ${getActiveSoundtrack(type)?.label ?? AUDIO_CHANNEL_CONFIG[type].label}`);
    persistSoundtrackUi();
    return;
  }

  if (event.data === window.YT.PlayerState.PLAYING) {
    clearSoundtrackRecovery(type);
    channel.paused = false;
    channel.manualPause = false;
    channel.recoveryAttempts = 0;
    const active = getActiveSoundtrack(type);
    if (active) setSoundtrackStatus(type, `Now playing: ${active.label}`);
    persistSoundtrackUi();
  }

  if (event.data === window.YT.PlayerState.PAUSED) {
    if (channel.manualPause) {
      channel.paused = true;
      persistSoundtrackUi();
      return;
    }
    requestSoundtrackRecovery(type, "Playback paused by YouTube");
  }

  if (event.data === window.YT.PlayerState.BUFFERING) {
    requestSoundtrackRecovery(type, "Playback is buffering", 4500);
  }

  if (event.data === window.YT.PlayerState.CUED || event.data === window.YT.PlayerState.UNSTARTED) {
    requestSoundtrackRecovery(type, "Playback is waiting");
  }
}

function handleYouTubePlayerError(type, event) {
  const channel = getAudioChannel(type);
  if (event.target === channel.standbyPlayer) {
    channel.standbyWarming = false;
    channel.standbyReady = false;
    return;
  }

  if (event.target !== channel.youtubePlayer) return;
  const active = getActiveSoundtrack(type);
  setSoundtrackStatus(type, `YouTube player error${event?.data ? ` ${event.data}` : ""}. Retrying...`);
  if (active) requestSoundtrackRecovery(type, "YouTube player error", 1500);
}

function cancelStandbyPreload(type) {
  const channel = getAudioChannel(type);
  channel.standbyToken += 1;
  if (channel.standbyPauseTimer) {
    clearTimeout(channel.standbyPauseTimer);
    channel.standbyPauseTimer = null;
  }
  channel.standbyWarming = false;
  channel.standbyReady = false;
  channel.standbyTrackId = "";
  channel.standbyStartSeconds = 0;
  channel.standbyPlayer?.pauseVideo?.();
}

async function ensureStandbyPlayer(type) {
  const channel = getAudioChannel(type);
  if (channel.standbyPlayer) return channel.standbyPlayer;

  await loadExternalScript("https://www.youtube.com/iframe_api", () => typeof window.YT?.Player === "function");
  getSoundtrackLayer();
  const primaryHost = `youtube-audio-${type}-host`;
  const secondaryHost = `youtube-audio-${type}-standby-host`;
  const hostId = channel.youtubePlayerHost === primaryHost ? secondaryHost : primaryHost;
  let resolveReady;
  const ready = new Promise((resolve) => { resolveReady = resolve; });
  channel.standbyPlayerHost = hostId;
  channel.standbyPlayer = new window.YT.Player(hostId, {
    height: "200",
    width: "320",
    playerVars: { autoplay: 0, controls: 0, rel: 0 },
    events: {
      onReady: () => resolveReady(),
      onStateChange: (event) => handleYouTubePlayerState(type, event),
      onError: (event) => handleYouTubePlayerError(type, event),
    },
  });
  await ready;
  return channel.standbyPlayer;
}

async function preloadTrack(type, track) {
  if (track?.source !== "youtube" || state.soundtrack.editorMode || !AUDIO_CHANNEL_CONFIG[type].loop) return;
  const channel = getAudioChannel(type);
  if (channel.standbyTrackId === track.id && (channel.standbyReady || channel.standbyWarming)) return;

  const chapterId = state.soundtrack.chapterId;
  const token = ++channel.standbyToken;
  const player = await ensureStandbyPlayer(type);
  if (token !== channel.standbyToken || chapterId !== state.soundtrack.chapterId || player !== channel.standbyPlayer) return;

  if (channel.standbyPauseTimer) clearTimeout(channel.standbyPauseTimer);
  channel.standbyTrackId = track.id;
  channel.standbyStartSeconds = Math.max(0, Number(track.startSeconds) || 0);
  channel.standbyReady = false;
  channel.standbyWarming = true;
  player.mute?.();
  player.loadVideoById?.({ videoId: track.videoId, startSeconds: channel.standbyStartSeconds });
}

function preloadNextCue(type, afterIndex = -1) {
  const next = getNextCueTrack(type, afterIndex);
  if (next?.track.source !== "youtube") {
    cancelStandbyPreload(type);
    return;
  }
  preloadTrack(type, next.track);
}

function activatePreloadedTrack(type, track) {
  const channel = getAudioChannel(type);
  if (!channel.standbyPlayer || !channel.standbyReady || channel.standbyTrackId !== track.id) return false;

  clearSoundtrackRecovery(type);
  channel.standbyToken += 1;
  if (channel.standbyPauseTimer) {
    clearTimeout(channel.standbyPauseTimer);
    channel.standbyPauseTimer = null;
  }

  const previousPlayer = channel.youtubePlayer;
  const previousHost = channel.youtubePlayerHost;
  channel.youtubePlayer = channel.standbyPlayer;
  channel.youtubePlayerHost = channel.standbyPlayerHost;
  channel.standbyPlayer = previousPlayer;
  channel.standbyPlayerHost = previousHost;
  channel.standbyTrackId = "";
  channel.standbyStartSeconds = 0;
  channel.standbyReady = false;
  channel.standbyWarming = false;

  channel.standbyPlayer?.pauseVideo?.();
  channel.standbyPlayer?.mute?.();
  channel.youtubePlayer.unMute?.();
  channel.mode = "youtube";
  channel.ready = true;
  channel.activeKey = track.id;
  channel.paused = false;
  channel.manualPause = false;
  channel.recoveryAttempts = 0;
  applySoundtrackVolume(type);
  channel.youtubePlayer.playVideo?.();
  setSoundtrackStatus(type, `Now playing: ${track.label}`);
  requestSoundtrackRecovery(type, "Preloaded track did not start", 3500);
  updateQuickToolButton();
  preloadNextCue(type, channel.currentCueIndex);
  return true;
}

function loadYouTubeTrack(type, track, startSeconds = track.startSeconds ?? 0) {
  const player = getAudioChannel(type).youtubePlayer;
  if (!player?.loadVideoById) {
    return;
  }

  player.loadVideoById({
    videoId: track.videoId,
    startSeconds: Math.max(0, Number(startSeconds) || 0),
  });
}

async function ensureYouTubePlayer(type, track, token) {
  const channel = getAudioChannel(type);
  await loadExternalScript("https://www.youtube.com/iframe_api", () => typeof window.YT?.Player === "function");

  if (token !== channel.syncToken) {
    return;
  }

  getSoundtrackLayer();

  if (!channel.youtubePlayer) {
    await new Promise((resolve) => {
      const start = () => {
        const primaryHost = `youtube-audio-${type}-host`;
        const secondaryHost = `youtube-audio-${type}-standby-host`;
        const hostId = channel.standbyPlayerHost === primaryHost ? secondaryHost : primaryHost;
        channel.youtubePlayerHost = hostId;
        channel.youtubePlayer = new window.YT.Player(hostId, {
          height: "200",
          width: "320",
          videoId: track.videoId,
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            start: track.startSeconds || 0,
          },
          events: {
            onReady: () => resolve(),
            onStateChange: (event) => handleYouTubePlayerState(type, event),
            onError: (event) => handleYouTubePlayerError(type, event),
          },
        });
      };

      if (window.YT?.Player) {
        start();
      } else {
        const previous = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          previous?.();
          start();
        };
      }
    });
  } else {
    loadYouTubeTrack(type, track);
  }

  if (token !== channel.syncToken) {
    return;
  }

  channel.mode = "youtube";
  channel.ready = true;
  channel.activeKey = track.id;
  applySoundtrackVolume(type);
  setSoundtrackStatus(type, `Now playing: ${track.label}`);
  if (!channel.paused) {
    channel.manualPause = false;
    channel.youtubePlayer.playVideo();
    requestSoundtrackRecovery(type, "Playback did not start", 5000);
  }
  if (channel.cueMode) preloadNextCue(type, channel.currentCueIndex);
  updateQuickToolButton();
}

async function syncSoundtrackPlayback(type) {
  const channel = getAudioChannel(type);
  const token = ++channel.syncToken;
  const track = getActiveSoundtrack(type);

  if (!track) {
    channel.mode = "idle";
    channel.ready = false;
    channel.activeKey = "";
    channel.paused = true;
    channel.manualPause = true;
    channel.youtubePlayer?.pauseVideo?.();
    channel.nativeAudio?.pause();
    setSoundtrackStatus(type, `No ${AUDIO_CHANNEL_CONFIG[type].label.toLowerCase()} loaded.`);
    updateQuickToolButton();
    return;
  }

  try {
    if (track.source === "youtube") {
      channel.nativeAudio?.pause();
      if (activatePreloadedTrack(type, track)) return;
      await ensureYouTubePlayer(type, track, token);
      return;
    }
    channel.youtubePlayer?.pauseVideo?.();
    if (channel.mode !== "mp3" || channel.activeKey !== track.id) {
      channel.nativeAudio?.pause();
      const audio = new Audio(track.url);
      const startSeconds = track.startSeconds;
      const nextTrack = getAudioQueue(type).find((item) => item.id === track.nextTrackId && item.source === "mp3");
      const shouldLoop = AUDIO_CHANNEL_CONFIG[type].loop;
      audio.loop = shouldLoop && !nextTrack && !startSeconds;
      const initialPosition = channel.nativePositions.get(track.id) ?? startSeconds;
      if (initialPosition > 0) audio.currentTime = initialPosition;
      channel.nativeAudio = audio;
      const isCurrent = () => channel.nativeAudio === audio && channel.activeKey === track.id && channel.mode === "mp3";
      const stop = (message) => {
        if (!isCurrent()) return;
        channel.paused = true;
        setSoundtrackStatus(type, message);
        persistSoundtrackUi();
      };
      audio.addEventListener("ended", () => {
        if (!isCurrent() || channel.paused || channel.manualPause) return;
        if (nextTrack && shouldLoop) {
          playSoundtrackById(nextTrack.id, { source: "track-end" });
        } else if (shouldLoop && startSeconds > 0) {
          audio.currentTime = startSeconds;
          void syncSoundtrackPlayback(type);
        } else {
          stop(`Finished: ${track.label}`);
        }
      });
      audio.addEventListener("error", () => stop(`Could not load: ${track.label}`));
    }
    channel.mode = "mp3";
    channel.ready = true;
    channel.activeKey = track.id;
    applySoundtrackVolume(type);
    if (!channel.paused) await channel.nativeAudio.play();
    if (token === channel.syncToken && !channel.paused) {
      setSoundtrackStatus(type, `Now playing: ${track.label}`);
    }
  } catch (error) {
    if (token !== channel.syncToken) return;
    if (track.source === "mp3") {
      channel.paused = true;
      setSoundtrackStatus(type, error.name === "NotAllowedError" ? `Press play to hear ${track.label}.` : `Could not play: ${track.label}`);
      persistSoundtrackUi();
      return;
    }
    state.saveStatus = `${AUDIO_CHANNEL_CONFIG[type].label} error: ${String(error.message || error)}`;
    setSoundtrackStatus(type, `${AUDIO_CHANNEL_CONFIG[type].label} could not be loaded.`);
    updateQuickToolButton();
  }
}

function activateSoundtrackQueue(chapterId, queue, options = {}) {
  const contextChanged = chapterId !== state.soundtrack.chapterId;
  const editorMode = Boolean(options.editorMode);
  const modeChanged = editorMode !== state.soundtrack.editorMode;
  const settings = normalizeAudioSettings(options.audioSettings);
  const nextQueues = Object.fromEntries(Object.keys(AUDIO_CHANNEL_CONFIG).map((type) => [
    type,
    queue.filter((track) => track.trackType === type),
  ]));
  const nextCueTimelines = buildAudioCueTimelines(options.body, queue);
  const cueIds = new Set([...String(options.body ?? "").matchAll(/\[music:\s*([^\]]+)\]/gi)].map((match) => match[1].trim()));
  clearSoundtrackCueObserver();
  state.soundtrack.chapterId = chapterId;
  state.soundtrack.editorMode = editorMode;
  if (contextChanged) {
    state.soundtrack.masterVolume = settings.masterVolume;
    state.soundtrack.channels.soundtrack.volume = settings.soundtrackVolume;
    state.soundtrack.channels.ambience.volume = settings.ambienceVolume;
    state.soundtrack.channels["sound-effect"].volume = settings.soundEffectVolume;
  }

  Object.keys(AUDIO_CHANNEL_CONFIG).forEach((type) => {
    const channel = getAudioChannel(type);
    const previousIds = getAudioQueue(type).map((track) => track.id).join("|");
    const nextIds = nextQueues[type].map((track) => track.id).join("|");
    const queueChanged = previousIds !== nextIds;
    const timelineChanged = type !== "sound-effect"
      && JSON.stringify(state.soundtrack.cueTimelines[type] ?? []) !== JSON.stringify(nextCueTimelines[type] ?? []);
    state.soundtrack.queues[type] = nextQueues[type];
    if (type !== "sound-effect") state.soundtrack.cueTimelines[type] = nextCueTimelines[type];
    channel.cueMode = AUDIO_CHANNEL_CONFIG[type].autoCue && nextQueues[type].some((track) => cueIds.has(track.id));

    if (contextChanged || queueChanged || modeChanged || timelineChanged) {
      clearSoundtrackRecovery(type);
      cancelStandbyPreload(type);
      channel.nativePositions.clear();
      channel.syncToken += 1;
      channel.currentIndex = 0;
      channel.currentCueIndex = -1;
      channel.paused = editorMode || channel.cueMode || !AUDIO_CHANNEL_CONFIG[type].autoCue;
      channel.manualPause = channel.paused;
      channel.ready = false;
      channel.activeKey = "";
      channel.recoveryAttempts = 0;
      channel.youtubePlayer?.pauseVideo?.();
      channel.nativeAudio?.pause();
    }

    if (!nextQueues[type].length) {
      channel.paused = true;
      channel.manualPause = true;
      setSoundtrackStatus(type, `No ${AUDIO_CHANNEL_CONFIG[type].label.toLowerCase()} loaded.`);
      return;
    }

    applySoundtrackVolume(type);

    if (editorMode) {
      setSoundtrackStatus(type, `Use Preview to play ${AUDIO_CHANNEL_CONFIG[type].label.toLowerCase()} in the editor.`);
      return;
    }

    if (channel.cueMode) {
      setSoundtrackStatus(type, `Waiting for ${AUDIO_CHANNEL_CONFIG[type].label.toLowerCase()} cue.`);
      preloadNextCue(type, channel.currentCueIndex);
      return;
    }

    if (AUDIO_CHANNEL_CONFIG[type].autoCue && (contextChanged || queueChanged || !channel.activeKey)) {
      channel.paused = false;
      channel.manualPause = false;
      syncSoundtrackPlayback(type);
    } else if (!AUDIO_CHANNEL_CONFIG[type].autoCue) {
      setSoundtrackStatus(type, "Sound effects play only from their cue buttons.");
    }
  });

  persistSoundtrackUi();
  observeSoundtrackCues();
}

function observeSoundtrackCues(root = null, rootMargin = "-20% 0px -55% 0px") {
  if (state.soundtrack.editorMode) {
    return;
  }

  const cues = [...(root ?? document).querySelectorAll(".music-cue[data-music-trigger], .music-end-cue[data-music-end]")];
  const allTracks = Object.values(state.soundtrack.queues).flat();
  if (!cues.length || !allTracks.length) {
    return;
  }

  const trackById = new Map(allTracks.map((track) => [track.id, track]));
  state.soundtrack.cueObserver = new IntersectionObserver(
    (entries) => {
      const visibleCues = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => root
          ? cues.indexOf(b.target) - cues.indexOf(a.target)
          : b.intersectionRatio - a.intersectionRatio);
      const triggeredTypes = new Set();
      visibleCues.forEach((entry) => {
        const endType = entry.target?.dataset?.musicEnd;
        const cueIndex = Number(entry.target?.dataset?.musicCueIndex ?? -1);
        if (endType && ["soundtrack", "ambience"].includes(endType)) {
          if (!triggeredTypes.has(endType)) {
            triggeredTypes.add(endType);
            stopSoundtrackAtMarker(endType, cueIndex);
          }
          return;
        }

        const trackId = entry.target?.dataset?.musicTrigger;
        const track = trackById.get(trackId);
        if (!track || !AUDIO_CHANNEL_CONFIG[track.trackType].autoCue || triggeredTypes.has(track.trackType)) return;
        triggeredTypes.add(track.trackType);
        playSoundtrackById(trackId, { source: "scroll", cueIndex });
      });
    },
    {
      root,
      rootMargin,
      threshold: [0, 0.35, 0.75],
    },
  );

  cues.forEach((cue) => state.soundtrack.cueObserver.observe(cue));
}

function deactivateSoundtrackQueue() {
  clearSoundtrackCueObserver();
  state.soundtrack.chapterId = "";
  state.soundtrack.volumeOpen = "";
  Object.keys(AUDIO_CHANNEL_CONFIG).forEach((type) => {
    const channel = getAudioChannel(type);
    clearSoundtrackRecovery(type);
    cancelStandbyPreload(type);
    state.soundtrack.queues[type] = [];
    channel.syncToken += 1;
    channel.currentIndex = 0;
    channel.paused = true;
    channel.manualPause = true;
    channel.activeKey = "";
    channel.ready = false;
    channel.recoveryAttempts = 0;
    channel.cueMode = false;
    channel.youtubePlayer?.pauseVideo?.();
    channel.nativeAudio?.pause();
  });
  clearSoundtrackUi();
  saveStoredSoundtrackState();
}

function renderMusicCue(trackId, soundtrackLabels, showMusicCues, cueIndex = -1) {
  const cleanId = String(trackId ?? "").trim();
  if (!cleanId) {
    return "";
  }

  const metadata = soundtrackLabels.get(cleanId) ?? { label: cleanId, trackType: "soundtrack" };
  const label = metadata.label ?? cleanId;
  const trackType = normalizeAudioTrackType(metadata.trackType);
  if (!showMusicCues) {
    return `<span class="music-cue track-${trackType}" data-music-trigger="${escapeHtml(cleanId)}" data-music-cue-index="${cueIndex}"></span>`;
  }

  return `
    <span class="music-cue is-visible track-${trackType}" data-music-trigger="${escapeHtml(cleanId)}" data-music-cue-index="${cueIndex}">
      <button class="music-cue-play" type="button" data-action="play-music-cue" data-music-trigger="${escapeHtml(cleanId)}" data-music-cue-index="${cueIndex}" title="Play ${escapeHtml(label)}">▶</button>
      <span>${escapeHtml(AUDIO_CHANNEL_CONFIG[trackType].label)}: ${escapeHtml(label)}</span>
    </span>
  `;
}

function renderMusicEndCue(trackType, showMusicCues, cueIndex = -1) {
  const type = String(trackType ?? "").trim().toLowerCase();
  if (!["soundtrack", "ambience"].includes(type)) {
    return `<span class="music-end-cue is-invalid">Unknown music track: ${escapeHtml(type)}</span>`;
  }

  if (!showMusicCues) {
    return `<span class="music-end-cue track-${type}" data-music-end="${type}" data-music-cue-index="${cueIndex}"></span>`;
  }

  return `
    <span class="music-end-cue is-visible track-${type}" data-music-end="${type}" data-music-cue-index="${cueIndex}">
      <button class="music-cue-stop" type="button" data-action="stop-music-cue" data-music-end="${type}" data-music-cue-index="${cueIndex}" title="Stop ${escapeHtml(AUDIO_CHANNEL_CONFIG[type].label)}">■</button>
      <span>End ${escapeHtml(AUDIO_CHANNEL_CONFIG[type].label)}</span>
    </span>
  `;
}

function renderVideoEmbed(videoId, videos) {
  const cleanId = String(videoId ?? "").trim();
  const video = videos.get(cleanId);
  if (!video) {
    return `<div class="video-embed-missing">Missing video: ${escapeHtml(cleanId)}</div>`;
  }

  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1",
  });
  if (video.startSeconds) {
    params.set("start", String(video.startSeconds));
  }

  return `
    <figure class="chapter-video">
      <iframe
        src="https://www.youtube.com/embed/${escapeHtml(video.videoId)}?${params.toString()}"
        title="${escapeHtml(video.label)}"
        width="100%"
        height="506"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowfullscreen
        loading="lazy"
      ></iframe>
      <figcaption>${escapeHtml(video.label)}</figcaption>
    </figure>
  `;
}

function renderChapterImageFrame(imageHtml) {
  return `
    <figure class="chapter-image-frame">
      ${imageHtml}
    </figure>
  `;
}

function renderMarkdownImage(alt, src) {
  return renderChapterImageFrame(renderChapterMedia(getDisplayImageUrl(src), alt));
}

function renderChapterMedia(url, escapedAlt) {
  const source = escapeHtml(url);
  const sourceAttribute = isAnimatedAssetUrl(url) ? `data-reader-animation="${source}"` : `src="${source}"`;
  return `<img alt="${escapedAlt}" ${sourceAttribute} loading="lazy" decoding="async" />`;
}

function normalizeCharacterColor(value, fallback) {
  const color = String(value ?? "").trim();
  return /^#[0-9a-f]{6}$/i.test(color) ? color : fallback;
}

function mergeImportedCharacters(text, existingCharacters) {
  const payload = JSON.parse(text);
  if (payload?.format !== "ulunavir-characters" || payload.version !== 1 || !Array.isArray(payload.characters)) {
    throw new Error("Paste a character export from Ulunavir Tales.");
  }
  const characters = existingCharacters.map((character) => ({ ...character }));
  const importedKeys = new Set();
  let added = 0;
  let updated = 0;
  for (const entry of payload.characters) {
    if (!entry || typeof entry !== "object") throw new Error("Invalid character entry.");
    const dialogId = typeof entry.dialogId === "string" ? entry.dialogId.trim() : "";
    const displayName = typeof entry.displayName === "string" ? entry.displayName.trim() : "";
    const key = normalizeCharacterKey(dialogId);
    if (!dialogId || /[:,\[\]\r\n]/.test(dialogId) || dialogId.startsWith("npc=") || !displayName) {
      throw new Error("Every character needs a valid Dialogue ID and Display Name.");
    }
    if (importedKeys.has(key)) throw new Error(`Duplicate Dialogue ID in import: ${dialogId}`);
    importedKeys.add(key);
    if (!/^#[0-9a-f]{6}$/i.test(entry.mainColor ?? "") || !/^#[0-9a-f]{6}$/i.test(entry.secondaryColor ?? "")) {
      throw new Error(`Invalid colors for ${displayName}.`);
    }
    const portraitUrl = typeof entry.portraitUrl === "string" ? entry.portraitUrl.trim() : "";
    if (portraitUrl && !/^https?:\/\//i.test(portraitUrl)) {
      throw new Error(`Invalid portrait URL for ${displayName}.`);
    }
    const index = characters.findIndex((character) => normalizeCharacterKey(character.dialogId ?? character.name) === key);
    const character = {
      ...libraryLink(entry),
      id: index >= 0 ? characters[index].id : makeClientId("character"),
      dialogId,
      displayName,
      mainColor: entry.mainColor,
      secondaryColor: entry.secondaryColor,
      portraitUrl,
    };
    if (index >= 0) {
      characters[index] = character;
      updated += 1;
    } else {
      characters.push(character);
      added += 1;
    }
  }
  return { characters, added, updated };
}

function buildDialogCharacterMap(characters = []) {
  return new Map(characters.map((character) => [normalizeCharacterKey(character.dialogId ?? character.name), {
    ...character,
    mainColor: normalizeCharacterColor(character.mainColor, "#8f5f35"),
    secondaryColor: normalizeCharacterColor(character.secondaryColor, "#d7b56d"),
  }]));
}

function renderInlineDialogMarkdown(value) {
  return escapeHtml(String(value ?? ""))
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, renderMarkdownLink)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>");
}

function renderMarkdownLink(match, label, url) {
  return isSafeUrl(url) ? `<a href="${url}" target="_blank" rel="noreferrer">${label}</a>` : label;
}

function renderDialogBlock(dialog, characters) {
  const ids = dialog.npc ? [] : splitSpeakers(dialog.characterName);
  if (ids.length > 1) return renderSharedDialogue(ids, characters, dialog);
  const character = dialog.npc ? NPC_STYLE : characters.get(normalizeCharacterKey(dialog.characterName));
  const displayName = dialog.displayName?.trim() || character?.displayName || character?.name || dialog.characterName;
  return renderDialogueBox(character, displayName, dialog.message);
}

function renderSharedDialogue(ids, characters, dialog) {
  const speakers = ids.map(id => {
    const temp = npcName(id);
    const record = temp ? NPC_STYLE : characters.get(normalizeCharacterKey(id));
    return {
      name: temp || record?.displayName || record?.name || id,
      main: normalizeCharacterColor(record?.mainColor, "#705846"),
      accent: normalizeCharacterColor(record?.secondaryColor, "#c3a77a"),
      url: record?.portraitUrl ? getDisplayImageUrl(record.portraitUrl) : "",
      missing: !record,
    };
  });
  const names = new Intl.ListFormat("tr").format(speakers.map(s => s.name));
  const faces = speakers.map(s => `
    <span class="shared-face" style="--face-color:${s.main};--face-accent:${s.accent}" aria-hidden="true">
      ${escapeHtml(Array.from(s.name)[0] || "?")}
      ${s.url ? `<img class="dialog-portrait" src="${escapeHtml(s.url)}" referrerpolicy="no-referrer" alt="" loading="lazy">` : ""}
    </span>`).join("");
  const palette = speakers.map(s => s.main).join(",");
  const accents = speakers.map(s => s.accent).join(",");
  return `<blockquote class="dialog-block shared-dialogue ${speakers.some(s => s.missing) ? "is-missing" : ""}"
    style="--face-columns:${Math.min(speakers.length,3)};--dialog-main:${speakers[0].main};--dialog-secondary:${speakers.at(-1).accent};--palette:${palette};--accents:${accents}">
    <div class="shared-faces">${faces}</div>
    <div class="dialog-speaker">${escapeHtml(dialog.displayName || names)}</div>
    <div class="dialog-message">${renderInlineDialogMarkdown(dialog.message)}</div>
  </blockquote>`;
}

document.addEventListener("error", event => {
  if (event.target instanceof HTMLImageElement && event.target.matches(".shared-face img")) event.target.remove();
}, true);

function renderDialogueBox(character, displayName, message) {
  const mainColor = normalizeCharacterColor(character?.mainColor, "#705846");
  const secondaryColor = normalizeCharacterColor(character?.secondaryColor, "#c3a77a");
  const portraitUrl = character?.portraitUrl ? getDisplayImageUrl(character.portraitUrl) : "";
  return `
    <blockquote class="dialog-block ${character ? "" : "is-missing"}" style="--dialog-main: ${mainColor}; --dialog-secondary: ${secondaryColor};">
      <div class="dialog-speaker">${escapeHtml(displayName)}</div>
      <div class="dialog-content ${portraitUrl ? "has-portrait" : ""}">
        ${portraitUrl ? `<img class="dialog-portrait" referrerpolicy="no-referrer" src="${escapeHtml(portraitUrl)}" alt="${escapeHtml(displayName)}" loading="lazy" />` : ""}
        <div class="dialog-message">${renderInlineDialogMarkdown(message)}</div>
      </div>
    </blockquote>
  `;
}

function renderMarkdown(markdown, options = {}) {
  const source = String(markdown ?? "");
  const soundtrackLabels = options.soundtrackLabels ?? new Map();
  const videos = options.videos ?? new Map();
  const characters = options.characters ?? new Map();
  const showMusicCues = Boolean(options.showMusicCues);
  const dialogs = [];
  const dialogProtectedSource = source.replace(
    /^[ \t]*```[\s\S]*?(?:```|(?![\s\S]))|^\s*\[(?:dialog:[ \t]*([^:\]\r\n]+?)(?:[ \t]*:[ \t]*([^\]\r\n]+?))?|npc:[ \t]*([^\[\]\r\n]+?))\][ \t]*(.*?)\s*$/gim,
    (whole, characterName, displayName, npc, message) => {
      if (!characterName && !npc?.trim()) return whole;
      const token = `ULUNAVIR_DIALOG_BLOCK_${dialogs.length}`;
      dialogs.push({ characterName: characterName?.trim(), displayName: (npc || displayName)?.trim() ?? "", npc: Boolean(npc), message });
      return `\n\n${token}\n\n`;
    },
  );
  const extraBreakToken = "ULUNAVIR_SAFE_EXTRA_BREAK";
  const normalized = dialogProtectedSource.replace(/\n{3,}/g, (match) => `\n\n${`${extraBreakToken}\n`.repeat(match.length - 2)}\n`);
  let escaped = escapeHtml(normalized);
  escaped = escaped.replaceAll(extraBreakToken, "<br />");
  const fenced = escaped.replace(/```([\s\S]*?)```/g, (_, code) => `<pre><code>${code.trim()}</code></pre>`);
  const imageified = fenced.replace(
    /!\[([^\]]*)\]\(([^)]+)\)/g,
    (_, alt, src) => renderMarkdownImage(alt, src),
  );
  const linked = imageified.replace(/\[([^\]]+)\]\(([^)]+)\)/g, renderMarkdownLink);
  const bolded = linked.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  const italicized = bolded.replace(/\*(.+?)\*/g, "<em>$1</em>");
  const cueIndexes = { soundtrack: 0, ambience: 0 };
  const musicMarked = italicized
    .replace(/\[(music|music-end):\s*([^\]]+)\]/gi, (_, markerType, value) => {
      if (markerType.toLowerCase() === "music-end") {
        const trackType = String(value).trim().toLowerCase();
        const cueIndex = Object.hasOwn(cueIndexes, trackType) ? cueIndexes[trackType]++ : -1;
        return renderMusicEndCue(trackType, showMusicCues, cueIndex);
      }

      const trackId = String(value).trim();
      const metadata = soundtrackLabels.get(trackId);
      const trackType = normalizeAudioTrackType(metadata?.trackType);
      const cueIndex = metadata && Object.hasOwn(cueIndexes, trackType) ? cueIndexes[trackType]++ : -1;
      return renderMusicCue(trackId, soundtrackLabels, showMusicCues, cueIndex);
    })
    .replace(/\[video:\s*([^\]]+)\]/gi, (_, videoId) => renderVideoEmbed(videoId, videos))
    .replace(/ULUNAVIR_DIALOG_BLOCK_(\d+)/g, (_, index) => renderDialogBlock(dialogs[Number(index)], characters));
  const headings = musicMarked.replace(/^(#{1,3}) (.*)$/gm, (_, marks, title) => {
    const level = marks.length + (options.chapterReader ? 1 : 0);
    return `<h${level}>${title}</h${level}>`;
  });

  const listNormalized = headings.replace(/(?:^|\n)- (.*(?:\n- .*)*)/g, (match) => {
    const items = match
      .trim()
      .split("\n")
      .map((line) => line.replace(/^- /, "").trim())
      .map((item) => `<li>${item}</li>`)
    .join("");
    return `\n<ul>${items}</ul>`;
  });

  return listNormalized
    .split(/\n{2,}/)
    .map((block) => {
      if (options.chapterReader && /^-{3,}$/.test(block.trim())) {
        return '<hr class="folio-scene-break" />';
      }
      if (/^<(h\d|ul|ol|pre|p|blockquote|table|hr|br|figure|div)\b/.test(block.trim())) {
        return block;
      }

      return `<p>${block.replace(/\n/g, "<br />")}</p>`;
    })
    .join("");
}

function renderHtmlDocument(html) {
  return String(html ?? "")
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(
      /\bsrc=(["'])(https?:\/\/t\d+\.pixhost\.(?:to|cc)\/thumbs\/[^"']+)\1/gi,
      (_, quote, src) => `src=${quote}${escapeHtml(getDisplayImageUrl(src))}${quote}`,
    )
    .replace(/<img\b[^>]*>/gi, (imageHtml) => renderChapterImageFrame(imageHtml))
    .replace(/\n{3,}/g, (match) => `\n\n${"<br />\n".repeat(match.length - 2)}\n`);
}

function getChapterRenderMode(chapter) {
  return chapter?.renderMode === "html" ? "html" : "markdown";
}

function getChapterHtmlBackground(chapter) {
  return chapter?.htmlBackground || "";
}

function isLightColor(hex) {
  const normalized = String(hex ?? "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(normalized)) {
    return false;
  }

  const red = parseInt(normalized.slice(0, 2), 16);
  const green = parseInt(normalized.slice(2, 4), 16);
  const blue = parseInt(normalized.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 > 170;
}

function renderChapterBody(chapter, fallback, options = {}) {
  const mode = getChapterRenderMode(chapter);
  const body = chapter?.body || fallback;

  if (mode === "html") {
    const background = getChapterHtmlBackground(chapter);
    const lightSurface = isLightColor(background);
    const styles = [];
    if (background) {
      styles.push(`background-color: ${background}`);
      if (lightSurface) {
        styles.push("color: #1d1712");
      }
    }
    return `<div class="html-document-surface ${lightSurface ? "is-light" : ""}" ${styles.length ? `style="${escapeHtml(styles.join("; "))}"` : ""}>${renderHtmlDocument(body)}</div>`;
  }

  return renderMarkdown(body, {
    soundtrackLabels: buildSoundtrackLabelMap(chapter?.soundtracks ?? []),
    videos: buildVideoMap(chapter?.videos ?? []),
    characters: buildDialogCharacterMap(chapter?.characters ?? []),
    showMusicCues: Boolean(options.showMusicCues),
    chapterReader: options.chapterReader,
  });
}

function getChapterTextStats(body = "", mode = "markdown") {
  let text = String(body ?? "");
  if (mode === "html") {
    const documentTemplate = document.createElement("template");
    documentTemplate.innerHTML = text;
    text = documentTemplate.content.textContent ?? "";
  } else {
    text = text
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/!\[[^\]]*]\([^)]+\)/g, " ")
      .replace(/\[music-end:\s*[^\]]+\]/gi, " ")
      .replace(/\[music:\s*[^\]]+\]/gi, " ")
      .replace(/\[video:\s*[^\]]+\]/gi, " ")
      .replace(/^\s*\[(?:dialog|npc):[^\]\r\n]+\][ \t]*/gim, "")
      .replace(/\[([^\]]+)]\([^)]+\)/g, "$1")
      .replace(/[#>*_`~\-]/g, " ");
  }

  const normalized = text.replace(/\s+/g, " ").trim();
  return {
    words: normalized ? normalized.split(" ").length : 0,
    characters: text.replace(/\s+$/g, "").length,
  };
}

function renderChapterStats(chapter) {
  const stats = getChapterTextStats(chapter?.body ?? "", getChapterRenderMode(chapter));
  return `<div id="chapter-text-stats" class="chapter-text-stats">Words: ${stats.words} · Characters: ${stats.characters}</div>`;
}

function getWordImagePlaceholders(body = "") {
  const ids = new Set();
  const source = String(body ?? "");
  [...source.matchAll(/data-word-image-placeholder=["'](\d+)["']/gi)].forEach((match) => ids.add(Number(match[1])));
  [...source.matchAll(/\[IMAGE\s+(\d+)\s+HERE\]/gi)].forEach((match) => ids.add(Number(match[1])));
  return [...ids].filter((id) => Number.isFinite(id)).sort((a, b) => a - b);
}

function renderWordImagePanel(chapter) {
  const placeholders = getWordImagePlaceholders(chapter.body);
  if (getChapterRenderMode(chapter) !== "html" || !placeholders.length) {
    return "";
  }

  return `
    <section class="panel stack word-image-panel">
      <div class="section-header">
        <div>
          <h3>Word Images</h3>
          <p class="muted">Paste Imgur, Pixhost, or direct image URLs to replace the Word image placeholders in their original positions.</p>
        </div>
        <span class="pill">${placeholders.length} placeholder(s)</span>
      </div>
      <div class="word-image-list">
        ${placeholders.map((id) => `
          <div class="inline-form word-image-row">
            <label>IMAGE ${id}</label>
            <input data-word-image-url="${id}" placeholder="https://i.imgur.com/example.png or https://pixhost.to/show/..." />
            <button class="ghost-button" type="button" data-action="replace-word-image" data-chapter-id="${chapter.id}" data-image-index="${id}">Apply</button>
          </div>
        `).join("")}
      </div>
    </section>
  `;
}

function convertImportedImageMarkers(html) {
  return String(html ?? "").replace(/<img\b([^>]*?)>/gi, (raw, attrs) => {
    const match = attrs.match(/\bsrc=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const src = match?.[1] ?? match?.[2] ?? match?.[3] ?? "";
    const imageMatch = src.match(/^#word-import-image-(\d+)$/);

    if (!imageMatch) {
      return raw;
    }

    const index = imageMatch[1];
    return `<p><strong>[IMAGE ${index} HERE]</strong><br><span style="color: #c8b595;">Upload this Word image to Imgur or Pixhost, then replace this line with:</span><br><code>![word-image-${index}](PASTE_IMAGE_URL_HERE)</code></p>`;
  });
}

function cleanupImportedWordHtml(html) {
  return String(html ?? "")
    // Word line numbering sometimes arrives as real text nodes: 123Text, 45Text, etc.
    .replace(/([.!?:;])\s*\d{1,4}(?=[A-ZÇĞİÖŞÜ])/g, "$1 ")
    .replace(/(<(?:p|h[1-6]|li|blockquote)\b[^>]*>)\s*[o0]\s*(?=[A-ZÇĞİÖŞÜ])/gi, "$1")
    .replace(/(<(?:p|h[1-6]|li|blockquote)\b[^>]*>)\s*\d{1,4}\s*(?=[A-ZÇĞİÖŞÜ])/gi, "$1")
    .replace(/<p>\s*(?:\d{1,4}|[o0])\s*<\/p>/gi, "")
    .replace(/(?:^|\n)\s*(?:\d{1,4}|[o0])\s*(?=\n|$)/gi, "\n")
    .replace(/>\s+</g, "><")
    .replace(/<\/(h[1-6]|p|blockquote|ul|ol|li|table|tr)>\s*/gi, "</$1>\n\n")
    .replace(/\s*<(h[1-6]|p|blockquote|ul|ol|table)\b/gi, "\n<$1")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function xmlChildren(node, localName) {
  return [...(node?.childNodes ?? [])].filter((child) => child.nodeType === 1 && child.localName === localName);
}

function xmlFirst(node, localName) {
  return xmlChildren(node, localName)[0] ?? null;
}

function xmlAttr(node, name) {
  return node?.getAttribute(`w:${name}`) ?? node?.getAttribute(name) ?? "";
}

function wordColor(value) {
  const color = String(value ?? "").trim();
  if (!color || color.toLowerCase() === "auto") {
    return "";
  }

  return color.startsWith("#") ? color : `#${color}`;
}

function wordHighlight(value) {
  const colors = {
    black: "#000000",
    blue: "#2f65d9",
    cyan: "#00cfe8",
    green: "#37b24d",
    magenta: "#d63384",
    red: "#d9480f",
    yellow: "#ffe066",
    white: "#ffffff",
  };

  return colors[String(value ?? "").toLowerCase()] ?? "";
}

function getWordRunStyles(run) {
  const runProperties = xmlFirst(run, "rPr");
  if (!runProperties) {
    return [];
  }

  const styles = [];
  const color = wordColor(xmlAttr(xmlFirst(runProperties, "color"), "val"));
  const highlight = wordHighlight(xmlAttr(xmlFirst(runProperties, "highlight"), "val"));
  const size = Number(xmlAttr(xmlFirst(runProperties, "sz"), "val"));
  const fonts = xmlFirst(runProperties, "rFonts");
  const fontFamily = xmlAttr(fonts, "ascii") || xmlAttr(fonts, "hAnsi");
  const underline = xmlFirst(runProperties, "u");
  const verticalAlign = xmlAttr(xmlFirst(runProperties, "vertAlign"), "val");

  if (xmlFirst(runProperties, "b")) {
    styles.push("font-weight: 700");
  }
  if (xmlFirst(runProperties, "i")) {
    styles.push("font-style: italic");
  }
  if (underline && xmlAttr(underline, "val") !== "none") {
    styles.push("text-decoration: underline");
  }
  if (xmlFirst(runProperties, "strike")) {
    styles.push("text-decoration: line-through");
  }
  if (color) {
    styles.push(`color: ${color}`);
  }
  if (highlight) {
    styles.push(`background-color: ${highlight}`);
  }
  if (Number.isFinite(size) && size > 0) {
    styles.push(`font-size: ${size / 2}pt`);
  }
  if (fontFamily) {
    styles.push(`font-family: ${fontFamily.replace(/[<>"']/g, "")}`);
  }
  if (verticalAlign === "superscript") {
    styles.push("vertical-align: super", "font-size: 0.72em");
  }
  if (verticalAlign === "subscript") {
    styles.push("vertical-align: sub", "font-size: 0.72em");
  }

  return styles;
}

function renderWordImagePlaceholder(index) {
  return `<div class="word-image-placeholder" data-word-image-placeholder="${index}"><strong>[IMAGE ${index} HERE]</strong><br />Upload this Word image to Imgur or Pixhost, then replace this block with the Word Images panel.</div>`;
}

function renderWordRun(run, context) {
  const chunks = [];

  for (const child of [...run.childNodes]) {
    if (child.nodeType !== 1) {
      continue;
    }

    if (child.localName === "t" || child.localName === "instrText") {
      chunks.push(escapeHtml(child.textContent ?? ""));
    } else if (child.localName === "tab") {
      chunks.push("&nbsp;&nbsp;&nbsp;&nbsp;");
    } else if (child.localName === "br" || child.localName === "cr") {
      chunks.push("<br />");
    } else if (child.localName === "drawing" || child.localName === "pict") {
      context.imageIndex += 1;
      chunks.push(renderWordImagePlaceholder(context.imageIndex));
    }
  }

  const content = chunks.join("");
  if (!content) {
    return "";
  }

  const styles = getWordRunStyles(run);
  return styles.length ? `<span style="${escapeHtml(styles.join("; "))}">${content}</span>` : content;
}

function renderWordParagraph(paragraph, context) {
  const paragraphProperties = xmlFirst(paragraph, "pPr");
  const paragraphStyle = xmlAttr(xmlFirst(paragraphProperties, "pStyle"), "val").toLowerCase();
  const alignment = xmlAttr(xmlFirst(paragraphProperties, "jc"), "val");
  const styles = [];
  let tag = "p";

  const headingMatch = paragraphStyle.match(/heading([1-6])/);
  if (headingMatch) {
    tag = `h${headingMatch[1]}`;
  } else if (paragraphStyle === "title") {
    tag = "h1";
  } else if (paragraphStyle === "subtitle") {
    tag = "h2";
  }

  if (alignment) {
    const normalized = alignment === "both" ? "justify" : alignment;
    styles.push(`text-align: ${normalized}`);
  }

  const content = [...paragraph.childNodes].map((child) => {
    if (child.nodeType !== 1) {
      return "";
    }

    if (child.localName === "r") {
      return renderWordRun(child, context);
    }

    if (child.localName === "hyperlink") {
      return xmlChildren(child, "r").map((run) => renderWordRun(run, context)).join("");
    }

    return "";
  }).join("").trim();

  if (!content) {
    return "";
  }

  return `<${tag}${styles.length ? ` style="${escapeHtml(styles.join("; "))}"` : ""}>${content}</${tag}>`;
}

function renderWordTable(table, context) {
  const rows = xmlChildren(table, "tr").map((row) => {
    const cells = xmlChildren(row, "tc").map((cell) => {
      const content = xmlChildren(cell, "p").map((paragraph) => renderWordParagraph(paragraph, context)).filter(Boolean).join("");
      return `<td>${content}</td>`;
    }).join("");
    return `<tr>${cells}</tr>`;
  }).join("");

  return rows ? `<table><tbody>${rows}</tbody></table>` : "";
}

async function convertDocxToRichHtml(arrayBuffer) {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(arrayBuffer);
  const documentFile = zip.file("word/document.xml");
  if (!documentFile) {
    throw new Error("This .docx file does not contain a readable Word document.");
  }

  const xml = await documentFile.async("text");
  const documentXml = new DOMParser().parseFromString(xml, "application/xml");
  const body = documentXml.getElementsByTagNameNS("*", "body")[0];
  const context = { imageIndex: 0 };
  const html = [...(body?.childNodes ?? [])].map((child) => {
    if (child.nodeType !== 1) {
      return "";
    }

    if (child.localName === "p") {
      return renderWordParagraph(child, context);
    }

    if (child.localName === "tbl") {
      return renderWordTable(child, context);
    }

    return "";
  }).filter(Boolean).join("\n\n");

  return { html, imageCount: context.imageIndex };
}

function insertTextIntoTextarea(textarea, text) {
  const start = textarea.selectionStart ?? textarea.value.length;
  const end = textarea.selectionEnd ?? textarea.value.length;
  const before = textarea.value.slice(0, start);
  const after = textarea.value.slice(end);
  const prefix = before && !before.endsWith("\n") ? "\n\n" : "";
  const suffix = after && !text.endsWith("\n") ? "\n\n" : "";

  textarea.value = `${before}${prefix}${text}${suffix}${after}`;
  const cursor = before.length + prefix.length + text.length;
  textarea.focus();
  textarea.setSelectionRange(cursor, cursor);
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

function getEditorChapterDraft() {
  const mode = document.querySelector("#chapter-render-mode-input")?.value === "html" ? "html" : "markdown";
  const htmlBackground = document.querySelector("#chapter-html-background-input")?.value ?? "";
  const body = document.querySelector("#chapter-body-input")?.value ?? "";
  return {
    body,
    renderMode: mode,
    htmlBackground: mode === "html" ? htmlBackground : "",
  };
}

async function getChapterEditorPatch(chapter, overrides = {}) {
  const draft = getEditorChapterDraft();
  const coverInput = document.querySelector("#chapter-cover-input");
  const coverModeInput = document.querySelector("#chapter-cover-mode-input");
  const rawCover = coverInput instanceof HTMLInputElement ? coverInput.value.trim() : (chapter.coverImageUrl ?? "");
  const coverImageUrl = rawCover ? await normalizeExternalImageUrl(rawCover) : "";
  const coverImageMode = coverModeInput instanceof HTMLSelectElement && ["fill", "fit", "stretch"].includes(coverModeInput.value)
    ? coverModeInput.value
    : (chapter.coverImageMode ?? "fill");
  return {
    title: document.querySelector("#chapter-title-input")?.value.trim() || chapter.title || "Untitled Chapter",
    body: draft.body,
    coverImageUrl,
    coverImageMode,
    published: document.querySelector("#chapter-published-input")?.checked ?? isChapterPublished(chapter),
    hasEverBeenPublished: chapter.hasEverBeenPublished ?? isChapterPublished(chapter),
    dmNotes: document.querySelector("#chapter-dm-notes-input")?.value ?? chapter.dmNotes ?? "",
    renderMode: draft.renderMode,
    htmlBackground: draft.htmlBackground,
    audioSettings: getCurrentAudioSettings(chapter),
    // Cast changes pass characters explicitly. Text saves must not register existing skins again.
    ...overrides,
  };
}

async function saveEditorChapter(button, report) {
  if (button.disabled) return false;
  const { storyId, arcId } = state.route.params;
  const { chapterId } = button.dataset;
  const status = document.querySelector("#chapter-save-status");
  function show(message) {
    status.textContent = message;
    report?.(message);
  }
  button.disabled = true;
  button.textContent = "Saving…";
  show("Saving chapter…");
  try {
    const chapter = await state.adapter.getChapter(chapterId);
    if (!button.isConnected) return false;
    if (!chapter) throw new Error("Chapter not found.");
    const patch = await getChapterEditorPatch(chapter);
    if (!button.isConnected) return false;
    await state.adapter.updateChapter(chapterId, patch);
    const publication = button.closest(".stack")?.querySelector('[data-panel="publishing"] summary span');
    if (publication) publication.textContent = patch.published ? "Published" : "Draft";
    let message = "Chapter saved.";
    if (patch.published) {
      show("Chapter saved. Sending announcement…");
      try {
        const announcement = await sendChapterAnnouncement({ storyId, arcId, chapterId });
        if (announcement.skipped) {
          message = `Chapter saved. ${announcement.reason}`;
        } else {
          message = announcement.type === "published"
            ? "Chapter saved and its first publication was announced on Discord."
            : "Chapter saved and its update was announced on Discord.";
        }
      } catch (error) {
        message = `Chapter saved, but Discord announcement failed: ${String(error.message || error)}`;
      }
    }
    if (button.isConnected && document.querySelector("#chapter-body-input").value !== patch.body) {
      message += " Newer text edits are unsaved.";
    }
    show(message);
    return true;
  } catch (error) {
    show(`Save failed: ${String(error.message || error)}`);
    return false;
  } finally {
    button.disabled = false;
    button.textContent = "Save";
  }
}

function updateChapterPreviewFromEditor() {
  const preview = document.querySelector(".markdown-preview");
  if (!preview) {
    return;
  }

  const draft = getEditorChapterDraft();
  draft.soundtracks = Object.values(state.soundtrack.queues).flat();
  draft.characters = state.editorCharacters;
  preview.dataset.previewMode = draft.renderMode;
  preview.innerHTML = renderChapterBody(draft, draft.renderMode === "html" ? "" : "*Start writing to preview your chapter here.*", { chapterReader: true, showMusicCues: true });
  initializeChapterImages(preview);
  clearSoundtrackCueObserver();
  observeSoundtrackCues();
  const statsNode = document.querySelector("#chapter-text-stats");
  if (statsNode) {
    const stats = getChapterTextStats(draft.body, draft.renderMode);
    statsNode.textContent = `Words: ${stats.words} · Characters: ${stats.characters}`;
  }
}

async function importDocxIntoEditor(file) {
  if (!file) {
    return;
  }

  if (!file.name.toLowerCase().endsWith(".docx")) {
    throw new Error("Please choose a .docx Word file.");
  }

  const bodyInput = document.querySelector("#chapter-body-input");
  if (!(bodyInput instanceof HTMLTextAreaElement)) {
    throw new Error("Chapter editor is not available.");
  }
  const chapterId = state.route.params.chapterId;
  const titleInput = document.querySelector("#chapter-title-input");

  const result = await convertDocxToRichHtml(await file.arrayBuffer());
  const converted = cleanupImportedWordHtml(result.html);
  if (!converted) {
    throw new Error("No readable text was found in that Word file.");
  }

  await state.adapter.updateChapter(chapterId, {
    title: titleInput?.value.trim() || "Untitled Chapter",
    body: converted,
    renderMode: "html",
    htmlBackground: "",
  });

  const images = result.imageCount ? ` ${result.imageCount} image placeholder(s) added.` : "";
  state.saveStatus = `Word file imported into the editor.${images}`;
  const statusNode = document.querySelector(".notice.mono");
  if (statusNode) {
    statusNode.textContent = state.saveStatus;
  }
  await render();
}

function normalizeDateValue(value) {
  if (!value) {
    return null;
  }

  if (typeof value.toDate === "function") {
    return value.toDate();
  }

  if (typeof value.seconds === "number") {
    return new Date(value.seconds * 1000);
  }

  return new Date(value);
}

function formatDate(value) {
  const date = normalizeDateValue(value);

  if (!date || Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function sanitizeFileName(value, fallback = "Untitled") {
  return String(value ?? fallback)
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, "-")
    .replace(/\s+/g, " ")
    .slice(0, 90) || fallback;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function byQuery(items, query, accessor) {
  if (!query) {
    return items;
  }

  const lower = query.toLowerCase();
  return items.filter((item) => accessor(item).toLowerCase().includes(lower));
}

function uniqueTags(stories) {
  return [...new Set(stories.flatMap((story) => story.tags))].sort((a, b) => a.localeCompare(b));
}

function renderQuickTools(content = "") {
  return content ? `
    <aside class="quick-tools" aria-label="Chapter audio">
      <div class="quick-tools-frame">
        <div class="quick-tools-label">Audio</div>
        <div class="quick-tools-body">${content}</div>
      </div>
    </aside>
  ` : "";
}

function layout(content, activeTab, quickToolsContent = "", keepCinematicFullscreen = false) {
  document.querySelector("dialog.cinematic-editor")?.close();
  pictureGallery?.dispose();
  pictureGallery = undefined;
  closeReaderViews(keepCinematicFullscreen);
  editorAssetObserver?.disconnect();
  disconnectReaderProgress?.();
  disconnectReaderProgress = undefined;
  const chapterEditor = content.includes('class="editor-shell"');
  const editorPanels = chapterEditor && appRoot.querySelector(".editor-shell")?.dataset.chapterId === state.route.params.chapterId
    ? new Set([...appRoot.querySelectorAll(".editor-disclosure[open]")].map((panel) => panel.dataset.panel))
    : new Set();
  const user = getUser();
  const readerSettings = getReaderSettings(user);
  const readerStyle = `--reader-font-size:${readerSettings.fontSize}px;--reader-line-height:${readerSettings.lineHeight};--reader-width:${readerSettings.width}px;`;
  const authNotice = state.authError
    ? `
        <div class="notice">
          <strong>Sign-in error</strong>
          <div class="muted">${escapeHtml(state.authError)}</div>
          ${state.authErrorCode === "auth/invalid-credential" || state.authErrorCode === "auth/internal-error"
            ? '<div class="card-actions"><button class="ghost-button" data-action="sign-in-redirect">Try redirect sign-in</button></div>'
            : ""}
        </div>
      `
    : "";
  const loadNotice = state.loadError
    ? `<div class="notice"><strong>Load error</strong><div class="muted">${escapeHtml(state.loadError)}</div></div>`
    : "";
  const statusNotice = state.saveStatus
    ? `<div class="notice"><strong>Status</strong><div class="muted">${escapeHtml(state.saveStatus)}</div></div>`
    : "";

  appRoot.innerHTML = `
    <div class="app-shell edition-shell page-${state.route.name === "missing" ? "unknown" : state.route.name} ${quickToolsContent ? "has-quick-tools" : ""}" style="${readerStyle}">
      <a class="edition-skip" href="#edition-main" data-edition-jump="edition-main">Skip to content</a>
      <header class="sidebar edition-header">
        <div class="edition-nav">
          <a class="brand" href="#/" aria-label="Ulunavir Tales, home">
            <span class="brand-mark" aria-hidden="true">✧</span>
            <span class="brand-text">Ulunavir <span>Tales</span></span>
          </a>
          <nav class="nav-list" aria-label="Main navigation">
            ${navLink("/", "Main Menu", activeTab === "home")}
            ${navLink("/browser", "Library", activeTab === "browser")}
            ${navLink("/creator", "Creator", activeTab === "creator")}
          </nav>
        </div>
        <div class="sidebar-account stack">
          <button class="notice account-card" data-action="open-settings" ${user ? 'aria-label="Account and reader settings"' : "disabled"}>
            <strong>${escapeHtml(getDisplayName(user))}</strong>
            <div class="muted">${escapeHtml(user?.email ?? (state.authClient?.mode === "firebase" ? "Sign in to create and manage stories" : "Local demo mode"))}</div>
            <span class="compact-account-label" aria-hidden="true">Settings</span>
          </button>
          <button class="login-button" data-action="toggle-login">
            ${state.currentUser ? "Log out" : "Log in"}
          </button>
        </div>
      </header>
      <main id="edition-main" tabindex="-1" class="content ${chapterEditor ? "is-chapter-editor" : ""}">${content}</main>
      ${renderQuickTools(quickToolsContent)}
    </div>
  `;

  appRoot.querySelector(".edition-shell").addEventListener("click", (event) => {
    const link = event.target.closest("[data-edition-jump]");
    if (!link) return;
    const target = document.getElementById(link.dataset.editionJump);
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  });
  if (authNotice || loadNotice || statusNotice) {
    const contentRoot = appRoot.querySelector(".content");
    contentRoot.insertAdjacentHTML("afterbegin", `${statusNotice}${loadNotice}${authNotice}`);
  }

  initializeChapterImages(appRoot);
  initializeEditorAnimatedAssetPreviews();
  for (const image of appRoot.querySelectorAll(".archive-cover")) {
    const showFallback = () => {
      image.closest(".archive-hero").classList.remove("has-archive-cover");
      image.remove();
    };
    if (image.complete && !image.naturalWidth) {
      showFallback();
    } else {
      image.addEventListener("error", showFallback, { once: true });
    }
  }
  for (const panel of appRoot.querySelectorAll(".editor-disclosure")) {
    panel.open = editorPanels.has(panel.dataset.panel);
  }
}

const TRANSPARENT_ASSET_PIXEL = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";

async function prepareAnimatedAssetStill(container) {
  const source = container.dataset.animatedSrc;
  const canvas = container.querySelector("canvas");
  if (!source || !(canvas instanceof HTMLCanvasElement) || typeof createImageBitmap !== "function") {
    container.classList.add("has-no-still");
    return;
  }

  try {
    const response = await fetch(source, { mode: "cors", cache: "force-cache" });
    if (!response.ok) {
      throw new Error(`Image preview returned ${response.status}.`);
    }
    const bitmap = await createImageBitmap(await response.blob());
    const size = 320;
    const scale = Math.max(size / bitmap.width, size / bitmap.height);
    const width = bitmap.width * scale;
    const height = bitmap.height * scale;
    const context = canvas.getContext("2d");
    canvas.width = size;
    canvas.height = size;
    context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height);
    bitmap.close?.();
    container.classList.add("has-still");
  } catch (error) {
    container.classList.add("has-no-still");
  }
}

function initializeEditorAnimatedAssetPreviews(root = document) {
  const previews = root.querySelectorAll("[data-animated-asset-preview]");
  if (!previews.length) return;
  const prepareStill = (container) => {
    if (container.dataset.stillRequested) return;
    container.dataset.stillRequested = "true";
    void prepareAnimatedAssetStill(container);
  };
  const visibility = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      visibility.unobserve(target);
      prepareStill(target);
    }
  });
  editorAssetObserver = visibility;
  previews.forEach((container) => {
    if (container.dataset.previewInitialized === "true") {
      return;
    }
    container.dataset.previewInitialized = "true";
    const image = container.querySelector(".asset-animated-live");
    const source = container.dataset.animatedSrc;
    if (!(image instanceof HTMLImageElement) || !source) {
      return;
    }

    visibility.observe(container);
    container.addEventListener("pointerenter", () => {
      visibility.unobserve(container);
      prepareStill(container);
      container.classList.remove("is-live-ready");
      image.onload = () => container.classList.add("is-live-ready");
      image.src = source;
      container.classList.add("is-playing");
    });
    container.addEventListener("pointerleave", () => {
      container.classList.remove("is-playing", "is-live-ready");
      image.onload = null;
      image.src = TRANSPARENT_ASSET_PIXEL;
    });
  });
}

async function renderSettings() {
  const user = getUser();
  if (!user) {
    return renderMissing("Sign in to manage account settings.");
  }
  const readerSettings = getReaderSettings(user);

  layout(
    `
      <div class="stack edition-settings">
        <div class="page-title edition-editorial-title">
          <div>
            <span class="edition-kicker">Your edition</span><h1>Settings</h1>
            <p class="muted">Manage how your author profile appears inside Ulunavir Tales.</p>
          </div>
        </div>
        <div class="edition-settings-layout">
        <nav class="edition-phase-index" aria-label="Settings sections"><h2>Preferences</h2><a href="#edition-profile" data-edition-jump="edition-profile">Author profile</a><a href="#edition-reader-settings" data-edition-jump="edition-reader-settings">Reading experience</a></nav>
        <div class="edition-settings-panels stack">
        <section class="panel stack" id="edition-profile" tabindex="-1">
          <h2>Author profile</h2>
          <div class="notice">
            <strong>Account name</strong>
            <div class="muted">${escapeHtml(user.name ?? "Creator")}</div>
          </div>
          <div class="inline-form settings-form">
            <input id="pen-name-input" placeholder="${escapeHtml(user.name ?? "Creator")}" value="${escapeHtml(user.penName ?? "")}" />
            <button class="ghost-button" data-action="save-pen-name">Save pen name</button>
          </div>
          <div class="muted">
            Leave it empty to fall back to your account name.
          </div>
        </section>
        <section class="panel stack" id="edition-reader-settings" tabindex="-1">
          <div class="section-header">
            <div>
              <h3>Reader Settings</h3>
              <p class="muted">Tune the reading view for long chapters.</p>
            </div>
          </div>
          <div class="inline-form settings-form">
            <label>
              <span class="muted">Font size</span>
              <input id="reader-font-size-input" type="number" min="14" max="24" value="${readerSettings.fontSize}" />
            </label>
            <label>
              <span class="muted">Line height</span>
              <input id="reader-line-height-input" type="number" min="1.4" max="2.4" step="0.05" value="${readerSettings.lineHeight}" />
            </label>
            <label>
              <span class="muted">Page width</span>
              <input id="reader-width-input" type="number" min="620" max="1200" step="20" value="${readerSettings.width}" />
            </label>
            <button class="ghost-button" data-action="save-reader-settings">Save reader settings</button>
          </div>
          <article
            id="reader-settings-preview"
            class="reader-settings-preview markdown-preview"
            style="--reader-font-size:${readerSettings.fontSize}px;--reader-line-height:${readerSettings.lineHeight};--reader-width:${readerSettings.width}px;"
          >
            <h3>The Candlelit Archive</h3>
            <p>
              Rain tapped against the stained glass while the old librarian unfolded a map
              that smelled of dust, sea salt, and dragon smoke.
            </p>
            <p>
              This sample updates live so you can feel the font size, line height, and page
              width before saving your reader settings.
            </p>
          </article>
        </section>
        </div></div>
      </div>
    `,
    "home",
  );
}

function navLink(path, label, active) {
  return `<a class="nav-link ${active ? "is-active" : ""}" href="#${path}" ${active ? 'aria-current="page"' : ""}><span>${label}</span></a>`;
}

function heroCard(stories) {
  const lead = stories[0];
  const art = lead ? renderCoverMedia(lead) : '<div class="edition-cover-blank" aria-hidden="true">✧</div>';
  return `
    <section class="edition-front" aria-labelledby="edition-title">
      <div class="edition-front-copy">
        <p class="edition-kicker">The reading room</p>
        <h1 id="edition-title">Ulunavir <em>Tales</em></h1>
        <p>Choose a world to get lost in, or make one of your own.</p>
        <div class="card-actions">
          <a class="primary-button" href="#/browser">Explore the library</a>
          <a class="ghost-button" href="#/creator">Creator workspace</a>
        </div>
      </div>
      ${lead ? `<a class="edition-front-art" href="#/stories/${lead.id}?view=browser">
        ${art}<div><span class="edition-kicker">From the library</span><strong>${escapeHtml(lead.title || "Untitled story")}</strong></div>
      </a>` : `<div class="edition-front-art edition-front-empty">${art}</div>`}
    </section>
    ${stories.length > 1 ? `<section class="edition-front-shelf stack">
      <div class="section-header"><div><span class="edition-kicker">The collection</span><h2>More worlds to explore</h2></div><a class="ghost-button" href="#/browser">View library</a></div>
      <div class="catalog-grid">${stories.slice(1,5).map(story => renderBrowserStoryCard(story,true)).join("")}</div>
    </section>` : ""}
  `;
}

function renderIncomingTransferPanel(transfers) {
  if (!transfers.length) {
    return "";
  }

  return `
    <section class="panel stack">
      <div class="section-header">
        <div>
          <h3>Ownership Requests</h3>
          <p class="muted">Stories shared with you stay with the current owner until you accept.</p>
        </div>
        <span class="pill">${transfers.length} pending</span>
      </div>
      <div class="story-list">
        ${transfers.map((story) => `
          <article class="list-card">
            <div class="stack">
              <div>
                <h3>${escapeHtml(story.title)}</h3>
                <p class="muted">Requested by ${escapeHtml(story.pendingTransfer?.requestedByName ?? story.creatorName)} on ${escapeHtml(formatDate(story.pendingTransfer?.requestedAt ?? story.updatedAt))}</p>
              </div>
              <div class="card-actions">
                <button class="primary-button" data-action="accept-story-transfer" data-story-id="${story.id}">Accept</button>
                <button class="ghost-button" data-action="decline-story-transfer" data-story-id="${story.id}">Decline</button>
                <a class="ghost-button" href="#/stories/${story.id}?view=browser">Preview</a>
              </div>
            </div>
          </article>
        `).join("")}
      </div>
    </section>
  `;
}

async function renderHome() {
  const user = getUser();
  let transfers = [];
  const listPromise = state.adapter.listBrowserStories(user?.id).catch((error) => {
    console.error("Home library failed to load:", error);
    return [];
  });
  if (user?.email) {
    try {
      transfers = await state.adapter.listIncomingStoryTransfers?.(user.email) ?? [];
    } catch (error) {
      console.error("Incoming transfer list failed:", error);
      state.loadError = "Ownership requests could not be loaded right now.";
    }
  }
  layout(
    `
      <div class="stack">
        ${heroCard((await listPromise).filter((story) => story.visibility === "public").slice(0,5))}
        ${renderIncomingTransferPanel(transfers)}
      </div>
    `,
    "home",
  );
}

async function renderCreator() {
  const user = getUser();
  let stories = [];
  let editorStories = [];
  let transfers = [];
  let userEmail = "";

  try {
    stories = await state.adapter.listCreatorStories(user?.id);
  } catch (error) {
    console.error("Creator story list failed:", error);
    state.loadError = "Your stories could not be loaded right now.";
  }

  if (user) {
    try {
      userEmail = await resolveCurrentUserEmail();
    } catch (error) {
      console.error("User email resolve failed:", error);
    }
  }

  if (userEmail) {
    try {
      editorStories = isAdmin()
        ? await state.adapter.listAllStories()
        : await state.adapter.listEditorStories?.(userEmail) ?? [];
    } catch (error) {
      console.error("Editor story list failed:", error);
      state.loadError = "Editor permissions could not be loaded right now.";
    }

    try {
      transfers = await state.adapter.listIncomingStoryTransfers?.(userEmail) ?? [];
    } catch (error) {
      console.error("Incoming transfer list failed:", error);
      state.loadError = "Ownership requests could not be loaded right now.";
    }
  }
  const query = getRouteQuery();
  const search = query.get("q") ?? "";
  const tag = query.get("tag") ?? "";
  const filtered = byQuery(stories, search, (story) => `${story.title} ${story.tags.join(" ")}`).filter((story) =>
    tag ? story.tags.includes(tag) : true,
  );
  const tags = uniqueTags(stories);
  const loginNotice =
    state.authClient?.mode === "firebase" && !user
      ? '<div class="notice">Sign in with Firebase to create, edit, and manage your own stories.</div>'
      : "";

  layout(
    `
      <div class="stack edition-studio">
        <div class="page-title edition-editorial-title">
          <div>
            <span class="edition-kicker">Your workspace</span>
            <h1>Creator</h1>
            <p class="muted">Manage your stories and the collections you help edit.</p>
          </div>
          <div class="card-actions">
            <button class="ghost-button" data-action="character-library">Character library</button>
            <button class="primary-button" data-action="create-story" ${user ? "" : "disabled"}>Create story</button>
          </div>
        </div>
        ${renderIncomingTransferPanel(transfers)}
        ${loginNotice}
        <div class="edition-studio-grid">
        <section class="creator-filters stack" aria-label="Filter your stories">
          <h2>Find a manuscript</h2>
          <div class="search-row">
            <input id="story-search" type="search" aria-label="Search stories by title or tag" placeholder="Search by title or tag" value="${escapeHtml(search)}" />
            <select id="story-tag-filter" aria-label="Filter stories by tag">
              <option value="">All tags</option>
              ${tags.map((entry) => `<option value="${escapeHtml(entry)}" ${tag === entry ? "selected" : ""}>${escapeHtml(entry)}</option>`).join("")}
            </select>
            <button class="ghost-button" data-action="apply-story-filters">Filter</button>
          </div>
          <div class="chip-row">
            ${tags.map((entry) => `<a class="pill" href="#/creator?tag=${encodeURIComponent(entry)}">${escapeHtml(entry)}</a>`).join("")}
          </div>
        </section>
        <div class="edition-studio-collections stack">
        <section class="creator-collection stack">
          <div class="section-header">
            <h2>Your stories</h2>
            <span class="entity-count">${filtered.length} ${filtered.length === 1 ? "story" : "stories"}</span>
          </div>
          <div class="creator-story-list">
            ${filtered.length ? filtered.map((story) => renderStoryCard(story, { authorView: true })).join("") : '<div class="empty-state">No stories match this filter yet.</div>'}
          </div>
        </section>
        <section class="creator-collection stack">
          <div class="section-header">
            <div>
              <h2>Stories you can edit</h2>
              ${isAdmin() ? '<p class="muted">All stories available through your administrator access.</p>' : ""}
            </div>
            <span class="entity-count">${editorStories.length} ${editorStories.length === 1 ? "story" : "stories"}</span>
          </div>
          <div class="creator-story-list">
            ${editorStories.length ? editorStories.map((story) => renderStoryCard(story, { editorView: true })).join("") : '<div class="empty-state">No shared stories yet.</div>'}
          </div>
        </section>
        </div></div>
      </div>
    `,
    "creator",
  );
  if (getRouteQuery().get("library") === "1" && state.route.name === "creator") {
    document.querySelector('[data-action="character-library"]:not([data-chapter-id])')?.click();
  }
}

function getCoverMode(item) {
  return ["fit", "stretch"].includes(item?.coverImageMode) ? item.coverImageMode : "fill";
}

function renderArchiveHero(covers, content, className = "") {
  const cover = covers.find((item) => item?.coverImageUrl);
  const coverUrl = cover ? getDisplayImageUrl(cover.coverImageUrl) : "";
  return `
    <header class="archive-hero ${className} ${coverUrl ? "has-archive-cover" : ""}">
      ${coverUrl ? `<img class="archive-cover cover-${getCoverMode(cover)}" src="${escapeHtml(coverUrl)}" alt="" />` : ""}
      <div class="archive-hero-content">${content}</div>
    </header>
  `;
}

function renderCoverMedia(item, options = {}) {
  const coverUrl = item?.coverImageUrl ? getDisplayImageUrl(item.coverImageUrl) : "";
  const coverMode = getCoverMode(item);
  const title = item?.title || options.fallbackTitle || "Untitled";
  return `
    <div class="chapter-cover entity-cover cover-mode-${coverMode} ${coverUrl ? "has-cover" : "no-cover"}">
      ${coverUrl
        ? `<img src="${escapeHtml(coverUrl)}" alt="Cover for ${escapeHtml(title)}" loading="lazy" />`
        : '<div class="chapter-cover-placeholder" aria-hidden="true"></div>'}
      ${options.badge ?? ""}
    </div>
  `;
}

function renderStoryCard(story, options = {}) {
  const canDelete = options.authorView || (options.editorView && isAdmin());
  const count = story.arcs.length;
  return `
    <article class="creator-story">
      <a class="library-volume" href="#/stories/${story.id}">
        ${story.coverImageUrl ? renderCoverMedia(story) : '<span class="library-volume-mark" aria-hidden="true">✧</span>'}
        <div class="library-volume-information">
          <h3>${escapeHtml(story.title || "Untitled story")}</h3>
          <div class="library-volume-tags">
            ${options.editorView ? `<span>By ${escapeHtml(story.creatorName)}</span>` : ""}
            <span>Updated ${formatDate(story.updatedAt)}</span>
          </div>
          ${story.tags.length ? `<div class="library-volume-tags">${story.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
        </div>
        <div class="library-volume-end">
          <span class="status-pill">${escapeHtml(story.visibility)}</span>
          <span class="entity-count">${count} ${count === 1 ? "arc" : "arcs"}</span>
        </div>
      </a>
      ${canDelete ? `<button class="small-button chapter-icon-button danger-icon" title="Delete story" aria-label="Delete ${escapeHtml(story.title || "story")}" data-action="delete-story" data-story-id="${story.id}">🗑</button>` : ""}
    </article>
  `;
}

async function renderBrowser() {
  const stories = await state.adapter.listBrowserStories(getUser()?.id);
  const query = getRouteQuery();
  const creators = [...new Set(stories.map((story) => story.creatorName || "Unknown author"))].sort((a, b) => a.localeCompare(b));
  const creatorFilter = creators.includes(query.get("creator")) ? query.get("creator") : "";
  layout(
    `
      <div class="stack library-page">
        <header class="library-intro">
          <div>
            <span class="edition-kicker">The public collection</span>
            <h1>Story library</h1>
            <p class="muted">Discover public stories by title, author, or tag.</p>
          </div>
        </header>
        <div class="edition-library-grid">
        <form class="library-discovery" role="search" aria-label="Search the library">
          <h2>Browse the shelves</h2>
          <label class="library-search">
            <span>Search stories</span>
            <input id="library-search" name="q" type="search" autocomplete="off" placeholder="Title, author, or tag" value="${escapeHtml(query.get("q") ?? "")}" />
          </label>
          <label>
            <span>Author</span>
            <select id="browser-creator-filter" name="creator">
              <option value="">All authors</option>
              ${creators.map((creator) => `<option value="${escapeHtml(creator)}" ${creatorFilter === creator ? "selected" : ""}>${escapeHtml(creator)}</option>`).join("")}
            </select>
          </label>
          <label>
            <span>View</span>
            <select id="browser-group-mode" name="group">
              <option value="flat">All stories</option>
              <option value="grouped" ${query.get("group") === "grouped" ? "selected" : ""}>By author</option>
            </select>
          </label>
        </form>
        <section class="library-results" aria-label="Library results">
          <p class="library-result-status" role="status" aria-atomic="true"></p>
          <div class="library-shelves"></div>
          <button type="button" class="ghost-button library-more" hidden>Show more stories</button>
        </section>
        </div>
      </div>
    `,
    "browser",
  );
  initializeLibrarySearch(stories);
}

function normalizeLibrarySearch(value) {
  return value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replaceAll("ı", "i");
}

function initializeLibrarySearch(stories) {
  const form = appRoot.querySelector(".library-discovery");
  const search = form.elements.q;
  const author = form.elements.creator;
  const grouping = form.elements.group;
  const status = appRoot.querySelector(".library-result-status");
  const shelves = appRoot.querySelector(".library-shelves");
  const more = appRoot.querySelector(".library-more");
  const pageSize = 24;
  let shown = pageSize;
  const searchable = stories.map((story) => ({
    story,
    creator: story.creatorName || "Unknown author",
    text: normalizeLibrarySearch(`${story.title} ${story.creatorName || "Unknown author"} ${story.tags.join(" ")}`),
  }));

  const update = (append = false) => {
    const words = normalizeLibrarySearch(search.value.trim()).split(/\s+/).filter(Boolean);
    let matches = searchable.filter((row) => (!author.value || row.creator === author.value) && words.every((word) => row.text.includes(word)));
    const grouped = grouping.value === "grouped";
    if (grouped) matches = matches.slice().sort((a, b) => a.creator.localeCompare(b.creator));
    const visible = matches.slice(0, shown);
    const statusText = matches.length > shown
      ? `Showing ${visible.length} of ${matches.length} stories`
      : words.length || author.value
        ? `${matches.length} ${matches.length === 1 ? "story" : "stories"} found`
        : `${matches.length} public ${matches.length === 1 ? "story" : "stories"}`;
    if (status.textContent !== statusText) status.textContent = statusText;
    const sections = new Map();
    for (const row of visible) {
      const key = grouped ? row.creator : "";
      if (!sections.has(key)) sections.set(key, []);
      sections.get(key).push(row.story);
    }
    shelves.innerHTML = [...sections].map(([name, entries]) => `
      <section class="catalog-shelf" ${name ? "" : 'aria-label="Public stories"'}>
        ${name ? `<h2>${escapeHtml(name)}</h2>` : ""}
        <div class="catalog-grid">${entries.map((story) => renderBrowserStoryCard(story, !grouped)).join("")}</div>
      </section>
    `).join("");
    if (!matches.length) {
      shelves.innerHTML = `<div class="library-empty">
        <h2>${stories.length ? "No matching stories" : "No public stories yet"}</h2>
        ${stories.length ? '<button type="button" class="ghost-button" data-library-reset>Clear filters</button>' : ""}
      </div>`;
    }
    more.hidden = matches.length <= shown;
    if (append) shelves.querySelectorAll(".catalog-story")[shown - pageSize]?.focus();
  };
  const apply = () => {
    shown = pageSize;
    const params = new URLSearchParams();
    if (search.value.trim()) params.set("q", search.value.trim());
    if (author.value) params.set("creator", author.value);
    if (grouping.value === "grouped") params.set("group", "grouped");
    const filterHash = `#/browser${params.size ? `?${params}` : ""}`;
    if (window.location.hash !== filterHash) window.history.replaceState(window.history.state, "", filterHash);
    update();
  };
  form.addEventListener("submit", (event) => { event.preventDefault(); apply(); });
  search.addEventListener("input", apply);
  author.addEventListener("change", apply);
  grouping.addEventListener("change", apply);
  shelves.addEventListener("click", (event) => {
    if (!event.target.closest("[data-library-reset]")) return;
    search.value = "";
    author.value = "";
    grouping.value = "flat";
    apply();
    search.focus();
  });
  more.addEventListener("click", () => { shown += pageSize; update(true); });
  update();
}

function renderBrowserStoryCard(story, showCreator) {
  const count = story.arcs.length;
  return `
    <a class="catalog-story" href="#/stories/${story.id}?view=browser">
      ${renderCoverMedia(story)}
      <div class="catalog-story-copy">
        <h3>${escapeHtml(story.title || "Untitled story")}</h3>
        ${showCreator ? `<p class="muted">By ${escapeHtml(story.creatorName || "Unknown author")}</p>` : ""}
        ${story.tags.length ? `<ul class="catalog-tags" aria-label="Story tags">${story.tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join("")}</ul>` : ""}
        <div class="catalog-story-foot">
          <span>${count} ${count === 1 ? "arc" : "arcs"}</span>
          <span class="catalog-read">Read story</span>
        </div>
      </div>
    </a>
  `;
}

function renderEditorChips(story, editable = false) {
  const editors = story.editorEmails ?? [];
  if (!editors.length) {
    return "";
  }

  return `
    <div class="editor-chip-list" aria-label="Story editors">
      ${editors.map((email) => `
        <span class="editor-chip">
          <span>${escapeHtml(email)}</span>
          ${editable ? `
            <button
              class="small-button editor-remove-button"
              type="button"
              title="Remove editor"
              data-action="remove-story-editor"
              data-story-id="${story.id}"
              data-editor-email="${escapeHtml(email)}"
            >🗑</button>
          ` : ""}
        </span>
      `).join("")}
    </div>
  `;
}

async function renderStoryPage(storyId) {
  const story = await state.adapter.getStory(storyId);
  if (!story) {
    return renderMissing("Story not found.");
  }

  const owner = canManageStory(story);
  const editable = canEditStory(story);
  const browserView = getRouteQuery().get("view") === "browser";
  const transferPanelOpen = getRouteQuery().get("transfer") === "1";
  const pendingTransfer = story.pendingTransferStatus === "pending" ? story.pendingTransfer : null;
  if (!canReadStory(story)) {
    return renderMissing("This story is private.");
  }
  const readingView = browserView || !editable;

  layout(
    `
      <div class="stack edition-story ${readingView ? "edition-public" : "edition-manage"}">
        ${breadcrumbs([
          [readingView ? "#/browser" : "#/creator", readingView ? "Library" : "Creator"],
          ["", story.title],
        ])}
        ${readingView ? renderArchiveHero([story], `
          <div class="folio-kicker">Story</div>
          <h1>${escapeHtml(story.title)}</h1>
          <p>By ${escapeHtml(story.creatorName)}</p>
          <div class="card-actions">
            ${story.tags.map((tag) => `<span class="pill">${escapeHtml(tag)}</span>`).join("")}
            ${editable ? `<a class="ghost-button" href="#/stories/${story.id}">Edit story</a>` : ""}
          </div>
        `, "story-masthead") : `
        <div class="page-title">
          <div>
            <h1>${escapeHtml(story.title)}</h1>
            <p class="muted">Set visibility, manage arcs, and organize the reading order.</p>
          </div>
          <div class="card-actions">
            ${editable && !browserView ? '<button class="ghost-button" data-action="export-story" data-story-id="' + story.id + '">Export</button>' : ""}
            ${owner && !browserView ? '<button class="ghost-button" type="button" data-action="add-story-editor" data-story-id="' + story.id + '">Add an Editor</button>' : ""}
            ${owner && !browserView ? '<button class="ghost-button" type="button" data-action="open-story-transfer" data-story-id="' + story.id + '">Transfer Ownership</button>' : ""}
            ${editable && !browserView ? '<button class="primary-button" data-action="create-arc" data-story-id="' + story.id + '">New arc</button>' : ""}
          </div>
        </div>
        `}
        ${editable ? `
        ${readingView ? '<details class="story-settings-disclosure"><summary>Story settings</summary>' : ""}
        <section class="panel stack">
          <div class="inline-form">
            <input id="story-title-input" value="${escapeHtml(story.title)}" ${editable ? "" : "disabled"} />
            <input id="story-tags-input" value="${escapeHtml(story.tags.join(", "))}" ${editable ? "" : "disabled"} />
            <select id="story-visibility-input" ${editable ? "" : "disabled"}>
              ${["public", "unlisted", "private"].map((value) => `<option value="${value}" ${story.visibility === value ? "selected" : ""}>${value}</option>`).join("")}
            </select>
            ${editable ? '<button class="ghost-button" data-action="save-story-settings" data-story-id="' + story.id + '">Save</button>' : ""}
          </div>
          ${editable && !browserView ? `
            <div class="chapter-cover-control entity-cover-control">
              <label for="story-cover-input">Story cover image</label>
              <input id="story-cover-input" value="${escapeHtml(story.coverImageUrl ?? "")}" placeholder="Paste an Imgur, Pixhost, or direct image URL" />
              <label for="story-cover-mode-input">Cover placement</label>
              <select id="story-cover-mode-input">
                <option value="fill" ${getCoverMode(story) === "fill" ? "selected" : ""}>Fill — cover the full area, crop if needed</option>
                <option value="fit" ${getCoverMode(story) === "fit" ? "selected" : ""}>Fit — show the complete image without cropping</option>
                <option value="stretch" ${getCoverMode(story) === "stretch" ? "selected" : ""}>Stretch — resize the image to the exact card shape</option>
              </select>
            </div>
          ` : ""}
          <div class="notice">
            <strong>${escapeHtml(story.creatorName)}</strong>
            <div class="muted">Created ${formatDate(story.createdAt)}. Visibility is currently ${escapeHtml(story.visibility)}.</div>
            ${story.editorEmails?.length ? `
              <div class="muted">Editors</div>
              ${renderEditorChips(story, owner && !browserView)}
            ` : ""}
          </div>
          ${owner && pendingTransfer ? `
            <div class="notice">
              <strong>Transfer pending</strong>
              <div class="muted">Waiting for ${escapeHtml(pendingTransfer.targetEmail ?? "")} to accept. Ownership stays with you until they do.</div>
              <div class="card-actions">
                <button class="ghost-button" data-action="cancel-story-transfer" data-story-id="${story.id}">Cancel transfer</button>
              </div>
            </div>
          ` : ""}
          ${owner && !browserView && transferPanelOpen ? `
            <div class="notice stack">
              <div>
                <strong>Transfer ownership</strong>
                <div class="muted">Enter the recipient Gmail and type TRANSFER. The story stays with you until they accept.</div>
              </div>
              <div class="inline-form">
                <input id="story-transfer-email-input" placeholder="friend@gmail.com" />
                <input id="story-transfer-confirm-input" placeholder="Type TRANSFER" />
              </div>
              <div class="card-actions">
                <button class="primary-button" data-action="submit-story-transfer" data-story-id="${story.id}">Send request</button>
                <button class="ghost-button" data-action="close-story-transfer" data-story-id="${story.id}">Close</button>
              </div>
              <div class="muted">Wrong email does not remove the story from you. It only creates a pending request that you can cancel.</div>
            </div>
          ` : ""}
        </section>
        ${readingView ? "</details>" : ""}
        ` : ""}
        <section class="collection-section stack">
          <div class="section-header edition-section-heading"><div><span class="edition-kicker">Reading order</span><h2>Story arcs</h2></div><span class="entity-count">${story.arcs.length} ${story.arcs.length === 1 ? "arc" : "arcs"}</span></div>
          <div class="${readingView ? "archive-chapter-list" : "nested-list arc-card-grid"}">
            ${story.arcs.length ? story.arcs.map((arc, index) => readingView ? renderArchiveArcRow(arc, story, index, editable) : renderArcCard(arc, story, editable, index)).join("") : `<div class="empty-state">${readingView ? "No arcs are available yet." : "No arcs yet. Create the first arc to start structuring this story."}</div>`}
          </div>
        </section>
      </div>
    `,
    browserView ? "browser" : editable ? "creator" : "browser",
  );
}

function renderArchiveArcRow(arc, story, index, editable) {
  const count = arc.chapters.filter((chapter) => canReadChapter(chapter, editable)).length;
  return `
    <a class="archive-arc-entry" href="#/stories/${story.id}/arcs/${arc.id}?view=browser">
      ${renderCoverMedia(arc)}
      <div class="archive-arc-copy">
        <span class="folio-kicker">Arc ${index + 1}</span>
        <h3>${escapeHtml(arc.title || "Untitled arc")}</h3>
        <span class="muted">${count} ${count === 1 ? "chapter" : "chapters"}</span>
      </div>
      <span class="archive-arc-link">Browse chapters</span>
    </a>
  `;
}

function renderArcCard(arc, story, owner, index, browserView = false) {
  const arcUrl = `#/stories/${story.id}/arcs/${arc.id}${browserView ? "?view=browser" : ""}`;
  const chapterCount = browserView ? arc.chapters.filter(isChapterPublished).length : arc.chapters.length;
  return `
    <article class="chapter-card entity-card arc-cover-card">
      ${renderCoverMedia(arc)}
      <h3 class="chapter-card-title">${escapeHtml(arc.title || "Untitled arc")}</h3>
      <p class="muted chapter-card-date">Updated ${formatDate(arc.updatedAt)}</p>
      <div class="entity-card-meta">
        <span class="entity-count">${chapterCount} ${chapterCount === 1 ? "chapter" : "chapters"}</span>
      </div>
      ${owner && !browserView ? `
        <div class="entity-card-actions" aria-label="Arc actions">
          <button class="small-button chapter-icon-button" title="Move arc up" aria-label="Move arc up" data-action="move-arc-up" data-story-id="${story.id}" data-index="${index}" ${index === 0 ? "disabled" : ""}>↑</button>
          <button class="small-button chapter-icon-button" title="Move arc down" aria-label="Move arc down" data-action="move-arc-down" data-story-id="${story.id}" data-index="${index}" ${index === story.arcs.length - 1 ? "disabled" : ""}>↓</button>
          <button class="small-button chapter-icon-button danger-icon" title="Delete arc" aria-label="Delete arc" data-action="delete-arc" data-story-id="${story.id}" data-arc-id="${arc.id}">🗑</button>
        </div>
      ` : ""}
      <a class="ghost-button chapter-open-button" href="${arcUrl}">${browserView ? "Browse chapters" : "Open arc"}</a>
    </article>
  `;
}

function renderPhaseHeader(phase, owner, browserView = false, arcId = "") {
  return `
    <div class="phase-separator">
      <span class="phase-line"></span>
      ${
        owner && !browserView
          ? `<button class="phase-title" data-action="rename-phase" data-arc-id="${arcId}" data-phase-id="${phase.id}" data-phase-title="${escapeHtml(phase.title)}">${escapeHtml(phase.title)}</button>`
          : `<span class="phase-title">${escapeHtml(phase.title)}</span>`
      }
      <span class="phase-line"></span>
    </div>
  `;
}

function renderCharacterPanel(chapter) {
  const canRegister = isAdmin() || state.adapter.mode === "local";
  const characters = chapter.characters ?? [];
  const markdownMode = getChapterRenderMode(chapter) === "markdown";
  return `
    <section class="panel stack character-panel">
      <div class="section-header">
        <div>
          <h3>Characters</h3>
          <p class="muted">Characters use the shared library. Use NPC dialogue for a temporary speaker.</p>
        </div>
        <div class="card-actions">
          ${markdownMode ? `<button class="ghost-button" type="button" data-action="character-library" data-chapter-id="${escapeHtml(chapter.id)}">Add from library</button>
            <button class="small-button" type="button" data-action="open-npc">NPC dialogue</button>` : ""}
          <span class="pill">${characters.length} character(s)</span>
          <button class="small-button" type="button" data-action="export-characters" ${characters.length ? "" : "disabled"}>Export</button>
          <button class="small-button" type="button" data-action="open-character-import">Import</button>
        </div>
      </div>
      <div id="character-transfer-status" class="muted" role="status"></div>
      <div id="character-import-panel" hidden>
        <div class="stack">
          <label for="character-import-input">Paste exported characters</label>
          <textarea id="character-import-input" rows="6" placeholder="Paste the character export from your clipboard here."></textarea>
          <p class="muted">Matching dialogue IDs update this chapter. ${canRegister ? "New appearances are added to the public library." : "Imports must match existing library skins."}</p>
          <div class="card-actions">
            <button class="ghost-button" type="button" data-action="import-characters" data-chapter-id="${chapter.id}">Import characters</button>
            <button class="small-button" type="button" data-action="cancel-character-import">Cancel</button>
          </div>
        </div>
      </div>
      ${markdownMode ? `
        ${canRegister ? `<p class="muted">New characters and alternate looks are saved to the public library, even in drafts. Edit a skin in the library to update it everywhere.</p>
        <div class="character-form">
          <input id="character-record-id-input" type="hidden" value="" />
          <input id="character-display-name-input" placeholder="Display name, for example Julius Vane" />
          <input id="character-dialog-id-input" placeholder="Dialogue ID, for example jv" />
          <label class="character-portrait-control">
            <span>Portrait image (optional)</span>
            <input id="character-portrait-input" type="text" placeholder="Imgur, Pixhost, or direct image URL" />
            <span class="muted">Displayed as a fixed square in dialogue. Leave empty to remove it.</span>
          </label>
          <label class="character-color-control">
            <span>Main color</span>
            <input id="character-main-color-input" type="color" value="#8f5f35" />
          </label>
          <label class="character-color-control">
            <span>Secondary color</span>
            <input id="character-secondary-color-input" type="color" value="#d7b56d" />
          </label>
          <div class="character-form-actions">
            <button id="save-character-button" class="ghost-button" data-action="add-character" data-chapter-id="${chapter.id}">Add character</button>
            <button id="cancel-character-edit-button" class="small-button" data-action="cancel-character-edit" type="button" hidden>Cancel</button>
          </div>
        </div>` : ""}
        <div class="notice character-syntax"><span class="mono">Use [dialog: jv] Hello or [dialog: jv: ???] Hello. For shared dialogue, use [dialog: rem,ram] Hello. For a temporary speaker, use [npc: Guard] Halt!</span></div>
      ` : '<div class="notice">Character dialogue blocks are available in Markdown Mode only.</div>'}
      <div class="character-list">
        ${characters.length ? characters.map((character) => {
          const person = chapter.resolvedLibrary?.characters.find(p => p.id === character.libraryCharacterId);
          const skin = person?.skins.find(s => s.id === character.librarySkinId);
          const mainColor = normalizeCharacterColor(character.mainColor, "#8f5f35");
          const secondaryColor = normalizeCharacterColor(character.secondaryColor, "#d7b56d");
          const dialogId = character.dialogId ?? character.name;
          const displayName = character.displayName ?? character.name ?? dialogId;
          const marker = `[dialog: ${dialogId}] `;
          return `
            <article class="character-item" style="--character-main: ${mainColor}; --character-secondary: ${secondaryColor};">
              <div class="character-item-header">
                <div class="character-swatches" aria-label="Character colors">
                  <span class="character-swatch" style="background: ${mainColor}"></span>
                  <span class="character-swatch" style="background: ${secondaryColor}"></span>
                </div>
                <div>
                  <strong>${escapeHtml(displayName)}</strong>
                  ${character.librarySkinId ? `<div class="cast-linked">${skin ? escapeHtml(person.name + " · " + skin.name) : "Linked · saved copy"}</div>` : ""}
                  <div class="muted mono">ID: ${escapeHtml(dialogId)}</div>
                </div>
              </div>
              ${character.portraitUrl ? `<img class="character-portrait-preview" referrerpolicy="no-referrer" src="${escapeHtml(getDisplayImageUrl(character.portraitUrl))}" alt="Portrait of ${escapeHtml(displayName)}" loading="lazy" />` : ""}
              <div class="muted mono">${escapeHtml(marker)}Hello</div>
              ${markdownMode ? `
                <div class="card-actions">
                  <button class="small-button" data-action="insert-dialog-marker" data-character-id="${escapeHtml(dialogId)}">Insert dialog</button>
                  <button class="small-button" data-action="copy-dialog-marker" data-character-id="${escapeHtml(dialogId)}">Copy</button>
                  <button class="small-button" type="button" data-action="character-library" data-character-record-id="${escapeHtml(character.id)}" data-chapter-id="${escapeHtml(chapter.id)}">${character.librarySkinId ? "Switch skin" : "Link to library"}</button>
                  ${canRegister ? `<button class="small-button" data-action="edit-character" data-character-record-id="${character.id}" data-character-dialog-id="${escapeHtml(dialogId)}" data-character-display-name="${escapeHtml(displayName)}" data-character-portrait-url="${escapeHtml(character.portraitUrl ?? "")}" data-character-main-color="${mainColor}" data-character-secondary-color="${secondaryColor}">Edit appearance</button>` : ""}
                  <button class="small-button danger-icon" title="Delete character" aria-label="Delete character" data-action="delete-character" data-chapter-id="${chapter.id}" data-character-id="${character.id}">🗑</button>
                </div>
              ` : ""}
            </article>
          `;
        }).join("") : '<div class="empty-state">No characters in this chapter yet.</div>'}
      </div>
    </section>
  `;
}

function renderSoundtrackPanel(chapter) {
  const soundtracks = chapter.soundtracks ?? [];
  const markdownMode = getChapterRenderMode(chapter) === "markdown";
  return `
    <section class="panel stack soundtrack-panel">
      <div class="section-header">
        <div>
          <h3>Soundtracks</h3>
          <p class="muted">Add YouTube links or direct MP3 URLs for this chapter.</p>
        </div>
        <span class="pill">${soundtracks.length} track(s)</span>
      </div>
      <div class="inline-form soundtrack-form">
        <input id="soundtrack-label-input" placeholder="Optional label, for example Tavern Theme" />
        <input id="soundtrack-url-input" placeholder="YouTube or direct MP3 URL" />
        <select id="soundtrack-track-type-input" aria-label="Audio track">
          <option value="soundtrack" selected>Soundtrack</option>
          <option value="ambience">Ambience</option>
          <option value="sound-effect">Sound Effect</option>
        </select>
        <button class="ghost-button" data-action="add-soundtrack" data-chapter-id="${chapter.id}">Add soundtrack</button>
      </div>
      <div class="soundtrack-list">
        ${
          soundtracks.length
            ? soundtracks.map((track) => {
              const trackType = normalizeAudioTrackType(track.trackType);
              const multiplier = clampVolumeMultiplier(track.volumeMultiplier);
              return `
                <article class="soundtrack-item track-${trackType}">
                  <div>
                    <strong>${escapeHtml(track.label?.trim() || "Untitled soundtrack")}</strong>
                    <span class="audio-track-pill">${escapeHtml(AUDIO_CHANNEL_CONFIG[trackType].label)}</span>
                    ${markdownMode ? `<div class="muted mono">[music: ${escapeHtml(track.id)}]</div>` : ""}
                    <div class="muted mono">${escapeHtml(track.url ?? "")}</div>
                  </div>
                  <div class="soundtrack-settings">
                    <label>
                      <span>Track</span>
                      <select data-action="update-soundtrack-setting" data-setting="trackType" data-chapter-id="${chapter.id}" data-soundtrack-id="${track.id}">
                        <option value="soundtrack" ${trackType === "soundtrack" ? "selected" : ""}>Soundtrack</option>
                        <option value="ambience" ${trackType === "ambience" ? "selected" : ""}>Ambience</option>
                        <option value="sound-effect" ${trackType === "sound-effect" ? "selected" : ""}>Sound Effect</option>
                      </select>
                    </label>
                    <label>
                      <span>Track volume <output data-track-volume-output="${track.id}">${multiplier}%</output></span>
                      <input type="range" min="0" max="200" step="5" value="${multiplier}" data-action="update-soundtrack-setting" data-setting="volumeMultiplier" data-chapter-id="${chapter.id}" data-soundtrack-id="${track.id}" />
                    </label>
                  </div>
                  <div class="card-actions">
                    <button class="small-button" data-action="preview-soundtrack" data-soundtrack-id="${track.id}" aria-pressed="false">Preview</button>
                    ${markdownMode ? `<button class="small-button" data-action="copy-soundtrack-marker" data-soundtrack-id="${track.id}">Copy cue</button>` : ""}
                    <button class="danger-button" data-action="delete-soundtrack" data-chapter-id="${chapter.id}" data-soundtrack-id="${track.id}">Remove</button>
                  </div>
                </article>
              `;
            }).join("")
            : '<div class="empty-state">No soundtrack links yet.</div>'
        }
      </div>
    </section>
  `;
}

function renderVideoPanel(chapter) {
  const videos = chapter.videos ?? [];
  const markdownMode = getChapterRenderMode(chapter) === "markdown";
  return `
    <section class="panel stack video-panel">
      <div class="section-header">
        <div>
          <h3>Videos</h3>
          <p class="muted">Add YouTube videos and place them inside this markdown chapter.</p>
        </div>
        <span class="pill">${videos.length} video(s)</span>
      </div>
      ${
        markdownMode
          ? `<div class="inline-form video-form">
              <input id="video-label-input" placeholder="Optional label, for example Prophecy Scene" />
              <input id="video-url-input" placeholder="https://youtube.com/watch?v=...&t=20s" />
              <button class="ghost-button" data-action="add-video" data-chapter-id="${chapter.id}">Add video</button>
            </div>`
          : '<div class="notice">Video embeds are available in Markdown Mode only.</div>'
      }
      <div class="video-list">
        ${
          videos.length
            ? videos.map((video) => `
                <article class="video-item">
                  <div>
                    <strong>${escapeHtml(video.label?.trim() || "Untitled video")}</strong>
                    ${markdownMode ? `<div class="muted mono">[video: ${escapeHtml(video.id)}]</div>` : ""}
                    <div class="muted mono">${escapeHtml(video.url ?? "")}</div>
                  </div>
                  <div class="card-actions">
                    ${markdownMode ? `<button class="small-button" data-action="copy-video-marker" data-video-id="${video.id}">Copy embed</button>` : ""}
                    <button class="danger-button" data-action="delete-video" data-chapter-id="${chapter.id}" data-video-id="${video.id}">Remove</button>
                  </div>
                </article>
              `).join("")
            : '<div class="empty-state">No video links yet.</div>'
        }
      </div>
    </section>
  `;
}

function renderChapterEngagementPanel(chapter, editable = false) {
  const user = getUser();
  const reactions = chapter.reactions ?? {};
  const emojis = ["🔥", "😮", "💀", "❤️"];
  const comments = chapter.comments ?? [];
  return `
    <section class="panel stack engagement-panel">
      <div class="section-header">
        <div>
          <h2>Comments &amp; reactions</h2>
        </div>
      </div>
      <div class="reaction-row">
        ${emojis.map((emoji) => {
          const users = reactions[emoji] ?? [];
          const active = user?.id && users.includes(user.id);
          return `<button class="ghost-button ${active ? "is-active" : ""}" aria-pressed="${Boolean(active)}" data-action="toggle-reaction" data-chapter-id="${chapter.id}" data-emoji="${emoji}" ${user ? "" : "disabled"}>${emoji} ${users.length}</button>`;
        }).join("")}
      </div>
      <div class="comment-list">
        ${comments.length ? comments.map((comment, index) => {
          const canDelete = Boolean(user?.id && (editable || comment.userId === user.id));
          return `
            <article class="notice">
              <div class="comment-header">
                <div>
                  <strong>${escapeHtml(comment.userName ?? "Reader")}</strong>
                  <div class="muted">${formatDate(comment.createdAt)}</div>
                </div>
                ${canDelete ? `<button class="small-button danger-icon" type="button" title="Delete comment" aria-label="Delete comment" data-action="delete-comment" data-chapter-id="${chapter.id}" data-comment-id="${escapeHtml(comment.id ?? "")}" data-comment-index="${index}">🗑</button>` : ""}
              </div>
              <p>${escapeHtml(comment.body ?? "")}</p>
            </article>
          `;
        }).join("") : '<div class="empty-state">No comments yet.</div>'}
      </div>
      ${user ? `
        <div class="inline-form">
          <input id="chapter-comment-input" aria-label="Comment" placeholder="Write a comment…" />
          <button class="ghost-button" data-action="add-comment" data-chapter-id="${chapter.id}">Add comment</button>
        </div>
      ` : '<div class="muted">Sign in to react or comment.</div>'}
    </section>
  `;
}

function renderChapterQuickTools(soundtrackQueue, chapter) {
  if (!soundtrackQueue.length) {
    return "";
  }

  const settings = state.soundtrack.chapterId === chapter.id
    ? getCurrentAudioSettings(chapter)
    : normalizeAudioSettings(chapter.audioSettings);
  const volumes = {
    master: settings.masterVolume,
    soundtrack: settings.soundtrackVolume,
    ambience: settings.ambienceVolume,
    "sound-effect": settings.soundEffectVolume,
  };
  const queueTypes = new Set(soundtrackQueue.map((track) => track.trackType));
  const renderVolumeControl = (scope, label, icon) => `
    <button
      class="quick-tool-button volume-button track-${scope} ${state.soundtrack.volumeOpen === scope ? "is-open" : ""}"
      data-action="toggle-audio-volume"
      data-audio-volume="${scope}"
      data-wheel-volume="true"
      style="--volume-fill: ${volumes[scope]}%;"
      title="${escapeHtml(label)} volume ${volumes[scope]}%"
      ${scope !== "master" && !queueTypes.has(scope) ? "disabled" : ""}
      aria-label="${escapeHtml(label)} volume"
      aria-expanded="${state.soundtrack.volumeOpen === scope}"
    ><span class="quick-tool-icon" aria-hidden="true">${icon}</span></button>
    <div class="volume-popout" data-volume-popout="${scope}" ${state.soundtrack.volumeOpen === scope ? "" : "hidden"}>
      <strong>${escapeHtml(label)}</strong>
      <input class="volume-slider" type="range" aria-label="${escapeHtml(label)} volume" min="0" max="100" step="1" value="${volumes[scope]}" data-action="set-audio-volume" data-audio-volume="${scope}" />
      <div class="quick-tool-status" data-audio-volume-value="${scope}">${volumes[scope]}%</div>
    </div>
  `;
  const renderChannelPlay = (type, icon) => {
    const channel = getAudioChannel(type);
    const active = state.soundtrack.chapterId === chapter.id ? getActiveSoundtrack(type) : null;
    return `
      <button
        class="quick-tool-button audio-play-button track-${type} ${active && !channel.paused ? "is-active" : ""}"
        data-action="toggle-audio-channel"
        data-audio-channel="${type}"
        aria-pressed="${String(Boolean(active) && !channel.paused)}"
        title="${escapeHtml(`${channel.paused ? "Play" : "Pause"} ${AUDIO_CHANNEL_CONFIG[type].label}`)}"
        ${queueTypes.has(type) ? "" : "disabled"}
      ><span class="quick-tool-icon" aria-hidden="true">${icon}</span></button>
    `;
  };
  return `
    <div class="quick-tool-stack">
      ${renderVolumeControl("master", "Master", "M")}
      ${renderChannelPlay("soundtrack", "♪")}
      ${renderVolumeControl("soundtrack", "Soundtrack", "S")}
      ${renderChannelPlay("ambience", "≈")}
      ${renderVolumeControl("ambience", "Ambience", "A")}
      ${renderVolumeControl("sound-effect", "Sound Effect", "FX")}
      <div class="audio-channel-status" data-audio-status="soundtrack"></div>
      <div class="audio-channel-status" data-audio-status="ambience"></div>
      <div class="audio-channel-status" data-audio-status="sound-effect"></div>
    </div>
  `;
}

async function renderArcPage(storyId, arcId) {
  const [story, arc] = await Promise.all([state.adapter.getStory(storyId), state.adapter.getArc(arcId)]);
  if (!story || !arc) {
    return renderMissing("Arc not found.");
  }

  const editable = canEditStory(story);
  const browserView = getRouteQuery().get("view") === "browser";
  if (!canReadStory(story)) {
    return renderMissing("This story is private.");
  }
  const readingView = browserView || !editable;
  const readableChapters = (arc.chapters ?? []).filter((chapter) => canReadChapter(chapter, editable));

  const phaseIndex = [];
  const phaseSections = (arc.phases ?? []).map((phase, index) => {
    const visibleChapters = (phase.chapters ?? []).filter((chapter) => canReadChapter(chapter, editable, browserView));
    if (readingView && !visibleChapters.length) {
      return "";
    }
    const anchor = "edition-phase-" + index;
    if (readingView) phaseIndex.push({ anchor, title: phase.title || "Chapters", count: visibleChapters.length });
    return `
      <section class="phase-block stack" id="${anchor}" tabindex="-1">
        ${renderPhaseHeader(phase, editable, browserView, arc.id)}
        <div class="${readingView ? "archive-chapter-list" : "nested-list chapter-card-grid"}">
          ${
            visibleChapters.length
              ? visibleChapters.map((chapter, index) => readingView
                ? renderArchiveChapterRow(chapter, story, arc, readableChapters.findIndex((entry) => entry.id === chapter.id))
                : renderChapterCard(chapter, story, arc, editable, index, browserView, phase)).join("")
              : '<div class="empty-state">No chapters in this phase yet.</div>'
          }
        </div>
      </section>
    `;
  }).join("");

  layout(
    `
      <div class="stack edition-arc ${readingView ? "edition-public" : "edition-manage"}">
        ${breadcrumbs([
          [readingView ? "#/browser" : "#/creator", readingView ? "Library" : "Creator"],
          ["#/stories/" + story.id + (readingView ? "?view=browser" : ""), story.title],
          ["", arc.title],
        ])}
        ${readingView ? renderArchiveHero([arc, story], `
          <div class="folio-kicker">${escapeHtml(story.title)}</div>
          <h1>${escapeHtml(arc.title)}</h1>
          <p>${readableChapters.length} ${readableChapters.length === 1 ? "chapter" : "chapters"}</p>
          ${editable ? `<a class="ghost-button" href="#/stories/${story.id}/arcs/${arc.id}">Edit arc</a>` : ""}
        `, "arc-masthead") : `
        <div class="page-title">
          <div>
            <h1>${escapeHtml(arc.title)}</h1>
            <p class="muted">Manage the chapter list and reading order for this arc.</p>
          </div>
          <div class="card-actions">
            ${editable && !browserView ? '<button class="ghost-button" data-action="create-phase" data-arc-id="' + arc.id + '">New phase</button>' : ""}
            ${editable && !browserView ? `<button class="ghost-button" type="button" data-action="open-chapter-import">Import Chapter</button>
              <input type="file" id="arc-chapter-import" data-arc-id="${escapeHtml(arc.id)}" data-story-id="${escapeHtml(story.id)}" accept=".json,application/json" multiple hidden />` : ""}
            ${editable && !browserView ? '<button class="primary-button" data-action="create-chapter" data-arc-id="' + arc.id + '" data-story-id="' + story.id + '">New chapter</button>' : ""}
          </div>
        </div>
        `}
        ${editable && !browserView ? `
          <section class="panel stack">
            <div class="inline-form">
              <input id="arc-title-input" value="${escapeHtml(arc.title)}" />
              <button class="ghost-button" data-action="save-arc-title" data-arc-id="${arc.id}" data-story-id="${story.id}">Save arc</button>
            </div>
            <div class="chapter-cover-control entity-cover-control">
              <label for="arc-cover-input">Arc cover image</label>
              <input id="arc-cover-input" value="${escapeHtml(arc.coverImageUrl ?? "")}" placeholder="Paste an Imgur, Pixhost, or direct image URL" />
              <label for="arc-cover-mode-input">Cover placement</label>
              <select id="arc-cover-mode-input">
                <option value="fill" ${getCoverMode(arc) === "fill" ? "selected" : ""}>Fill — cover the full area, crop if needed</option>
                <option value="fit" ${getCoverMode(arc) === "fit" ? "selected" : ""}>Fit — show the complete image without cropping</option>
                <option value="stretch" ${getCoverMode(arc) === "stretch" ? "selected" : ""}>Stretch — resize the image to the exact card shape</option>
              </select>
            </div>
        </section>` : ""}
        ${editable && !browserView ? '<div id="chapter-import-status" role="status" hidden></div>' : ""}
        <div class="edition-arc-grid ${readingView && phaseIndex.length ? "has-phase-index" : ""}">
          ${readingView && phaseIndex.length ? `<nav class="edition-phase-index" aria-label="Arc contents"><h2>In this arc</h2>${phaseIndex.map((entry) => `<a href="#${entry.anchor}" data-edition-jump="${entry.anchor}"><span>${escapeHtml(entry.title)}</span><span>${entry.count}</span></a>`).join("")}</nav>` : ""}
          <div class="edition-phases stack">${phaseSections || `<div class="empty-state">${readingView ? "No chapters are available yet." : "No chapters yet. Add one to begin writing."}</div>`}</div>
        </div>
      </div>
    `,
    browserView ? "browser" : editable ? "creator" : "browser",
  );

  if (editable && !browserView) {
    const transferButton = document.querySelector("#story-transfer-button");
    if (transferButton) {
      transferButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        showStoryTransferModal(story.id);
      });
    }
  }
}

async function importArcChapterFiles(input) {
  const files = [...input.files].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
  input.value = "";
  if (!files.length) return;

  const status = document.querySelector("#chapter-import-status");
  const button = document.querySelector('[data-action="open-chapter-import"]');
  const routeHash = window.location.hash;
  const { arcId, storyId } = input.dataset;
  status.hidden = false;
  status.className = "notice";
  status.textContent = "Validating chapter files…";
  button.disabled = true;
  try {
    if (files.length > MAX_CHAPTER_FILES || files.reduce((bytes, file) => bytes + file.size, 0) > 7_500_000) {
      throw new Error("Select up to 20 chapter files and a total of 7.5 MB at a time.");
    }
    const chapters = [];
    const importIds = new Set();
    for (const file of files) {
      try {
        if (!/\.json$/i.test(file.name) || file.size > MAX_CHAPTER_FILE_BYTES) {
          throw new Error("Use a JSON file up to 750 KB.");
        }
        const chapter = parseChapterFile(await file.text(), (entries) => {
          const payload = JSON.stringify({ format: "ulunavir-characters", version: 1, characters: entries });
          return mergeImportedCharacters(payload, []).characters;
        }, parseSoundtrackEntry);
        if (importIds.has(chapter.importId)) throw new Error("Another selected file has the same importId.");
        importIds.add(chapter.importId);
        chapters.push(chapter);
      } catch (error) {
        throw new Error(`${file.name}: ${error.message}`);
      }
    }
    const story = await state.adapter.getStory(storyId);
    if (!story || !canEditStory(story)) throw new Error("You do not have permission to edit this story.");
    if (window.location.hash !== routeHash) return;
    status.textContent = "Importing chapters…";
    const created = await state.adapter.createChapters(arcId, chapters, storyId);
    if (window.location.hash !== routeHash) return;
    const skipped = files.length - created.length;
    state.saveStatus = `${created.length} ${created.length === 1 ? "chapter imported as a draft" : "chapters imported as drafts"}.${skipped ? ` ${skipped} already imported.` : ""}`;
    await safeRender();
  } catch (error) {
    status.textContent = `Import failed. ${error.message}`;
  } finally {
    button.disabled = false;
  }
}

function renderArchiveChapterRow(chapter, story, arc, index) {
  return `
    <a class="archive-chapter-row" href="#/stories/${story.id}/arcs/${arc.id}/chapters/${chapter.id}?view=browser">
      <span class="folio-index" aria-label="Chapter ${index + 1}">${String(index + 1).padStart(2, "0")}</span>
      <div class="archive-row-entry">
        ${chapter.coverImageUrl ? renderCoverMedia(chapter) : ""}
        <div>
          <h3>${escapeHtml(chapter.title || "Untitled chapter")}</h3>
          <span class="muted">${isChapterPublished(chapter) ? "Updated " + formatDate(chapter.updatedAt) : "Draft"}</span>
        </div>
      </div>
      <span class="archive-chapter-action">Read chapter</span>
    </a>
  `;
}

function renderChapterCard(chapter, story, arc, owner, index, browserView = false, phase = null) {
  const phases = arc.phases ?? [];
  const phaseIndex = phases.findIndex((entry) => entry.id === phase?.id);
  const isFirstInArc = phaseIndex <= 0 && index === 0;
  const isLastInArc = phaseIndex === phases.length - 1 && index === (phase?.chapters?.length ?? 0) - 1;
  const coverUrl = chapter.coverImageUrl ? getDisplayImageUrl(chapter.coverImageUrl) : "";
  const coverImageMode = ["fit", "stretch"].includes(chapter.coverImageMode) ? chapter.coverImageMode : "fill";
  const published = isChapterPublished(chapter);
  const chapterUrl = `#/stories/${story.id}/arcs/${arc.id}/chapters/${chapter.id}${browserView ? "?view=browser" : ""}`;
  return `
    <article class="chapter-card">
      <div class="chapter-cover cover-mode-${coverImageMode} ${coverUrl ? "has-cover" : "no-cover"}">
        ${coverUrl
          ? `<img src="${escapeHtml(coverUrl)}" alt="Cover for ${escapeHtml(chapter.title || "Untitled chapter")}" />`
          : '<div class="chapter-cover-placeholder" aria-hidden="true"><span>✦</span></div>'}
        <span class="chapter-lock ${published ? "is-published" : "is-draft"}" title="${published ? "Published" : "Draft"}" aria-label="${published ? "Published" : "Draft"}">${published ? "&#128275;" : "&#128274;"}</span>
      </div>
      <h3 class="chapter-card-title">${escapeHtml(chapter.title || "Untitled chapter")}</h3>
      <p class="muted chapter-card-date">Updated ${formatDate(chapter.updatedAt)}</p>
      ${owner && !browserView ? `
        <div class="chapter-card-actions" aria-label="Chapter actions">
          <button class="small-button chapter-icon-button" title="Move chapter up" aria-label="Move chapter up" data-action="move-chapter-up" data-arc-id="${arc.id}" data-chapter-id="${chapter.id}" ${isFirstInArc ? "disabled" : ""}>↑</button>
          <button class="small-button chapter-icon-button" title="Move chapter down" aria-label="Move chapter down" data-action="move-chapter-down" data-arc-id="${arc.id}" data-chapter-id="${chapter.id}" ${isLastInArc ? "disabled" : ""}>↓</button>
          <button class="small-button chapter-icon-button" title="Transfer chapter" aria-label="Transfer chapter" data-action="open-transfer-chapter" data-story-id="${story.id}" data-arc-id="${arc.id}" data-phase-id="${phase?.id ?? ""}" data-chapter-id="${chapter.id}">↗</button>
          <button class="small-button chapter-icon-button danger-icon" title="Delete chapter" aria-label="Delete chapter" data-action="delete-chapter" data-story-id="${story.id}" data-arc-id="${arc.id}" data-chapter-id="${chapter.id}">🗑</button>
        </div>
      ` : ""}
      <a class="ghost-button chapter-open-button" href="${chapterUrl}">Open chapter</a>
    </article>
  `;
}

function renderChapterPager(storyId, arcId, previousChapter, nextChapter, browserView = false) {
  if (!previousChapter && !nextChapter) {
    return "";
  }

  return `
    <div class="chapter-pager">
      ${previousChapter ? `<a class="ghost-button" href="#/stories/${storyId}/arcs/${arcId}/chapters/${previousChapter.id}${browserView ? "?view=browser" : ""}">Previous Chapter</a>` : ""}
      ${nextChapter ? `<a class="ghost-button" href="#/stories/${storyId}/arcs/${arcId}/chapters/${nextChapter.id}${browserView ? "?view=browser" : ""}">Next Chapter</a>` : ""}
    </div>
  `;
}

function renderChapterReader({ story, arc, chapter, editable, readableChapters, chapterIndex, soundtrackQueue }) {
  const gallery = isPictureGallery(chapter);
  const arcUrl = `#/stories/${story.id}/arcs/${arc.id}`;
  const chapterUrl = `${arcUrl}/chapters/${chapter.id}`;
  const title = escapeHtml(chapter.title || "Untitled chapter");
  const assets = chapter.assets ?? [];
  const renderMode = getChapterRenderMode(chapter);
  const { words } = getChapterTextStats(chapter.body, renderMode);
  const readingTime = gallery ? 0 : Math.ceil(words / 220);
  const activePhase = arc.phases?.find((phase) => phase.chapters?.some((entry) => entry.id === chapter.id));
  const arcTitle = escapeHtml(arc.title || "Untitled arc");
  const cinematicButton = `
    <button class="primary-button cinematic-launch" type="button" data-action="open-cinematic-mode">
      <span class="cinematic-icon" aria-hidden="true"></span> ${gallery ? "Open gallery" : "Cinematic Mode"}
    </button>
  `;
  const chapterList = readableChapters.map((entry, index) => `
    <li>
      <a href="${arcUrl}/chapters/${entry.id}?view=browser" ${entry.id === chapter.id ? 'aria-current="page"' : ""}>
        <span aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
        ${escapeHtml(entry.title || "Untitled chapter")}
      </a>
    </li>
  `).join("");
  const renderNeighbor = (entry, direction) => entry ? `
    <a class="folio-neighbor folio-neighbor-${direction}" href="${arcUrl}/chapters/${entry.id}?view=browser">
      <span class="folio-kicker">${direction === "previous" ? "Previous chapter" : "Next chapter"}</span>
      <strong>${escapeHtml(entry.title || "Untitled chapter")}</strong>
    </a>
  ` : "";

  return `
    <div class="chapter-reader stack">
      ${breadcrumbs([
        ["#/browser", "Library"],
        [`#/stories/${story.id}?view=browser`, story.title],
        [`${arcUrl}?view=browser`, arc.title],
      ])}
      ${renderArchiveHero([chapter, arc, story], `
        <div class="folio-kicker">Chapter ${Math.max(1, chapterIndex + 1)}${activePhase?.title && activePhase.title !== "Chapters" ? ` <span aria-hidden="true">·</span> ${escapeHtml(activePhase.title)}` : ""}</div>
        <h1>${title}</h1>
        <p>By ${escapeHtml(story.creatorName || "Unknown author")}${readingTime ? ` <span aria-hidden="true">·</span> ${readingTime} min read` : ""}${!isChapterPublished(chapter) ? ' <span aria-hidden="true">·</span> Draft' : ""}</p>
        <div class="chapter-entry-actions">
          ${cinematicButton}
            <a class="ghost-button edition-read-down" href="#edition-folio" data-edition-jump="edition-folio">Read chapter</a>
          ${editable ? `<a class="folio-edit-link" href="${chapterUrl}">Edit chapter</a>` : ""}
        </div>
      `, "chapter-masthead")}
      <div class="reader-spread">
        <aside class="reader-aside" aria-label="Reading tools">
          <details class="reader-contents" data-reader-contents>
            <summary>In this arc</summary>
            <nav aria-label="${arcTitle} chapter list">
              <a class="reader-arc-title" href="${arcUrl}?view=browser">${arcTitle}</a>
              <ol>${chapterList}</ol>
            </nav>
          </details>
          <div class="reader-progress">
            <div><label for="reader-progress">Reading progress</label><span aria-hidden="true" data-reader-percent>0%</span></div>
            <progress id="reader-progress" max="100" value="0"></progress>
            ${cinematicButton}
          </div>
          ${soundtrackQueue.length ? `
            <section class="reader-audio" aria-label="Chapter audio">
              <h2>Chapter audio</h2>
              ${renderChapterQuickTools(soundtrackQueue, chapter)}
            </section>
          ` : ""}
        </aside>
        <div class="reader-column">
          <article class="chapter-folio" id="edition-folio" tabindex="-1" aria-label="${title}">
            <div class="folio-ornament" aria-hidden="true">✧</div>
            <div class="markdown-preview folio-prose" data-preview-mode="${renderMode}">
              ${chapter.body?.trim()
                ? renderChapterBody(chapter, "", { chapterReader: true, showMusicCues: true })
                : '<p class="folio-empty">This chapter has no text yet.</p>'}
            </div>
            <div class="folio-ornament folio-ornament-close" aria-hidden="true">✧</div>
          </article>
          <nav class="folio-pager" aria-label="Chapter navigation">
            ${renderNeighbor(readableChapters[chapterIndex - 1], "previous")}
            <a class="folio-arc-link" href="${arcUrl}?view=browser">All chapters</a>
            ${renderNeighbor(readableChapters[chapterIndex + 1], "next")}
          </nav>
          ${!gallery && assets.length ? `<section class="panel stack reader-assets"><h2>Referenced images</h2><div class="asset-list">${assets.map((asset, index) => renderAssetItem(asset, index)).join("")}</div></section>` : ""}
          ${renderChapterEngagementPanel(chapter, editable)}
        </div>
      </div>
    </div>
  `;
}

function initializeReaderProgress() {
  const folio = appRoot.querySelector(".chapter-folio");
  const progress = appRoot.querySelector("#reader-progress");
  const percent = appRoot.querySelector("[data-reader-percent]");
  const contents = appRoot.querySelector("[data-reader-contents]");
  const desktop = window.matchMedia("(min-width: 960px)");
  const syncContents = () => { contents.open = desktop.matches; };
  const updateProgress = () => {
    if (pictureGallery) return;
    const rect = folio.getBoundingClientRect();
    const viewport = document.documentElement.clientHeight;
    const travel = Math.max(1, rect.height - viewport * 0.65);
    const value = Math.round(Math.max(0, Math.min(1, (viewport * 0.35 - rect.top) / travel)) * 100);
    if (value !== progress.value) {
      progress.value = value;
      percent.textContent = `${value}%`;
    }
  };
  const resizeObserver = new ResizeObserver(updateProgress);
  syncContents();
  updateProgress();
  resizeObserver.observe(folio);
  desktop.addEventListener("change", syncContents);
  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  disconnectReaderProgress = () => {
    resizeObserver.disconnect();
    desktop.removeEventListener("change", syncContents);
    window.removeEventListener("scroll", updateProgress);
    window.removeEventListener("resize", updateProgress);
  };
}

async function renderChapterPage(storyId, arcId, chapterId) {
  const [story, arc, chapter] = await Promise.all([
    state.adapter.getStory(storyId),
    state.adapter.getArc(arcId),
    state.adapter.getChapter(chapterId),
  ]);

  if (!story || !arc || !chapter) {
    return renderMissing("Chapter not found.");
  }

  const editable = canEditStory(story);
  const browserView = getRouteQuery().get("view") === "browser";
  const editorMode = editable && !browserView;
  if (!canReadStory(story)) {
    return renderMissing("This story is private.");
  }
  if (!canReadChapter(chapter, editable, browserView)) {
    return renderMissing("This chapter is still a draft.");
  }
  state.editorCharacters = [...(chapter.characters ?? [])];
  const soundtrackQueue = buildSoundtrackQueue(chapter.soundtracks ?? []);
  const readableChapters = (arc.chapters ?? []).filter((entry) => canReadChapter(entry, editable));
  const chapterIndex = readableChapters.findIndex((entry) => entry.id === chapterId);
  const resumeCinematic = !editorMode && takeCinematicChapter();
  if (editorMode) {
    renderChapterEditor(story, arc, chapter, readableChapters, chapterIndex, soundtrackQueue);
  } else {
    layout(renderChapterReader({ story, arc, chapter, editable, readableChapters, chapterIndex, soundtrackQueue }), "browser", "", resumeCinematic);
    if (isPictureGallery(chapter)) pictureGallery = mountPictureGallery(appRoot, playSoundtrackById);
    initializeReaderProgress();
  }

  if (soundtrackQueue.length) {
    activateSoundtrackQueue(chapter.id, soundtrackQueue, {
      body: chapter.body,
      audioSettings: chapter.audioSettings,
      editorMode,
    });
  } else {
    deactivateSoundtrackQueue();
  }
  if (resumeCinematic) enterChapterCinema(appRoot.querySelector('[data-action="open-cinematic-mode"]'));
}

function enterChapterCinema(trigger) {
  if (pictureGallery) return pictureGallery.open(trigger);
  openCinematicReader(trigger, (root, rootMargin) => {
    clearSoundtrackCueObserver();
    observeSoundtrackCues(root, rootMargin);
  });
}

function renderChapterEditor(story, arc, chapter, readableChapters, chapterIndex, soundtrackQueue) {
  const assets = chapter.assets ?? [];
  const renderMode = getChapterRenderMode(chapter);
  const htmlBackground = getChapterHtmlBackground(chapter);
  const previousChapter = chapterIndex > 0 ? readableChapters[chapterIndex - 1] : null;
  const nextChapter = chapterIndex >= 0 && chapterIndex < readableChapters.length - 1 ? readableChapters[chapterIndex + 1] : null;
  const chapterPager = renderChapterPager(story.id, arc.id, previousChapter, nextChapter);
  const editorContent = `
        <div class="editor-shell" data-chapter-id="${escapeHtml(chapter.id)}">
          <section class="editor-pane" tabindex="0" aria-label="Chapter editor controls">
            <div class="editor-controls">
              <label class="editor-field-label" for="chapter-title-input">Chapter title</label>
              <input id="chapter-title-input" value="${escapeHtml(chapter.title)}" />
              <div class="editor-import-bar">
                <div class="editor-field-label">
                  <label for="chapter-body-input">Chapter text</label>
                  <span class="editor-mode-label">${renderMode === "html" ? "Word document" : "Markdown"}</span>
                </div>
                <div class="card-actions">
                  ${renderMode === "markdown" ? `<button class="ghost-button" type="button" data-action="open-shared" ${chapter.characters?.length >= 2 ? "" : "disabled"}>Shared dialogue</button>
                    <button class="ghost-button" type="button" data-action="open-npc">NPC dialogue</button>` : ""}
                  <button class="ghost-button" type="button" data-action="open-docx-import">Import .docx</button>
                  ${renderMode === "html" ? '<button class="ghost-button" type="button" data-action="switch-markdown-mode">Markdown Mode</button>' : ""}
                </div>
                <input id="chapter-render-mode-input" type="hidden" value="${renderMode}" />
                <input id="docx-import-input" type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden />
              </div>
              ${renderMode === "html" ? `
                <p class="editor-format-note muted">The imported text is locked. Switching to Markdown Mode clears the imported content.</p>
                <div class="html-background-control">
                  <label for="chapter-html-background-input">Background</label>
                  <input id="chapter-html-background-input" type="color" value="${escapeHtml(htmlBackground || "#120f0d")}" data-action="set-html-background" />
                  <button class="small-button" type="button" data-action="clear-html-background" aria-label="Use site background" title="Use site background">×</button>
                </div>
              ` : ""}
              ${renderMode === "markdown" ? `
                <template id="shared-template">
                  <form class="cast-body">
                    <h3>Shared dialogue</h3>
                    <p>Choose at least two speakers in the order they should appear.</p>
                    <div class="shared-options">${(chapter.characters ?? []).map(c => `
                      <label><input type="checkbox" value="${escapeHtml(c.dialogId ?? c.name)}">
                        ${escapeHtml(c.displayName || c.name)} <small>${escapeHtml(c.dialogId ?? c.name)}</small></label>`).join("")}</div>
                    <output class="mono"></output>
                    <footer><button class="small-button" type="button">Cancel</button>
                      <button class="primary-button" type="submit" disabled>Insert dialogue</button></footer>
                  </form>
                </template>
                <template id="npc-template">
                  <form class="cast-body">
                    <h3 id="npc-heading">NPC dialogue</h3>
                    <label>Display name<input name="npcName" placeholder="Market guard" required maxlength="100" autofocus></label>
                    <p class="muted">A temporary speaker uses the default NPC colors and stays out of the character list.</p>
                    <footer><button class="small-button" type="button" data-action="close-npc">Cancel</button>
                      <button class="primary-button" type="submit">Insert dialogue</button></footer>
                  </form>
                </template>` : ""}
              <textarea id="chapter-body-input" class="markdown-area" ${renderMode === "html" ? "disabled" : ""}>${escapeHtml(chapter.body)}</textarea>
              <details class="editor-disclosure" data-panel="publishing">
                <summary>Cover &amp; publication <span>${isChapterPublished(chapter) ? "Published" : "Draft"}</span></summary>
                <div class="editor-disclosure-content">
                  <label class="toggle-row">
                    <input id="chapter-published-input" type="checkbox" ${isChapterPublished(chapter) ? "checked" : ""} />
                    <span>Published for readers</span>
                  </label>
                  <div class="chapter-cover-control">
                <label for="chapter-cover-input">Chapter cover image</label>
                <div class="inline-form">
                  <input id="chapter-cover-input" value="${escapeHtml(chapter.coverImageUrl ?? "")}" placeholder="Paste an Imgur, Pixhost, or direct image URL" />
                  <button class="ghost-button" type="button" data-action="clear-chapter-cover" data-chapter-id="${chapter.id}">Clear cover</button>
                </div>
                <label for="chapter-cover-mode-input">Cover placement</label>
                <select id="chapter-cover-mode-input">
                  <option value="fill" ${(chapter.coverImageMode ?? "fill") === "fill" ? "selected" : ""}>Fill — cover the full area, crop if needed</option>
                  <option value="fit" ${chapter.coverImageMode === "fit" ? "selected" : ""}>Fit — show the complete image without cropping</option>
                  <option value="stretch" ${chapter.coverImageMode === "stretch" ? "selected" : ""}>Stretch — resize the image to the exact card shape</option>
                </select>
                <span class="muted">Paste a URL here, or use the cover button on one of the referenced images below.</span>
                  </div>
                </div>
              </details>
              <details class="editor-disclosure" data-panel="notes">
                <summary>Private notes</summary>
                <div class="editor-disclosure-content">
                  <label class="editor-field-label" for="chapter-dm-notes-input">Chapter / DM notes</label>
                  <p class="editor-format-note muted">Visible to authors and editors.</p>
                  <textarea id="chapter-dm-notes-input" class="markdown-area notes-area" placeholder="Secret prep, reminders, NPC motives…">${escapeHtml(chapter.dmNotes ?? "")}</textarea>
                </div>
              </details>
              <details class="editor-disclosure" data-panel="media">
                <summary>Images, characters &amp; audio</summary>
                <div class="editor-disclosure-content">
                  ${renderWordImagePanel(chapter)}
                <div class="panel asset-helper">
                  <div class="section-header">
                    <h3>Image link helper</h3>
                    <span class="pill">Manual Imgur, Pixhost, or external URLs</span>
                  </div>
                  <div class="inline-form asset-form">
                    <input id="asset-name-input" placeholder="Image label, for example cover-art" />
                    <input id="asset-url-input" placeholder="https://i.imgur.com/your-image.jpg or https://pixhost.to/show/..." />
                    <button class="ghost-button" data-action="add-external-asset" data-chapter-id="${chapter.id}">Add image</button>
                  </div>
                  <div class="notice">
                    Upload the image to Imgur or Pixhost first. You can paste a direct image URL, Pixhost Forum small image code, Pixhost HTML small image code, or a Pixhost show page when the browser allows it.
                  </div>
                  <div class="asset-list asset-tray">
                    ${assets.length ? assets.map((asset, index) => renderAssetItem(asset, index, { chapterId: chapter.id, editable: true })).join("") : '<div class="empty-state">No assets in this chapter yet.</div>'}
                  </div>
                </div>
                  ${renderCharacterPanel(chapter)}
                  ${renderVideoPanel(chapter)}
                  ${renderSoundtrackPanel(chapter)}
                </div>
              </details>
              ${chapterPager}
            </div>
          </section>
          <section class="preview-pane" tabindex="0" aria-label="Chapter preview">
            <div class="editor-preview-heading">
              <h3>Live preview</h3>
              ${renderChapterStats(chapter)}
            </div>
            <div class="editor-preview-paper">
              <div class="markdown-preview folio-prose" data-preview-mode="${renderMode}">${renderChapterBody(chapter, "*Start writing to preview your chapter here.*", { chapterReader: true, showMusicCues: true })}</div>
            </div>
          </section>
        </div>
      `;

  layout(
    `
      <div class="stack">
        ${breadcrumbs([
          ["#/creator", "Creator"],
          ["#/stories/" + story.id, story.title],
          ["#/stories/" + story.id + "/arcs/" + arc.id, arc.title],
          ["", chapter.title || "Untitled chapter"],
        ])}
        <div class="page-title editor-titlebar">
          <div>
            <h1>${escapeHtml(chapter.title || "Untitled chapter")}</h1>
            <p class="muted">Chapter editor</p>
          </div>
          <div class="card-actions editor-page-actions">
            ${renderMode === "markdown" ? `<button class="ghost-button cinematic-launch" type="button" data-action="open-cinematic-editor">
              <span class="cinematic-icon" aria-hidden="true"></span> Cinematic Editor
            </button>` : ""}
            <button class="ghost-button editor-preview-jump" data-action="jump-to-chapter-preview" type="button">Live preview</button>
            <a class="ghost-button" href="#/stories/${story.id}/arcs/${arc.id}/chapters/${chapter.id}?view=browser">Saved preview</a>
            <button type="button" class="primary-button" data-action="save-chapter" data-chapter-id="${chapter.id}">Save</button>
            <span id="chapter-save-status" class="muted" role="status"></span>
          </div>
        </div>
        ${editorContent}
      </div>
    `,
    "creator",
    renderChapterQuickTools(soundtrackQueue, chapter),
  );
}

function renderAssetItem(asset, index = 0, options = {}) {
  const sourceUrl = asset.url ?? asset.dataUrl ?? "";
  const displayUrl = sourceUrl ? getDisplayImageUrl(sourceUrl) : "";
  const previewable = Boolean(sourceUrl);
  const hoverAnimated = options.editable && isAnimatedAssetUrl(displayUrl);
  const markdown = `![${asset.name}](${displayUrl})`;
  const preview = !previewable
    ? ""
    : hoverAnimated
      ? `
          <div class="asset-animated-media" data-animated-asset-preview data-animated-src="${escapeHtml(displayUrl)}">
            <canvas aria-hidden="true"></canvas>
            <img class="asset-animated-live" src="${TRANSPARENT_ASSET_PIXEL}" alt="${escapeHtml(asset.name)}" />
            <span class="asset-animation-badge">Hover to animate</span>
          </div>
        `
      : renderChapterMedia(displayUrl, escapeHtml(asset.name));
  const actions = options.editable
    ? `
        <div class="asset-actions">
          <button class="small-button asset-action-button" type="button" title="Use as chapter cover" aria-label="Use as chapter cover" data-action="set-chapter-cover" data-chapter-id="${options.chapterId}" data-cover-url="${escapeHtml(displayUrl)}">▣</button>
          <button class="small-button asset-action-button" type="button" title="Copy markdown" data-action="copy-asset-markdown" data-markdown="${escapeHtml(markdown)}">⧉</button>
          <button class="small-button asset-action-button danger-icon" type="button" title="Remove image" data-action="delete-asset" data-chapter-id="${options.chapterId}" data-asset-index="${index}">🗑</button>
        </div>
      `
    : `
        <div class="asset-actions">
          <button class="small-button asset-action-button" type="button" title="Copy markdown" data-action="copy-asset-markdown" data-markdown="${escapeHtml(markdown)}">⧉</button>
        </div>
      `;
  return `
    <article class="asset-item">
      ${actions}
      ${preview}
      <strong title="${escapeHtml(asset.name)}">${escapeHtml(asset.name)}</strong>
      <div class="muted mono asset-markdown" title="${escapeHtml(markdown)}">${escapeHtml(markdown)}</div>
    </article>
  `;
}

function renderMissing(message) {
  layout(
    `
      <div class="stack">
        <section class="panel missing-panel">
          <h1>Page unavailable</h1>
          <p class="muted">${escapeHtml(message)}</p>
          <a class="ghost-button" href="#/browser">Browse the library</a>
        </section>
      </div>
    `,
    "",
  );
}

function breadcrumbs(items) {
  return `<nav class="breadcrumbs" aria-label="Breadcrumbs">${items
    .map(([href, label]) => (href ? `<a href="${href}">${escapeHtml(label)}</a>` : `<span aria-current="page">${escapeHtml(label)}</span>`))
    .join('<span aria-hidden="true">/</span>')}</nav>`;
}

async function render() {
  clearLingeringModals();
  state.loadError = "";
  state.route = parseRoute();

  switch (state.route.name) {
    case "home":
      deactivateSoundtrackQueue();
      return renderHome();
    case "creator":
      deactivateSoundtrackQueue();
      return renderCreator();
    case "browser":
      deactivateSoundtrackQueue();
      return renderBrowser();
    case "settings":
      deactivateSoundtrackQueue();
      return renderSettings();
    case "story":
      deactivateSoundtrackQueue();
      return renderStoryPage(state.route.params.storyId);
    case "arc":
      deactivateSoundtrackQueue();
      return renderArcPage(state.route.params.storyId, state.route.params.arcId);
    case "chapter":
      return renderChapterPage(state.route.params.storyId, state.route.params.arcId, state.route.params.chapterId);
    default:
      deactivateSoundtrackQueue();
      return renderMissing("This page does not exist.");
  }
}

async function safeRender() {
  try {
    await render();
  } catch (error) {
    console.error("Render failed:", error);
    state.loadError = String(error?.message || error || "The page could not be rendered.");
    appRoot.innerHTML = `
      <main class="content">
        <section class="panel stack">
          <h2>Page failed to load</h2>
          <p class="muted">${escapeHtml(state.loadError)}</p>
          <div class="card-actions">
            <a class="ghost-button" href="#/">Main Menu</a>
            <a class="ghost-button" href="#/creator">Creator</a>
          </div>
        </section>
      </main>
    `;
  }
}

async function readCoverFormValues(urlInputId, modeInputId, current = {}) {
  const rawUrl = document.querySelector(`#${urlInputId}`)?.value.trim() ?? current.coverImageUrl ?? "";
  const requestedMode = document.querySelector(`#${modeInputId}`)?.value ?? current.coverImageMode ?? "fill";
  return {
    coverImageUrl: rawUrl ? await normalizeExternalImageUrl(rawUrl) : "",
    coverImageMode: ["fit", "stretch"].includes(requestedMode) ? requestedMode : "fill",
  };
}

async function readStoryFormValues(story) {
  return {
    title: document.querySelector("#story-title-input")?.value.trim() ?? "",
    tags: (document.querySelector("#story-tags-input")?.value ?? "")
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean),
    visibility: document.querySelector("#story-visibility-input")?.value ?? "private",
    ...await readCoverFormValues("story-cover-input", "story-cover-mode-input", story),
  };
}

function swap(array, from, to) {
  const next = [...array];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

async function showTransferChapterModal({ chapterId, currentStoryId, currentArcId, currentPhaseId }) {
  const user = getUser();
  if (!user?.id) {
    state.saveStatus = "Sign in first to move chapters between your stories.";
    return render();
  }

  const stories = isAdmin()
    ? await state.adapter.listAllStories()
    : await state.adapter.listCreatorStories(user.id);
  if (!stories.length) {
    state.saveStatus = "You need at least one story before moving chapters.";
    return render();
  }

  const detailedStories = await Promise.all(stories.map((story) => state.adapter.getStory(story.id)));
  const availableStories = detailedStories.filter(Boolean).filter((story) => (story.arcs ?? []).length > 0);
  if (!availableStories.length) {
    state.saveStatus = "Create an arc first, then you can move chapters into it.";
    return render();
  }

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card stack transfer-modal">
      <div>
        <h3>Move chapter</h3>
        <p class="muted">Choose one of your stories, then pick the destination arc and phase.</p>
      </div>
      <select id="transfer-story-select"></select>
      <select id="transfer-arc-select"></select>
      <select id="transfer-phase-select"></select>
      <div class="notice" id="transfer-summary"></div>
      <div class="card-actions">
        <button class="primary-button" id="transfer-confirm">Move chapter</button>
        <button class="ghost-button" id="transfer-cancel">Cancel</button>
      </div>
    </div>
  `;
  document.body.append(modal);

  const storySelect = modal.querySelector("#transfer-story-select");
  const arcSelect = modal.querySelector("#transfer-arc-select");
  const phaseSelect = modal.querySelector("#transfer-phase-select");
  const summary = modal.querySelector("#transfer-summary");
  const confirmButton = modal.querySelector("#transfer-confirm");
  const close = () => modal.remove();

  function selectedStory() {
    return availableStories.find((story) => story.id === storySelect.value) ?? availableStories[0];
  }

  function selectedArc() {
    return selectedStory()?.arcs.find((arc) => arc.id === arcSelect.value) ?? selectedStory()?.arcs?.[0] ?? null;
  }

  function selectedPhase() {
    return selectedArc()?.phases.find((phase) => phase.id === phaseSelect.value) ?? selectedArc()?.phases?.[0] ?? null;
  }

  function renderSummary() {
    const story = selectedStory();
    const arc = selectedArc();
    const phase = selectedPhase();
    const sameSpot = story?.id === currentStoryId && arc?.id === currentArcId && phase?.id === currentPhaseId;
    summary.innerHTML = sameSpot
      ? "This chapter is already in that exact phase."
      : `Destination: <strong>${escapeHtml(story?.title ?? "-")}</strong> / <strong>${escapeHtml(arc?.title ?? "-")}</strong> / <strong>${escapeHtml(phase?.title ?? "-")}</strong>`;
    confirmButton.disabled = !story || !arc || !phase || sameSpot;
  }

  function fillPhases() {
    const arc = selectedArc();
    phaseSelect.innerHTML = (arc?.phases ?? [])
      .map((phase) => `<option value="${phase.id}" ${phase.id === currentPhaseId && arc.id === currentArcId ? "selected" : ""}>${escapeHtml(phase.title)}</option>`)
      .join("");
    renderSummary();
  }

  function fillArcs() {
    const story = selectedStory();
    arcSelect.innerHTML = (story?.arcs ?? [])
      .map((arc) => `<option value="${arc.id}" ${arc.id === currentArcId && story.id === currentStoryId ? "selected" : ""}>${escapeHtml(arc.title)}</option>`)
      .join("");
    fillPhases();
  }

  storySelect.innerHTML = availableStories
    .map((story) => `<option value="${story.id}" ${story.id === currentStoryId ? "selected" : ""}>${escapeHtml(story.title)}</option>`)
    .join("");

  storySelect.addEventListener("change", fillArcs);
  arcSelect.addEventListener("change", fillPhases);
  phaseSelect.addEventListener("change", renderSummary);

  modal.querySelector("#transfer-cancel").addEventListener("click", close);
  confirmButton.addEventListener("click", async () => {
    const phase = selectedPhase();
    const arc = selectedArc();
    if (!phase || !arc) {
      return;
    }

    await state.adapter.transferChapter(chapterId, arc.id, phase.id);
    close();
    state.saveStatus = "Chapter moved to a new story location.";
    return render();
  });

  fillArcs();
}

async function showLoginModal() {
  if (state.currentUser) {
    await state.authClient.signOut();
    persistSession(null);
    state.saveStatus = "Signed out.";
    state.authError = "";
    state.authErrorCode = "";
    return render();
  }

  if (state.authClient.mode === "firebase") {
    try {
      const user = await state.authClient.signIn();
      persistSession({
        id: user.uid,
        name: user.displayName || user.email || "Creator",
        email: user.email,
        mode: "firebase",
        structureView: "list",
      });
      state.authError = "";
      state.authErrorCode = "";
      state.saveStatus = "Signed in with Firebase.";
      return render();
    } catch (error) {
      console.error("Firebase sign-in failed:", error);
      state.saveStatus = "";
      state.authError = formatAuthError(error);
      state.authErrorCode = error?.code ? String(error.code) : "";
      return render();
    }
  }

  const modal = document.createElement("div");
  modal.className = "modal-backdrop";
  modal.innerHTML = `
    <div class="modal-card stack">
      <div>
        <h3>Log in</h3>
        <p class="muted">Local demo mode uses a simple profile so you can keep building right away.</p>
      </div>
      <input id="login-name" placeholder="Display name" value="Demo Creator" />
      <input id="login-email" placeholder="Email" value="demo@storyforge.local" />
      <div class="card-actions">
        <button class="primary-button" id="modal-login-submit">Continue</button>
        <button class="ghost-button" id="modal-login-cancel">Cancel</button>
      </div>
    </div>
  `;
  document.body.append(modal);

  modal.querySelector("#modal-login-cancel").addEventListener("click", () => modal.remove());
  modal.querySelector("#modal-login-submit").addEventListener("click", () => {
    const name = modal.querySelector("#login-name").value.trim() || "Creator";
    const email = modal.querySelector("#login-email").value.trim() || "local@storyforge.local";
    persistSession({
      id: `local-${name.toLowerCase().replaceAll(/\s+/g, "-")}`,
      name,
      email,
      mode: "local",
      structureView: "list",
    });
    modal.remove();
    state.saveStatus = "Signed in with a local demo profile.";
    state.authError = "";
    state.authErrorCode = "";
    render();
  });
}

function formatAuthError(error) {
  const code = error?.code ? String(error.code) : "";
  const message = error?.message ? String(error.message) : "Unknown sign-in error.";

  if (code === "auth/unauthorized-domain") {
    return "This site domain is not authorized in Firebase Auth. Add your local/dev domain and your GitHub Pages domain in Firebase Console > Authentication > Settings > Authorized domains.";
  }

  if (code === "auth/popup-closed-by-user") {
    return "The sign-in popup closed before Firebase completed the login. If it closes instantly every time, double-check Authorized domains and the Google sign-in provider setup.";
  }

  if (code === "auth/operation-not-allowed") {
    return "Google sign-in is not enabled for this Firebase project. Enable it in Firebase Console > Authentication > Sign-in method.";
  }

  if (code === "auth/invalid-api-key") {
    return "Your Firebase API key is invalid. Recheck the values in your `.env` file and restart the dev server.";
  }

  if (code === "auth/network-request-failed") {
    return "Firebase could not complete the sign-in request. Check your connection and any browser privacy extensions blocking popups or auth requests.";
  }

  if (code === "auth/invalid-credential" || code === "auth/internal-error") {
    return "Google returned an invalid popup credential. This usually means the Firebase Auth Google link for this account needs repair, or the browser Google session is corrupted.";
  }

  return code ? `${code}: ${message}` : message;
}

async function handleDrop(files) {
  const chapterId = state.route.params.chapterId;
  const chapter = await state.adapter.getChapter(chapterId);
  if (!chapter) {
    return;
  }

  const nextAssets = [...(chapter.assets ?? [])];

  for (const file of files) {
    const dataUrl = await readFileAsDataUrl(file);
    nextAssets.push({
      id: crypto.randomUUID(),
      name: file.name,
      type: file.type,
      size: file.size,
      dataUrl,
    });
  }

  const bodyInput = document.querySelector("#chapter-body-input");
  const appendix = nextAssets
    .slice((chapter.assets ?? []).length)
    .map((asset) => `\n![${asset.name}](${asset.dataUrl})`)
    .join("");

  await state.adapter.updateChapter(chapterId, {
    assets: nextAssets,
    body: `${bodyInput.value}${appendix}`,
  });

  state.dragActive = false;
  state.saveStatus = "Assets added to the chapter. In production these should upload to object storage instead of local state.";
  await render();
}

function isImgurHost(hostname) {
  return hostname === "imgur.com" || hostname === "www.imgur.com" || hostname === "i.imgur.com";
}

function isPixhostHost(hostname) {
  const normalized = hostname.replace(/^www\./i, "").toLowerCase();
  return normalized === "pixhost.to" || normalized === "pixhost.cc" || normalized === "pixho.st" || normalized.endsWith(".pixho.st");
}

function isPixhostShowUrl(parsed) {
  return isPixhostHost(parsed.hostname) && /^\/show\/\d+\/\d+_[^/]+$/i.test(parsed.pathname);
}

function hasImageExtension(parsed) {
  const fileName = parsed.pathname.split("/").filter(Boolean).pop() ?? "";
  return /\.(avif|gif|jpe?g|png|webp)$/i.test(fileName);
}

function getPixhostFullImageFromThumbnailUrl(parsed) {
  const normalizedHost = parsed.hostname.replace(/^www\./i, "").toLowerCase();
  const thumbnailMatch = normalizedHost.match(/^t(\d+)\.pixhost\.(?:to|cc)$/i);
  if (!thumbnailMatch) {
    return "";
  }

  const pathMatch = parsed.pathname.match(/^\/thumbs\/(\d+)\/(\d+)_(.+)$/i);
  if (!pathMatch) {
    return "";
  }

  const [, directoryId, imageId, fileName] = pathMatch;
  return `${parsed.protocol}//img${thumbnailMatch[1]}.pixhost.to/images/${directoryId}/${imageId}_${fileName}${parsed.search}`;
}

function getDisplayImageUrl(value) {
  try {
    const parsed = new URL(String(value ?? ""), window.location.href);
    if (/^https?:$/.test(parsed.protocol) && isImgurHost(parsed.hostname) && /^\/[^/]+$/.test(parsed.pathname) && hasImageExtension(parsed)) {
      parsed.hostname = "i.imgur.com";
      parsed.protocol = "https:";
    }
    return getPixhostFullImageFromThumbnailUrl(parsed) || parsed.toString();
  } catch {
    return String(value ?? "");
  }
}

function extractImageUrlFromPastedMarkup(value) {
  const source = String(value ?? "").trim();
  const patterns = [
    /\bsrc=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i,
    /\[img\]([^\[]+)\[\/img\]/i,
    /!\[[^\]]*\]\(([^)]+)\)/i,
  ];

  for (const pattern of patterns) {
    const match = source.match(pattern);
    const candidate = match?.[1] ?? match?.[2] ?? match?.[3] ?? "";
    if (candidate) {
      return candidate.trim();
    }
  }

  const urls = source.match(/https?:\/\/[^\s"'<>[\]()]+/gi) ?? [];
  return urls.find((candidate) => {
    try {
      return hasImageExtension(new URL(candidate));
    } catch {
      return false;
    }
  }) ?? source;
}

function getPixhostDirectImageFromDocument(doc, baseUrl) {
  const selectors = [
    "img.image-img",
    "img#image",
    ".image-img",
    ".image-show img",
    "#show_image img",
    'meta[property="og:image"]',
    'meta[name="twitter:image"]',
    'img[src*="pixhost"]',
    'img[src*="pixho.st"]',
  ];

  for (const selector of selectors) {
    const node = doc.querySelector(selector);
    const rawUrl = node?.getAttribute("src") ?? node?.getAttribute("content");
    if (!rawUrl || rawUrl.startsWith("data:")) {
      continue;
    }

    try {
      const candidate = new URL(rawUrl, baseUrl);
      if (hasImageExtension(candidate) || isPixhostHost(candidate.hostname)) {
        return candidate.toString();
      }
    } catch {
      // Ignore malformed candidates and keep checking the page.
    }
  }

  return "";
}

async function resolvePixhostShowUrl(parsed) {
  let response;
  try {
    response = await fetch(parsed.toString(), { credentials: "include" });
  } catch {
    throw new Error("Pixhost page could not be opened by the browser. Paste Pixhost's Forum small image, HTML small image, or direct image link instead.");
  }

  if (!response.ok) {
    throw new Error("Pixhost page could not be opened. Paste Pixhost's Forum small image, HTML small image, or direct image link instead.");
  }

  const html = await response.text();
  const doc = new DOMParser().parseFromString(html, "text/html");
  const directUrl = getPixhostDirectImageFromDocument(doc, parsed.toString());
  if (!directUrl) {
    throw new Error("Pixhost page could not be converted to a direct image. Paste Pixhost's Forum small image, HTML small image, or direct image link instead.");
  }

  return directUrl;
}

async function normalizeExternalImageUrl(value) {
  const url = extractImageUrlFromPastedMarkup(value);
  if (!url) {
    throw new Error("Add an image URL first.");
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("That image URL is not valid.");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Use an http or https image URL.");
  }

  const fileName = parsed.pathname.split("/").filter(Boolean).pop() ?? "";
  const hasExtension = /\.[a-z0-9]{2,5}$/i.test(fileName);
  if (isImgurHost(parsed.hostname) && fileName && !hasExtension) {
    parsed.pathname = `${parsed.pathname}.png`;
  }

  const pixhostFullImageUrl = getPixhostFullImageFromThumbnailUrl(parsed);
  if (pixhostFullImageUrl) {
    return pixhostFullImageUrl;
  }

  if (isPixhostShowUrl(parsed)) {
    return resolvePixhostShowUrl(parsed);
  }

  return parsed.toString();
}

async function addExternalAsset(chapterId) {
  const chapter = await state.adapter.getChapter(chapterId);
  if (!chapter) {
    throw new Error("Chapter not found.");
  }

  const nameInput = document.querySelector("#asset-name-input");
  const urlInput = document.querySelector("#asset-url-input");
  const titleInput = document.querySelector("#chapter-title-input");
  const bodyInput = document.querySelector("#chapter-body-input");

  const name = nameInput?.value.trim() || "image";
  const url = await normalizeExternalImageUrl(urlInput?.value ?? "");
  const nextAsset = {
    id: crypto.randomUUID(),
    name,
    type: "image/external",
    url,
  };

  const nextAssets = [...(chapter.assets ?? []), nextAsset];

  await state.adapter.updateChapter(chapterId, {
    title: titleInput?.value.trim() || chapter.title || "Untitled Chapter",
    body: bodyInput?.value ?? chapter.body ?? "",
    assets: nextAssets,
  });

  if (nameInput) {
    nameInput.value = "";
  }
  if (urlInput) {
    urlInput.value = "";
  }

  state.saveStatus = "External image link added to the chapter assets.";
  await render();
}

function renderExportChapterHtml(story, arc, phase, chapter) {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(chapter.title || "Untitled Chapter")}</title>
  <style>
    body { margin: 0; padding: 48px; background: #120f0d; color: #eadfc8; font-family: Georgia, serif; line-height: 1.85; }
    main { max-width: 900px; margin: 0 auto; }
    h1, h2, h3 { color: #d3a24d; }
    img { max-width: 100%; border-radius: 12px; }
    .meta { color: #b8a88e; margin-bottom: 28px; }
    .draft { display: inline-block; padding: 4px 9px; border: 1px solid #8f6230; border-radius: 999px; color: #e2bd7a; }
  </style>
</head>
<body>
  <main>
    <div class="meta">${escapeHtml(story.title)} / ${escapeHtml(arc.title)} / ${escapeHtml(phase.title)} ${isChapterPublished(chapter) ? "" : '<span class="draft">Draft</span>'}</div>
    <h1>${escapeHtml(chapter.title || "Untitled Chapter")}</h1>
    ${renderChapterBody(chapter, "")}
  </main>
</body>
</html>`;
}

async function exportStoryArchive(storyId) {
  const story = await state.adapter.getStory(storyId);
  if (!story) {
    throw new Error("Story not found.");
  }

  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const storyFolder = zip.folder(sanitizeFileName(story.title, "Story"));
  const linked = story.arcs.some(arc => arc.phases?.some(phase => phase.chapters?.some(c => c.characters?.some(r => r.librarySkinId))));
  const library = linked ? await state.adapter.getLibrary() : null;

  story.arcs.forEach((arc, arcIndex) => {
    const arcFolder = storyFolder.folder(`${String(arcIndex + 1).padStart(2, "0")} - ${sanitizeFileName(arc.title, "Arc")}`);
    (arc.phases ?? []).forEach((phase, phaseIndex) => {
      const phaseFolder = arcFolder.folder(`${String(phaseIndex + 1).padStart(2, "0")} - ${sanitizeFileName(phase.title, "Phase")}`);
      (phase.chapters ?? []).forEach((chapter, chapterIndex) => {
        const fileName = `${String(chapterIndex + 1).padStart(2, "0")} - ${sanitizeFileName(chapter.title, "Chapter")}.html`;
        const copy = library ? { ...chapter, characters: chapter.characters.map(r => resolveRecord(r, library)) } : chapter;
        phaseFolder.file(fileName, renderExportChapterHtml(story, arc, phase, copy));
      });
    });
  });

  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(blob, `${sanitizeFileName(story.title, "story-export")}.zip`);
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  document.body.append(helper);
  helper.select();
  document.execCommand("copy");
  helper.remove();
}

async function deleteChapterAsset(chapterId, assetIndex) {
  const chapter = await state.adapter.getChapter(chapterId);
  if (!chapter) {
    throw new Error("Chapter not found.");
  }

  const assets = [...(chapter.assets ?? [])];
  if (assetIndex < 0 || assetIndex >= assets.length) {
    throw new Error("Image could not be found.");
  }

  assets.splice(assetIndex, 1);

  const titleInput = document.querySelector("#chapter-title-input");
  const bodyInput = document.querySelector("#chapter-body-input");

  await state.adapter.updateChapter(chapterId, {
    title: titleInput?.value.trim() || chapter.title || "Untitled Chapter",
    body: bodyInput?.value ?? chapter.body ?? "",
    assets,
  });

  state.saveStatus = "Image removed from chapter assets.";
  await render();
}

function replaceWordImagePlaceholder(body, imageIndex, imageUrl) {
  const imageHtml = `<img src="${escapeHtml(imageUrl)}" alt="word-image-${imageIndex}" />`;
  const source = String(body ?? "");
  const modernPattern = new RegExp(`<div\\b(?=[^>]*data-word-image-placeholder=["']${imageIndex}["'])[^>]*>[\\s\\S]*?<\\/div>`, "i");
  if (modernPattern.test(source)) {
    return source.replace(modernPattern, imageHtml);
  }

  const legacyPattern = new RegExp(`<[^>]+>[^<]*\\[IMAGE\\s+${imageIndex}\\s+HERE\\][\\s\\S]*?<\\/[^>]+>`, "i");
  if (legacyPattern.test(source)) {
    return source.replace(legacyPattern, imageHtml);
  }

  return source.replace(new RegExp(`\\[IMAGE\\s+${imageIndex}\\s+HERE\\]`, "i"), imageHtml);
}

async function applyWordImageReplacement(chapterId, imageIndex) {
  const chapter = await state.adapter.getChapter(chapterId);
  if (!chapter) {
    throw new Error("Chapter not found.");
  }

  const input = document.querySelector(`[data-word-image-url="${imageIndex}"]`);
  const url = await normalizeExternalImageUrl(input?.value ?? "");
  const nextBody = replaceWordImagePlaceholder(chapter.body ?? "", imageIndex, url);

  await state.adapter.updateChapter(chapterId, {
    body: nextBody,
    renderMode: "html",
    htmlBackground: getEditorChapterDraft().htmlBackground,
  });

  state.saveStatus = `IMAGE ${imageIndex} replaced.`;
  await render();
}

async function syncUserProfile() {
  const user = getUser();
  if (!user?.id) {
    return;
  }

  const profile = await state.adapter.getUserProfile?.(user.id);
  if (profile) {
    persistSession({
      ...user,
      name: profile.name || user.name,
      email: profile.email || user.email,
      penName: profile.penName ?? "",
      structureView: profile.structureView ?? user.structureView ?? "list",
      readerSettings: profile.readerSettings ?? user.readerSettings ?? getReaderSettings(user),
    });
  }
}

function confirmDelete(label) {
  return window.confirm(`Are you sure you want to delete this ${label}? This cannot be undone.`);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

document.addEventListener("click", async (event) => {
  const actionTarget = event.target.closest("[data-action]");
  if (!actionTarget) {
    return;
  }

  const action = actionTarget.dataset.action;

  if (action === "jump-to-chapter-preview") {
    const preview = appRoot.querySelector(".preview-pane");
    preview.focus({ preventScroll: true });
    preview.scrollIntoView({ block: "start" });
    return;
  }

  if (action === "open-cinematic-editor") {
    const options = { chapterReader: true, characters: buildDialogCharacterMap(state.editorCharacters) };
    const cover = document.querySelector("#chapter-cover-input")?.value.trim();
    openCinematicEditor({
      source: document.querySelector("#chapter-body-input"),
      title: document.querySelector("#chapter-title-input").value,
      cover: cover ? getDisplayImageUrl(cover) : "",
      render: text => renderMarkdown(text, options),
      save: report => saveEditorChapter(document.querySelector('.editor-page-actions [data-action="save-chapter"]'), report),
    });
    return;
  }

  if (action === "open-cinematic-mode") {
    enterChapterCinema(actionTarget);
    return;
  }

  if (action === "sign-in-redirect") {
    state.saveStatus = "Opening full-page Google sign-in...";
    state.authError = "";
    state.authErrorCode = "";
    await state.authClient.signInWithRedirect?.();
    return render();
  }

  if (action === "play-music-cue") {
    const trackId = actionTarget.dataset.musicTrigger;
    if (trackId) {
      playSoundtrackById(trackId, {
        source: "button",
        cueIndex: Number(actionTarget.dataset.musicCueIndex ?? -1),
      });
    }
    return;
  }

  if (action === "stop-music-cue") {
    const type = String(actionTarget.dataset.musicEnd ?? "").trim().toLowerCase();
    if (["soundtrack", "ambience"].includes(type)) {
      stopSoundtrackAtMarker(type, Number(actionTarget.dataset.musicCueIndex ?? -1));
    }
    return;
  }

  if (action === "toggle-login") {
    return showLoginModal();
  }

  if (action === "open-settings") {
    return navigate("/settings");
  }

  if (action === "apply-story-filters") {
    const q = document.querySelector("#story-search").value.trim();
    const tag = document.querySelector("#story-tag-filter").value;
    return navigate(`/creator${q || tag ? `?${new URLSearchParams({ q, tag }).toString()}` : ""}`);
  }

  if (action === "create-story") {
    const user = getUser();
    if (!user) {
      state.saveStatus = "Sign in first to create stories in Firebase mode.";
      return showLoginModal();
    }
    const story = await state.adapter.createStory({
      creatorId: user.id,
      creatorName: getDisplayName(user),
      title: "Untitled Story",
      tags: ["draft"],
      visibility: "private",
    });
    return navigate(`/stories/${story.id}`);
  }

  if (action === "save-story-settings") {
    const storyId = actionTarget.dataset.storyId;
    const story = await state.adapter.getStory(storyId);
    const values = await readStoryFormValues(story);
    await state.adapter.updateStory(storyId, values);
    state.saveStatus = "Story details saved.";
    return render();
  }

  if (action === "add-story-editor") {
    const email = window.prompt("Editor Gmail address");
    if (email === null) {
      return;
    }
    if (!email.trim()) {
      state.saveStatus = "Enter an editor email first.";
      return render();
    }
    const userEmail = normalizeEmail(getUser()?.email);
    const editorEmail = normalizeEmail(email);
    if (userEmail && userEmail === editorEmail) {
      state.saveStatus = "You are already the author of this story.";
      return render();
    }

    await state.adapter.addStoryEditor(actionTarget.dataset.storyId, email);
    state.saveStatus = `Editor added: ${editorEmail}`;
    return render();
  }

  if (action === "remove-story-editor") {
    const email = actionTarget.dataset.editorEmail ?? "";
    if (!email) {
      state.saveStatus = "Editor email could not be found.";
      return render();
    }

    await state.adapter.removeStoryEditor(actionTarget.dataset.storyId, email);
    state.saveStatus = `Editor removed: ${normalizeEmail(email)}`;
    return render();
  }

  if (action === "export-story") {
    try {
      state.saveStatus = "Preparing story export...";
      const statusNode = document.querySelector(".notice .muted");
      if (statusNode) {
        statusNode.textContent = state.saveStatus;
      }
      await exportStoryArchive(actionTarget.dataset.storyId);
      state.saveStatus = "Story export downloaded.";
    } catch (error) {
      state.saveStatus = `Export failed: ${String(error.message || error)}`;
    }
    return render();
  }

  if (action === "open-story-transfer") {
    const query = getRouteQuery();
    query.set("transfer", "1");
    return navigate(`/stories/${actionTarget.dataset.storyId}?${query.toString()}`);
  }

  if (action === "close-story-transfer") {
    const query = getRouteQuery();
    query.delete("transfer");
    const nextQuery = query.toString();
    return navigate(`/stories/${actionTarget.dataset.storyId}${nextQuery ? `?${nextQuery}` : ""}`);
  }

  if (action === "submit-story-transfer") {
    const user = getUser();
    if (!user?.email) {
      state.saveStatus = "Sign in with an email address before transferring ownership.";
      return render();
    }

    const email = document.querySelector("#story-transfer-email-input")?.value.trim() ?? "";
    const confirmation = document.querySelector("#story-transfer-confirm-input")?.value.trim() ?? "";
    if (!email) {
      state.saveStatus = "Enter the recipient Gmail address first.";
      return render();
    }
    if (email.toLowerCase() === String(user.email).trim().toLowerCase()) {
      state.saveStatus = "You cannot transfer a story to your own email.";
      return render();
    }
    if (confirmation !== "TRANSFER") {
      state.saveStatus = "Type TRANSFER exactly to confirm ownership transfer.";
      return render();
    }

    await state.adapter.requestStoryTransfer(actionTarget.dataset.storyId, email, {
      id: user.id,
      name: getDisplayName(user),
      email: user.email,
    });
    state.saveStatus = "Ownership transfer request sent. The story stays with you until the recipient accepts.";
    const query = getRouteQuery();
    query.delete("transfer");
    const nextQuery = query.toString();
    return navigate(`/stories/${actionTarget.dataset.storyId}${nextQuery ? `?${nextQuery}` : ""}`);
  }

  if (action === "cancel-story-transfer") {
    await state.adapter.cancelStoryTransfer(actionTarget.dataset.storyId);
    state.saveStatus = "Ownership transfer cancelled.";
    return render();
  }

  if (action === "accept-story-transfer") {
    const user = getUser();
    try {
      await state.adapter.acceptStoryTransfer(actionTarget.dataset.storyId, {
        id: user.id,
        name: user.name,
        email: user.email,
        penName: user.penName ?? "",
      });
      state.saveStatus = "Story ownership transferred to you.";
      return navigate("/creator");
    } catch (error) {
      state.saveStatus = `Transfer accept failed: ${String(error?.message || error)}`;
      return render();
    }
  }

  if (action === "decline-story-transfer") {
    const user = getUser();
    try {
      await state.adapter.declineStoryTransfer(actionTarget.dataset.storyId, user.email);
      state.saveStatus = "Ownership transfer declined.";
      return render();
    } catch (error) {
      state.saveStatus = `Transfer decline failed: ${String(error?.message || error)}`;
      return render();
    }
  }

  if (action === "create-arc") {
    const storyId = actionTarget.dataset.storyId;
    const arc = await state.adapter.createArc(storyId, `Arc ${Math.floor(Math.random() * 90 + 10)}`);
    return navigate(`/stories/${storyId}/arcs/${arc.id}`);
  }

  if (action === "save-arc-title") {
    const arc = await state.adapter.getArc(actionTarget.dataset.arcId);
    await state.adapter.updateArc(actionTarget.dataset.arcId, {
      title: document.querySelector("#arc-title-input").value.trim() || "Untitled Arc",
      ...await readCoverFormValues("arc-cover-input", "arc-cover-mode-input", arc),
    });
    state.saveStatus = "Arc details saved.";
    return render();
  }

  if (action === "character-library") {
    const id = actionTarget.dataset.chapterId;
    if (state.authClient.mode === "firebase") await state.authClient.auth.authStateReady();
    const chapter = id ? await state.adapter.getChapter(id) : null;
    if (id && (!chapter || state.route.params.chapterId !== id)) return;
    return openLibrary({
      adapter: state.adapter, admin: isAdmin() || state.adapter.mode === "local",
      user: state.authClient.auth?.currentUser, canEditStory, renderDialogueBox,
      signedIn: Boolean(state.authClient.auth?.currentUser),
      onLogin: id ? null : async () => {
        const result = await state.authClient.signIn();
        if (!result?.emailVerified || !isAdminEmail(result.email)) {
          throw new Error("This account can browse the library. Choose the verified site administrator account to manage it.");
        }
      },
      onClose: () => {
        if (!id && getRouteQuery().get("library") === "1") {
          const url = new URL(location.href);
          const q = getRouteQuery();
          q.delete("library");
          url.hash = "/creator" + (q.size ? "?" + q : "");
          history.replaceState(history.state, "", url);
        }
      },
      escapeHtml, imageUrl: getDisplayImageUrl, normalizeUrl: normalizeExternalImageUrl,
      makeId: makeClientId, recordId: actionTarget.dataset.characterRecordId,
      records: chapter?.characters ?? [],
      onChange: chapter ? library => {
        state.editorCharacters = state.editorCharacters.map(r => resolveRecord(r, library));
        document.querySelector(".character-panel").outerHTML = renderCharacterPanel({
          ...chapter, characters: state.editorCharacters, resolvedLibrary: library,
        });
        updateChapterPreviewFromEditor();
      } : null,
      onAssign: chapter ? async records => {
        if (state.route.params.chapterId !== id) throw new Error("Chapter changed. Reopen the library.");
        const patch = await getChapterEditorPatch(chapter, {characters: records});
        await state.adapter.updateChapter(id, patch);
        state.saveStatus = "Library skin linked to chapter.";
        await render();
      } : null,
    });
  }

  if (action === "export-characters") {
    const status = document.querySelector("#character-transfer-status");
    const payload = {
      format: "ulunavir-characters",
      version: 1,
      characters: state.editorCharacters.map((character) => ({
        ...libraryLink(character),
        dialogId: character.dialogId ?? character.name,
        displayName: character.displayName ?? character.name,
        mainColor: character.mainColor,
        secondaryColor: character.secondaryColor,
        portraitUrl: character.portraitUrl ?? "",
      })),
    };
    try {
      await copyTextToClipboard(JSON.stringify(payload, null, 2));
      if (status) status.textContent = `${payload.characters.length} character(s) copied to clipboard.`;
    } catch (error) {
      if (status) status.textContent = `Export failed: ${String(error.message || error)}`;
    }
    return;
  }

  if (action === "open-character-import") {
    const panel = document.querySelector("#character-import-panel");
    const input = document.querySelector("#character-import-input");
    if (!panel || !input) return;
    panel.hidden = false;
    input.focus();
    if (!input.value && navigator.clipboard?.readText) {
      try {
        input.value = await navigator.clipboard.readText();
      } catch (error) {
        // Manual paste remains available when clipboard access is denied.
      }
    }
    return;
  }

  if (action === "cancel-character-import") {
    const panel = document.querySelector("#character-import-panel");
    if (panel) panel.hidden = true;
    return;
  }

  if (action === "import-characters") {
    const status = document.querySelector("#character-transfer-status");
    try {
      const chapter = await state.adapter.getChapter(actionTarget.dataset.chapterId);
      const text = document.querySelector("#character-import-input")?.value.trim() ?? "";
      const result = mergeImportedCharacters(text, chapter.characters ?? []);
      await state.adapter.updateChapter(chapter.id, await getChapterEditorPatch(chapter, {
        characters: result.characters,
      }));
      state.saveStatus = `Characters imported: ${result.added} added, ${result.updated} updated.`;
      return render();
    } catch (error) {
      if (status) status.textContent = `Import failed: ${String(error.message || error)}`;
    }
    return;
  }

  if (action === "edit-character") {
    const recordInput = document.querySelector("#character-record-id-input");
    const displayNameInput = document.querySelector("#character-display-name-input");
    const dialogIdInput = document.querySelector("#character-dialog-id-input");
    const mainColorInput = document.querySelector("#character-main-color-input");
    const secondaryColorInput = document.querySelector("#character-secondary-color-input");
    const saveButton = document.querySelector("#save-character-button");
    const cancelButton = document.querySelector("#cancel-character-edit-button");
    if (!recordInput || !displayNameInput || !dialogIdInput || !mainColorInput || !secondaryColorInput) {
      return;
    }

    recordInput.value = actionTarget.dataset.characterRecordId ?? "";
    displayNameInput.value = actionTarget.dataset.characterDisplayName ?? "";
    dialogIdInput.value = actionTarget.dataset.characterDialogId ?? "";
    const portraitInput = document.querySelector("#character-portrait-input");
    if (portraitInput) portraitInput.value = actionTarget.dataset.characterPortraitUrl ?? "";
    mainColorInput.value = normalizeCharacterColor(actionTarget.dataset.characterMainColor, "#8f5f35");
    secondaryColorInput.value = normalizeCharacterColor(actionTarget.dataset.characterSecondaryColor, "#d7b56d");
    if (saveButton) saveButton.textContent = "Save & link appearance";
    if (cancelButton) cancelButton.hidden = false;
    displayNameInput.focus();
    document.querySelector(".character-panel")?.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  if (action === "cancel-character-edit") {
    const recordInput = document.querySelector("#character-record-id-input");
    const displayNameInput = document.querySelector("#character-display-name-input");
    const dialogIdInput = document.querySelector("#character-dialog-id-input");
    const mainColorInput = document.querySelector("#character-main-color-input");
    const secondaryColorInput = document.querySelector("#character-secondary-color-input");
    const saveButton = document.querySelector("#save-character-button");
    if (recordInput) recordInput.value = "";
    if (displayNameInput) displayNameInput.value = "";
    if (dialogIdInput) dialogIdInput.value = "";
    const portraitInput = document.querySelector("#character-portrait-input");
    if (portraitInput) portraitInput.value = "";
    if (mainColorInput) mainColorInput.value = "#8f5f35";
    if (secondaryColorInput) secondaryColorInput.value = "#d7b56d";
    if (saveButton) saveButton.textContent = "Add character";
    actionTarget.hidden = true;
    return;
  }

  if (action === "add-character") {
    const chapter = await state.adapter.getChapter(actionTarget.dataset.chapterId);
    const editingRecordId = document.querySelector("#character-record-id-input")?.value ?? "";
    const displayName = document.querySelector("#character-display-name-input")?.value.trim() ?? "";
    const dialogId = document.querySelector("#character-dialog-id-input")?.value.trim() ?? "";
    if (!displayName || !dialogId) {
      state.saveStatus = "Enter both a display name and a dialogue ID.";
      return render();
    }
    if (!/^[a-z0-9_-]+$/i.test(dialogId)) {
      state.saveStatus = "Dialogue IDs can only contain letters, numbers, hyphens, and underscores.";
      return render();
    }

    const mainColor = normalizeCharacterColor(
      document.querySelector("#character-main-color-input")?.value,
      "#8f5f35",
    );
    const secondaryColor = normalizeCharacterColor(
      document.querySelector("#character-secondary-color-input")?.value,
      "#d7b56d",
    );
    const characterKey = normalizeCharacterKey(dialogId);
    const duplicate = (chapter.characters ?? []).find(
      (character) => character.id !== editingRecordId
        && normalizeCharacterKey(character.dialogId ?? character.name) === characterKey,
    );
    if (duplicate) {
      state.saveStatus = `The dialogue ID ${dialogId} is already used by another character.`;
      return render();
    }

    const existing = editingRecordId
      ? (chapter.characters ?? []).find((character) => character.id === editingRecordId)
      : null;
    if (editingRecordId && !existing) {
      state.saveStatus = "That character is no longer available. Reload and try again.";
      return render();
    }

    const rawPortraitUrl = document.querySelector("#character-portrait-input")?.value.trim() ?? "";
    let portraitUrl = "";
    try {
      portraitUrl = rawPortraitUrl ? await normalizeExternalImageUrl(rawPortraitUrl) : "";
    } catch (error) {
      const statusNode = document.querySelector(".character-syntax");
      if (statusNode) statusNode.textContent = `Portrait image: ${String(error.message || error)}`;
      return;
    }

    const previousDialogId = existing?.dialogId ?? existing?.name ?? "";
    if (existing && normalizeCharacterKey(previousDialogId) !== characterKey) {
      const bodyInput = document.querySelector("#chapter-body-input");
      if (bodyInput instanceof HTMLTextAreaElement) {
        bodyInput.value = renameSpeaker(bodyInput.value, previousDialogId, dialogId);
        bodyInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }

    const unchangedLook = existing && existing.displayName === displayName && existing.portraitUrl === portraitUrl
      && existing.mainColor.toLowerCase() === mainColor.toLowerCase()
      && existing.secondaryColor.toLowerCase() === secondaryColor.toLowerCase();
    const characters = existing
      ? (chapter.characters ?? []).map((character) => (
        character.id === existing.id
          ? { ...(unchangedLook ? libraryLink(existing) : {}), id: character.id, dialogId, displayName, portraitUrl, mainColor, secondaryColor }
          : character
      ))
      : [...(chapter.characters ?? []), {
        id: makeClientId("character"),
        dialogId,
        displayName,
        portraitUrl,
        mainColor,
        secondaryColor,
      }];

    try {
      await state.adapter.updateChapter(chapter.id, await getChapterEditorPatch(chapter, { characters }));
    } catch (error) {
      document.querySelector(".character-syntax").textContent = error.message;
      return;
    }
    state.saveStatus = existing
      ? `${displayName}'s character settings and dialogue references were updated.`
      : `${displayName} was added with the dialogue ID ${dialogId}.`;
    return render();
  }

  if (action === "open-shared") {
    const textarea = document.querySelector("#chapter-body-input");
    if (!textarea || textarea.disabled) return;
    const dialog = document.createElement("dialog");
    dialog.className = "cast-library shared-picker";
    dialog.setAttribute("aria-label", "Shared dialogue");
    dialog.append(document.querySelector("#shared-template").content.cloneNode(true));
    appRoot.append(dialog);
    const ids = new Set();
    const form = dialog.querySelector("form");
    const marker = () => "[dialog:" + [...ids].join(",") + "]";
    dialog.onclose = () => dialog.remove();
    form.querySelector('[type="button"]').onclick = () => dialog.close();
    form.onchange = ({target}) => {
      if (target.checked) ids.add(target.value);
      else ids.delete(target.value);
      form.querySelector("output").value = ids.size ? marker() : "";
      form.querySelector('[type="submit"]').disabled = ids.size < 2;
    };
    form.onsubmit = event => {
      event.preventDefault();
      if (ids.size < 2) return;
      const selected = textarea.value.slice(textarea.selectionStart, textarea.selectionEnd);
      const prefix = marker() + " ";
      dialog.close();
      insertTextIntoTextarea(textarea, selected.trim() ? selected.split("\n").map(line => line.trim() ? prefix + line : line).join("\n") : prefix);
    };
    dialog.showModal();
    return;
  }

  if (action === "open-npc" || action === "close-npc") {
    if (action === "close-npc") return actionTarget.closest("dialog").close();
    const textarea = document.querySelector("#chapter-body-input");
    if (!textarea || textarea.disabled) return;
    const dialog = document.createElement("dialog");
    dialog.id = "npc-dialog";
    dialog.className = "cast-library";
    dialog.setAttribute("aria-labelledby", "npc-heading");
    dialog.append(document.querySelector("#npc-template").content.cloneNode(true));
    appRoot.append(dialog);
    dialog.onclose = () => dialog.remove();
    const form = dialog.querySelector("form");
    const input = form.elements.npcName;
    input.oninput = () => input.setCustomValidity("");
    form.onsubmit = event => {
      event.preventDefault();
      let marker;
      try { marker = npcMarker(input.value); }
      catch (error) {
        input.setCustomValidity(error.message);
        input.reportValidity();
        return;
      }
      const selected = textarea.value.slice(textarea.selectionStart, textarea.selectionEnd);
      const text = selected.split("\n").map(line => line.trim() ? marker + " " + line : line).join("\n");
      dialog.close();
      insertTextIntoTextarea(textarea, selected.trim() ? text : marker + " ");
    };
    dialog.showModal();
    input.select();
    return;
  }

  if (action === "insert-dialog-marker") {
    const textarea = document.querySelector("#chapter-body-input");
    if (!(textarea instanceof HTMLTextAreaElement) || textarea.disabled) {
      state.saveStatus = "Dialogue markers can only be inserted in Markdown Mode.";
      return render();
    }
    const dialogId = actionTarget.dataset.characterId ?? "character";
    insertTextIntoTextarea(textarea, `[dialog: ${dialogId}] `);
    state.saveStatus = `Inserted a dialogue block for ${dialogId}.`;
    const statusNode = document.querySelector(".notice.mono");
    if (statusNode) {
      statusNode.textContent = state.saveStatus;
    }
    return;
  }

  if (action === "copy-dialog-marker") {
    const dialogId = actionTarget.dataset.characterId ?? "character";
    const marker = `[dialog: ${dialogId}] `;
    try {
      await copyTextToClipboard(marker);
      state.saveStatus = `Copied dialogue marker for ${dialogId}.`;
    } catch (error) {
      state.saveStatus = `Copy failed. Use this marker manually: ${marker}`;
    }
    const statusNode = document.querySelector(".notice.mono");
    if (statusNode) {
      statusNode.textContent = state.saveStatus;
    }
    return;
  }

  if (action === "delete-character") {
    if (!confirmDelete("character")) {
      return;
    }
    const chapter = await state.adapter.getChapter(actionTarget.dataset.chapterId);
    const characters = (chapter.characters ?? []).filter(
      (character) => character.id !== actionTarget.dataset.characterId,
    );
    state.editorCharacters = characters;
    await state.adapter.updateChapter(chapter.id, await getChapterEditorPatch(chapter, { characters }));
    state.saveStatus = "Character removed. Existing dialogue text was kept and will use neutral colors.";
    return render();
  }

  if (action === "add-soundtrack") {
    const chapter = await state.adapter.getChapter(actionTarget.dataset.chapterId);
    const label = document.querySelector("#soundtrack-label-input")?.value.trim() ?? "";
    const url = document.querySelector("#soundtrack-url-input")?.value.trim() ?? "";
    const trackType = normalizeAudioTrackType(document.querySelector("#soundtrack-track-type-input")?.value);
    const parsed = parseSoundtrackEntry({ id: makeClientId("soundtrack"), label, url, trackType, volumeMultiplier: 100 });
    if (!parsed) {
      state.saveStatus = "Please enter a valid YouTube link or direct MP3 URL.";
      return render();
    }
    const soundtracks = [...(chapter.soundtracks ?? []), {
      id: parsed.id,
      label: parsed.label,
      url: parsed.url,
      trackType: parsed.trackType,
      volumeMultiplier: parsed.volumeMultiplier,
    }];
    await state.adapter.updateChapter(chapter.id, await getChapterEditorPatch(chapter, { soundtracks }));
    state.saveStatus = "Soundtrack added.";
    return render();
  }

  if (action === "copy-soundtrack-marker") {
    const marker = `[music: ${actionTarget.dataset.soundtrackId}]`;
    try {
      await copyTextToClipboard(marker);
      state.saveStatus = `Copied music cue: ${marker}`;
    } catch (error) {
      state.saveStatus = `Copy failed. Use this cue manually: ${marker}`;
    }
    const statusNode = document.querySelector(".notice.mono");
    if (statusNode) {
      statusNode.textContent = state.saveStatus;
    }
    return;
  }

  if (action === "preview-soundtrack") {
    const trackId = actionTarget.dataset.soundtrackId;
    const track = Object.values(state.soundtrack.queues).flat().find((entry) => entry.id === trackId);
    if (!track) {
      state.saveStatus = "This audio track is not available for preview.";
      return render();
    }

    const channel = getAudioChannel(track.trackType);
    if (channel.activeKey === track.id && !channel.paused) {
      pauseCurrentSoundtrack(track.trackType);
      setSoundtrackStatus(track.trackType, `Preview stopped: ${track.label}`);
      return;
    }

    playSoundtrackById(track.id, { source: "button" });
    setSoundtrackStatus(track.trackType, `Previewing: ${track.label}`);
    return;
  }

  if (action === "delete-soundtrack") {
    const chapter = await state.adapter.getChapter(actionTarget.dataset.chapterId);
    await state.adapter.updateChapter(chapter.id, await getChapterEditorPatch(chapter, {
      soundtracks: (chapter.soundtracks ?? []).filter((track) => track.id !== actionTarget.dataset.soundtrackId),
    }));
    state.saveStatus = "Soundtrack removed.";
    return render();
  }

  if (action === "add-video") {
    const chapter = await state.adapter.getChapter(actionTarget.dataset.chapterId);
    const label = document.querySelector("#video-label-input")?.value.trim() ?? "";
    const url = document.querySelector("#video-url-input")?.value.trim() ?? "";
    const parsed = parseVideoEntry({ id: makeClientId("video"), label, url });
    if (!parsed) {
      state.saveStatus = "Please enter a valid YouTube video link.";
      return render();
    }
    const draft = getEditorChapterDraft();
    await state.adapter.updateChapter(chapter.id, {
      title: document.querySelector("#chapter-title-input")?.value.trim() || chapter.title || "Untitled Chapter",
      body: draft.body,
      published: document.querySelector("#chapter-published-input")?.checked ?? isChapterPublished(chapter),
      dmNotes: document.querySelector("#chapter-dm-notes-input")?.value ?? chapter.dmNotes ?? "",
      renderMode: draft.renderMode,
      htmlBackground: draft.htmlBackground,
      videos: [...(chapter.videos ?? []), { id: parsed.id, label: parsed.label, url: parsed.url }],
    });
    state.saveStatus = "Video added. Copy its embed marker into the chapter.";
    return render();
  }

  if (action === "copy-video-marker") {
    const marker = `[video: ${actionTarget.dataset.videoId}]`;
    try {
      await copyTextToClipboard(marker);
      state.saveStatus = `Copied video embed: ${marker}`;
    } catch (error) {
      state.saveStatus = `Copy failed. Use this marker manually: ${marker}`;
    }
    const statusNode = document.querySelector(".notice.mono");
    if (statusNode) {
      statusNode.textContent = state.saveStatus;
    }
    return;
  }

  if (action === "delete-video") {
    const chapter = await state.adapter.getChapter(actionTarget.dataset.chapterId);
    await state.adapter.updateChapter(chapter.id, {
      videos: (chapter.videos ?? []).filter((video) => video.id !== actionTarget.dataset.videoId),
    });
    state.saveStatus = "Video removed.";
    return render();
  }

  if (action === "move-arc-up" || action === "move-arc-down") {
    const story = await state.adapter.getStory(actionTarget.dataset.storyId);
    const index = Number(actionTarget.dataset.index);
    const delta = action === "move-arc-up" ? -1 : 1;
    await state.adapter.reorderArcs(story.id, swap(story.arcIds, index, index + delta));
    return render();
  }

  if (action === "create-chapter") {
    const chapter = await state.adapter.createChapter(actionTarget.dataset.arcId, "Untitled Chapter");
    return navigate(`/stories/${actionTarget.dataset.storyId}/arcs/${actionTarget.dataset.arcId}/chapters/${chapter.id}`);
  }

  if (action === "open-chapter-import") {
    document.querySelector("#arc-chapter-import")?.click();
    return;
  }

  if (action === "create-phase") {
    const title = window.prompt("Phase title", "New Phase");
    if (title === null) {
      return;
    }
    await state.adapter.createPhase(actionTarget.dataset.arcId, title);
    state.saveStatus = "Phase created.";
    return render();
  }

  if (action === "rename-phase") {
    const title = window.prompt("Rename phase", actionTarget.dataset.phaseTitle || "Phase");
    if (title === null) {
      return;
    }
    const arcBeforeRename = await state.adapter.getArc(actionTarget.dataset.arcId);
    await state.adapter.renamePhase(actionTarget.dataset.arcId, actionTarget.dataset.phaseId, title);
    if (!title.trim()) {
      state.saveStatus = (arcBeforeRename?.phases?.length ?? 0) <= 1
        ? "Only phase restored to Chapters."
        : "Phase deleted. Its chapters were moved into the next phase.";
    } else {
      state.saveStatus = "Phase renamed.";
    }
    return render();
  }

  if (action === "open-transfer-chapter") {
    return showTransferChapterModal({
      chapterId: actionTarget.dataset.chapterId,
      currentStoryId: actionTarget.dataset.storyId,
      currentArcId: actionTarget.dataset.arcId,
      currentPhaseId: actionTarget.dataset.phaseId,
    });
  }

  if (action === "move-chapter-up" || action === "move-chapter-down") {
    await state.adapter.moveChapter(
      actionTarget.dataset.arcId,
      actionTarget.dataset.chapterId,
      action === "move-chapter-up" ? "up" : "down",
    );
    return render();
  }

  if (action === "save-chapter") {
    return saveEditorChapter(actionTarget);
  }

  if (action === "set-chapter-cover" || action === "clear-chapter-cover") {
    const chapterId = actionTarget.dataset.chapterId;
    const chapter = await state.adapter.getChapter(chapterId);
    const coverImageUrl = action === "set-chapter-cover" ? actionTarget.dataset.coverUrl : "";
    await state.adapter.updateChapter(chapterId, await getChapterEditorPatch(chapter, { coverImageUrl }));
    state.saveStatus = coverImageUrl ? "Chapter cover updated." : "Chapter cover cleared.";
    return render();
  }

  if (action === "open-docx-import") {
    document.querySelector("#docx-import-input")?.click();
    return;
  }

  if (action === "switch-markdown-mode") {
    if (!window.confirm("Switch to Markdown Mode? This will clear the imported Word HTML from this chapter.")) {
      return;
    }
    await state.adapter.updateChapter(state.route.params.chapterId, {
      body: "",
      renderMode: "markdown",
      htmlBackground: "",
    });
    state.saveStatus = "Switched to Markdown Mode. Imported Word HTML was cleared.";
    return render();
  }

  if (action === "clear-html-background") {
    const input = document.querySelector("#chapter-html-background-input");
    if (input) {
      input.value = "#120f0d";
    }
    const modeInput = document.querySelector("#chapter-render-mode-input");
    if (modeInput) {
      modeInput.value = "html";
    }
    updateChapterPreviewFromEditor();
    state.saveStatus = "HTML background reset to the site background. Click Save to keep this.";
    const statusNode = document.querySelector(".notice.mono");
    if (statusNode) {
      statusNode.textContent = state.saveStatus;
    }
    return;
  }

  if (action === "save-pen-name") {
    const user = getUser();
    const penName = document.querySelector("#pen-name-input").value.trim();
    const profile = await state.adapter.updateUserProfile(user.id, {
      name: user.name,
      email: user.email,
      penName,
      structureView: user.structureView ?? "list",
      readerSettings: user.readerSettings ?? getReaderSettings(user),
    });
    persistSession({
      ...user,
      penName: profile.penName ?? "",
      name: profile.name ?? user.name,
      email: profile.email ?? user.email,
      structureView: profile.structureView ?? user.structureView ?? "list",
      readerSettings: profile.readerSettings ?? user.readerSettings ?? getReaderSettings(user),
    });
    state.saveStatus = penName ? "Pen name saved." : "Pen name cleared. Account name will be used.";
    return render();
  }

  if (action === "save-reader-settings") {
    const user = getUser();
    const readerSettings = {
      fontSize: Number(document.querySelector("#reader-font-size-input")?.value) || 17,
      lineHeight: Number(document.querySelector("#reader-line-height-input")?.value) || 1.85,
      width: Number(document.querySelector("#reader-width-input")?.value) || 920,
    };
    const profile = await state.adapter.updateUserProfile(user.id, {
      name: user.name,
      email: user.email,
      penName: user.penName ?? "",
      structureView: user.structureView ?? "list",
      readerSettings,
    });
    persistSession({
      ...user,
      ...profile,
      readerSettings,
    });
    state.saveStatus = "Reader settings saved.";
    return render();
  }

  if (action === "add-comment") {
    const user = getUser();
    const input = document.querySelector("#chapter-comment-input");
    const body = input?.value.trim() ?? "";
    if (!user || !body) {
      state.saveStatus = "Sign in and write a comment first.";
      return render();
    }
    const chapter = await state.adapter.getChapter(actionTarget.dataset.chapterId);
    try {
      if (state.authClient?.mode === "firebase") {
        await sendChapterEngagement("add-comment", { chapterId: chapter.id, commentBody: body });
      } else {
        await (state.adapter.updateChapterEngagement ?? state.adapter.updateChapter)(chapter.id, {
          comments: [
            ...(chapter.comments ?? []),
            {
              id: makeClientId("comment"),
              userId: user.id,
              userName: getDisplayName(user),
              body,
              createdAt: new Date().toISOString(),
            },
          ],
        });
      }
    } catch (error) {
      state.saveStatus = `Comment failed: ${String(error.message || error)}`;
      return render();
    }
    state.saveStatus = "Comment added.";
    return render();
  }

  if (action === "toggle-reaction") {
    const user = getUser();
    if (!user) {
      state.saveStatus = "Sign in to react.";
      return render();
    }
    const chapter = await state.adapter.getChapter(actionTarget.dataset.chapterId);
    const emoji = actionTarget.dataset.emoji;
    try {
      if (state.authClient?.mode === "firebase") {
        await sendChapterEngagement("toggle-reaction", { chapterId: chapter.id, emoji });
      } else {
        const reactions = { ...(chapter.reactions ?? {}) };
        const users = new Set(reactions[emoji] ?? []);
        if (users.has(user.id)) {
          users.delete(user.id);
        } else {
          users.add(user.id);
        }
        reactions[emoji] = [...users];
        await (state.adapter.updateChapterEngagement ?? state.adapter.updateChapter)(chapter.id, { reactions });
      }
    } catch (error) {
      state.saveStatus = `Reaction failed: ${String(error.message || error)}`;
      return render();
    }
    state.saveStatus = "Reaction updated.";
    return render();
  }

  if (action === "delete-comment") {
    const user = getUser();
    if (!user) {
      state.saveStatus = "Sign in to delete a comment.";
      return render();
    }

    const [chapter, story] = await Promise.all([
      state.adapter.getChapter(actionTarget.dataset.chapterId),
      state.adapter.getStory(state.route.params.storyId),
    ]);
    const comments = [...(chapter.comments ?? [])];
    const commentId = actionTarget.dataset.commentId;
    const fallbackIndex = Number(actionTarget.dataset.commentIndex);
    const commentIndex = commentId
      ? comments.findIndex((comment) => comment.id === commentId)
      : fallbackIndex;
    const comment = comments[commentIndex];
    if (!comment) {
      state.saveStatus = "Comment not found.";
      return render();
    }
    if (comment.userId !== user.id && !canEditStory(story)) {
      state.saveStatus = "Only the commenter or a story editor can delete this comment.";
      return render();
    }

    try {
      if (state.authClient?.mode === "firebase") {
        await sendChapterEngagement("delete-comment", {
          chapterId: chapter.id,
          commentId,
          commentIndex,
        });
      } else {
        comments.splice(commentIndex, 1);
        await (state.adapter.updateChapterEngagement ?? state.adapter.updateChapter)(chapter.id, { comments });
      }
    } catch (error) {
      state.saveStatus = `Comment deletion failed: ${String(error.message || error)}`;
      return render();
    }
    state.saveStatus = "Comment deleted.";
    return render();
  }

  if (action === "delete-story") {
    if (!confirmDelete("story")) {
      return;
    }
    await state.adapter.deleteStory(actionTarget.dataset.storyId);
    state.saveStatus = "Story deleted.";
    return navigate("/creator");
  }

  if (action === "delete-arc") {
    if (!confirmDelete("arc")) {
      return;
    }
    await state.adapter.deleteArc(actionTarget.dataset.arcId);
    state.saveStatus = "Arc deleted.";
    return navigate(`/stories/${actionTarget.dataset.storyId}`);
  }

  if (action === "delete-chapter") {
    if (!confirmDelete("chapter")) {
      return;
    }
    await state.adapter.deleteChapter(actionTarget.dataset.chapterId);
    state.saveStatus = "Chapter deleted.";
    return navigate(`/stories/${actionTarget.dataset.storyId}/arcs/${actionTarget.dataset.arcId}`);
  }

  if (action === "add-external-asset") {
    try {
      return await addExternalAsset(actionTarget.dataset.chapterId);
    } catch (error) {
      state.saveStatus = String(error.message || error);
      return render();
    }
  }

  if (action === "copy-asset-markdown") {
    try {
      await copyTextToClipboard(actionTarget.dataset.markdown ?? "");
      state.saveStatus = "Image markdown copied to clipboard.";
    } catch (error) {
      state.saveStatus = `Copy failed: ${String(error.message || error)}`;
    }
    const statusNode = document.querySelector(".notice.mono");
    if (statusNode) {
      statusNode.textContent = state.saveStatus;
    }
    return;
  }

  if (action === "delete-asset") {
    if (!confirmDelete("image")) {
      return;
    }
    try {
      return await deleteChapterAsset(actionTarget.dataset.chapterId, Number(actionTarget.dataset.assetIndex));
    } catch (error) {
      state.saveStatus = String(error.message || error);
      return render();
    }
  }

  if (action === "replace-word-image") {
    try {
      return await applyWordImageReplacement(actionTarget.dataset.chapterId, Number(actionTarget.dataset.imageIndex));
    } catch (error) {
      state.saveStatus = String(error.message || error);
      const statusNode = document.querySelector(".notice.mono");
      if (statusNode) {
        statusNode.textContent = state.saveStatus;
      }
      return;
    }
  }

  if (action === "toggle-audio-channel") {
    const type = normalizeAudioTrackType(actionTarget.dataset.audioChannel);
    if (!getActiveSoundtrack(type)) {
      return;
    }

    if (getAudioChannel(type).paused) {
      playCurrentSoundtrack(type);
    } else {
      pauseCurrentSoundtrack(type);
    }
    return;
  }

  if (action === "toggle-audio-volume") {
    const scope = actionTarget.dataset.audioVolume;
    state.soundtrack.volumeOpen = state.soundtrack.volumeOpen === scope ? "" : scope;
    updateQuickToolButton();
    return;
  }
});

document.addEventListener("change", async (event) => {
  const target = event.target;
  if (
    (target instanceof HTMLInputElement || target instanceof HTMLSelectElement)
    && target.dataset.action === "update-soundtrack-setting"
  ) {
    const chapter = await state.adapter.getChapter(target.dataset.chapterId);
    const soundtracks = (chapter.soundtracks ?? []).map((track) => {
      if (track.id !== target.dataset.soundtrackId) return track;
      if (target.dataset.setting === "trackType") {
        return { ...track, trackType: normalizeAudioTrackType(target.value) };
      }
      return { ...track, volumeMultiplier: clampVolumeMultiplier(target.value) };
    });
    await state.adapter.updateChapter(chapter.id, await getChapterEditorPatch(chapter, { soundtracks }));
    state.saveStatus = "Audio track settings saved.";
    return render();
  }

  if (target instanceof HTMLInputElement && target.id === "arc-chapter-import") {
    await importArcChapterFiles(target);
    return;
  }

  if (target instanceof HTMLInputElement && target.id === "docx-import-input") {
    const file = target.files?.[0];
    target.value = "";
    if (!file) {
      return;
    }

    state.saveStatus = "Importing Word file...";
    const statusNode = document.querySelector(".notice.mono");
    if (statusNode) {
      statusNode.textContent = state.saveStatus;
    }

    try {
      await importDocxIntoEditor(file);
    } catch (error) {
      state.saveStatus = `Word import failed: ${String(error.message || error)}`;
      if (statusNode) {
        statusNode.textContent = state.saveStatus;
      }
    }
    return;
  }

});

document.addEventListener("input", (event) => {
  if (event.target.matches("#chapter-body-input, #chapter-title-input, #chapter-dm-notes-input, #chapter-published-input, #chapter-cover-input, #chapter-cover-mode-input")) {
    const status = document.querySelector("#chapter-save-status");
    if (status) status.textContent = "Unsaved changes";
  }
  if (
    event.target instanceof HTMLInputElement
    && (
      event.target.id === "reader-font-size-input"
      || event.target.id === "reader-line-height-input"
      || event.target.id === "reader-width-input"
    )
  ) {
    const preview = document.querySelector("#reader-settings-preview");
    if (preview) {
      const fontSize = Number(document.querySelector("#reader-font-size-input")?.value) || 17;
      const lineHeight = Number(document.querySelector("#reader-line-height-input")?.value) || 1.85;
      const width = Number(document.querySelector("#reader-width-input")?.value) || 920;
      preview.style.setProperty("--reader-font-size", `${fontSize}px`);
      preview.style.setProperty("--reader-line-height", String(lineHeight));
      preview.style.setProperty("--reader-width", `${width}px`);
    }
    return;
  }

  if (event.target instanceof HTMLInputElement && event.target.dataset.action === "set-audio-volume") {
    setAudioVolume(event.target.dataset.audioVolume, event.target.value);
    return;
  }

  if (event.target instanceof HTMLInputElement && event.target.dataset.action === "update-soundtrack-setting") {
    const output = document.querySelector(`[data-track-volume-output='${event.target.dataset.soundtrackId}']`);
    if (output) output.textContent = `${clampVolumeMultiplier(event.target.value)}%`;
    return;
  }

  if (event.target instanceof HTMLInputElement && event.target.dataset.action === "set-html-background") {
    updateChapterPreviewFromEditor();
    return;
  }

  if (event.target.id === "chapter-body-input") {
    updateChapterPreviewFromEditor();
  }

  if (event.target.id === "chapter-title-input") {
    const title = event.target.value.trim() || "Untitled chapter";
    const header = document.querySelector(".editor-titlebar h1");
    if (header) {
      header.textContent = title;
    }
  }
});

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }

  if (!target.closest(".quick-tool-stack")) {
    if (state.soundtrack.volumeOpen) {
      state.soundtrack.volumeOpen = "";
      updateQuickToolButton();
    }
  }
});

document.addEventListener("wheel", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) {
    return;
  }

  if (!target.closest("[data-wheel-volume='true']")) {
    return;
  }

  event.preventDefault();
  const button = target.closest("[data-wheel-volume='true']");
  adjustAudioVolume(button.dataset.audioVolume, event.deltaY < 0 ? 5 : -5);
}, { passive: false });

document.addEventListener("dragover", (event) => {
  if (state.route.name !== "chapter") {
    return;
  }

  event.preventDefault();
  state.dragActive = true;
  const zone = document.querySelector("[data-dropzone='assets']");
  if (zone) {
    zone.classList.add("is-active");
  }
});

document.addEventListener("dragleave", (event) => {
  if (state.route.name !== "chapter" || event.relatedTarget) {
    return;
  }

  state.dragActive = false;
  const zone = document.querySelector("[data-dropzone='assets']");
  if (zone) {
    zone.classList.remove("is-active");
  }
});

document.addEventListener("drop", async (event) => {
  if (state.route.name !== "chapter") {
    return;
  }

  event.preventDefault();
  const zone = document.querySelector("[data-dropzone='assets']");
  if (zone) {
    zone.classList.remove("is-active");
  }

  const files = [...event.dataTransfer.files].filter((file) => file.type.startsWith("image/"));
  if (files.length) {
    await handleDrop(files);
  }
});

window.addEventListener("hashchange", () => {
  state.saveStatus = "";
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  safeRender();
});

async function bootstrap() {
  const authClient = initializeFirebase();
  state.authClient = authClient;
  state.adapter = await createDataAdapter(authClient);

  if (state.authClient.mode === "firebase") {
    try {
      const redirectUser = await state.authClient.getRedirectUser?.();
      if (redirectUser) {
        persistSession({
          id: redirectUser.uid,
          name: redirectUser.displayName || redirectUser.email || "Creator",
          email: redirectUser.email,
          mode: "firebase",
        });
        state.authError = "";
        state.authErrorCode = "";
        state.saveStatus = "Signed in with Firebase.";
      }
    } catch (error) {
      console.error("Firebase redirect sign-in failed:", error);
      state.authError = formatAuthError(error);
      state.authErrorCode = error?.code ? String(error.code) : "";
    }

    state.authClient.watchAuth((user) => {
      if (!user) {
        persistSession(null);
        safeRender();
      } else {
        persistSession({
          id: user.uid,
          name: user.displayName || user.email || "Creator",
          email: user.email,
          mode: "firebase",
        });
        syncUserProfile().finally(() => safeRender());
      }
    });
  } else if (state.currentUser?.id) {
    await syncUserProfile();
  }

  if (!window.location.hash) {
    navigate("/");
  } else {
    safeRender();
  }
}

bootstrap().catch((error) => {
  appRoot.innerHTML = `
    <main class="content">
      <section class="panel">
        <h2>App failed to start</h2>
        <p class="muted">${escapeHtml(String(error.message || error))}</p>
        <p class="muted">Current mode: ${escapeHtml(getRuntimeConfig().mode)}</p>
      </section>
    </main>
  `;
});
