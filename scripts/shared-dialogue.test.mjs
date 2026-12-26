import {test} from "node:test";
import assert from "node:assert/strict";
import {parseChapterFile} from "../src/chapter-import.js";
import {dialogueLines,renameSpeaker,npcName} from "../src/dialogue.js";
import {planMerge, planNpcConversion,skinKey} from "../src/library-merge.js";
import {castArcs,filterCast,allCastArcs} from "../src/library-filter.js";

const people=["Rem","Ram","Copy"].map(name=>({
  id:name, name, defaultSkinId:name, skins:[{id:name, name:"Default",dialogId:name.toLowerCase()}],
}));
const characters=people.map(p=>({id:p.id,libraryCharacterId:p.id,librarySkinId:p.id,dialogId:p.skins[0].dialogId}));
const library={revision:1,characters:people};
const chapter={id:"one",characters,body:"[dialog:rem, Ram : ???] Hi!\n[dialog:ram]\nYes!\n[dialog:ram,copy,rem] All."};

test("multiple speakers import with independent IDs and optional label",()=>{
  const parse=body=>parseChapterFile(JSON.stringify({format:"ulunavir-chapter",version:1,
    importId:"ad2ef943-dd8c-4014-9d4f-b06747a3dbfe",title:"One",images:[],body,characters}),x=>x);
  assert.equal(parse("[dialog:rem, Ram : ???] Hi!").characters.length,3);
  assert.throws(()=>parse("[dialog:rem,wrong] Hi!"),/known character/);
  assert.throws(()=>parse("[dialog:rem,,ram] Hi!"),/known character/);
});

test("rename and merge rewrite individual identifiers and keep prose and code",()=>{
  const tail="\r\nInline [dialog:ram] test\r\n```\r\n[dialog:ram,rem] code\r\n```";
  assert.equal(renameSpeaker("[dialog:rem, RAM : ???] Hi!"+tail,"ram","new"),"[dialog:rem,new : ???] Hi!"+tail);
  const keys=people.map(p=>skinKey(p,p.skins[0]));
  const plan=planMerge(library,new Set([keys[0],keys[2]]),keys[0],[chapter]);
  assert.equal(plan.updates[0].count,2);
  assert.ok(plan.updates[0].patch.body.endsWith("[dialog:ram,rem] All."));
});

test("conversion preserves the rest of a group, even with punctuation in an NPC name",()=>{
  const name="Gözcü, 1:2";
  const plan=planNpcConversion(library,"Ram",[chapter],name);
  const {body}=plan.updates[0].patch;
  assert.ok(body.includes("[npc: Gözcü, 1:2]"));
  assert.equal(npcName(body.split(",")[1].split(" ")[0]),name);
  assert.equal(plan.updates[0].count,3);
});

test("count a line once per identity, including legacy markers, respecting access and arc",async()=>{
  const more={...chapter,id:"two",published:false,characters:[...characters,{...characters[0],dialogId:"old"}],
    body:"[dialog:rem,old] Hello\n[npc: Ram] Yes\n```\n[dialog:rem] no\n```"};
  const story={arcs:[{id:"a",chapters:[chapter]},{id:"b",chapters:[more]}]};
  const adapter={getStory:async()=>story,listMergeChapters:async()=>[chapter,more]};
  const publicArcs=await allCastArcs(adapter,false,[{id:"s"}],()=>false);
  assert.equal(filterCast(library,publicArcs,"").counts.get("Rem"),2);
  const all=await allCastArcs(adapter,true,[]);
  assert.deepEqual([...filterCast(library,all,"").counts],[["Rem",3],["Ram",3],["Copy",1]]);
  assert.equal(filterCast(library,castArcs(story,true),"b").counts.get("Rem"),1);
  assert.deepEqual(dialogueLines({...chapter,renderMode:"html"}),[]);
});
