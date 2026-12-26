# Ulunavir Tales

Ulunavir Tales is a static single-page app designed for GitHub Pages, with a clean path toward Firebase Auth + Firestore for data and a future Vercel upload backend for chapter assets.

## Current capabilities

- Left sidebar with `Main Menu`, `Creator`, `Browser`, and `Log in`
- Creator flow for:
  - listing stories
  - searching by title
  - filtering by tags
  - creating stories
  - managing arcs inside a story
  - managing chapters inside an arc
  - editing chapter markdown
  - dragging image assets onto a chapter
- Browser flow for public stories, including grouping by creator
- Story visibility modes: `public`, `unlisted`, `private`
- Local demo mode that persists app data in `localStorage`
- Firebase-ready runtime config seam

## Character library filters

Choose a story in **Character library**, then select an arc or leave **All arcs** selected. Search works within these results. Each matching character shows its used skins first, with counts of distinct chapters listing each skin. The filters affect browsing only. Confirmed library changes still apply across stories.

All registered speakers link to the public library, including in draft chapters. Adding or importing characters reuses matching appearances. Administrators can create missing characters or alternate skins in the same save. Chapter dialogue IDs remain independent. Use **Switch skin** to change the link and **Edit skin** in the library to change a shared appearance everywhere.

## Shared dialogue

Use **Shared dialogue** in the Markdown editor to select speakers in order, or type `[dialog:rem,ram] “Red Bull.”`. Each ID refers to a speaker already in the chapter. The reader uses their individual skins, names, portraits and colors. A name after a second colon overrides the group label. A conversion to NPC keeps the other participants in the group.

Under **Character library → Sort by**, select **Most dialogue first** or **Least dialogue first**. Counts include all skins in the selected story and arc, or all accessible chapters without a filter. Each dialogue marker counts once for every distinct participating character. Temporary NPCs are excluded.

## Temporary NPC dialogue

Use `[npc: Market guard] The gates close at dusk.` on a separate line in Markdown. The editor’s **NPC dialogue** button inserts this marker at the cursor or wraps selected lines. Only the visible name is needed. NPCs share one color scheme, have no portrait and require no entry in a chapter file’s `characters` array.

In **Creator → Character library**, admins can use **Convert to NPC** to preview and confirm the replacement of a character and all its skins. The operation rewrites matching dialogue tags across chapters, keeps explicit per-line names such as `???`, and removes the matching chapter records and library character. Back out before confirming to leave everything unchanged.

## File structure

- [index.html](./index.html)
- [src/main.js](./src/main.js)
- [src/data.js](./src/data.js)
- [src/firebase.js](./src/firebase.js)
- [src/styles.css](./src/styles.css)

## Local development

This project now uses Vite for local development and production builds.

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
```

## Firebase mode

Set a global config before `src/main.js` loads:

```html
<script>
  window.STORYFORGE_CONFIG = {
    mode: "firebase",
    firebase: {
      apiKey: "your-key",
      authDomain: "your-project.firebaseapp.com",
      projectId: "your-project-id",
      appId: "your-app-id",
      storageBucket: "your-project.firebasestorage.app"
    }
  };
</script>
```

Firebase mode now uses real Firebase Auth and Firestore. If the Firebase env vars are missing, the app falls back to local demo mode.

Create a `.env` file from [.env.example](./.env.example):

```bash
cp .env.example .env
```

Then fill in your Firebase project values.

## Firestore schema

- `users/{userId}`
- `stories/{storyId}`
- `arcs/{arcId}`
- `chapters/{chapterId}`

Each story stores its `arcIds` in order, and each arc stores its `chapterIds` in order so reordering is preserved.

## Discord chapter announcements

Discord announcements run through the Vercel function at `api/discord-announcement.js`. The Discord webhook and Firebase Admin key must only be configured in Vercel; never add either secret to a `VITE_` variable or commit them to GitHub.

1. Import this GitHub repository as a new Vercel project.
2. In Vercel, open **Settings > Environment Variables** and add the variables listed in [vercel.env.example](./vercel.env.example). Copy the Firebase values from the service-account JSON downloaded from **Firebase Console > Project settings > Service accounts > Generate new private key**.
3. Put the Discord channel webhook URL in `DISCORD_WEBHOOK_URL`. Keep `ALLOWED_ORIGINS` as origins only, without `/ulunavir-tales/` or another path.
4. Deploy the Vercel project and confirm that `/api/discord-announcement` exists.
5. In GitHub, open **Settings > Secrets and variables > Actions > Variables** and create `VITE_ANNOUNCEMENT_API_URL` with the full Vercel endpoint, for example `https://your-project.vercel.app/api/discord-announcement`.
6. Run the GitHub Pages workflow again. The workflow provides the public API address and the GitHub Pages chapter URL to Vite during the build.

When an editor saves a published chapter, the endpoint verifies the signed-in Firebase user and their edit permission before sending anything. A chapter's first successful published save is announced as a publication; later published saves are announced as updates. Existing published chapters are treated as already published so deploying this feature does not generate false first-publication announcements.

## Firestore rules

Use [firestore.rules](./firestore.rules) as the starting point:

- public stories are readable by everyone
- unlisted stories are readable by link
- private stories are readable only by the creator
- only the creator can write their stories, arcs, and chapters

## Recommended production storage split

- Firestore:
  - story metadata
  - arc metadata
  - chapter titles
  - chapter markdown body
  - chapter asset metadata
  - visibility settings
- Vercel-backed object storage:
  - uploaded images and future binary assets

Why:

- Firestore is a good fit for structured text and hierarchy metadata.
- Raw images should not be stored in Firestore documents.
- A Vercel upload endpoint can validate the session, store the file, and return a stable public URL for markdown embeds.

## Suggested next backend step

Build a small Vercel upload API that:

1. verifies the signed-in Firebase user
2. accepts chapter image uploads
3. stores the file in object storage
4. returns `{ url, width, height, contentType }`
5. writes asset metadata back to Firestore

Then update chapter saving so dropped files upload first and the editor inserts the returned URLs instead of local `data:` URLs.
