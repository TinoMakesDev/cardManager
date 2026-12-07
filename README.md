# Card Manager - Solo (demo)

A local-first card manager that runs entirely in the browser. Data is stored in
IndexedDB; no account, server or installation is required. All notes and cards
remain on the device. This folder is a finished static site: copy its contents to
the root of a GitHub repository, enable GitHub Pages (Source: main / root), and
the demo is live. Relative asset paths work for project sites and custom domains.

## Included in the demo

- Projects, typed cards, master cards, property groups and fields.
- Cards / Groups / Kanban / Board / Matrix / Canvas / Calendar / Dashboard / Text.
- Markdown and JSON import/export, filters, hotkeys, themes and a guided tour.
- Local backups and offline operation.

## Commercial edition

A separate self-hosted multi-user edition is available. It adds a Node.js + SQLite
server, realtime collaboration, roles and invite links, admin credentials, offline
Ed25519 licensing (Host = one user, Team = collaborators), periodic database
backups, LAN/tunnel access, a plugin system and the family-tree plugin workspace.
See `../multi/` in this bundle for the ready-to-run commercial build.

## Deploy to GitHub Pages

1. Copy the contents of this folder (including `.nojekyll`) into a repository root.
2. Repository Settings -> Pages -> Build and deployment -> Deploy from a branch,
   Branch: `main`, folder: `/ (root)`.
3. Open the URL GitHub shows. No build step is needed - `index.html` is prebuilt.

For development, build from source with `npm run solo:build` (default port 3001).