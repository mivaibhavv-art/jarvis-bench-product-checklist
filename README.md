# S2S Product Checklist

Checklists for the speech-to-speech team, so no step is missed when running a launch.

**Live:** https://mivaibhavv-art.github.io/preflight-s2s-checklists/

## What it does

- **Workflows**: master checklists for **Model Integration**, **Recordings** and **Ratings**. You can add, edit, delete and reorder phases and steps, or create new workflows.
- **Projects**: each launch or new model gets its own project with a full copy of a workflow. Every check is saved with its date and time.
- **Activity**: every change in a project is logged with the exact time. Projects also track start date, target date, days left or overdue, and completion time.
- **Backup / Restore**: data is stored in the browser (localStorage). Use *Backup* in the sidebar to download a JSON file and *Restore* to load it in another browser.

## Develop

```bash
npm install
npm run dev
```

## Deploy

Every push to `main` builds the app and deploys it to GitHub Pages through `.github/workflows/deploy.yml`.
