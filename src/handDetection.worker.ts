import { HandLandmarker, type NormalizedLandmark } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url'

// Detection waits for the GPU, which would freeze the page if it ran on the main thread

export type DetectionRequest = { frame: ImageBitmap; timestamp: number }
export type DetectionResponse =
  { type: 'ready' } | { type: 'result'; hands: NormalizedLandmark[][] } | { type: 'error' }

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

const respond = (response: DetectionResponse) => self.postMessage(response)

const createHandLandmarker = (delegate: 'GPU' | 'CPU') =>
  HandLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    }
  )

const start = async () => {
  // Older Safari versions have no WebGL in workers
  const handLandmarker = await createHandLandmarker('GPU').catch(() => createHandLandmarker('CPU'))

  self.onmessage = ({ data: { frame, timestamp } }: MessageEvent<DetectionRequest>) => {
    try {
      const { landmarks } = handLandmarker.detectForVideo(frame, timestamp)
      respond({ type: 'result', hands: landmarks })
    } catch (err) {
      console.error('Hand detection error:', err)
      respond({ type: 'error' })
    } finally {
      frame.close()
    }
  }
  respond({ type: 'ready' })
}

start().catch((err) => {
  console.error('Hand detection error:', err)
  respond({ type: 'error' })
})
