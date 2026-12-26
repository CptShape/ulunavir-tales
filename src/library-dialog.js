import { dialogueLines } from "./dialogue.js";
import { allCastArcs, castArcs, filterCast, listCastStories } from "./library-filter.js";
import { NPC_STYLE, npcMarker } from "./npc.js";
import { planConversion, planMerge, planNpcConversion, skinKey } from "./library-merge.js";
import { assignSkin, changeLibrary, defaultSkin, resolveRecord } from "./character-library.js";
import "./library-dialog.css";

export async function openLibrary({ adapter, admin, escapeHtml: esc, imageUrl, normalizeUrl, makeId,
  records = [], recordId, onAssign, onChange, onLogin, signedIn, onClose, user, canEditStory, renderDialogueBox }) {
  if (document.querySelector("dialog.cast-library[open]")) return;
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
    onClose?.();
  }, {once:true});
  modal.showModal();
  modal.addEventListener("error", event => {
    if (event.target.tagName !== "IMG") return;
    if (event.target.classList.contains("dialog-portrait")) {
      event.target.parentElement?.classList.remove("has-portrait");
      event.target.remove();
      return;
    }
    const fallback = document.createElement("span");
    fallback.textContent = "Unavailable";
    event.target.replaceWith(fallback);
  }, true);
  let library;
  try { library = await adapter.getLibrary(); }
  catch { status.textContent = "Could not load the library. Check your connection and try again."; return; }
  let query = "";
  let stories, scope, allArcs;
  let sort = "name";
  let arcId = "";
  const forgetScope = () => { scope = null; arcId = ""; };
  const countLabel = n => n + (n === 1 ? " chapter" : " chapters");
  const selected = new Set();
  let merging = false;
  let scanning = false;
  const selectedEntries = () => library.characters.flatMap(person => person.skins
    .filter(skin => selected.has(skinKey(person,skin))).map(skin => ({person,skin})));
  const say = message => { status.textContent = message; };
  const button = (label, id, primary = false) =>
    `<button class="${primary ? "primary-button" : "small-button"}" type="button" data-cast="${id}">${label}</button>`;
  const preview = (p, s) => `<div class="cast-preview" style="--ink:${esc(s.mainColor ?? "#8f5f35")};--accent:${esc(s.secondaryColor ?? "#d7b56d")}">
    ${s.portraitUrl ? `<img loading="lazy" referrerpolicy="no-referrer" alt="" src="${esc(imageUrl(s.portraitUrl))}">` : '<span>No portrait</span>'}
    <div><strong>${esc(s.name)}</strong><div>${esc(s.displayName || p.name)}</div>
    <small><i></i><i></i> ${esc(s.dialogId)}</small></div></div>`;

  async function browse(message = "") {
    const canManage = admin && !onAssign;
    modal.scrollTop = 0;
    say(message || (target ? `Choose a skin for [dialog: ${target.dialogId}]. The chapter text stays unchanged.`
      : onAssign ? "Choose a skin to add. Use a distinct dialogue ID for each appearance." : "Shared across stories. Changes apply to linked characters only."));
    if (merging) say(message || "Select character checks its default skin. Check any other duplicates too. Unchecked skins stay separate under the surviving character.");
    const access = admin ? (onAssign ? '<small>Merge or convert characters from Creator → Character library.</small>' : "") : `<div class="cast-access"><span>${signedIn ? "Read only · Global changes require the site administrator account." : "Read only · Sign in as administrator to create, edit or merge characters."}</span>
      ${onLogin ? button(signedIn ? "Switch account" : "Log in", "login") : ""}</div>`;
    body.innerHTML = `${access}<div class="cast-tools cast-toolbar"><input type="search" aria-label="Search library" placeholder="Find a character, skin or ID" value="${esc(query)}">
      ${merging ? button("Cancel", "cancel-merge")+button("Review merge","review",true)
        : (canManage ? button("Merge duplicates", "merge") : "") + (admin ? button("New character", "new", true) : "")}
      <div class="cast-filters">
        <label>Story<select name="story" disabled><option value="">Loading stories…</option></select></label>
        <label>Arc<select name="arc" disabled><option value="">All arcs</option></select></label>
        <label>Sort by<select name="sort">
          <option value="name">Name A–Z</option>
          <option value="most">Most dialogue first</option>
          <option value="least">Least dialogue first</option>
        </select></label>
        ${button("Clear filters","clear")}
      </div></div>
      <small class="cast-count" aria-live="polite"></small><div class="cast-list"></div>`;
    if ($('[data-cast="login"]')) $('[data-cast="login"]').onclick = async () => {
      try { await onLogin(); admin = true; signedIn = true; stories = null; allArcs = null; forgetScope(); browse("Signed in as site administrator."); }
      catch (err) { say(err.message); }
    };
    const review = $('[data-cast="review"]');
    function refreshSelection() {
      if (!review) return;
      review.textContent = "Review merge (" + selected.size + ")";
      review.disabled = selected.size < 2 || scanning;
    }
    if (merging) {
      $('[data-cast="cancel-merge"]').onclick = () => { merging = false; selected.clear(); browse(); };
      review.onclick = () => scanChapters(reviewMerge);
      refreshSelection();
    } else if (canManage) {
      $('[data-cast="merge"]').onclick = () => { merging = true; browse(); };
    }
    const search = $('input[type="search"]');
    const storySelect = $('select[name="story"]');
    const arcSelect = $('select[name="arc"]');
    const sortSelect = $('select[name="sort"]');
    sortSelect.value = sort;
    const reset = $('[data-cast="clear"]');
    const count = $(".cast-count");
    const list = $(".cast-list");
    let cast = scope && filterCast(library, scope.arcs, arcId);
    let loading = false;
    let totals;
    const loadTotals = async () => {
      if (scope || sort === "name" || totals || loading) return;
      const pending = allArcs ??= (async () => {
        stories ??= listCastStories(adapter, admin, user);
        return allCastArcs(adapter, admin, await stories, canEditStory);
      })();
      try {
        const arcs = await pending;
        if (pending !== allArcs || !list.isConnected) return;
        totals = filterCast(library, arcs, "").counts;
        draw();
      } catch {
        if (pending !== allArcs) return;
        allArcs = null;
        if (!list.isConnected || scope || loading || sort === "name") return;
        sort = sortSelect.value = "name";
        draw();
        count.textContent = "Dialogue counts unavailable. Choose a sort order to retry.";
      }
    };
    const arcOptions = () => {
      arcSelect.replaceChildren(new Option("All arcs", ""));
      for (const arc of scope?.arcs ?? []) arcSelect.add(new Option(arc.title, arc.id));
      arcSelect.value = arcId;
      arcSelect.disabled = !scope?.arcs.length;
    };
    const draw = () => {
      query = search.value;
      const needle = query.trim().toLowerCase();
      list.replaceChildren();
      reset.disabled = !(query || scope || loading || sort !== "name");
      if (loading) {
        count.textContent = "Loading chapter characters…";
        return;
      }
      const counts = cast?.counts ?? totals;
      if (sort !== "name" && !counts) {
        count.textContent = "Counting dialogue lines…";
        return;
      }
      const lines = person => counts?.get(person.id) ?? 0;
      const direction = sort === "most" ? -1 : sort === "least" ? 1 : 0;
      const sorted = [...library.characters].sort((a,b) => direction * (lines(a) - lines(b)) || a.name.localeCompare(b.name));
      for (const person of sorted) {
        const appearances = cast?.people.get(person.id);
        if (cast && !appearances) continue;
        const primary = defaultSkin(person);
        const matches = s => [person.name, s.name, s.displayName, s.dialogId].join(" ").toLowerCase().includes(needle);
        if (!person.skins.some(matches)) continue;
        const ordered = [primary, ...person.skins.filter(s => s.id !== primary.id)];
        if (appearances) ordered.sort((a,b) => Number(appearances.has(b.id)) - Number(appearances.has(a.id)));
        const skins = merging ? ordered : ordered.filter(matches);
        const primaryKey = skinKey(person, primary);
        const section = document.createElement("section");
        const score = direction ? `<small class="cast-lines">${lines(person)} dialogue ${lines(person) === 1 ? "line" : "lines"}</small>` : "";
        section.innerHTML = `<header><div><h3>${esc(person.name)}</h3>${score}</div><div>
          ${merging ? button(selected.has(primaryKey) ? "Deselect character" : "Select character", "select")
            : admin ? button("Edit character", "character")+button("New skin","new-skin")
              + (canManage && library.characters.length > 1 ? button("Convert to skin", "convert") : "")
              + (canManage ? button("Convert to NPC", "npc") : "") : ""}
          </div></header><div class="cast-cards"></div>`;
        const sectionButton = section.querySelector('[data-cast="select"]');
        const checkboxes = new Map();
        if (merging) {
          sectionButton.onclick = () => checkboxes.get(primaryKey).click();
        } else if (admin) {
          section.querySelector('[data-cast="character"]').onclick = () => edit(person,primary,true);
          section.querySelector('[data-cast="new-skin"]').onclick = () => edit(person);
          const convert = section.querySelector('[data-cast="convert"]');
          if (convert) convert.onclick = () => scanChapters(chapters => reviewConversion(person, chapters));
          if (canManage) section.querySelector('[data-cast="npc"]').onclick = () => scanChapters(chapters => reviewNpc(person, chapters));
        }
        for (const skin of skins) {
          const card = document.createElement("article");
          const used = records.filter(c => c.libraryCharacterId === person.id && c.librarySkinId === skin.id);
          const isDefault = skin.id === primary.id;
          const key = skinKey(person,skin);
          const chapterCount = appearances?.get(skin.id)?.size;
          const badges = [isDefault ? "Default skin" : "", chapterCount ? countLabel(chapterCount) : ""].filter(Boolean);
          card.innerHTML = (badges.length ? `<small class="cast-default">${badges.join(" · ")}</small>` : "") + preview(person,skin) +
            (used.length ? `<small>In chapter · ${used.map(c=>esc(c.dialogId)).join(", ")}</small>` : "") +
            (merging ? `<label class="cast-toggle"><input type="checkbox" ${selected.has(key) ? "checked" : ""}>Merge this skin</label>`
              : `<footer>${onAssign ? button(target ? "Switch skin" : "Use skin", "choose") : ""}${admin ? button(isDefault ? "Edit default skin" : "Edit skin","edit") : ""}</footer>`);
          if (merging) {
            const box = card.querySelector("input");
            checkboxes.set(key,box);
            box.onchange = () => {
              if (box.checked) selected.add(key);
              else selected.delete(key);
              sectionButton.textContent = selected.has(primaryKey) ? "Deselect character" : "Select character";
              refreshSelection();
            };
          } else {
            if (onAssign) card.querySelector('[data-cast="choose"]').onclick = () => choose(person,skin);
            if (admin) card.querySelector('[data-cast="edit"]').onclick = () => edit(person,skin);
          }
          section.querySelector(".cast-cards").append(card);
        }
        list.append(section);
      }
      const total = list.childElementCount;
      count.textContent = total + (total === 1 ? " library character" : " library characters")
        + (cast && canManage ? " · Filters only change this list. Library edits apply across stories." : "");
      if (!list.childElementCount) list.textContent = "No matching characters.";
    };
    if (admin && !merging) $('[data-cast="new"]').onclick = () => edit();
    search.oninput = draw;
    sortSelect.onchange = () => {
      sort = sortSelect.value;
      modal.scrollTop = 0;
      draw();
      loadTotals();
    };
    arcSelect.onchange = () => {
      arcId = arcSelect.value;
      cast = filterCast(library, scope.arcs, arcId);
      modal.scrollTop = 0;
      draw();
    };
    let request = 0;
    storySelect.onchange = async () => {
      const id = storySelect.value;
      const current = ++request;
      forgetScope();
      cast = null;
      loading = Boolean(id);
      modal.scrollTop = 0;
      arcOptions();
      draw();
      if (!id) return loadTotals();
      try {
        const story = await adapter.getStory(id, {readOnly:true});
        if (!storySelect.isConnected || current !== request) return;
        if (!story) throw new Error("Story unavailable");
        scope = {id, arcs:castArcs(story, admin || canEditStory(story))};
        cast = filterCast(library, scope.arcs, arcId);
        loading = false;
        arcOptions();
        draw();
      } catch {
        if (!storySelect.isConnected || current !== request) return;
        loading = false;
        storySelect.value = "";
        forgetScope();
        cast = null;
        draw();
        count.textContent = "Could not load this story. Showing all stories. Select it again to retry.";
        loadTotals();
      }
    };
    reset.onclick = () => {
      search.value = "";
      sort = sortSelect.value = "name";
      storySelect.value = "";
      storySelect.onchange();
      search.focus();
    };
    arcOptions();
    draw();
    loadTotals();
    search.focus();
    try {
      stories ??= listCastStories(adapter, admin, user);
      const options = await stories;
      if (!storySelect.isConnected) return;
      storySelect.replaceChildren(new Option("All stories", ""));
      for (const story of options) storySelect.add(new Option(story.title, story.id));
      storySelect.value = scope?.id ?? "";
      storySelect.disabled = scanning || !options.length;
    } catch {
      stories = null;
      storySelect.replaceChildren(new Option("Stories unavailable", ""));
    }
  }

  async function scanChapters(review) {
    if (scanning) return;
    scanning = true;
    const controls = [...body.querySelectorAll("button,input,select")];
    controls.forEach(el => el.disabled = true);
    say("Checking linked and older chapter records…");
    modal.scrollTop = 0;
    try {
      const chapters = await adapter.listMergeChapters();
      if (modal.open) review(chapters);
    } catch (error) {
      browse("Could not prepare preview. " + error.message);
    } finally {
      scanning = false;
      if ($('[data-cast="review"]')) $('[data-cast="review"]').disabled = selected.size < 2;
    }
  }

  function chapterImpact(updates, details = "", localInfo = "Local matches use the original name, ID, portrait and colors.") {
    const sum = field => updates.reduce((n,u)=>n+u[field],0);
    const ordered = [...updates].sort((a,b) => b.count - a.count);
    return `<h3>${updates.length} chapters · ${sum("count")} dialogue lines</h3>
      <p>${sum("linked")} linked entries. ${details}</p>
      <p>${sum("local") ? sum("local") + " legacy entries. " + localInfo + " " : ""}Zero lines means the chapter lists the character without dialogue.</p>
      ${updates.length ? `<ol>${ordered.map(u=>`<li>${esc(u.title || u.id)} · ${u.count} lines</li>`).join("")}</ol>` :
        "<p>No matching chapter entries. Only the library will change.</p>"}`;
  }

  async function applyPlan(plan) {
    say("Saving library and chapter changes together…");
    await adapter.saveLibrary(plan.next, plan.updates);
    library = plan.next;
    allArcs = null;
    if (scope) {
      const changes = new Map(plan.updates.map(u => [u.id, u.patch]));
      for (const arc of scope.arcs) {
        for (const chapter of arc.chapters) {
          const patch = changes.get(chapter.id);
          if (!patch) continue;
          chapter.characters = patch.characters;
          if (patch.body !== undefined) chapter.lines = dialogueLines(patch);
        }
      }
    }
  }

  function reviewNpc(source, chapters) {
    say("All skins will use the same temporary speaker. Portraits and custom colors will be removed. Dialogue text stays intact.");
    let plan;
    const initial = defaultSkin(source).displayName || source.name;
    form(`<h3>Convert ${esc(source.name)} to NPC</h3>
      <label>NPC display name<input name="npcName" required maxlength="100" value="${esc(initial)}"></label>
      <div id="cast-optional" hidden></div>
      <div id="cast-impact" aria-live="polite"></div>
      <label class="cast-toggle"><input type="checkbox" name="confirm" required>Update the listed chapters and remove ${esc(source.name)} and all its skins (${source.skins.length}) from the library</label>`,
      "Convert to NPC", async ({npcName, confirm}) => {
        if (!confirm || !plan || plan.npcName !== npcName) return;
        await applyPlan(plan);
        query = "";
        browse("Converted " + source.name + " to NPC " + npcName + ". Updated " + plan.updates.length + " chapters.");
      });
    const input = $('input[name="npcName"]');
    const optional = $("#cast-optional");
    const included = new Set();
    const confirm = $('input[name="confirm"]');
    const submit = $('button[type="submit"]');
    const impact = $("#cast-impact");
    const refresh = () => {
      confirm.checked = false;
      confirm.disabled = submit.disabled = true;
      plan = null;
      try {
        plan = planNpcConversion(library, source.id, chapters, input.value, included);
        if (optional.hidden && plan.candidates.length) {
          optional.hidden = false;
          optional.innerHTML = `<p>Same name and ID, different portrait or colors. Select any additional local entries to convert.</p>
            ${plan.candidates.map(c => `<label class="cast-toggle"><input type="checkbox">${esc(c.title)} · ${esc(c.alias)}</label>`).join("")}`;
          const choices = plan.candidates;
          optional.querySelectorAll("input").forEach((box, i) => {
            box.onchange = () => {
              const key = choices[i].key;
              if (box.checked) included.add(key);
              else included.delete(key);
              refresh();
            };
          });
        }
        const overrides = plan.updates.reduce((n, u) => n + u.overrides, 0);
        impact.innerHTML = `<article><strong style="color:${NPC_STYLE.secondaryColor};border-left:5px solid ${NPC_STYLE.mainColor};padding-left:10px">${esc(plan.npcName)}</strong>
          <small>${esc(npcMarker(plan.npcName))} · Default NPC colors</small></article>
          ${chapterImpact(plan.updates, overrides ? "Preserved per-line names · " + overrides : "",
            "Includes exact matches and any extra entries checked above.")}`;
        confirm.disabled = false;
      } catch (error) {
        impact.textContent = error.message;
      }
    };
    input.oninput = refresh;
    confirm.onchange = () => { submit.disabled = !plan || !confirm.checked; };
    refresh();
    input.focus();
    input.select();
  }

  function reviewConversion(source, chapters) {
    const choices = library.characters.filter(p => p !== source).sort((a,b) => a.name.localeCompare(b.name));
    say("The destination keeps its default skin. Every appearance moves separately with its portrait, colors and display name.");
    let plan;
    form(`<h3>Convert ${esc(source.name)} to skin</h3>
      <label>Destination character<select name="destination" required>
        <option value="">Choose a character…</option>
        ${choices.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}
      </select></label>
      <label>New name for the source’s default skin<input name="skinName" required maxlength="100" value="${esc(source.name)}"></label>
      <div id="cast-impact" aria-live="polite"></div>
      <label class="cast-toggle"><input type="checkbox" name="confirm" required disabled>Move all skins, update the listed chapters and remove ${esc(source.name)} as a separate character</label>`,
      "Convert & update chapters", async ({destination, confirm}) => {
        if (!confirm || !plan || plan.kept.id !== destination) return;
        await applyPlan(plan);
        query = plan.kept.name;
        browse("Moved " + source.name + " to " + query + ". Updated " + plan.updates.length + " chapters.");
      });
    const destination = $('select[name="destination"]');
    const skinName = $('input[name="skinName"]');
    const confirm = $('input[name="confirm"]');
    const submit = $('button[type="submit"]');
    const impact = $("#cast-impact");
    const refresh = () => {
      confirm.checked = false;
      confirm.disabled = submit.disabled = true;
      plan = null;
      impact.replaceChildren();
      if (!destination.value) return;
      try {
        plan = planConversion(library, source.id, destination.value, chapters, skinName.value);
        const {kept, converted, updates} = plan;
        impact.innerHTML = `<div class="cast-cards"><article><small class="cast-default">${esc(kept.name)} · Unchanged default</small>
          ${preview(kept, defaultSkin(kept))}</article>
          ${converted.map(s => `<article><small class="cast-default">New skin</small>${preview(kept, s)}</article>`).join("")}</div>
          ${chapterImpact(updates, "Dialogue IDs and chapter text stay unchanged.")}`;
        confirm.disabled = false;
      } catch (error) {
        impact.textContent = error.message;
      }
    };
    destination.onchange = skinName.oninput = refresh;
    confirm.onchange = () => { submit.disabled = !plan || !confirm.checked; };
    refresh();
    destination.focus();
  }

  function reviewMerge(chapters) {
    const choices = selectedEntries();
    const label = ({person, skin}) => esc(person.name + " · " + skin.name);
    const key = i => skinKey(choices[i].person, choices[i].skin);
    say("Pick the default appearance to keep. All other checked entries will use it, including older chapter records.");
    let plan;
    form(`<h3>Keep this character & skin</h3>
      ${choices.map((entry,i)=>`<label class="cast-choice"><input type="radio" name="keep" value="${i}" ${i===0?"checked":""}>
        <div><b>${label(entry)}</b>${preview(entry.person,entry.skin)}</div></label>`).join("")}
      <div id="cast-impact" aria-live="polite"></div>
      <label class="cast-toggle"><input type="checkbox" name="confirm" required>Apply to all listed chapters and remove the selected duplicates</label>`,
      "Merge & update chapters", async ({keep,confirm}) => {
        if (!confirm || !plan || plan.kept.defaultSkinId !== choices[keep].skin.id || plan.kept.id !== choices[keep].person.id) return;
        await applyPlan(plan);
        query = plan.kept.name;
        merging = false;
        selected.clear();
        browse("Merged into " + query + ". Updated " + plan.updates.length + " chapters.");
      });
    const refresh = () => {
      const index = $('input[name="keep"]:checked').value;
      $('input[name="confirm"]').checked = false;
      const submit = $('button[type="submit"]');
      submit.disabled = true;
      plan = null;
      try {
        plan = planMerge(library, selected, key(index), chapters);
        const sum = field => plan.updates.reduce((n,u)=>n+u[field],0);
        const retired = new Set(choices.map(c=>c.person.id)).size - 1;
        const moved = plan.moved.map(x=>esc(x.p.name+" · "+x.s.name));
        $("#cast-impact").innerHTML = chapterImpact(plan.updates, `${retired} duplicate character(s) removed.
          ${sum("removed")} duplicate chapter entries consolidated. ${sum("renamed")} dialogue markers reassigned. Dialogue text and name overrides stay intact.`)
          + (moved.length ? `<p>Kept separately on ${esc(plan.kept.name)} · ${moved.join(", ")}</p>` : "");
        submit.disabled = false;
      } catch (error) {
        $("#cast-impact").textContent = error.message;
      }
    };
    $("form").onchange = event => { if (event.target.name === "keep") refresh(); };
    refresh();
  }

  function form(html, label, submit) {
    modal.scrollTop = 0;
    body.innerHTML = `<form>${html}<footer>${button("Back","back")}<button class="primary-button" type="submit">${label}</button></footer></form>`;
    $('[data-cast="back"]').onclick = () => browse();
    $("form").onsubmit = async event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(event.target));
      for (const key in values) values[key] = values[key].trim();
      const controls = [...modal.querySelectorAll("button:enabled,input:enabled,select:enabled")];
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

  function edit(person,skin,editingPerson = false) {
    say(skin ? "Editing this skin updates all chapters that use it." :
      "The character and skin will be public. Leave display name blank to show the character name.");
    const sample = skin ?? person?.skins[0];
    const input = (label, key, value = "", attrs = "") =>
      `<label>${label}<input name="${key}" value="${esc(value)}" ${attrs}></label>`;
    const isDefault = !person || defaultSkin(person).id === skin?.id;
    form(`
      <h3>${editingPerson ? "Edit character & default skin" : !person ? "New character & default skin" : !skin ? "New skin" : isDefault ? "Edit default skin" : "Edit skin"}</h3>
      ${input("Character name", "person", person?.name, "required maxlength=100" + (person && !editingPerson ? " readonly" : ""))}
      ${input("Skin name", "name", skin?.name ?? (person ? "" : "Default"), "required maxlength=90")}
      ${input("Display name (optional)", "displayName", skin?.displayName, "maxlength=100")}
      ${input("Default dialogue ID", "dialogId", skin?.dialogId, "required maxlength=80 pattern=[a-zA-Z0-9_\\-]+")}
      ${input("Portrait URL (optional)", "portraitUrl", sample?.portraitUrl, "maxlength=2048")}
      <div class="cast-tools">${input("Main color", "mainColor", sample?.mainColor ?? "#8f5f35", "type=color")}
      ${input("Secondary color", "secondaryColor", sample?.secondaryColor ?? "#d7b56d", "type=color")}</div>
      ${isDefault ? "" : '<label class="cast-toggle"><input name="makeDefault" type="checkbox">Set as default skin</label>'}
      <div id="cast-example"></div>`, skin ? "Save global changes" : "Save to library",
      async ({person:name, makeDefault, ...values}) => {
        if (values.portraitUrl) values.portraitUrl = await normalizeUrl(values.portraitUrl);
        const next = changeLibrary(library, person?.id ?? makeId("person"), name,
          {id:skin?.id ?? makeId("skin"), ...values}, Boolean(makeDefault));
        await adapter.saveLibrary(next);
        library = next;
        if (!person) forgetScope();
        onChange?.(next);
        if (onAssign) records = records.map(r => resolveRecord(r, next));
        query = name;
        browse("Saved to the global library.");
        modal.scrollTop = 0;
      });
    const example = $("#cast-example");
    const update = event => {
      if (event?.target.type === "color") {
        const primary = event.target.name === "mainColor";
        example.querySelector(".cast-preview").style.setProperty(primary ? "--ink" : "--accent", event.target.value);
        example.querySelector(".dialog-block").style.setProperty(primary ? "--dialog-main" : "--dialog-secondary", event.target.value);
        return;
      }
      const {person:name, ...values} = Object.fromEntries(new FormData($("form")));
      if (!/^https?:\/\//i.test(values.portraitUrl)) values.portraitUrl = "";
      const speaker = values.displayName.trim() || name.trim() || "Speaker";
      example.innerHTML = preview({name}, values) + `
        <div class="markdown-preview folio-prose" data-preview-mode="markdown" role="group" aria-label="Dialogue preview">
          ${renderDialogueBox(values, speaker, "“Hazırsan başlayalım.”")}
        </div>`;
    };
    const idField = $('input[name="dialogId"]');
    let customId = Boolean(skin);
    idField.oninput = () => { customId = true; };
    $("form").oninput = event => {
      if (!customId) {
        const fullName = $('input[name="person"]').value;
        const suffix = $('input[name="name"]').value;
        idField.value = (person ? defaultSkin(person).dialogId + "-" + suffix : fullName)
          .normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replaceAll("ı","i")
          .replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,80);
      }
      if (event.target.name !== "portraitUrl") update(event);
    };
    $("form").onchange = update;
    update();
  }
  browse();
}
