import {test} from "node:test";
import assert from "node:assert/strict";
import {changeLibrary,defaultSkin,resolveRecord} from "../src/character-library.js";
import {checkMergeSnapshot,planConversion,planMerge,skinKey} from "../src/library-merge.js";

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

test("conversion preserves every look, local aliases, text, and target default", () => {
  const snapshot = structuredClone(library);
  const chapter = {id:"dual", body:"[dialog:a] Now\n[dialog:past: ???] Before\n[dialog:armour] Knight",
    characters:[linked(a,first), {...linked(b,other),dialogId:"past"}, record(b,special), record(c,third)]};
  const unrelated = {id:"other", characters:[record(a,first), {...record(b,other),displayName:"Unknown"}]};
  const plan = planConversion(library,b.id,a.id,[chapter,unrelated]);
  assert.deepEqual(library,snapshot);
  assert.equal(plan.next.revision,5);
  assert.deepEqual(plan.next.characters,[plan.kept,c]);
  assert.equal(defaultSkin(plan.kept),first);
  assert.deepEqual(plan.converted.map(s=>s.name),["Aldric Vorn","Knight"]);
  assert.deepEqual(plan.converted.map(s=>s.displayName),["Aldric Vorn","Knight"]);
  assert.equal(plan.updates.length,1);
  const [change]=plan.updates;
  assert.deepEqual([change.local,change.linked,change.count,change.removed,change.renamed],[1,1,2,0,0]);
  assert.deepEqual(change.patch,{characters:[
    linked(a,first),{...linked(b,other),dialogId:"past",libraryCharacterId:a.id},
    {...linked(b,special),libraryCharacterId:a.id}, record(c,third)
  ]});
  assert.throws(()=>checkMergeSnapshot(change,{...chapter,body:"Changed"}),/Chapter changed/);
});

test("conversion supports renaming, ID collisions and a non-first default", () => {
  const source = {...b,defaultSkinId:special.id};
  const target = {...a,skins:[{...first,id:special.id,name:"Current"}]};
  const plan = planConversion({revision:1,characters:[source,target]},source.id,target.id,
    [{id:"one",characters:[linked(source,special),linked(source,other)]}],"Current");
  assert.equal(defaultSkin(plan.kept),target.skins[0]);
  const [added,extra]=plan.converted;
  assert.equal(added.name,"Current (2)");
  assert.notEqual(added.id,special.id);
  assert.equal(added.displayName,"Knight");
  assert.equal(extra.name,"Default");
  assert.deepEqual(plan.updates[0].patch.characters.map(r=>r.librarySkinId),[added.id,extra.id]);
});

test("conversion matches historical appearances and blocks ambiguous local assignments", () => {
  const renamed = changeLibrary(library,a.id,"New name",{...first,portraitUrl:"new"});
  const chapter = {id:"old",title:"Old",characters:[record(a,first)]};
  const plan=planConversion(renamed,a.id,b.id,[chapter]);
  assert.equal(plan.updates[0].patch.characters[0].portraitUrl,"new");
  assert.equal(plan.converted[0].displayName,"New name");
  const copy={...c,skins:[{...first,id:"other",displayName:a.name}]};
  const ambiguous={...library,characters:[a,b,copy]};
  assert.throws(()=>planConversion(ambiguous,a.id,b.id,[chapter]),/Two skins/);
  assert.equal(planConversion(ambiguous,a.id,b.id,[{...chapter,characters:[linked(a,first)]}]).updates.length,1);
  assert.throws(()=>planConversion(library,a.id,a.id,[]));
  assert.throws(()=>planConversion(library,b.id,"missing",[]));
  assert.throws(()=>planConversion(library,b.id,a.id,[],"  "));
});
