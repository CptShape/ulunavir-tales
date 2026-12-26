import { appearanceHistory, appearanceKey } from "./character-library.js";

export async function listCastStories(adapter, admin, user) {
  const lists = admin ? [await adapter.listAllStories()] : await Promise.all([
    adapter.listBrowserStories(),
    user?.uid ? adapter.listCreatorStories(user.uid) : [],
    user?.email ? adapter.listEditorStories(user.email) : [],
  ]);
  const stories = new Map(lists.flat().map(story => [story.id, story]));
  return [...stories.values()].sort((a,b) => a.title.localeCompare(b.title));
}

// Keep only the cast of readable chapters in the dialog, never story data in the public library.
export function castArcs(story, editable) {
  return story.arcs.map(arc => ({
    id:arc.id, title:arc.title,
    chapters:arc.chapters.filter(c => editable || c.published !== false)
      .map(c => ({id:c.id, characters:c.characters ?? []})),
  })).filter(arc => editable || arc.chapters.length);
}

export function filterCast(library, arcs, arcId) {
  const people = new Map();
  const local = new Map();
  const history = new Map();
  const ids = new Map();
  for (const person of library.characters) {
    ids.set(person.id, new Set(person.skins.map(s => s.id)));
    for (const skin of person.skins) {
      for (const key of appearanceHistory(person, skin)) {
        // A shared old appearance is insufficient to decide which skin is used.
        history.set(key, history.has(key) ? null : [person.id, skin.id]);
      }
    }
  }
  for (const arc of arcs) {
    if (arcId && arc.id !== arcId) continue;
    for (const chapter of arc.chapters) {
      for (const record of chapter.characters) {
        const key = appearanceKey(record);
        const linked = record.libraryCharacterId || record.librarySkinId;
        const [person, skin] = linked ? [record.libraryCharacterId,record.librarySkinId] : history.get(key) ?? [];
        if (!ids.get(person)?.has(skin)) {
          if (!local.has(key)) {
            const displayName = record.displayName || record.name || record.dialogId || "Unknown";
            const dialogId = record.dialogId || record.name || "";
            local.set(key, {record:{...record, displayName, dialogId}, chapters:new Set()});
          }
          local.get(key).chapters.add(chapter.id);
          continue;
        }
        if (!people.has(person)) people.set(person, new Map());
        const skins = people.get(person);
        if (!skins.has(skin)) skins.set(skin, new Set());
        skins.get(skin).add(chapter.id);
      }
    }
  }
  return {people, local:[...local.values()].sort((a,b) => a.record.displayName.localeCompare(b.record.displayName))};
}
