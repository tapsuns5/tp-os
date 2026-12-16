<div align="center">
  <img width="580" height="475" alt="Retro Desktop" src="public/retro-desktop.png" />
  <img width="580" height="475" alt="Modern Blog" src="public/modern-blog.png" />
</div>

# Retro OS & Modern Blog

TP-OS is a nostalgic desktop environment built with React and Vite, featuring a retro-style interface with modern functionality. The app includes a desktop environment with icons for various applications, a taskbar, and a terminal emulator. It also features a modern blog built with React and Vite, featuring a dark theme and a responsive layout.

## Key Features

- Retro-style desktop environment with modern functionality
- Modern blog with dark theme and responsive layout
- SEO Optimized pages on build
- No server needed
- No Database needed
- Markdown supported for blog posts
- Tailwind CSS for styling
- React for frontend
- Vite for build tool
- SSG

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`

## Build

1. Generate Blogs from Markdown:
   `npm run generate-blog`
2. Build the app:
   `npm run build`

`npm run build` first runs `scripts/fetch-scheeme-blogs.js`, which pulls published
Docs from the Scheeme public API into `blogs/` (then `vite build` + static page
generation run as usual). Configure via `.env.local`:

- `SCHEEME_API_URL` — defaults to `https://api.scheeme.io`
- `SCHEEME_API_KEY` — secret key (`scm_sk_...`) with `docs:read` scope and a
  folder allowlist (Settings → API Keys in Scheeme)
- `SCHEEME_FOLDER_ID` / `SCHEEME_DOCS_TAG` — optional filters to narrow which
  synced docs become blog posts

Without `SCHEEME_API_KEY` the sync step is skipped and only local `blogs/*.md`
files are built.

## Deploy

1. Deploy the app to static hosting service
   a. Use files generated in `dist` directory

## Credits

- Line icons in `components/icons/` are from [AI Canvas](https://aicanvas.me) and are licensed under the AI Canvas Premium License.

