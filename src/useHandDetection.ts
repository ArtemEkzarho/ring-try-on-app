import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { useEffect, useRef, useState } from 'react'
import { drawHands } from './drawHands'
import type { DetectionRequest, DetectionResponse } from './handDetection.worker'

type DetectionStatus = 'loading' | 'ready' | 'error'

export const useHandDetection = (
  videoRef: React.RefObject<HTMLVideoElement | null>,
  isEnabled: boolean
) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [handLandmarks, setHandLandmarks] = useState<NormalizedLandmark[][]>([])
  const [status, setStatus] = useState<DetectionStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!isEnabled) return

    const worker = new Worker(new URL('./handDetection.worker.ts', import.meta.url), {
      type: 'module',
    })
    let isStopped = false
    let animationFrame = 0
    let lastVideoTime = -1

    const fail = () => {
      isStopped = true
      cancelAnimationFrame(animationFrame)
      worker.terminate()
      setHandLandmarks([])
      setStatus('error')
    }

    // The worker gets one frame at a time, so a slow device skips frames instead of lagging
    const sendNextFrame = async () => {
      const video = videoRef.current
      const isNewFrame =
        video &&
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.currentTime !== lastVideoTime

      if (isNewFrame) {
        lastVideoTime = video.currentTime
        const frame = await createImageBitmap(video).catch(() => null)
        if (isStopped) {
          frame?.close()
          return
        }
        if (frame) {
          const request: DetectionRequest = { frame, timestamp: performance.now() }
          worker.postMessage(request, [frame])
          return
        }
      }
      animationFrame = requestAnimationFrame(sendNextFrame)
    }

    worker.onmessage = ({ data }: MessageEvent<DetectionResponse>) => {
      if (isStopped) return
      if (data.type === 'error') {
        fail()
        return
      }
      if (data.type === 'result') {
        // The first detection is by far the slowest, so loading ends only after it
        setStatus('ready')
        setHandLandmarks(data.hands)
        if (canvasRef.current) drawHands(canvasRef.current, data.hands)
      }
      animationFrame = requestAnimationFrame(sendNextFrame)
    }
    worker.onerror = fail

    return () => {
      isStopped = true
      cancelAnimationFrame(animationFrame)
      worker.terminate()
      setHandLandmarks([])
      setStatus('loading')
    }
  }, [isEnabled, videoRef, attempt])

  return {
    canvasRef,
    status,
    handLandmarks,
    retry: () => setAttempt((current) => current + 1),
  }
}
