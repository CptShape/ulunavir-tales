import { appearanceHistory, appearanceKey, resolveRecord } from "./character-library.js";

export const skinKey = (person, skin) => JSON.stringify([person.id, skin.id]);

function distinctName(name, used) {
  let candidate = name;
  for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = name + " (" + n + ")";
  used.add(candidate.toLowerCase());
  return candidate;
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
  const fingerprints = new Map();
  for (const {p,s,key} of all) {
    for (const fp of appearanceHistory(p,s)) {
      if (!fingerprints.has(fp)) fingerprints.set(fp,new Set());
      fingerprints.get(fp).add(key);
    }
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
  const legacy = new Map();
  for (const [fp, sources] of fingerprints) {
    const targets = new Set([...sources].map(key => links.get(key)));
    if (targets.size === 1 && !targets.has(undefined)) legacy.set(fp, [...targets][0]);
    else if ([...sources].some(key => links.has(key))) throw new Error("Two skins share a legacy appearance. Include both duplicates or separate their settings first.");
  }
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
      : merge.legacy.get(appearanceKey(record));
    if (!id) return record;
    if (direct) linked++; else local++;
    const alias = record.dialogId || record.name;
    keys.add(normalize(alias));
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
  const patch = text === body ? {characters} : {characters,body:text};
  if (sameData(before, characters) && text === body) return null;
  return {id:chapter.id,title:chapter.title,local,linked,count,renamed,removed:replacements.size,
    before,body,arcId:chapter.arcId,renderMode:chapter.renderMode,patch};
}

export function planMerge(library, selection, keep, chapters) {
  const merge = mergeIdentities(library,selection,keep);
  const updates = chapters.map(c => planChapter(c,merge)).filter(Boolean);
  if (updates.length > 499) throw new Error("Too many chapters for a single operation. No changes made.");
  return {next:merge.next,kept:merge.kept,moved:merge.moved,updates};
}

export function checkMergeSnapshot(change, current) {
  if (!current || current.arcId !== change.arcId || current.renderMode !== change.renderMode
      || (current.body ?? "") !== change.body || !sameData(current.characters ?? [], change.before)) {
    throw new Error("Chapter changed: " + change.title + ". Review again. Nothing was merged.");
  }
}
