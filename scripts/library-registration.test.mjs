import {test} from "node:test";
import assert from "node:assert/strict";
import {registerCast} from "../src/library-registration.js";
import {newLibrary, resolveRecord, defaultSkin} from "../src/character-library.js";

let serial = 0;
const issue = prefix => prefix + "-" + (++serial);
const rem = {id:"one",dialogId:"rem",displayName:"Rem Octappen",portraitUrl:"https://example.org/rem.png",mainColor:"#000011",secondaryColor:"#000022"};
const ram = {...rem,id:"two",dialogId:"ram",displayName:"Ram Octappen"};
const draft = {published:false,body:"[npc: Witness] Hi\n[dialog: rem: ???] Hello",characters:[rem,ram]};

test("draft and unused speakers register once, NPCs stay inline and aliases survive",()=>{
  const chapters=[draft,{body:"", characters:[{...rem,id:"again",dialogId:"alias"}]}];
  const plan=registerCast(newLibrary(),chapters,issue);
  assert.equal(plan.library.characters.length,2);
  assert.equal(plan.library.revision,1);
  assert.equal(plan.chapters[0].body,draft.body);
  assert.equal(plan.chapters[1].characters[0].dialogId,"alias");
  assert.equal(plan.chapters[1].characters[0].librarySkinId,plan.chapters[0].characters[0].librarySkinId);
  assert.equal(draft.characters[0].librarySkinId,undefined);
  assert.equal(registerCast(plan.library,chapters,issue).library,plan.library);
  assert.deepEqual(registerCast(plan.library,plan.chapters,issue).chapters,plan.chapters);
});

test("alternate portraits and colors preserve the default and do not overwrite other speakers",()=>{
  const base=registerCast(newLibrary(),[draft],issue);
  const chapter={characters:[...base.chapters[0].characters,{...rem,dialogId:"older",portraitUrl:""},{...rem,dialogId:"school",mainColor:"#333333"}]};
  const plan=registerCast(base.library,[chapter],issue);
  assert.equal(plan.library.characters.length,2);
  assert.equal(plan.added,2);
  assert.equal(plan.library.characters[0].skins.length,3);
  assert.equal(base.library.characters[0].skins.length,1);
  assert.deepEqual(defaultSkin(plan.library.characters[0]),defaultSkin(base.library.characters[0]));
  for(const row of plan.chapters[0].characters) assert.deepEqual(resolveRecord(row,plan.library),row);
});

test("same speaker IDs cannot join unrelated people or resurrect retired links",()=>{
  const ch={characters:[rem,{...rem,id:"other",displayName:"??"}]};
  const plan=registerCast(newLibrary(),[ch],issue);
  assert.equal(plan.library.characters.length,2);
  assert.throws(()=>registerCast(newLibrary(),plan.chapters,issue),/changed/);
  assert.equal(registerCast(newLibrary(),[{body:"[npc: Guard] Halt!"}],issue).added,0);
});
