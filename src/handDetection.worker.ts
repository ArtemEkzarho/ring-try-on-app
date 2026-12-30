import { HandLandmarker } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url'
import type { Hand } from './jewelryTransform'
import { measureLight, type Light } from './light'

// Detection waits for the GPU, which would freeze the page if it ran on the main thread

export type DetectionRequest = { frame: ImageBitmap; timestamp: number }
export type DetectionResponse =
  | { type: 'ready' }
  // The frame comes back with its result, so both can be shown together
  // The light is measured only once in a while
  | { type: 'result'; hand: Hand | null; light: Light | null; frame: ImageBitmap }
  | { type: 'error' }

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

const respond = (response: DetectionResponse, transfer: Transferable[] = []) =>
  self.postMessage(response, { transfer })

const createHandLandmarker = (delegate: 'GPU' | 'CPU') =>
  HandLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      // With more, the slow search for another hand would run on every frame
      numHands: 1,
      minHandDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    }
  )

// The light changes slowly, and reading pixels makes the GPU wait
const LIGHT_INTERVAL_MS = 500
// Older Safari versions don't have it; the light just stays neutral there
const lightContext =
  typeof OffscreenCanvas === 'undefined' ? null : new OffscreenCanvas(32, 18).getContext('2d')
let lastLightTime = -Infinity

const updateLight = (frame: ImageBitmap, hand: Hand | null, timestamp: number) => {
  if (!lightContext || timestamp - lastLightTime < LIGHT_INTERVAL_MS) return null
  lastLightTime = timestamp
  const { width, height } = lightContext.canvas
  lightContext.drawImage(frame, 0, 0, width, height)
  return measureLight(lightContext.getImageData(0, 0, width, height), hand?.landmarks ?? null)
}

const start = async () => {
  // Older Safari versions have no WebGL in workers
  const handLandmarker = await createHandLandmarker('GPU').catch(() => createHandLandmarker('CPU'))

  self.onmessage = ({ data: { frame, timestamp } }: MessageEvent<DetectionRequest>) => {
    try {
      const { landmarks, handedness } = handLandmarker.detectForVideo(frame, timestamp)
      const hand = landmarks[0]
        ? { landmarks: landmarks[0], isLeft: handedness[0][0].categoryName === 'Left' }
        : null
      const light = updateLight(frame, hand, timestamp)
      respond({ type: 'result', hand, light, frame }, [frame])
    } catch (err) {
      console.error('Hand detection error:', err)
      frame.close()
      respond({ type: 'error' })
    }
  }
  respond({ type: 'ready' })
}

start().catch((err) => {
  console.error('Hand detection error:', err)
  respond({ type: 'error' })
})
