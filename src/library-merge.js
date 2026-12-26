import { npcMarker } from "./npc.js";
import { appearanceHistory, appearanceKey, defaultSkin, resolveRecord } from "./character-library.js";

export const skinKey = (person, skin) => JSON.stringify([person.id, skin.id]);

function distinctName(name, used) {
  let candidate = name;
  for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = name + " (" + n + ")";
  used.add(candidate.toLowerCase());
  return candidate;
}

function legacyLinks(library, links) {
  const fingerprints = new Map();
  for (const person of library.characters) {
    for (const skin of person.skins) {
      const id = links.get(skinKey(person, skin));
      for (const fp of appearanceHistory(person, skin)) {
        if (!fingerprints.has(fp)) fingerprints.set(fp, id);
        else if (fingerprints.get(fp) !== id) fingerprints.set(fp, null);
      }
    }
  }
  return fingerprints;
}

// Selected appearances collapse into one. Unchecked skins on retired people stay distinct.
export function mergeIdentities(library, selection, keep) {
  const all = library.characters.flatMap(p => p.skins.map(s => ({p, s, key: skinKey(p,s)})));
  const chosen = all.filter(x => selection.has(x.key));
  const winner = chosen.find(x => x.key === keep);
  if (!winner || chosen.length < 2 || chosen.length !== selection.size) throw new Error("Select at least two entries and choose one to keep.");
  const owners = new Set(chosen.map(x => x.p.id));
  const keptSkin = {...winner.s, legacyKeys: [...new Set(chosen.flatMap(({p,s}) => appearanceHistory(p,s)))]};
  const kept = {...winner.p, defaultSkinId: keptSkin.id, skins:[keptSkin]};
  const moved = [];
  const names = new Set([keptSkin.name.toLowerCase()]);
  const links = new Map();
  for (const {p,s,key} of all) {
    if (selection.has(key)) {
      links.set(key, keptSkin.id);
    } else if (p.id === kept.id) {
      names.add(s.name.toLowerCase());
      kept.skins.push(s);
    } else if (owners.has(p.id)) {
      moved.push({p,s,key});
    }
  }
  for (const {p,s,key} of moved) {
    if (kept.skins.some(a => a.id === s.id)) throw new Error("Conflicting skin IDs. No changes made.");
    const name = distinctName(s.name,names);
    kept.skins.push({...s, name, displayName:s.displayName || p.name, legacyKeys:appearanceHistory(p,s)});
    links.set(key, s.id);
  }
  const next = {...library, revision:library.revision+1, characters:[...library.characters.filter(p => !owners.has(p.id)),kept]};
  const legacy = legacyLinks(library, links);
  if ([...legacy.values()].includes(null)) throw new Error("Two skins share a legacy appearance. Include both duplicates or separate their settings first.");
  return {next,kept,moved,links,legacy};
}

const normalize = text => text.trim().replace(/\s+/g," ").toLowerCase();
const tag = /^([ \t]*\[dialog:[ \t]*)([^:\]\r\n]+?)(?=[ \t]*[:\]])/gim;

// Firestore queries and transaction reads can return the same map in different
// field orders. Keep array order significant, including the order of speakers.
function sameData(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length
      && a.every((value, i) => sameData(value, b[i]));
  }
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length
    && keys.every(key => Object.hasOwn(b, key) && sameData(a[key], b[key]));
}

function chapterImpact(chapter, before, characters, text, counts) {
  const body = chapter.body ?? "";
  if (sameData(before, characters) && text === body) return null;
  const patch = text === body ? {characters} : {characters,body:text};
  return {id:chapter.id, title:chapter.title, ...counts, before, body, arcId:chapter.arcId,
    renderMode:chapter.renderMode, patch};
}

function convertNpcLines(chapter, keys, name, characters, local, linked) {
  const body = chapter.body ?? "";
  let count = 0, overrides = 0;
  // Only change speaker tags at line starts. Leave examples in code blocks intact.
  const text = chapter.renderMode === "html" ? body : body.replace(
    /^[ \t]*```[\s\S]*?(?:```|(?![\s\S]))|^([ \t]*)\[dialog:[ \t]*([^:\]\r\n]+?)(?:[ \t]*:[ \t]*([^\]\r\n]+?))?\]/gim,
    (whole, indent, alias, override) => {
      if (!alias || !keys.has(normalize(alias))) return whole;
      count++;
      if (override?.trim()) overrides++;
      return indent + npcMarker(override?.trim() || name);
    });
  return chapterImpact(chapter, chapter.characters, characters, text, {local, linked, count, overrides});
}

