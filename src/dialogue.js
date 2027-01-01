export const speakerKey = value => String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
export const splitSpeakers = ids => ids.split(",").map(id => id.trim());

// A marker may own the next line only when its own line has no speech.
// Keep the exact separator in the prefix so edits preserve the original Markdown.
const marker = /^[ \t]*\[(?:dialog:[ \t]*(?<characterName>[^:\]\r\n]+?)(?:[ \t]*:[ \t]*(?<displayName>[^\]\r\n]+?))?|npc:[ \t]*(?<npc>[^\[\]\r\n]+?))\][ \t]*/;
const continuation = /\r?\n(?![ \t]*(?:[\r\n]|$|\[(?:dialog|npc|music|music-end|video):|!\[|```|#{1,6}(?:[ \t]|$)|-{3,}[ \t]*$|[-*+][ \t]))[ \t]*/;
export const dialoguePattern = new RegExp(
  `(?<prefix>${marker.source}(?:${continuation.source})?)(?<message>[^\\r\\n]*)`, "i",
);
export const fencedCode = /^[ \t]*```[\s\S]*?(?:```|(?![\s\S]))/;
const dialogueBlocks = new RegExp(`${fencedCode.source}|^\\s*${dialoguePattern.source}\\s*$`, "gim");

export function replaceDialogueBlocks(source, render) {
  return source.replace(dialogueBlocks, (whole, ...args) => {
    const { characterName, displayName, npc, message } = args.at(-1);
    if (!characterName && !npc?.trim()) return whole;
    return render({
      characterName: characterName?.trim(),
      displayName: (npc || displayName)?.trim() ?? "",
      npc: Boolean(npc),
      message: message.trimEnd(),
    });
  });
}

// Converting one participant to a temporary NPC must preserve the other voices.
export const npcId = name => "npc=" + encodeURIComponent(name);
export function npcName(id) {
  if (!id.startsWith("npc=")) return "";
  try {
    const name = decodeURIComponent(id.slice(4)).trim();
    return /[\[\]\r\n]/.test(name) ? "" : name;
  } catch { return ""; }
}

// The same marker boundaries apply to counting, merging and editing chapter aliases.
export function mapDialogue(body, visit) {
  return body.replace(
    /^[ \t]*```[\s\S]*?(?:```|(?![\s\S]))|^([ \t]*)(\[dialog:[ \t]*)([^:\]\r\n]+?)([ \t]*(?::[ \t]*([^\]\r\n]+?))?\])([^\r\n]*)/gim,
    (whole, indent, prefix, raw, suffix, override, message) => {
      if (!raw) return whole;
      const ids = splitSpeakers(raw);
      const next = visit(ids, override?.trim(), message.trim());
      if (!next) return whole;
      if (typeof next === "string") return indent + next + message;
      const unique = [...new Map(next.map(id => [speakerKey(id), id])).values()];
      return indent + prefix + unique.join(",") + suffix + message;
    });
}

export function renameSpeaker(body, oldId, newId) {
  const key = speakerKey(oldId);
  return mapDialogue(body, ids => {
    if (ids.some(id => speakerKey(id) === key)) return ids.map(id => speakerKey(id) === key ? newId : id);
  });
}

export function dialogueLines(chapter) {
  const lines = [];
  // Older chapters put the speech on the line after the marker.
  if (chapter.renderMode !== "html") mapDialogue(chapter.body ?? "", ids => {
    lines.push(ids.map(speakerKey));
  });
  return lines;
}
