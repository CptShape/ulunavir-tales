import {test} from "node:test";
import assert from "node:assert/strict";
import {npcMarker} from "../src/npc.js";
import {parseChapterFile} from "../src/chapter-import.js";
import {checkMergeSnapshot, planNpcConversion} from "../src/library-merge.js";

const guard = {id:"s", name:"Default", dialogId:"g", portraitUrl:"portrait", mainColor:"#123456", secondaryColor:"#654321"};
const disguised = {...guard, id:"s2", name:"Disguise", dialogId:"g2"};
const person = {id:"p", name:"Guard", skins:[guard,disguised]};
const other = {id:"p2", name:"Guard captain", skins:[{...guard,id:"s3"}]};
const library = {revision:4,characters:[person,other]};
const local = {...guard,displayName:"Guard"};
const linked = {id:"two", dialogId:"alt", libraryCharacterId:"p",librarySkinId:"s2"};
const chapter = {id:"ch", characters:[local,linked,{...local,dialogId:"npc"}]};

test("NPC markers import without characters and coexist with a regular npc ID", () => {
  const parse = (body, characters=[]) => parseChapterFile(JSON.stringify({
    format:"ulunavir-chapter",version:1,importId:"ad2ef943-dd8c-4014-9d4f-b06747a3dbfe",
    title:"Gate",characters,body,images:[],
  }), x=>x);
  const body = npcMarker("  Kapı Muhafızı  ")+" Dur!";
  assert.equal(body,"[npc: Kapı Muhafızı] Dur!");
  assert.deepEqual(parse(body).characters,[]);
  const both=body+"\n[dialog: npc] Open!";
  assert.equal(parse(both,[{dialogId:"npc"}]).body,both);
  assert.throws(()=>parse(both), /known character/);
  for(const invalid of ["[npc: ] Hi", "[npc: Guard]", "[npc: Hello", "[npc: [X]] Hi"]) {
    assert.throws(()=>parse(invalid),/Line 1/);
  }
  assert.throws(()=>npcMarker("A]\n[dialog: g"));
});

test("NPC conversion covers all skins and exact local speakers without changing speech",()=>{
  const example="Text [dialog: g] inline\r\n```\r\n[dialog:g] code\r\n```\r\n[npc: Someone] Hi\r\n[dialog:npc] OK";
  const body="  [Dialog: G ] *Stop!*\r\n[dialog:alt: ???]\tWho?\r\n"+example;
  const changed={...chapter,body};
  const plan=planNpcConversion(library,"p",[changed,{id:"unrelated",characters:[{...local,displayName:"Captain"}],body}],"  Gözcü  ");
  assert.deepEqual(plan.next,{revision:5,characters:[other]});
  assert.equal(plan.updates.length,1);
  const [change]=plan.updates;
  assert.deepEqual(change.patch,{characters:[chapter.characters[2]],body:"  [npc: Gözcü] *Stop!*\r\n[npc: ???]\tWho?\r\n"+example});
  assert.deepEqual([change.local,change.linked,change.count,change.overrides],[1,1,2,1]);
  assert.equal(changed.body,body);
  assert.equal(changed.characters.length,3);
  assert.equal(library.characters.length,2);
  assert.throws(()=>checkMergeSnapshot(change,{...changed,body:"Edited"}),/Chapter changed/);
});

test("unused and HTML records are removed without rewriting body or guessing ambiguous names",()=>{
  const html={...chapter,body:"<div>[dialog: g]</div>",renderMode:"html"};
  const plan=planNpcConversion(library,"p",[html,{...chapter,id:"empty"}],"Guard");
  for (const change of plan.updates) {
    assert.equal(change.count,0);
    assert.deepEqual(change.patch,{characters:[chapter.characters[2]]});
  }
  assert.throws(()=>planNpcConversion(library,"p",[{...chapter,characters:[local,{...local,displayName:"Other"}]}],"Guard"),/Ambiguous/);
  assert.throws(()=>planNpcConversion(library,"p",[],"  "));
  assert.throws(()=>planNpcConversion(library,"unknown",[],"Guard"));
});

test("similar local appearances are opt-in per chapter, never by ID alone", () => {
  const recolored={...local,mainColor:"#aaaaaa"};
  const chapters=["one","two"].map(id=>({id,characters:[recolored],body:"[dialog:g] Hi"}));
  const initial=planNpcConversion(library,"p",chapters,"Guard");
  assert.equal(initial.updates.length,0);
  assert.equal(initial.candidates.length,2);
  const selected=planNpcConversion(library,"p",chapters,"Guard",new Set([initial.candidates[1].key]));
  assert.deepEqual(selected.updates.map(u=>u.id),["two"]);
  assert.equal(selected.updates[0].patch.body,"[npc: Guard] Hi");
  const occupied={...other,skins:[{...recolored,id:"different"}]};
  const owned=planNpcConversion({...library,characters:[person,occupied]},"p",chapters,"Guard");
  assert.equal(owned.candidates.length,0);
});
