# Ring Try-On App

A React + TypeScript + Vite application for trying on rings and bracelets with a camera.

## Link parameters

The settings are kept in the address, so a copied link opens the same look. Defaults are left out.

| Parameter | Values | Default |
| --- | --- | --- |
| `wear` | Pieces joined with `_`, each as `spot-position` with optional `-flipped`, `-90deg` (turned around the finger, 0–359) and `-gold` or `-rose`; `none` for no jewelry. Spots: `thumb`, `index`, `middle`, `ring`, `pinky` (rings), `wrist` (bracelet). Position: 0–100, starting from the palm. | `ring-10` |
| `lang` | `en` | Ukrainian |
| `jewelry` | `hidden` | shown |
| `points` | `shown` | hidden |
| `panel` | `hidden` | shown |
| `camera` | `front` | back |

Example: `/?wear=index-52.5-flipped-gold_wrist-0-rose&lang=en`

Older links with `metal=gold` still work: it applies to the pieces without a metal of their own.

## Languages

All texts are in `src/i18n/texts.ts`. TypeScript reports a text that is missing in one of the languages.

## Available Commands

### `npm run dev`
Starts the development server with hot module replacement (HMR). The app will be available at `http://localhost:5173` by default.

### `npm run build`
Builds the application for production. This command:
1. Runs TypeScript compiler to check types (`tsc -b`)
2. Creates an optimized production build in the `dist` folder

### `npm run lint`
Runs ESLint to check code quality and identify potential issues in the codebase.

### `npm run preview`
Locally preview the production build. Run this after `npm run build` to test the production bundle before deployment.

### `npm test`
Runs the unit tests (Vitest).

### `npm run e2e`
Builds the app and checks it in Chrome the way a visitor uses it: taps, swipes, links, photos. Takes about two minutes and needs Google Chrome and a [video of a hand](#browser-tests). To run a part of it, name a file: `npm run e2e -- swipe`.

### `npm run speed`
Measures how many frames per second the jewelry follows a moving hand with. Close other heavy programs first.

## Browser tests

The tests are in `e2e`. Chrome plays a video in place of the camera. The videos stay out of the repository, so make your own from a recording of one hand with the fingers spread and the wrist in view, in the middle of the picture:

- `e2e/media/hand.mjpeg`: held almost still, for `npm run e2e`
- `e2e/media/moving-hand.mjpeg`: moving around quickly, for `npm run speed`

Both are needed. A few seconds are enough, as they repeat:

```sh
ffmpeg -i recording.mov -t 4 -an -q:v 4 \
  -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=25" \
  e2e/media/hand.mjpeg
```

To check the deployed site instead of the local code: `BASE_URL=https://ring-try-on-app.vercel.app npm run e2e`.

## Deployment

Hosted on Vercel at https://ring-try-on-app.vercel.app. Every push to `main` on GitHub is deployed to production automatically.
