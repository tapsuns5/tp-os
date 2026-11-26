# Agent Notes

- Verify TypeScript with `npx tsc --noEmit`; use `npx tsc --noEmit --noImplicitAny` to match stricter IDE diagnostics.
- `npm run build` regenerates the `dist/` directory used for static deployment.
- `components/icons/` is generated from AI Canvas; preserve the one-line license notice at the top of each icon file. Because this repository is public, commit only icons the app uses rather than the full redistributable icon set.
