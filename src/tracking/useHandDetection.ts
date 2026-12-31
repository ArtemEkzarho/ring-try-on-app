import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { drawHand } from './drawHand'
import type { DetectionRequest, DetectionResponse } from './handDetection.worker'
import { createHandStore } from './handStore'
import { mixLight, NEUTRAL_LIGHT, type Light } from './light'
import { createHandSteadier } from './steadyHand'

// Share of the way to the measured light covered with each frame, so it never jumps
const LIGHT_EASING = 0.08

type DetectionStatus = 'loading' | 'ready' | 'error'

/** Shows a processed video frame on the canvas. */
const drawFrame = (canvas: HTMLCanvasElement, frame: ImageBitmap) => {
  if (canvas.width !== frame.width || canvas.height !== frame.height) {
    canvas.width = frame.width
    canvas.height = frame.height
  }
  canvas.getContext('2d')?.drawImage(frame, 0, 0)
}

export const useHandDetection = (
  videoRef: React.RefObject<HTMLVideoElement | null>,
  isEnabled: boolean
) => {
  const frameCanvasRef = useRef<HTMLCanvasElement>(null)
  const pointsCanvasRef = useRef<HTMLCanvasElement>(null)
  const [handStore] = useState(createHandStore)
  const isHandVisible = useSyncExternalStore(handStore.subscribe, () => handStore.get() !== null)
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
    let measuredLight: Light | null = null
    const steadyHand = createHandSteadier()

    const fail = () => {
      isStopped = true
      cancelAnimationFrame(animationFrame)
      worker.terminate()
      handStore.set(null)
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
      if (isStopped) {
        if (data.type === 'result') data.frame.close()
        return
      }
      if (data.type === 'error') {
        fail()
        return
      }
      if (data.type === 'result') {
        // The first detection is by far the slowest, so loading ends only after it
        setStatus('ready')
        // The live video is already ahead of this result. Showing the frame it was made from
        // keeps the ring on the finger however fast the hand moves.
        if (frameCanvasRef.current) drawFrame(frameCanvasRef.current, data.frame)
        data.frame.close()
        if (data.light) {
          // The first measurement is used at once, there is nothing on the hand yet
          if (!measuredLight) handStore.setLight(data.light)
          measuredLight = data.light
        }
        if (measuredLight) {
          handStore.setLight(mixLight(handStore.getLight(), measuredLight, LIGHT_EASING))
        }
        handStore.set(steadyHand(data.hand))
        if (pointsCanvasRef.current) {
          drawHand(pointsCanvasRef.current, handStore.get()?.landmarks ?? null)
        }
      }
      sendNextFrame()
    }
    worker.onerror = fail

    return () => {
      isStopped = true
      cancelAnimationFrame(animationFrame)
      worker.terminate()
      handStore.set(null)
      handStore.setLight(NEUTRAL_LIGHT)
      setStatus('loading')
    }
  }, [isEnabled, videoRef, attempt, handStore])

  return {
    frameCanvasRef,
    pointsCanvasRef,
    status,
    handStore,
    isHandVisible,
    retry: () => setAttempt((current) => current + 1),
  }
}
