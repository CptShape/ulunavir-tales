import { splitSpeakers, npcName, speakerKey } from "./dialogue.js";
import { npcMarker } from "./npc.js";

export const MAX_CHAPTER_FILES = 20;
export const MAX_CHAPTER_FILE_BYTES = 750_000;
const ITEM_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const IMPORT_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

function parseImageUrl(value) {
  if (typeof value !== "string" || /[\s\[\]"<>\\]/.test(value)) {
    throw new Error("An image URL is missing or contains invalid characters.");
  }
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.port
    || !/\.(?:jpe?g|png|gif|webp|avif)$/i.test(url.pathname)) {
    throw new Error("Use a direct HTTPS image URL.");
  }
  return url.href.replace(/[()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`);
}

export function parseChapterFile(text, readCharacters, readSoundtrack) {
  const file = JSON.parse(text.replace(/^\uFEFF/, ""));
  if (file?.format !== "ulunavir-chapter" || file.version !== 1) {
    throw new Error("Expected an Ulunavir chapter file (version 1).");
  }
  if (typeof file.importId !== "string" || !IMPORT_ID.test(file.importId)) {
    throw new Error("The chapter needs a valid importId UUID.");
  }
  const title = typeof file.title === "string" ? file.title.trim() : "";
  if (!title || title.length > 200 || /[\r\n]/.test(title)) {
    throw new Error("Use a chapter title on one line, up to 200 characters.");
  }
  if (typeof file.body !== "string" || !file.body.trim() || !Array.isArray(file.images) || !Array.isArray(file.characters)) {
    throw new Error("A chapter needs Markdown text, a characters array, and an images array.");
  }
  const characters = readCharacters(file.characters);
  const soundtracks = [];
  const trackIds = new Set();
  const mp3Ids = new Set();
  if (file.soundtracks !== undefined) {
    if (!Array.isArray(file.soundtracks)) throw new Error("Soundtracks must be an array.");
    for (const entry of file.soundtracks) {
      if (typeof entry?.id !== "string" || !ITEM_ID.test(entry.id) || trackIds.has(entry.id)
        || typeof entry.url !== "string" || typeof entry.label !== "string"
        || !["soundtrack", "ambience", "sound-effect"].includes(entry.trackType)) {
        throw new Error("Each soundtrack needs a unique ID, a URL, a label and a valid track type.");
      }
      const track = readSoundtrack?.(entry);
      if (!track) throw new Error(`Invalid soundtrack URL for ${entry.id}.`);
      trackIds.add(entry.id);
      if (track.source === "mp3") mp3Ids.add(entry.id);
      const { id, url, label, trackType, volumeMultiplier } = track;
      const playback = {};
      for (const [key, valid] of [
        ["startSeconds", Number.isFinite(entry.startSeconds) && entry.startSeconds >= 0],
        ["nextTrackId", typeof entry.nextTrackId === "string" && ITEM_ID.test(entry.nextTrackId)],
        ["resumeOnReturn", typeof entry.resumeOnReturn === "boolean"],
      ]) {
        if (entry[key] === undefined) continue;
        if (!valid || track.source !== "mp3" || trackType === "sound-effect") {
          throw new Error(`Invalid MP3 playback option ${key} for ${entry.id}.`);
        }
        playback[key] = entry[key];
      }
      soundtracks.push({ id, url, label, trackType, volumeMultiplier, ...playback });
    }
    for (const track of soundtracks) {
      if (track.nextTrackId && !soundtracks.some((candidate) => candidate.id === track.nextTrackId
        && candidate.id !== track.id && candidate.trackType === track.trackType && mp3Ids.has(candidate.id))) {
        throw new Error(`Invalid next MP3 track for ${track.id}.`);
      }
    }
  }
  const characterIds = new Set(characters.map((character) => speakerKey(character.dialogId)));
  const assets = new Map();
  for (const image of file.images) {
    if (typeof image?.id !== "string" || !ITEM_ID.test(image.id) || assets.has(image.id)
      || typeof image.name !== "string" || !image.name.trim()) {
      throw new Error("Every image needs a unique lowercase ID and a name.");
    }
    try {
      assets.set(image.id, { name: image.name.trim(), url: parseImageUrl(image.url) });
    } catch (error) {
      throw new Error(`Image ${image.id}: ${error.message}`);
    }
  }
  const usedImages = new Set();
  let inCode = false;
  const lines = file.body.replace(/\r\n?/g, "\n").split("\n");
  const body = lines.map((line, index) => {
    if (/^\s*```/.test(line)) {
      inCode = !inCode;
      return line;
    }
    if (inCode) return line;
    if (file.soundtracks !== undefined) {
      for (const match of line.matchAll(/\[music:\s*([^\]]+)\]/gi)) {
        if (!trackIds.has(match[1].trim())) throw new Error(`Line ${index + 1}: unknown soundtrack ID.`);
      }
    }

    if (/^\s*\[npc:/i.test(line)) {
      const npc = /^\s*\[npc:([^\]\r\n]+)\][ \t]*(.+)$/i.exec(line);
      if (!npc || !npc[2].trim()) throw new Error(`Line ${index + 1}: use [npc: Name] followed by speech on the same line.`);
      try { npcMarker(npc[1]); }
      catch (error) { throw new Error(`Line ${index + 1}: ${error.message}`); }
    }
    const dialog = /^\s*\[dialog:\s*([^:\]\r\n]+?)(?:\s*:\s*([^\]\r\n]+?))?\][ \t]*(.*)$/i.exec(line);
    if (/^\s*\[dialog:/i.test(line)
      && (!dialog || splitSpeakers(dialog[1]).some(id => !characterIds.has(speakerKey(id)) && !npcName(id)) || !dialog[3].trim())) {
      throw new Error(`Line ${index + 1}: dialogue needs a known character ID and speech on the same line.`);
    }
    const image = /^[ \t]*!\[([^\]]*)\]\(@image:([a-z0-9_-]+)\)[ \t]*$/.exec(line);
    if (image) {
      const asset = assets.get(image[2]);
      if (!asset) throw new Error(`Line ${index + 1}: unknown image ID ${image[2]}.`);
      usedImages.add(image[2]);
      const before = lines[index - 1]?.trim() ? "\n" : "";
      const after = lines[index + 1]?.trim() ? "\n" : "";
      return `${before}![${image[1]}](${asset.url})${after}`;
    }
    if (/!\[|\]\(@image:/i.test(line)) {
      throw new Error(`Line ${index + 1}: place chapter images on their own line with an @image reference.`);
    }
    return line;
  }).join("\n");
  if (inCode) throw new Error("Close the Markdown code block before importing.");
  for (const id of assets.keys()) {
    if (!usedImages.has(id)) throw new Error(`Image ${id} has no position in the chapter text.`);
  }
  const payload = { importId: file.importId.toLowerCase(), title, body, characters, assets: [...assets.values()], soundtracks };
  if (new TextEncoder().encode(JSON.stringify(payload)).length > MAX_CHAPTER_FILE_BYTES) {
    throw new Error("The expanded chapter is too large. Split it into smaller chapters.");
  }
  return payload;
}
