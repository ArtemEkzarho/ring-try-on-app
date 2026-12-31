# Jewelry Try-On

Use the terms of `GLOSSARY.md` in names, comments and tests.

Read `docs/architecture.md` before changing `src/tracking`, `src/scene` or `src/panel`, and before adding a metal, a setting, a language or a model: it lists the places that TypeScript doesn't check. Code there that looks roundabout is usually explained in `docs/adr`.

## Rules

- Everything a visitor can set is kept in the link, and links that are already shared keep opening the same look.
- The video never leaves the device. The start screen promises this.
- Texts are in Ukrainian first, then in English. Ukrainian ones are longer, so check them on a 320×568 screen.
- The repository is public. Videos of hands (`e2e/media`) and original 3D models stay out of it.
- A push to `main` goes live. Push there only when asked to.

## Checks

- `npm run check` after every change: lint, unit tests and build, the same as on GitHub and Vercel.
- `npm run e2e` after changes to what a visitor sees or does. It takes two minutes and two browsers; run nothing heavy next to it.
- `npm run speed` before and after changes to `src/tracking`, `src/scene` or `src/panel`, on its own. The number depends on the computer, so compare the two.
