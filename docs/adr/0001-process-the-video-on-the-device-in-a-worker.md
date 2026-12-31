# Process the video on the device, in a worker

The start screen promises that the video never leaves the device, so the hand is detected in the browser with MediaPipe and nothing is uploaded. Photos stay on the device too, unless the visitor shares them. Detection waits for the GPU, which froze the page for up to 2.3 seconds at the start, so it runs in a web worker.

## Consequences

- Anything that would send frames, photos or landmarks to a server breaks the promise in `texts.ts` and needs a new decision.
- The detection model itself is downloaded from Google's storage when the camera opens.
- Older versions of Safari have no WebGL in workers. There the worker falls back to the CPU, which is slower.
