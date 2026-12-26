import { appearanceHistory, appearanceKey, defaultSkin } from "./character-library.js";

const label = value => value.trim().replace(/\s+/g," ").toLowerCase();
const unique = (map, key, value) => map.set(key, map.has(key) ? null : value);
const look = record => appearanceKey({...record, dialogId:"_"});

// Resolve a batch against one revision, including new entries from earlier chapters in it.
// Speaker IDs belong to the chapter. Only the appearance is shared across chapters.
export function registerCast(library, chapters, makeId) {
  const characters = library.characters.map(p => ({...p, skins:[...p.skins]}));
  const names = new Map();
  const appearances = new Map();
  const history = new Map();
  const looks = new Map();
  const byId = new Map();
  let added = 0;

  function index(person, skin) {
    const link = {libraryCharacterId:person.id, librarySkinId:skin.id};
    const record = {...skin, displayName:skin.displayName || person.name};
    unique(appearances, appearanceKey(record), link);
    unique(looks, look(record), link);
    for (const key of appearanceHistory(person, skin)) unique(history, key, link);
  }

  for (const person of characters) {
    byId.set(person.id, person);
    unique(names, label(person.name), person);
    for (const skin of person.skins) index(person, skin);
  }

  function register(record) {
    if (record.libraryCharacterId || record.librarySkinId) {
      const owner = byId.get(record.libraryCharacterId);
      if (!owner?.skins.some(s => s.id === record.librarySkinId)) {
        throw new Error("This character or skin has changed. Reload or select another skin.");
      }
      return record;
    }
    const displayName = (record.displayName || record.name || "").trim();
    const dialogId = (record.dialogId || record.name || "").trim();
    if (!displayName || !dialogId) throw new Error("A speaker needs a display name and dialogue ID.");
    const key = appearanceKey(record);
    const link = appearances.has(key) ? appearances.get(key) : history.get(key);
    if (link === null) throw new Error("Multiple skins match " + displayName + ". Choose a library skin.");
    if (link) return {...record, ...link};

    // The same skin may have a different dialogue ID in a flashback.
    const existing = looks.get(look({...record,displayName}));
    if (existing) return {...record, ...existing};
    const personKey = label(displayName);
    let person = names.get(personKey);
    if (person === null) throw new Error("Multiple characters match " + displayName + ". Choose a library skin.");
    if (!person) {
      person = {id:makeId("person"), name:displayName, skins:[]};
      names.set(personKey, person);
      byId.set(person.id, person);
      characters.push(person);
    }
    const ids = new Set(person.skins.map(s => label(s.name)));
    let name = "Default";
    if (person.skins.length) {
      name = "Alternate";
      for (let i=2; ids.has(label(name)); i++) name = "Alternate " + i;
    }
    const skin = {
      id:makeId("skin"), name, dialogId, displayName:person.name === displayName ? "" : displayName,
      portraitUrl:record.portraitUrl ?? "", mainColor:record.mainColor ?? "#8f5f35",
      secondaryColor:record.secondaryColor ?? "#d7b56d",
    };
    person.defaultSkinId = defaultSkin(person)?.id ?? skin.id;
    person.skins.push(skin);
    index(person, skin);
    added++;
    return {...record, libraryCharacterId:person.id, librarySkinId:skin.id};
  }

  const linked = chapters.map(chapter => chapter.characters?.length
    ? {...chapter, characters:chapter.characters.map(register)} : chapter);
  return {library:added ? {...library, revision:library.revision + 1, characters} : library, chapters:linked, added};
}
