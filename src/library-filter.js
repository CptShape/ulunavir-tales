import { dialogueLines, speakerKey } from "./dialogue.js";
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
      .map(castChapter),
  })).filter(arc => editable || arc.chapters.length);
}

const castChapter = c => ({id:c.id, characters:c.characters ?? [], lines:dialogueLines(c)});

export async function allCastArcs(adapter, admin, stories, canEditStory) {
  if (admin) return [{chapters:(await adapter.listMergeChapters()).map(castChapter)}];
  const groups = await Promise.all(stories.map(async ({id}) => {
    const story = await adapter.getStory(id, {readOnly:true});
    if (!story) throw new Error("Story unavailable");
    return castArcs(story, canEditStory(story));
  }));
  return groups.flat();
}

export function filterCast(library, arcs, arcId) {
  const people = new Map();
  const counts = new Map();
  const seen = new Set();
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
      if (seen.has(chapter.id)) continue;
      seen.add(chapter.id);
      const aliases = new Map();
      for (const record of chapter.characters) {
        const key = appearanceKey(record);
        const linked = record.libraryCharacterId || record.librarySkinId;
        const [person, skin] = linked ? [record.libraryCharacterId,record.librarySkinId] : history.get(key) ?? [];
        if (!ids.get(person)?.has(skin)) continue;
        aliases.set(speakerKey(record.dialogId || record.name), person);
        if (!people.has(person)) people.set(person, new Map());
        const skins = people.get(person);
        if (!skins.has(skin)) skins.set(skin, new Set());
        skins.get(skin).add(chapter.id);
      }
      for (const line of chapter.lines ?? []) {
        for (const person of new Set(line.map(id => aliases.get(id)))) {
          if (person) counts.set(person, (counts.get(person) ?? 0) + 1);
        }
      }
    }
  }
  return {people, counts};
}
