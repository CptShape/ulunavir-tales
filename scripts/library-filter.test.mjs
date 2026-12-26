import {test} from "node:test";
import assert from "node:assert/strict";
import {castArcs, filterCast, listCastStories} from "../src/library-filter.js";
import {changeLibrary} from "../src/character-library.js";

const legacy = {displayName:"Ayrton", dialogId:"a", portraitUrl:"one", mainColor:"#123456", secondaryColor:"#abcdef"};
const primary = {...legacy, id:"present", name:"Default"};
const past = {...primary, id:"past", name:"Past", portraitUrl:"two"};
const person = {id:"ao",name:"Ayrton",skins:[primary,past]};
const library = {revision:1,characters:[person]};
const linked = {...legacy, dialogId:"old", libraryCharacterId:person.id, librarySkinId:past.id};
const local = {...legacy,displayName:"Another person"};
const story = {arcs:[
  {id:"i",title:"One",chapters:[{id:"1",characters:[legacy,linked,local,{...linked,dialogId:"flashback"}]}]},
  {id:"ii",title:"Two",chapters:[{id:"2",characters:[linked,local]},{id:"3",published:false,characters:[legacy]}]},
  {id:"iii",title:"Draft",chapters:[{id:"4",published:false,characters:[linked]}]},
]};

test("catalogue lists public and editable stories without duplicates, reserving the full list for admin",async()=>{
  const items=["A","B","C","D"].map(id=>({id,title:id}));
  const adapter={
    listBrowserStories:async()=>[items[2]],
    listCreatorStories:async uid=>{assert.equal(uid,"u");return [items[1],items[2]];},
    listEditorStories:async email=>{assert.equal(email,"e");return [items[0]];},
    listAllStories:async()=>items,
  };
  assert.deepEqual(await listCastStories(adapter,false),[items[2]]);
  assert.deepEqual(await listCastStories(adapter,false,{uid:"u",email:"e"}),items.slice(0,3));
  assert.deepEqual(await listCastStories(adapter,true),items);
});

test("story and arc filters count distinct chapters for each linked or historical look",()=>{
  const renamed=changeLibrary(library,person.id,"Renamed",{...primary,portraitUrl:"changed"});
  const arcs=castArcs(story,false);
  assert.deepEqual(arcs.map(a=>a.id),["i","ii"]);
  const all=filterCast(renamed,arcs,"");
  assert.deepEqual([...all.people.get("ao").get("past")],["1","2"]);
  assert.deepEqual([...all.people.get("ao").get("present")],["1"]);
  assert.equal(all.local.length,1);
  assert.deepEqual([...all.local[0].chapters],["1","2"]);
  const second=filterCast(renamed,arcs,"ii");
  assert.deepEqual([...second.people.get("ao").keys()],["past"]);
  assert.deepEqual([...second.local[0].chapters],["2"]);
  assert.deepEqual([...filterCast(library,castArcs(story,true),"ii").people.get("ao").keys()],["past","present"]);
});

test("ambiguous copies and stale links cannot create a false global match",()=>{
  const ambiguous={...library,characters:[person,{...person,id:"other"}]};
  const arc=[{id:"x",chapters:[{id:"c",characters:[legacy]}]}];
  assert.equal(filterCast(ambiguous,arc,"").people.size,0);
  arc[0].chapters[0].characters=[{...legacy,libraryCharacterId:"retired",librarySkinId:"present"}];
  const result=filterCast(library,arc,"");
  assert.equal(result.people.size,0);
  assert.equal(result.local.length,1);
});
