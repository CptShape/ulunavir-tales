// Run against a saved, numbered inventory, not a changing frequency ranking.
// node scripts/link-character-skins.mjs audit.json approved.json [--apply]
// approved.json: [{ "source":"02.04", "character":"Julius Vane", "skin":"Silver Voice" }]
// "02" targets all 02.* rows. Optionally specify chapterIds to split a shared row across scenes.
import fs from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { assignSkin } from "../src/character-library.js";

const [auditFile, mapFile, flag] = process.argv.slice(2);
if (!auditFile || !mapFile || (flag && flag !== "--apply")) throw new Error("Provide an inventory and a mapping file.");
const read = path => JSON.parse(fs.readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
const { list } = read(auditFile);
const plan = read(mapFile);
const db = getFirestore(initializeApp({ credential: cert("./firebase-admin.json") }));
try {
  const libraryRef = db.doc("characterLibraries/global");
  const library = (await libraryRef.get()).data();
  const changes = new Map();
  for (const item of plan) {
    const person = library.characters.find(c => c.name === item.character);
    const skin = person?.skins.find(s => s.name === item.skin);
    if (!skin) throw new Error("Unknown target: " + JSON.stringify(item));
    const source = String(item.source);
    const rows = list.flatMap(p => p.variants.filter(v => p.no === source || v.no === source));
    const selected = new Set();
    for (const row of rows) for (const use of row.uses) {
      if (item.chapterIds && !item.chapterIds.includes(use.c)) continue;
      selected.add(use.c);
      const pending = changes.get(use.c) ?? new Map();
      if (pending.has(use.r)) throw new Error("Overlapping selection: " + use.title);
      pending.set(use.r, {row, person, skin, use});
      changes.set(use.c, pending);
    }
    if (!selected.size || item.chapterIds?.some(id => !selected.has(id))) throw new Error("Invalid selection " + source);
  }
  if (!changes.size) throw new Error("Empty plan.");
  const refs = [...changes.keys()].map(id => db.collection("chapters").doc(id));
  const snapshots = await db.getAll(...refs, { fieldMask: ["characters", "arcId", "title"] });
  const updates = [];
  let count = 0, lines = 0;
  for (const snap of snapshots) {
    const chapter = snap.data();
    let records = chapter?.characters ?? [];
    for (const [id, {row, person, skin, use}] of changes.get(snap.id)) {
      const before = records.find(r => r.id === id);
      if (!before || chapter.arcId !== use.a || before.dialogId.toLowerCase() !== row.id.toLowerCase()
        || before.displayName !== row.name || (before.portraitUrl || "") !== row.url
        || before.mainColor !== row.main || before.secondaryColor !== row.secondary
        || before.librarySkinId || records.filter(r => r.id === id).length !== 1) {
        throw new Error("Missing, changed or already linked record: " + snap.id + " / " + row.no);
      }
      records = assignSkin(records, id, person, skin);
      count++;
      lines += use.n;
    }
    updates.push({id:snap.id, before:chapter.characters, after:records});
  }
  console.log({chapters:updates.length, records:count, dialogueAtScan:lines, mode:flag || "preview"});
  if (flag === "--apply") {
    const backup = "scripts/backups/skin-links-" + Date.now() + ".json";
    fs.mkdirSync("scripts/backups", {recursive:true});
    fs.writeFileSync(backup, JSON.stringify({plan, updates},null,2), {flag:"wx"});
    await db.runTransaction(async tx => {
      const latest = (await tx.get(libraryRef)).data();
      if (latest.revision !== library.revision) throw new Error("Library changed. Review again.");
      const current = await tx.getAll(...refs, {fieldMask:["characters"]});
      for (const [index, snap] of current.entries()) {
        if (snap.id !== snapshots[index].id || !snap.updateTime?.isEqual(snapshots[index].updateTime)) {
          throw new Error("Concurrent change in " + snap.id);
        }
        tx.update(snap.ref, {characters:updates[index].after});
      }
    });
    console.log("Saved. Backup:",backup);
  }
} finally {
  await db.terminate();
}
