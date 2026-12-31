# Jewelry Try-On

Try rings and a bracelet on your own hand through the camera of a phone or a computer: https://ring-try-on-app.vercel.app

- A ring on every finger and a bracelet on the wrist, in silver, gold or rose gold
- Each piece can be moved, turned and flipped
- The metal follows the light of the room
- Photos to share or save, and links that open the same look
- Everything runs in the browser; the video never leaves the device

Made with React, TypeScript, Vite, three.js and MediaPipe.

## Getting started

Needs Node.js 24.

```sh
npm install
npm run dev
```

Browsers allow the camera only on `localhost` and over HTTPS, so a phone can't use the development server by its address in the local network.

| Command           | What it does                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`     | Starts the development server                                                                                                  |
| `npm run check`   | Runs the linter, the unit tests and the build. GitHub and Vercel run the same                                                  |
| `npm test`        | Runs only the unit tests                                                                                                       |
| `npm run preview` | Shows the result of the last build                                                                                             |
| `npm run e2e`     | Tests the app in Chrome the way a visitor uses it, in about two minutes. For a part of it, name a file: `npm run e2e -- swipe` |
| `npm run speed`   | Measures how many frames per second the jewelry follows a moving hand with. Close other heavy programs first                   |

## Documentation

- [Architecture](docs/architecture.md): how a video frame turns into jewelry on a hand, what the folders are for, and how to add a metal, a setting, a language or a model
- [Glossary](GLOSSARY.md): the words used in the code
- [Decision records](docs/adr): why the unusual parts are the way they are

## Link parameters

The settings are kept in the address, so a copied link opens the same look. Defaults are left out.

| Parameter | Values                                           | Default   |
| --------- | ------------------------------------------------ | --------- |
| `wear`    | Pieces joined with `_`, or `none` for no jewelry | `ring-10` |
| `lang`    | `en`                                             | Ukrainian |
| `jewelry` | `hidden`                                         | shown     |
| `points`  | `shown`                                          | hidden    |
| `panel`   | `hidden`                                         | shown     |
| `camera`  | `front`                                          | back      |

Each piece is written as `spot-position`, followed by whatever is unusual about it:

- Spot: `thumb`, `index`, `middle`, `ring` or `pinky` for a ring, `wrist` for the bracelet
- Position: 0 to 100, starting from the palm
- `-flipped`: put on from the other side
- `-90deg`: turned around the finger, 0 to 359
- `-gold` or `-rose`: silver is the default

Example: `/?wear=index-52.5-flipped-gold_wrist-0-rose&lang=en`

Older links with `metal=gold` still work: it applies to the pieces without a metal of their own.

## Browser tests

The tests are in `e2e` and need Google Chrome, which plays a video in place of the camera. The videos stay out of the repository, so make your own from a recording of one hand with the fingers spread and the wrist in view, in the middle of the picture:

- `e2e/media/hand.mjpeg`: held almost still, for `npm run e2e`
- `e2e/media/moving-hand.mjpeg`: moving around quickly, for `npm run speed`

Both are needed. A few seconds are enough, as they repeat:

```sh
ffmpeg -i recording.mov -t 4 -an -q:v 4 \
  -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=25" \
  e2e/media/hand.mjpeg
```

Stop `npm run preview` before the tests, as they start their own. To check the deployed site instead of the local code: `BASE_URL=https://ring-try-on-app.vercel.app npm run e2e`.

## Deployment

Every push to `main` goes live on Vercel within about a minute. The build runs `npm run check`, so code with a failing test is not deployed.
