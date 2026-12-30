import {
  DrawingUtils,
  HandLandmarker,
  type HandLandmarkerResult,
  type NormalizedLandmark,
} from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'
import { useEffect, useRef, useState } from 'react'

const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

const createHandLandmarker = () =>
  HandLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    }
  )

const drawHands = (canvas: HTMLCanvasElement, hands: NormalizedLandmark[][]) => {
  const canvasCtx = canvas.getContext('2d')
  if (!canvasCtx) return

  canvasCtx.clearRect(0, 0, canvas.width, canvas.height)
  const drawingUtils = new DrawingUtils(canvasCtx)

  for (const landmarks of hands) {
    // Draw connections (bones)
    drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, {
      color: '#00FF00',
      lineWidth: 2,
    })

    // Draw landmarks (joints)
    drawingUtils.drawLandmarks(landmarks, {
      color: '#FF0000',
      lineWidth: 1,
      radius: 3,
    })
  }
}

export const useHandDetection = (
  videoRef: React.RefObject<HTMLVideoElement | null>,
  isEnabled: boolean
) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [handLandmarks, setHandLandmarks] = useState<HandLandmarkerResult['landmarks']>([])

  useEffect(() => {
    if (!isEnabled) return

    let isStopped = false
    let animationFrame = 0
    let lastVideoTime = -1
    let handLandmarker: HandLandmarker | undefined

    const detectHands = () => {
      const video = videoRef.current

      // Skip frames that have already been processed
      if (
        handLandmarker &&
        video &&
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.currentTime !== lastVideoTime
      ) {
        lastVideoTime = video.currentTime
        const { landmarks } = handLandmarker.detectForVideo(video, performance.now())
        setHandLandmarks(landmarks)
        if (canvasRef.current) drawHands(canvasRef.current, landmarks)
      }

      animationFrame = requestAnimationFrame(detectHands)
    }

    const start = async () => {
      try {
        const landmarker = await createHandLandmarker()
        // Detection may have been turned off while the model was loading
        if (isStopped) {
          landmarker.close()
          return
        }
        handLandmarker = landmarker
        detectHands()
      } catch (err) {
        console.error('Hand detection error:', err)
      }
    }

    start()

    return () => {
      isStopped = true
      cancelAnimationFrame(animationFrame)
      handLandmarker?.close()
      setHandLandmarks([])
    }
  }, [isEnabled, videoRef])

  return {
    canvasRef,
    handsDetected: handLandmarks.length,
    handLandmarks,
  }
}
