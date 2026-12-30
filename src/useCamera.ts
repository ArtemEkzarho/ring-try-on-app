import { useEffect, useRef, useState } from 'react'

type FacingMode = 'user' | 'environment'
type CameraStatus = 'off' | 'starting' | 'on' | 'error'

const stopStream = (stream: MediaStream | null) =>
  stream?.getTracks().forEach((track) => track.stop())

export const useCamera = () => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  // Identifies the latest request, so a slow permission prompt can't revive a closed camera
  const requestRef = useRef(0)
  const [status, setStatus] = useState<CameraStatus>('off')
  // People point the back camera at their hand; laptops fall back to the webcam
  const [facingMode, setFacingMode] = useState<FacingMode>('environment')
  const [canSwitch, setCanSwitch] = useState(false)

  const startCamera = async (mode: FacingMode = facingMode) => {
    const request = ++requestRef.current
    stopStream(streamRef.current)
    streamRef.current = null
    setStatus('starting')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: mode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })
      if (request !== requestRef.current) {
        stopStream(stream)
        return
      }
      streamRef.current = stream

      // Webcams don't report a facing mode, but they do face the user
      const actualMode = stream.getVideoTracks()[0].getSettings().facingMode
      setFacingMode(actualMode === 'environment' ? 'environment' : 'user')
      setStatus('on')

      const devices = await navigator.mediaDevices.enumerateDevices()
      setCanSwitch(devices.filter(({ kind }) => kind === 'videoinput').length > 1)
    } catch (err) {
      if (request !== requestRef.current) return
      console.error('Camera access error:', err)
      setStatus('error')
    }
  }

  // Attach the stream once the video element is on the page
  useEffect(() => {
    if (status === 'on' && videoRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [status])

  const stopCamera = () => {
    requestRef.current++
    stopStream(streamRef.current)
    streamRef.current = null
    setStatus('off')
  }

  const switchCamera = () => startCamera(facingMode === 'user' ? 'environment' : 'user')

  return { videoRef, status, facingMode, canSwitch, startCamera, stopCamera, switchCamera }
}
