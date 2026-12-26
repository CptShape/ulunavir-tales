import { test } from "node:test";
import assert from "node:assert/strict";
import { assignSkin, changeLibrary, libraryLink, newLibrary, resolveRecord } from "../src/character-library.js";

const past = { id:"one", dialogId:"jv", name:"Past", displayName:"", mainColor:"#000000", secondaryColor:"#888888", portraitUrl:"" };
const voice = { ...past, id:"two", name:"Voice", dialogId:"sv", displayName:"Silver Voice", mainColor:"#ffffff" };
const original = changeLibrary(newLibrary(), "person", "Julius", past);
const library = changeLibrary(original, "person", "Julius", voice);
const [person] = library.characters;

test("two skins can appear independently, without rewriting chapter IDs", () => {
  const records = assignSkin([], null, person, past, "flashback", "r1");
  const both = assignSkin(records, null, person, voice, "sv", "r2");
  assert.deepEqual(both.map(r => [r.dialogId,r.displayName]), [["flashback","Julius"],["sv","Silver Voice"]]);
  assert.throws(() => assignSkin(both,null,person,past,"SV","r3"));
  const linked = assignSkin(both, "r1", person, voice);
  assert.equal(linked[0].dialogId,"flashback");
  assert.equal(linked[0].id,"r1");
  assert.deepEqual(both[1], linked[1]);
  assert.equal(both[0].displayName,"Julius");
});
test("global changes affect the linked skin alone and snapshots survive missing references", () => {
  const [r] = assignSkin([], null, person, voice, "sv", "one");
  const next = changeLibrary(library, person.id, "Julius", {...voice, displayName:"Changed"});
  assert.equal(resolveRecord(r,next).displayName, "Changed");
  assert.equal(resolveRecord(r,library).displayName, "Silver Voice");
  assert.equal(resolveRecord(r,newLibrary()),r);
  assert.deepEqual(libraryLink({...r, librarySkinId:undefined}),{});
  assert.throws(()=>changeLibrary(next, person.id,"Julius",{...voice,id:"another"}));
});
