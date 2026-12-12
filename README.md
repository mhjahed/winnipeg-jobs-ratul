# Winnipeg Work Index

A responsive, local-first job-search site built with React JavaScript and Vite. It turns the supplied workbook into a searchable directory while preserving every role-specific lead, status caveat, requirement, fit note, location, route, and hyperlink.

## Runtime

- Node.js **22.22.3** (`.nvmrc`)
- npm **10.9.8** (`packageManager` in `package.json`)

To use the pinned versions with nvm:

```sh
nvm install
nvm use
npm install --global npm@10.9.8
node --version   # v22.22.3
npm --version    # 10.9.8
npm install
npm run dev
```

If you cannot change the globally selected runtime, invoke the pinned tools for a command with `npx --yes --package=node@22.22.3 --package=npm@10.9.8 -c 'npm install'` (and replace `npm install` with `npm run build` or `npm run dev` as needed). The project enforces the requested versions. Build the production site with `npm run build`, or serve the build with `npm run preview`.

## What is included

- **14 best-fit leads**, **7 monitor / verify-first leads**, and **26 citywide employer locations** sourced from the workbook.
- Search across employer, role, sector, location, status, requirements, and fit notes.
- Sector, application progress, and sort filters.
- Expandable source-status, requirements, fit, and location notes.
- Outbound employer links open in a separate tab.
- Browser-local shortlist and application marks (`localStorage`); no account, analytics, or server is used.
- Desktop, tablet, and mobile navigation, including a persistent mobile quick-nav bar.
- Keyboard `/` to focus search and `Escape` to close an expanded detail/menu.
- Reduced-motion support, visible focus states, skip link, accessible labels, and touch-friendly controls.

## Data accuracy

The displayed status wording is taken directly from the workbook. A lead's presence here is not proof that an opening is still active; verify the employer source, worksite, schedule, requirements, and application state before applying. The monitor list is explicitly separated from the best-fit list and labeled to verify.

Data is in `src/data/leads.json`. To refresh it from the original adjacent workbook, install the small Python export dependency and run:

```sh
python -m pip install -r requirements-dev.txt
python scripts/export_workbook.py
```

The exporter validates that every entry has an HTTP(S) source URL and preserves all source wording. The original workbook is in `../winnipeg_job_search_package/Job_Search/Winnipeg_Job_Search_Leads.xlsx`.

## Publishing

The Vite build writes to `dist/`. It is a static site and can be deployed to any static host. For GitHub → Cloudflare Pages settings and first-deploy steps, see `DEPLOY_CLOUDFLARE.md`. This project is prepared for a public Pages URL; anyone with the URL can view it. If a subpath is needed, set Vite's `base` option before building.
