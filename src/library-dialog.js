import { assignSkin, changeLibrary, resolveRecord } from "./character-library.js";
import "./library-dialog.css";

export async function openLibrary({ adapter, admin, escapeHtml: esc, imageUrl, normalizeUrl, makeId,
  records = [], recordId, onAssign, onChange }) {
  const target = records.find(r => r.id === recordId);
  const modal = document.createElement("dialog");
  modal.className = "cast-library";
  modal.setAttribute("aria-label", "Global character library");
  modal.innerHTML = `
    <header><div><small>ULUNAVIR TALES</small><h2>Character library</h2></div>
    <button type="button" class="small-button" aria-label="Close library" id="cast-close">Close</button></header>
    <p role="status">Loading characters…</p><div class="cast-body"></div>`;
  document.body.append(modal);
  const $ = selector => modal.querySelector(selector);
  const body = $(".cast-body");
  const status = $('[role="status"]');
  const close = () => modal.close();
  $("#cast-close").onclick = close;
  window.addEventListener("hashchange", close);
  modal.addEventListener("close", () => {
    window.removeEventListener("hashchange", close);
    modal.remove();
  }, {once:true});
  modal.showModal();
  modal.addEventListener("error", event => {
    if (event.target.tagName !== "IMG") return;
    const fallback = document.createElement("span");
    fallback.textContent = "Unavailable";
    event.target.replaceWith(fallback);
  }, true);
  let library;
  try { library = await adapter.getLibrary(); }
  catch { status.textContent = "Could not load the library. Check your connection and try again."; return; }
  let query = "";
  const say = message => { status.textContent = message; };
  const button = (label, id, primary = false) =>
    `<button class="${primary ? "primary-button" : "small-button"}" type="button" data-cast="${id}">${label}</button>`;
  const preview = (p, s) => `<div class="cast-preview" style="--ink:${s.mainColor};--accent:${s.secondaryColor}">
    ${s.portraitUrl ? `<img loading="lazy" referrerpolicy="no-referrer" alt="" src="${esc(imageUrl(s.portraitUrl))}">` : '<span>No portrait</span>'}
    <div><strong>${esc(s.name)}</strong><div>${esc(s.displayName || p.name)}</div>
    <small><i></i><i></i> ${esc(s.dialogId)}</small></div></div>`;

  function browse(message = "") {
    say(message || (target ? `Choose a skin for [dialog: ${target.dialogId}]. The chapter text stays unchanged.`
      : onAssign ? "Choose a skin to add. Use a distinct dialogue ID for each appearance." : "Shared across stories. Changes apply to linked characters only."));
    body.innerHTML = `<div class="cast-tools"><input type="search" aria-label="Search library" placeholder="Find a character, skin or ID" value="${esc(query)}">
      ${admin ? button("New character", "new", true) : ""}</div><div class="cast-list"></div>`;
    const search = $("input");
    const list = $(".cast-list");
    const draw = () => {
      query = search.value;
      const needle = query.trim().toLowerCase();
      list.replaceChildren();
      for (const person of [...library.characters].sort((a,b) => a.name.localeCompare(b.name))) {
        const skins = person.skins.filter(s => [person.name, s.name, s.displayName, s.dialogId].join(" ").toLowerCase().includes(needle));
        if (!skins.length) continue;
        const section = document.createElement("section");
        section.innerHTML = `<header><h3>${esc(person.name)}</h3>${admin ? button("New skin","new-skin") : ""}</header><div class="cast-cards"></div>`;
        if (admin) section.querySelector("button").onclick = () => edit(person);
        for (const skin of skins) {
          const card = document.createElement("article");
          const used = records.filter(c => c.libraryCharacterId === person.id && c.librarySkinId === skin.id);
          card.innerHTML = preview(person,skin) +
            (used.length ? `<small>In chapter · ${used.map(c=>esc(c.dialogId)).join(", ")}</small>` : "") +
            `<footer>${onAssign ? button(target ? "Switch skin" : "Use skin", "choose") : ""}${admin ? button("Edit skin","edit") : ""}</footer>`;
          if (onAssign) card.querySelector('[data-cast="choose"]').onclick = () => choose(person,skin);
          if (admin) card.querySelector('[data-cast="edit"]').onclick = () => edit(person,skin);
          section.querySelector(".cast-cards").append(card);
        }
        list.append(section);
      }
      if (!list.childElementCount) list.textContent = "No matching skins.";
    };
    if (admin) $('[data-cast="new"]').onclick = () => edit();
    search.oninput = draw;
    draw();
    search.focus();
  }

  function form(html, label, submit) {
    modal.scrollTop = 0;
    body.innerHTML = `<form>${html}<footer>${button("Back","back")}<button class="primary-button" type="submit">${label}</button></footer></form>`;
    $('[data-cast="back"]').onclick = () => browse();
    $("form").onsubmit = async event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(event.target));
      for (const key in values) values[key] = values[key].trim();
      const controls = [...modal.querySelectorAll("button")];
      controls.forEach(b => b.disabled = true);
      modal.oncancel = e => e.preventDefault();
      try { await submit(values); }
      catch (error) { say(error.message); modal.scrollTop = 0; }
      finally { controls.forEach(b => b.disabled = false); modal.oncancel = null; }
    };
  }

  function choose(person,skin) {
    const original = skin.dialogId;
    let alias = original;
    for (let i = 2; records.some(c => c.dialogId.toLowerCase() === alias.toLowerCase()); i++) alias = original + "-" + i;
    say(target ? `Replace ${target.displayName} in this chapter only. Keep every [dialog: ${target.dialogId}] marker.` : "Use this ID in your chapter’s dialogue markers.");
    form(`<h3>${esc(person.name)}</h3>${preview(person, skin)}
      <label>Chapter dialogue ID<input name="alias" required value="${esc(target?.dialogId ?? alias)}" ${target ? "readonly" : ""}></label>`,
      target ? "Link this character" : "Add to chapter", async ({alias}) => {
        const next = assignSkin(records, recordId, person, skin, alias, makeId("character"));
        await onAssign(next);
        close();
      });
  }

  function edit(person,skin) {
    say(skin ? "Editing this public skin updates all chapters linked to it. Renaming a character affects all its skins." :
      "The character and skin will be public. Leave display name blank to show the character name.");
    const sample = skin ?? person?.skins[0];
    const input = (label, key, value = "", attrs = "") =>
      `<label>${label}<input name="${key}" value="${esc(value)}" ${attrs}></label>`;
    form(`
      ${input("Character name", "person", person?.name, "required maxlength=100")}
      ${input("Skin name", "name", skin?.name ?? (person ? "" : "Default"), "required maxlength=90")}
      ${input("Display name (optional)", "displayName", skin?.displayName, "maxlength=100")}
      ${input("Default dialogue ID", "dialogId", skin?.dialogId, "required maxlength=80 pattern=[a-zA-Z0-9_\\-]+")}
      ${input("Portrait URL (optional)", "portraitUrl", sample?.portraitUrl, "maxlength=2048")}
      <div class="cast-tools">${input("Main color", "mainColor", sample?.mainColor ?? "#8f5f35", "type=color")}
      ${input("Secondary color", "secondaryColor", sample?.secondaryColor ?? "#d7b56d", "type=color")}</div>
      <div id="cast-example"></div>`, skin ? "Save global changes" : "Save to library",
      async ({person:name, ...values}) => {
        if (values.portraitUrl) values.portraitUrl = await normalizeUrl(values.portraitUrl);
        const next = changeLibrary(library, person?.id ?? makeId("person"), name,
          {id:skin?.id ?? makeId("skin"), ...values});
        await adapter.saveLibrary(next);
        library = next;
        onChange?.(next);
        if (onAssign) records = records.map(r => resolveRecord(r, next));
        query = name;
        browse("Saved to the global library.");
        modal.scrollTop = 0;
      });
    const update = () => {
      const {person:name, ...values} = Object.fromEntries(new FormData($("form")));
      if (!/^https?:\/\//i.test(values.portraitUrl)) values.portraitUrl = "";
      $("#cast-example").innerHTML = preview({name},values);
    };
    $("form").onchange = update;
    update();
  }
  browse();
}
