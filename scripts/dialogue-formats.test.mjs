import { test } from "node:test";
import assert from "node:assert/strict";
import { dialoguePattern, replaceDialogueBlocks } from "../src/dialogue.js";
import { chapterParts } from "../src/cinematic-editor.js";
import { parseChapterFile } from "../src/chapter-import.js";

function read(body) {
  const dialogs = [];
  const remaining = replaceDialogueBlocks(body, dialog => {
    dialogs.push(dialog);
    return "<speech>";
  });
  return { dialogs, remaining };
}

test("mixed legacy, inline, shared and NPC dialogue uses one line of speech per box", () => {
  const body = [
    "[dialog: jv] ", "*Onlara sadece bir cevap listesi götürmeyeceğim.*",
    "İlk başlığı seçti.", "[dialog: jv, a: İkisi] **Evet.**",
    "[npc: Nöbetçi]", "  Dur!", "[dialog:a]", "> Emirler",
  ].join("\r\n");
  const { dialogs, remaining } = read(body);
  assert.deepEqual(dialogs.map(d => d.message), [
    "*Onlara sadece bir cevap listesi götürmeyeceğim.*", "**Evet.**", "Dur!", "> Emirler",
  ]);
  assert.equal(dialogs[1].characterName, "jv, a");
  assert.equal(dialogs[1].displayName, "İkisi");
  assert.equal(dialogs[2].npc, true);
  assert.equal(dialogs[2].displayName, "Nöbetçi");
  assert.match(remaining, /İlk başlığı seçti\./);
  assert.doesNotMatch(remaining, /Onlara/);
});

test("a blank marker cannot consume a separate block, cue or speaker", () => {
  for (const next of ["\nNarration", "   \nText", "# Title", "---", "![Sea](pic.jpg)", "[music: m]",
    "[music-end: ambience]", "[video: v]", "```\n[dialog:a] Code\n```", "[npc: N] Hi", "[dialog:b] Hi"]) {
    const body = "[dialog:a] \n  " + next;
    const { dialogs } = read(body);
    assert.equal(dialogs[0].message, "", next);
    assert.equal(dialogs.length, next.endsWith("Hi") ? 2 : 1);
    assert.equal(chapterParts(body)[0].value, "[dialog:a]");
  }
});

test("cinematic editing preserves indentation, line endings and adjacent text", () => {
  for (const separator of [" ", " \n", "\t\r\n  "]) {
    const body = "Intro\n  [dialog: jv]" + separator + "*Before*\nAfter";
    const [intro, speech, after] = chapterParts(body);
    assert.equal(intro.value, "Intro");
    assert.equal(after.value, "After");
    const { prefix, message } = dialoguePattern.exec(speech.value).groups;
    assert.equal(message, "*Before*");
    const edited = body.slice(0, speech.start) + prefix + "New words" + body.slice(speech.end);
    assert.equal(edited, body.replace("*Before*", "New words"));
  }
});

test("chapter import accepts both placements and still rejects missing text or unknown IDs", () => {
  const parse = body => parseChapterFile(JSON.stringify({
    format: "ulunavir-chapter", version: 1, importId: "ad2ef943-dd8c-4014-9d4f-b06747a3dbfe",
    title: "Gate", body, images: [], characters: [{dialogId: "jv"}],
  }), url => url);
  const body = "[dialog:jv]\n*One.*\n[dialog:jv] Two.\n[npc: Guard]\nThree.";
  assert.equal(parse(body).body, body);
  assert.throws(() => parse("[dialog:jv]\n\nText"), /Line 1/);
  assert.throws(() => parse("[dialog:jv]\n[npc: Guard] Stop!"), /Line 1/);
  assert.throws(() => parse("[dialog:unknown]\nHello."), /known character/);
});
