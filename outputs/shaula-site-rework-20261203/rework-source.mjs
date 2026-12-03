import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
const write=(p,s)=>fs.writeFileSync(p,s);
function one(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)>=0)throw Error('Expected unique source: '+a.slice(0,130));return s.slice(0,i)+b+s.slice(i+a.length)}
function edit(s,begin,end,f){const i=s.indexOf(begin),j=s.indexOf(end,i+begin.length);if(i<0||j<0)throw Error(begin);return s.slice(0,i)+f(s.slice(i,j))+s.slice(j)}
let s=read('src/main.js').replace(/\r\n/g,'\n');
s=edit(s,'function layout(', 'function initializeEditorAnimatedAssetPreviews',t=>{
 t=one(t,'<div class="app-shell ${quickToolsContent ?', '<div class="app-shell edition-shell page-${state.route.name === "missing" ? "unknown" : state.route.name} ${quickToolsContent ?');
 t=one(t,'<aside class="sidebar">\n        <div>', '<a class="edition-skip" href="#edition-main" data-edition-jump="edition-main">Skip to content</a>\n      <header class="sidebar edition-header">\n        <div class="edition-nav">');
 t=one(t,'      </aside>\n      <main class="content', '      </header>\n      <main id="edition-main" tabindex="-1" class="content');
 t=one(t,'  if (authNotice || loadNotice || statusNotice)', `  appRoot.querySelector(".edition-shell").addEventListener("click", (event) => {
    const link = event.target.closest("[data-edition-jump]");
    if (!link) return;
    const target = document.getElementById(link.dataset.editionJump);
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  });
  if (authNotice || loadNotice || statusNotice)`);
 return t;
});
s=edit(s,'function heroCard()', 'function renderIncomingTransferPanel',()=>`function heroCard(stories) {
  const lead = stories[0];
  const art = lead ? renderCoverMedia(lead) : '<div class="edition-cover-blank" aria-hidden="true">✧</div>';
  return \`
    <section class="edition-front" aria-labelledby="edition-title">
      <div class="edition-front-copy">
        <p class="edition-kicker">The reading room</p>
        <h1 id="edition-title">Ulunavir <em>Tales</em></h1>
        <p>Choose a world to get lost in, or make one of your own.</p>
        <div class="card-actions">
          <a class="primary-button" href="#/browser">Explore the library</a>
          <a class="ghost-button" href="#/creator">Creator workspace</a>
        </div>
      </div>
      \${lead ? \`<a class="edition-front-art" href="#/stories/\${lead.id}?view=browser">
        \${art}<div><span class="edition-kicker">From the library</span><strong>\${escapeHtml(lead.title || "Untitled story")}</strong></div>
      </a>\` : \`<div class="edition-front-art edition-front-empty">\${art}</div>\`}
    </section>
    \${stories.length > 1 ? \`<section class="edition-front-shelf stack">
      <div class="section-header"><div><span class="edition-kicker">The collection</span><h2>More worlds to explore</h2></div><a class="ghost-button" href="#/browser">View library</a></div>
      <div class="catalog-grid">\${stories.slice(1,5).map(story => renderBrowserStoryCard(story,true)).join("")}</div>
    </section>\` : ""}
  \`;
}

`);
s=edit(s,'async function renderHome()', 'async function renderCreator',t=>{
 t=one(t,'  let transfers = [];','  let transfers = [];\n  const listPromise = state.adapter.listBrowserStories(user?.id).catch((error) => {\n    console.error("Home library failed to load:", error);\n    return [];\n  });');
 return one(t,'        ${heroCard()}','        ${heroCard((await listPromise).filter((story) => story.visibility === "public").slice(0,5))}');
});
s=edit(s,'async function renderCreator()', 'function getCoverMode',t=>{
 t=one(t,'<div class="stack">\n        <div class="page-title">','<div class="stack edition-studio">\n        <div class="page-title edition-editorial-title">');
 t=one(t,'            <h1>Creator</h1>','            <span class="edition-kicker">Your workspace</span>\n            <h1>Creator</h1>');
 t=one(t,'        <section class="creator-filters stack"', '        <div class="edition-studio-grid">\n        <section class="creator-filters stack"');
 t=one(t,'          <div class="search-row">', '          <h2>Find a manuscript</h2>\n          <div class="search-row">');
 t=t.replace('        </section>\n        <section class="creator-collection stack">','        </section>\n        <div class="edition-studio-collections stack">\n        <section class="creator-collection stack">');
 t=one(t,'        </section>\n      </div>\n    \`,','        </section>\n        </div></div>\n      </div>\n    \`,');
 return t;
});
s=edit(s,'async function renderBrowser()', 'function normalizeLibrarySearch',t=>{
 t=one(t,'            <h1>Story library</h1>','            <span class="edition-kicker">The public collection</span>\n            <h1>Story library</h1>');
 t=one(t,'        <form class="library-discovery"', '        <div class="edition-library-grid">\n        <form class="library-discovery"');
 t=one(t,'aria-label="Search the library">\n          <label', 'aria-label="Search the library">\n          <h2>Browse the shelves</h2>\n          <label');
 return one(t,'        </section>\n      </div>\n    \`,','        </section>\n        </div>\n      </div>\n    \`,');
});
s=edit(s,'async function renderStoryPage(', 'function renderArchiveArcRow',t=>{
 t=one(t,'<div class="stack">\n        ${breadcrumbs','<div class="stack edition-story ${readingView ? "edition-public" : "edition-manage"}">\n        ${breadcrumbs');
 t=one(t,'          <h2>Story arcs</h2>',`          <div class="section-header edition-section-heading"><div><span class="edition-kicker">Reading order</span><h2>Story arcs</h2></div><span class="entity-count">\${story.arcs.length} \${story.arcs.length === 1 ? "arc" : "arcs"}</span></div>`);
 return t;
});
s=edit(s,'async function renderArcPage(', 'async function importArcChapterFiles',t=>{
 t=one(t,'  const phaseSections = (arc.phases ?? []).map((phase) => {','  const phaseIndex = [];\n  const phaseSections = (arc.phases ?? []).map((phase, index) => {');
 t=one(t,'    return \`\n      <section class="phase-block stack">',`    const anchor = "edition-phase-" + index;
    if (readingView) phaseIndex.push({ anchor, title: phase.title || "Chapters", count: visibleChapters.length });
    return \`
      <section class="phase-block stack" id="\${anchor}" tabindex="-1">`);
 t=one(t,'<div class="stack">\n        ${breadcrumbs','<div class="stack edition-arc ${readingView ? "edition-public" : "edition-manage"}">\n        ${breadcrumbs');
 const first=t.indexOf('        ${phaseSections ||');
 const last=t.indexOf('\n      </div>',first);
 if(first<0||last<0)throw Error('Arc body missing');
 t=t.slice(0,first)+`        <div class="edition-arc-grid \${readingView && phaseIndex.length ? "has-phase-index" : ""}">
          \${readingView && phaseIndex.length ? \`<nav class="edition-phase-index" aria-label="Arc contents"><h2>In this arc</h2>\${phaseIndex.map((entry) => \`<a href="#\${entry.anchor}" data-edition-jump="\${entry.anchor}"><span>\${escapeHtml(entry.title)}</span><span>\${entry.count}</span></a>\`).join("")}</nav>\` : ""}
          <div class="edition-phases stack">\${phaseSections || \`<div class="empty-state">\${readingView ? "No chapters are available yet." : "No chapters yet. Add one to begin writing."}</div>\`}</div>
        </div>`+t.slice(last);
 return t;
});
s=edit(s,'async function renderSettings()', 'function navLink',t=>{
 t=one(t,'<div class="stack">\n        <div class="page-title">','<div class="stack edition-settings">\n        <div class="page-title edition-editorial-title">');
 t=one(t,'            <h1>Settings</h1>','            <span class="edition-kicker">Your edition</span><h1>Settings</h1>');
 t=one(t,'        <section class="panel stack">\n          <div class="notice">','        <div class="edition-settings-layout">\n        <nav class="edition-phase-index" aria-label="Settings sections"><h2>Preferences</h2><a href="#edition-profile" data-edition-jump="edition-profile">Author profile</a><a href="#edition-reader-settings" data-edition-jump="edition-reader-settings">Reading experience</a></nav>\n        <div class="edition-settings-panels stack">\n        <section class="panel stack" id="edition-profile" tabindex="-1">\n          <h2>Author profile</h2>\n          <div class="notice">');
 t=one(t,'        <section class="panel stack">\n          <div class="section-header">','        <section class="panel stack" id="edition-reader-settings" tabindex="-1">\n          <div class="section-header">');
 t=one(t,'        </section>\n      </div>\n    \`,','        </section>\n        </div></div>\n      </div>\n    \`,');
 return t;
});
s=edit(s,'function renderChapterReader(', 'function initializeReaderProgress',t=>one(t,'          ${editable ? \`<a class="folio-edit-link"', '            <a class="ghost-button edition-read-down" href="#edition-folio" data-edition-jump="edition-folio">Read chapter</a>\n          ${editable ? \`<a class="folio-edit-link"').replace('class="chapter-folio" aria-label','class="chapter-folio" id="edition-folio" tabindex="-1" aria-label'));
let i=read('index.html').replace(/\r\n/g,'\n');
i=one(i,'    <link rel="stylesheet" href="./src/reading-experience.css" />','    <link rel="stylesheet" href="./src/reading-experience.css" />\n    <link rel="stylesheet" href="./src/edition.css" />\n    <link rel="stylesheet" href="./src/cinematic-rework.css" />');
write('src/main.js',s);write('index.html',i);

