# Agent Notes

- Verify TypeScript with `npx tsc --noEmit`; use `npx tsc --noEmit --noImplicitAny` to match stricter IDE diagnostics.
- `npm run build` regenerates the `dist/` directory used for static deployment.
- `npm run build` first runs `scripts/fetch-scheeme-blogs.js`, which syncs blog posts from the Scheeme public API (`GET /v1/docs`, `api.scheeme.io`) into `blogs/*.md`. Needs `SCHEEME_API_KEY` (secret key, `docs:read`) in `.env.local`; skipped when unset. Synced files carry a `scheemeId:` frontmatter marker — don't edit or remove it by hand.
- `components/icons/` is generated from AI Canvas; preserve the one-line license notice at the top of each icon file. Because this repository is public, commit only icons the app uses rather than the full redistributable icon set.
