# Architecture

A static site without a backend. The browser opens the camera, finds the hand in every frame and draws the jewelry over it. Terms are explained in the [glossary](../GLOSSARY.md), and the reasons behind the unusual parts in the [decision records](adr).

## The way of a frame

1. `tracking/useHandDetection.ts` copies the newest frame of the video and sends it to a worker. The next frame is taken only when the answer is back, so a slow device skips frames instead of falling behind.
2. `tracking/handDetection.worker.ts` finds the landmarks with MediaPipe. Twice a second it also measures the light (`light.ts`). The frame travels back together with the result.
3. The hook draws **that frame** on a canvas over the live video, which is already a bit ahead ([ADR 2](adr/0002-show-the-frame-the-hand-was-found-in.md)).
4. `steadyHand.ts` removes the jitter and decides whether the hand is left or right. The result goes to `handStore.ts`.
5. The store tells the 3D scene to draw. `scene/jewelryTransform.ts` turns landmarks and a placement into a place, a rotation and a size, and `scene/Piece.tsx` puts the piece there.

React takes no part in this: the hand changes with every frame, so it lives in a store that only the scene reads. React renders when the hand appears or disappears, and when a visitor changes something.

## Folders

| Folder     | What it does                                           | Uses                                                 |
| ---------- | ------------------------------------------------------ | ---------------------------------------------------- |
| `app`      | Starts the app and chooses the screen and the language | everything below                                     |
| `screens`  | The start screen and the try-on screen                 | everything below                                     |
| `panel`    | The panel, and the swipes that move it                 | `jewelry`, `settings`, `i18n`, `ui`                  |
| `photo`    | Taking a photo, then sharing or saving it              | `i18n`, `ui`                                         |
| `settings` | Reads the settings from the link and writes them back  | `jewelry/placement.ts`, types of `camera` and `i18n` |
| `scene`    | Everything in 3D: models, metal, lights                | `jewelry/placement.ts`, `tracking`                   |
| `jewelry`  | Placements, and the fitting that changes them          | `tracking`, `i18n`, `ui`, `scene` through `import()` |
| `tracking` | Finds the hand and the light                           | nothing                                              |
| `camera`   | Opens, switches and closes the camera                  | nothing                                              |
| `i18n`     | All texts in both languages                            | names of spots and metals                            |
| `ui`       | Icons, messages and other small parts                  | `i18n`                                               |

three.js stays inside `scene`, and ESLint reports it anywhere else. It is most of the bundle, so it loads only when the camera opens.

Styles are next to the code they belong to. `app/styles.css` puts them in order: screens come last, because they adjust what is inside them.

## Where the state is

| State                                 | Where                         | How long it lasts                                                                    |
| ------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------ |
| Look, language, camera, what is shown | `settings/useSettings.ts`     | In the link, so also after a reload ([ADR 3](adr/0003-keep-settings-in-the-link.md)) |
| Selected piece and pieces taken off   | `jewelry/useFitting.ts`       | Until the page is closed                                                             |
| Hand                                  | `tracking/handStore.ts`       | One frame                                                                            |
| Light                                 | `tracking/handStore.ts`       | Measured twice a second, changes gradually                                           |
| Loading, errors, photo                | Next to the code that uses it | While the try-on screen is open                                                      |

## Coordinates

- **Landmarks** are relative to the video frame: 0 to 1, with y pointing down. z gets smaller towards the camera.
- **Stage units** belong to the 3D scene: the origin is in the middle and y points up. The canvas has the shape of the video, so both match without any corrections for the screen.
- **Models** have the hole along X and the front along Z.

`jewelryTransform.ts` turns landmarks into stage units, and `Piece.tsx` scales the model to them. The front camera is mirrored by the styles of the stage, after everything is drawn.

## Speed

On a 2019 laptop (Core i7-9750H), jewelry follows the hand at about 65 frames per second with four pieces on. What keeps it there:

- The scene is drawn once per detected frame (`frameloop="demand"`) and leaves the GPU to the detection in between.
- Shaders are compiled behind the loading screen (`scene/WarmUp.tsx`), not when the first ring appears.
- The canvas changes its size once when the panel moves ([ADR 5](adr/0005-move-the-panel-without-resizing-the-scene.md)).
- There are no post-processing effects. They cost a third of the frame rate and made no visible difference.

Compare `npm run speed` before and after changes to `tracking`, `scene` or `panel`.

## Tests

Unit tests sit next to the code and cover decisions: where a ring goes, what a swipe means, what a link says. Browser tests in `e2e` cover what a visitor does and sees, on phone and computer screens. Simple markup has no tests of its own.

## Common changes

**A metal.** Add it to `METALS` in `jewelry/placement.ts`; TypeScript then asks for its color in `scene/metal.ts` and its name in `i18n/texts.ts`. Two places are not checked: the `.metal-…` gradient in `ui/base.css` and the metals named in the README.

**A setting.** Add it to `settings/settings.ts`, to both `readSettings` and `writeSettings`, with a test and a row in the README. Links that people have already shared must keep opening the same look.

**A language.** Add it to `Language` and `TEXTS` in `i18n/texts.ts`, to `LANGUAGES` in `app/SiteHeader.tsx` and to `readSettings`. Check that `app/main.tsx` loads the font for its letters, and add it to `e2e/start.spec.ts`, which looks for texts that don't fit.

**A model.** Its hole has to run along X and its front has to face Z; the material is replaced by the metal. Compress it, then describe its size in `scene/models.ts`. The original stays out of the repository.

```sh
npx @gltf-transform/cli optimize original.glb src/scene/models/ring.glb --compress meshopt
```
