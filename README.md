# Jarvis Bench Product Checklist

Checklists for the speech-to-speech team, so no step is missed when running a launch.

**Live:** https://mivaibhavv-art.github.io/jarvis-bench-product-checklist/

## What it does

- **Workflows**: master checklists for **Model Integration**, **Recordings** and **Ratings**. You can add, edit, delete and reorder phases and steps, or create new workflows.
- **Projects**: each launch or new model gets its own project with a full copy of a workflow. Every check is saved with its date and time.
- **Activity**: every change in a project is logged with the exact time. Projects also track start date, target date, days left or overdue, and completion time.
- **Shared, live data**: projects, workflows and check marks are stored in Supabase (Mumbai). Anyone with the link sees the same data, and changes appear for everyone without refreshing.
- **Backup / Restore**: download everything as a JSON file from the sidebar, or restore from one.

## Database

Supabase project `jarvis-bench-product-checklist` (Mumbai).

- Simultaneous edits are merged per step, so two people checking different steps of the same project never overwrite each other (`src/lib/merge.ts`, tested in `tests/merge.test.ts`).
- Failed saves retry every 4 seconds; the sidebar shows *Offline* until they go through, and the browser warns before closing with unsaved changes.
- Every update or delete keeps the previous version in the `history` table (not reachable from the site). A saved query in the Supabase SQL Editor shows how to restore one. The schema and access rules are in [`supabase/schema.sql`](supabase/schema.sql). Anyone with the site link can read and edit.

## Develop

```bash
npm install
npm run dev
```

## Deploy

Every push to `main` builds the app and deploys it to GitHub Pages through `.github/workflows/deploy.yml`.
