import { useEffect, useState } from 'react'
import { RingRenderer } from './RingRenderer'
import { useCamera } from './useCamera'
import { useHandDetection } from './useHandDetection'

function App() {
  const { toggleCamera, switchCamera, cameraError, isCameraOn, facingMode, videoRef } = useCamera()
  const [isHandDetectionEnabled, setIsHandDetectionEnabled] = useState(false)
  const [isRingVisible, setIsRingVisible] = useState(false)
  const [videoDimensions, setVideoDimensions] = useState({ width: 0, height: 0 })
  const { canvasRef, handsDetected, handLandmarks } = useHandDetection(
    videoRef,
    isHandDetectionEnabled && isCameraOn
  )

  // Sync canvas size with video and update dimensions
  useEffect(() => {
    const video = videoRef.current
    const canvas = canvasRef.current

    if (!video || !canvas) return

    const updateCanvasSize = () => {
      if (videoRef.current && canvasRef.current) {
        canvasRef.current.width = videoRef.current.videoWidth
        canvasRef.current.height = videoRef.current.videoHeight
        setVideoDimensions({
          width: videoRef.current.videoWidth,
          height: videoRef.current.videoHeight,
        })
      }
    }

    video.addEventListener('loadedmetadata', updateCanvasSize)
    return () => {
      video.removeEventListener('loadedmetadata', updateCanvasSize)
    }
  }, [videoRef, canvasRef])

  const toggleHandDetection = () => {
    setIsHandDetectionEnabled(!isHandDetectionEnabled)
  }

  const toggleRing = () => {
    setIsRingVisible(!isRingVisible)
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <h1 className="app-title">Ring Try-On</h1>
        {isCameraOn && isHandDetectionEnabled && (
          <p className="hand-status">{`Hands detected: ${handsDetected}`}</p>
        )}
      </header>

      <div className="camera-container">
        {cameraError ? (
          <div className="camera-error">{cameraError}</div>
        ) : isCameraOn ? (
          <>
            <video ref={videoRef} autoPlay playsInline className="camera-video" />
            {isHandDetectionEnabled && <canvas ref={canvasRef} className="hand-canvas" />}
            {isRingVisible && (
              <RingRenderer
                className="ring-renderer"
                handLandmarks={handLandmarks}
                videoWidth={videoDimensions.width}
                videoHeight={videoDimensions.height}
              />
            )}
          </>
        ) : (
          <div className="camera-off">
            <p>Camera is off</p>
          </div>
        )}
      </div>

      <div className="controls">
        <button onClick={toggleCamera} className="camera-toggle-btn">
          {isCameraOn ? 'Turn Off Camera' : 'Turn On Camera'}
        </button>

        {isCameraOn && (
          <>
            <button onClick={switchCamera} className="camera-switch-btn">
              Switch to {facingMode === 'user' ? 'Back' : 'Front'} Camera
            </button>

            <button onClick={toggleHandDetection} className="hand-detection-btn">
              {isHandDetectionEnabled ? 'Disable' : 'Enable'} Hand Detection
            </button>

            <button onClick={toggleRing} className="ring-toggle-btn">
              {isRingVisible ? 'Hide' : 'Show'} Ring
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default App