function planChapter(chapter, merge) {
  const before = chapter.characters ?? [];
  const replacements = new Map();
  const keys = new Set();
  const duplicates = new Map();
  let linked = 0, local = 0;
  const rows = before.map(record => {
    const direct = Boolean(record.libraryCharacterId || record.librarySkinId);
    const id = direct
      ? merge.links.get(JSON.stringify([record.libraryCharacterId,record.librarySkinId]))
      : merge.npcMatch ? merge.npcMatch(chapter, record) : merge.legacy.get(appearanceKey(record));
    if (id === null) throw new Error("Two skins match a local appearance in " + chapter.title + ". Link it to the correct skin first.");
    if (!id) return record;
    if (direct) linked++; else local++;
    const alias = record.dialogId || record.name;
    keys.add(normalize(alias));
    if (merge.npcName) return record;
    const next = resolveRecord({...record,libraryCharacterId:merge.kept.id,librarySkinId:id},merge.next);
    if (id === merge.kept.defaultSkinId) {
      const canonical = record.libraryCharacterId === merge.kept.id && record.librarySkinId === id;
      duplicates.set(next, {alias,canonical});
    }
    return next;
  });
  if (!keys.size) return null;
  const body = chapter.body ?? "";
  const aliases = new Set();
  for (const row of rows) {
    const alias = normalize(row.dialogId || row.name);
    if (aliases.has(alias) && keys.has(alias)) throw new Error("Ambiguous dialogue ID in " + chapter.title);
    aliases.add(alias);
  }
  if (merge.npcName) {
    const remaining = rows.filter(row => !keys.has(normalize(row.dialogId || row.name)));
    return convertNpcLines(chapter, keys, merge.npcName, remaining, local, linked);
  }
  // An HTML block is not a dialogue marker. Leave its local aliases intact.
  if (duplicates.size > 1 && chapter.renderMode !== "html") {
    const choices = [...duplicates.values()];
    const preferred = choices.find(v => v.canonical)
      ?? choices.find(v => normalize(v.alias) === normalize(merge.kept.skins[0].dialogId))
      ?? choices[0];
    for (const [row,entry] of duplicates) if (entry !== preferred) replacements.set(row,preferred.alias);
  }
  const rewrite = new Map([...replacements].map(([r,to])=>[normalize(r.dialogId || r.name),to]));
  let count=0, renamed=0;
  const text = chapter.renderMode === "html" ? body : body.replace(tag,(whole,prefix,id)=>{
    const key = normalize(id);
    if (keys.has(key)) count++;
    if (!rewrite.has(key)) return whole;
    renamed++;
    return prefix+rewrite.get(key);
  });
  const characters = rows.filter(row => !replacements.has(row));
  return chapterImpact(chapter, before, characters, text, {local,linked,count,renamed,removed:replacements.size});
}

function planUpdates(merge, chapters) {
  const updates = chapters.map(c => planChapter(c,merge)).filter(Boolean);
  if (updates.length > 499) throw new Error("Too many chapters for a single operation. No changes made.");
  return updates;
}

export function planMerge(library, selection, keep, chapters) {
  const merge = mergeIdentities(library,selection,keep);
  return {next:merge.next,kept:merge.kept,moved:merge.moved,updates:planUpdates(merge,chapters)};
}

// Move each appearance separately. The target default is never a replacement,
// so even chapters with both people keep all aliases and dialogue markers.
export function planConversion(library, sourceId, targetId, chapters, skinName) {
  const source = library.characters.find(p => p.id === sourceId);
  const target = library.characters.find(p => p.id === targetId);
  if (!source || !target || source === target || !source.skins.length || !target.skins.length) {
    throw new Error("Choose two different characters with existing skins.");
  }
  const primary = defaultSkin(source);
  const name = (skinName ?? source.name).trim();
  if (!name || name.length > 100) throw new Error("Enter a skin name of up to 100 characters.");
  const names = new Set(target.skins.map(s => s.name.toLowerCase()));
  const ids = new Set(target.skins.map(s => s.id));
  const links = new Map();
  const converted = [primary, ...source.skins.filter(s => s !== primary)].map(s => {
    let id = s.id;
    for (let n = 2; ids.has(id); n++) id = s.id.slice(0, 90) + "-" + n;
    ids.add(id);
    links.set(skinKey(source, s), id);
    return {...s, id, name:distinctName(s === primary ? name : s.name, names),
      displayName:s.displayName || source.name, legacyKeys:appearanceHistory(source, s)};
  });
  const kept = {...target, defaultSkinId:defaultSkin(target).id, skins:[...target.skins, ...converted]};
  const next = {...library, revision:library.revision + 1,
    characters:library.characters.filter(p => p !== source).map(p => p === target ? kept : p)};
  const updates = planUpdates({next, kept, links, legacy:legacyLinks(library, links)}, chapters);
  return {next, kept, converted, updates};
}

export function planNpcConversion(library, sourceId, chapters, displayName, included = new Set()) {
  const source = library.characters.find(p => p.id === sourceId);
  if (!source) throw new Error("Choose an existing character.");
  npcMarker(displayName);
  const npcName = displayName.trim();
  const links = new Map(source.skins.map(s => [skinKey(source, s), source.id]));
  const legacy = legacyLinks(library, links);
  // Only offer a loose local match when no global skin owns that exact appearance.
  const nameAndId = key => JSON.stringify(JSON.parse(key).slice(0,2));
  const pairs = new Set([...legacy].filter(([,id]) => id === sourceId).map(([key]) => nameAndId(key)));
  const candidates = [];
  function npcMatch(chapter, record) {
    const fp = appearanceKey(record);
    if (legacy.has(fp)) return legacy.get(fp);
    if (!pairs.has(nameAndId(fp))) return;
    const key = JSON.stringify([chapter.id, fp]);
    candidates.push({key, title:chapter.title || chapter.id, alias:record.dialogId || record.name});
    if (included.has(key)) return sourceId;
  }
  const updates = planUpdates({links, npcMatch, npcName}, chapters);
  const next = {...library, revision:library.revision + 1, characters:library.characters.filter(p => p !== source)};
  return {next, updates, npcName, candidates};
}

export function checkMergeSnapshot(change, current) {
  if (!current || current.arcId !== change.arcId || current.renderMode !== change.renderMode
      || (current.body ?? "") !== change.body || !sameData(current.characters ?? [], change.before)) {
    throw new Error("Chapter changed: " + change.title + ". Review again. No changes were saved.");
  }
}
