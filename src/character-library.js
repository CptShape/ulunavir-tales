// A chapter owns its dialogue keys. Global identities and skins own presentation only.
export const newLibrary = () => ({ revision: 0, characters: [] });

export function libraryLink(record) {
  const valid = value => typeof value === "string" && /^[a-z0-9_-]{1,100}$/i.test(value);
  return valid(record.libraryCharacterId) && valid(record.librarySkinId)
    ? { libraryCharacterId: record.libraryCharacterId, librarySkinId: record.librarySkinId }
    : {};
}

export function resolveRecord(record, library) {
  if (!record.librarySkinId) return record;
  const person = library.characters.find(item => item.id === record.libraryCharacterId);
  const skin = person?.skins.find(item => item.id === record.librarySkinId);
  if (!skin) return record; // Saved values keep older exports and offline copies readable.
  return {
    ...record,
    displayName: skin.displayName || person.name,
    mainColor: skin.mainColor,
    secondaryColor: skin.secondaryColor,
    portraitUrl: skin.portraitUrl,
  };
}

export function assignSkin(records, recordId, person, skin, dialogId, newId) {
  const existing = records.find(record => record.id === recordId);
  if (recordId && !existing) throw new Error("This chapter character has changed. Reload first.");
  const key = existing?.dialogId || dialogId.trim();
  if (!existing && !/^[a-z0-9_-]+$/i.test(key)) throw new Error("Use letters, numbers, underscores or hyphens for the dialogue ID.");
  if (records.some(r => r.id !== recordId && r.dialogId.toLowerCase() === key.toLowerCase())) {
    throw new Error("That ID is in use. Choose another ID or use Switch skin on the existing character.");
  }
  const next = resolveRecord({
    ...existing, id: existing?.id || newId, dialogId: key,
    libraryCharacterId: person.id, librarySkinId: skin.id,
  }, { characters: [person] });
  return existing ? records.map(r => r.id === existing.id ? next : r) : [...records, next];
}

export function defaultSkin(person) {
  return person.skins.find(s => s.id === person.defaultSkinId)
    ?? person.skins.find(s => s.name.toLowerCase() === "default")
    ?? person.skins[0];
}

// Unlinked chapters have no global ID. Compare the whole original appearance, never just "a" or a name.
export function appearanceKey(record) {
  const key = v => (v ?? "").trim().replace(/\s+/g, " ").toLowerCase();
  return JSON.stringify([key(record.displayName || record.name), key(record.dialogId || record.name),
    (record.portraitUrl ?? "").trim(), key(record.mainColor), key(record.secondaryColor)]);
}

export function appearanceHistory(person, skin) {
  return [...new Set([...(skin.legacyKeys ?? []), appearanceKey({...skin, displayName: skin.displayName || person.name})])];
}

export function changeLibrary(library, personId, name, skin, makeDefault = false) {
  const other = library.characters.filter(p => p.id !== personId);
  const current = library.characters.find(p => p.id === personId);
  if (!name || other.some(p => p.name.toLowerCase() === name.toLowerCase())) {
    throw new Error("Use a unique character name. For another look, choose New skin.");
  }
  const skins = (current?.skins ?? []).filter(s => s.id !== skin.id);
  if (!skin.name || skins.some(s => s.name.toLowerCase() === skin.name.toLowerCase())) {
    throw new Error("Give each skin a distinct name within this character.");
  }
  if (!/^[a-z0-9_-]+$/i.test(skin.dialogId)) throw new Error("Invalid default dialogue ID.");
  const before = current?.skins ?? [];
  const ordered = before.map(old => {
    const replacement = old.id === skin.id ? {...old, ...skin} : old;
    if (old === replacement && current.name === name) return old;
    return {...replacement, legacyKeys: appearanceHistory(current, old)};
  });
  if (!before.some(s => s.id === skin.id)) ordered.push(skin);
  const defaultSkinId = makeDefault || !current ? skin.id : defaultSkin(current).id;
  const next = {...current, id: personId, name, defaultSkinId, skins: ordered};
  return { ...library, revision: library.revision + 1, characters: [...other, next] };
}
