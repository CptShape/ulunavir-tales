// Temporary speakers exist only in Markdown. A real character may still use "npc" as an ID.
export const NPC_STYLE = { mainColor: "#405267", secondaryColor: "#d1dae6" };

export function npcMarker(value) {
  const name = value?.trim();
  if (!name || /[\[\]\r\n]/.test(name)) {
    throw new Error("Enter a display name on one line without square brackets.");
  }
  return "[npc: " + name + "]";
}
