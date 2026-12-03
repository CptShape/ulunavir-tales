# Ulunavir Tales: Editorial edition

- The site redesign is in src/edition.css and the existing page templates in src/main.js.
- The Cinematic Mode changes are in src/reader-view.js and src/cinematic-rework.css.
- The redesign changes no chapter data, authentication settings, or publishing configuration.
- Run npm run dev from the project folder and open the URL Vite prints. The public site has not been deployed.

## Roll back

From the project root, run this in PowerShell 7:
  pwsh -File outputs/shaula-site-rework-20261203/rollback.ps1 -Check
Then, only if you want to revert:
  pwsh -File outputs/shaula-site-rework-20261203/rollback.ps1

Rollback refuses to replace any of the three edited files if it has changed since this delivery. The two added stylesheet files remain on disk but will no longer be loaded.
