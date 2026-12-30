import { HandLandmarker } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url'
import type { Hand } from './jewelryTransform'

// Detection waits for the GPU, which would freeze the page if it ran on the main thread

export type DetectionRequest = { frame: ImageBitmap; timestamp: number }
export type DetectionResponse =
  | { type: 'ready' }
  // The frame comes back with its result, so both can be shown together
  | { type: 'result'; hand: Hand | null; frame: ImageBitmap }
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

const start = async () => {
  // Older Safari versions have no WebGL in workers
  const handLandmarker = await createHandLandmarker('GPU').catch(() => createHandLandmarker('CPU'))

  self.onmessage = ({ data: { frame, timestamp } }: MessageEvent<DetectionRequest>) => {
    try {
      const { landmarks, handedness } = handLandmarker.detectForVideo(frame, timestamp)
      const hand = landmarks[0]
        ? { landmarks: landmarks[0], isLeft: handedness[0][0].categoryName === 'Left' }
        : null
      respond({ type: 'result', hand, frame }, [frame])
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
