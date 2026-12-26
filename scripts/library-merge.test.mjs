import {test} from "node:test";
import assert from "node:assert/strict";
import {changeLibrary,defaultSkin,resolveRecord} from "../src/character-library.js";
import {checkMergeSnapshot,planMerge,skinKey} from "../src/library-merge.js";

const first = {id:"s1",name:"Default",dialogId:"a",mainColor:"#101010",secondaryColor:"#202020",portraitUrl:"one"};
const other = {...first,id:"s2",dialogId:"aldric",portraitUrl:"two"};
const third = {...first,id:"s3",dialogId:"aldric-old",name:"Alternate"};
const special = {...first,id:"s4",dialogId:"armour",name:"Knight",displayName:"Knight"};
const a = {id:"p1",name:"Aldric",skins:[first]};
const b = {id:"p2",name:"Aldric Vorn",skins:[other,special]};
const c = {id:"p3",name:"Aldric V.",skins:[third]};
const library = {revision:4,characters:[a,b,c]};
const selection = new Set([skinKey(a,first),skinKey(b,other),skinKey(c,third)]);
const winner = skinKey(b,other);
const record = (p,s) => ({id:"r"+s.id,displayName:s.displayName || p.name,dialogId:s.dialogId,portraitUrl:s.portraitUrl,mainColor:s.mainColor,secondaryColor:s.secondaryColor});
const linked = (p,s) => ({...record(p,s),libraryCharacterId:p.id,librarySkinId:s.id});

test("three duplicate people merge, retaining a real skin and name overrides",()=>{
  const chapter = {id:"one",characters:[record(a,first),linked(b,other),linked(c,third),linked(b,special)],
    body:"[dialog: A: ???] Who?\r\n\r\n[dialog:aldric] A.\n[dialog: aldric-old ] Memory.\n[dialog:armour] Knight.\nText [dialog:a] unchanged."};
  const plan = planMerge(library, selection, winner, [chapter]);
  assert.equal(plan.next.characters.length,1);
  assert.equal(plan.kept.skins.length,2);
  assert.equal(plan.next.revision,5);
  assert.equal(plan.updates[0].count,3);
  assert.deepEqual(plan.updates[0].patch.characters, [linked(b,other),linked(b,special)]);
  assert.equal(plan.updates[0].patch.body,"[dialog: aldric: ???] Who?\r\n\r\n[dialog:aldric] A.\n[dialog: aldric ] Memory.\n[dialog:armour] Knight.\nText [dialog:a] unchanged.");
  assert.equal(chapter.characters.length,4);
  checkMergeSnapshot(plan.updates[0],chapter);
  assert.throws(()=>checkMergeSnapshot(plan.updates[0],{...chapter,body:"altered"}));
  assert.throws(()=>checkMergeSnapshot(plan.updates[0],{...chapter,characters:[]}));
});

test("Firestore field order changes do not conflict, but actual chapter edits still do", () => {
  const chapter = {
    id: "chapter-01545288", title: "VII - Envy", arcId: "arc", renderMode: "markdown",
    body: "A quiet moment.", characters: [record(a,first), record(b,special)],
  };
  const [change] = planMerge(library,selection,winner,[chapter]).updates;
  const reordered = chapter.characters.map(r => Object.fromEntries(Object.entries(r).reverse()));
  assert.notEqual(JSON.stringify(reordered), JSON.stringify(chapter.characters));
  assert.doesNotThrow(() => checkMergeSnapshot(change, {...chapter,characters:reordered}));
  for (const patch of [
    {characters:reordered.slice().reverse()},
    {characters:[reordered[0], {...reordered[1],portraitUrl:"different"}]},
    {characters:[{...reordered[0],extra:"new"},reordered[1]]},
    {characters:[{...reordered[0],mainColor:"#123456"},reordered[1]]},
    {body:"Changed"}, {renderMode:"html"}, {arcId:"elsewhere"},
  ]) assert.throws(() => checkMergeSnapshot(change,{...chapter,...patch}), /Chapter changed/);
});

test("legacy match survives edits and does not absorb an unrelated local ID",()=>{
  const renamed = changeLibrary(library,"p1","Renamed",{...first,portraitUrl:"new"});
  const alias = record(a,first);
  const plan = planMerge(renamed,selection,winner,[
    {id:"1",characters:[alias],body:"[dialog:a] one"},
    {id:"2",characters:[{...alias,displayName:"??"}]},
    {id:"3",characters:[{...alias,libraryCharacterId:"elsewhere",librarySkinId:"s"}]}
  ]);
  assert.equal(plan.updates.length,1);
  assert.equal(plan.updates[0].patch.body,undefined);
  const [next] = plan.updates[0].patch.characters;
  assert.equal(next.dialogId,"a");
  assert.equal(next.libraryCharacterId,"p2");
  assert.equal(next.portraitUrl,"two");
});

test("preserved skins move with links and keep their display name",()=>{
  const plan=planMerge(library,selection,skinKey(a,first),[{id:"x",characters:[linked(b,special)]}]);
  assert.equal(plan.moved.length,1);
  const [next] = plan.updates[0].patch.characters;
  assert.equal(next.libraryCharacterId,a.id);
  assert.equal(next.librarySkinId,special.id);
  assert.equal(resolveRecord(next,plan.next).displayName,"Knight");
  assert.throws(()=>planMerge(library,selection,skinKey(b,special),[]));
});

test("default survives editing and additional skins, can be reassigned explicitly",()=>{
  const changed=changeLibrary(library,b.id,b.name,{...other,name:"Current"});
  assert.equal(defaultSkin(changed.characters.at(-1)).id,other.id);
  const set=changeLibrary(changed,b.id,b.name,special,true);
  assert.equal(defaultSkin(set.characters.at(-1)).id,special.id);
  const duplicates = planMerge(set,new Set([skinKey(b,special),skinKey(b,other)]),skinKey(b,special),[]);
  assert.equal(duplicates.kept.skins.length,1);
  assert.equal(duplicates.next.characters.length,3);
});
