import { test } from "node:test";
import assert from "node:assert/strict";
import { chapterParts } from "../src/cinematic-editor.js";

test("dialogue and media stay separate from adjacent prose without blank lines", () => {
  const lines = ["![Sea](sea.gif)", "A ship.", "[dialog: a,b : Crew] **Halt!**",
    "[npc: Captain] Wait.", "[music-end: ambience]", "Next paragraph."];
  const body = "  " + lines.join("  \n  ") + "\n\n";
  const parts = chapterParts(body);
  assert.deepEqual(parts.map(part => part.value), lines);
  for (const { start, end, value } of parts) assert.equal(body.slice(start, end), value);
  const { start, end } = parts[2];
  assert.equal(body.slice(0, start) + "New" + body.slice(end), body.replace(lines[2], "New"));
});

test("preserve code samples, line breaks and an empty draft", () => {
  const code = "```\n[dialog: a] Example\n\n![Sea](sea.gif)\n```";
  assert.deepEqual(chapterParts(code + "\nLine one\nLine two").map(p => p.value),
    [code, "Line one\nLine two"]);
  assert.deepEqual(chapterParts(""), [{ start: 0, end: 0, value: "" }]);
});
