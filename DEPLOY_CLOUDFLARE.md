# Deploy to Cloudflare Pages through GitHub

This project is a static React + Vite site. No API keys or server-side secrets are required. It is configured for a **public** Pages URL; anyone who has the deployed URL can view the leads and notes.

## Before you start

- A GitHub repository containing this project.
- A Cloudflare account.
- GitHub CLI (`gh`) or Git installed and authenticated locally. Never paste a GitHub token or password into chat.

The project root should be the Cloudflare Pages root directory. If the GitHub repository is a monorepo, set the Pages root directory to the folder containing this project's `package.json` and `.nvmrc`.

## Push to the repository you provided

The repository URL you shared is `https://github.com/mhjahed/winnipeg-jobs-ratul.git`; GitHub currently shows it as empty, so `main` can be its first branch. To avoid colliding with any local folder or commands you may already have tried, clone it into a fresh folder. Download `Winnipeg_Work_Index_Website.zip` from this conversation first.

On macOS / Linux / Git Bash:

```sh
git clone https://github.com/mhjahed/winnipeg-jobs-ratul.git winnipeg-jobs-ratul-site
cd winnipeg-jobs-ratul-site
unzip ~/Downloads/Winnipeg_Work_Index_Website.zip
git status --short
git add -A
git commit -m "Add Winnipeg Work Index"
git branch -M main
git push -u origin main
```

On Windows PowerShell, after cloning and changing into `winnipeg-jobs-ratul-site`, use:

```powershell
Expand-Archive -Path "$HOME\Downloads\Winnipeg_Work_Index_Website.zip" -DestinationPath .
git status --short
git add -A
git commit -m "Add Winnipeg Work Index"
git branch -M main
git push -u origin main
```

Git may open a browser or credential manager for GitHub authentication. Authenticate locally; do not paste a token into chat. The `dist/` build output is intentionally ignored by Git because Cloudflare rebuilds it from source.

If you already cloned this repository on your computer, copy the project contents into that checkout instead. Review changes before committing; do not overwrite unrelated files in a shared repository. From the repository checkout, check the current branch and remotes, then commit and push using your own GitHub sign-in:

```sh
git status --short
git branch --show-current
git remote -v
# Review the copied files, then:
git add .
git commit -m "Add Winnipeg Work Index site"
git push
```

If the repository has no commit yet, create one and push the default production branch (`main`):

```sh
git add .
git commit -m "Add Winnipeg Work Index site"
git branch -M main
git push -u origin main
```

If the remote contains other commits, don't force-push. Clone the repository first, copy the website files into the intended folder, then commit and push normally.

## Connect GitHub to Cloudflare Pages

1. Open Cloudflare Dashboard → **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**.
2. Authorize Cloudflare for the intended GitHub repository and select it.
3. Choose the **React (Vite)** preset or enter these build settings:
   - **Production branch:** `main` (or your chosen branch)
   - **Root directory:** `.` for a dedicated repository; for a monorepo, the website folder
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Under build environment variables, add these for **Production** and **Preview**:
   - `NODE_VERSION` = `22.22.3`
   - `NPM_VERSION` = `10.9.8`
5. Save and deploy. Once the first build succeeds, Cloudflare gives the site a `*.pages.dev` URL. Add a custom domain from the Pages project if you own one.

This repository includes a GitHub Actions build check. Cloudflare Pages also builds on pushes to the production branch and can create preview deployments for other branches / pull requests. After changing source, push the commit to update the deployed site.

## Verify the first deployment

Open the `*.pages.dev` URL on desktop and mobile. Confirm that the Opportunities, Verify first, Employer locations, and Shortlist sections load; test a source link; and check the build's deployment log for the pinned Node/npm versions. The status wording is the workbook's captured wording, not a live availability feed.
