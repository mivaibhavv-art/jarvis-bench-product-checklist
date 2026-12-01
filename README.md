# Preflight — S2S launch checklists

A sleek checklist app for the speech-to-speech team so no step gets missed.

- **Workflows** — editable master checklists: **Model Integration**, **Recordings**, **Ratings** (add / edit / delete / reorder phases and steps, or create new workflows).
- **Projects** — every new launch or model gets its own project. The full workflow is copied in; tick steps off and each check is timestamped.
- **Timeline** — every change in a project is logged with the exact time. Projects track start date, target date, days left / overdue and completion time.
- **Backup / Restore** — data is saved in your browser (localStorage). Use *Backup* in the sidebar to download a JSON file and *Restore* to load it on another machine.

## Develop

```bash
npm install
npm run dev
```

## Deploy

Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`.
