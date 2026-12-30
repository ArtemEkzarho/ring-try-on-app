import { useState, type CSSProperties, type SyntheticEvent } from 'react'
import { RingRenderer } from './RingRenderer'
import { useCamera } from './useCamera'
import { useHandDetection } from './useHandDetection'

function App() {
  const { toggleCamera, switchCamera, cameraError, isCameraOn, facingMode, videoRef } = useCamera()
  const [isHandDetectionEnabled, setIsHandDetectionEnabled] = useState(false)
  const [isRingVisible, setIsRingVisible] = useState(false)
  const [videoDimensions, setVideoDimensions] = useState({ width: 0, height: 0 })
  const hasVideoDimensions = videoDimensions.width > 0 && videoDimensions.height > 0
  const { canvasRef, handsDetected, handLandmarks } = useHandDetection(
    videoRef,
    isHandDetectionEnabled && isCameraOn
  )

  const updateVideoDimensions = (event: SyntheticEvent<HTMLVideoElement>) => {
    const { videoWidth, videoHeight } = event.currentTarget
    setVideoDimensions({ width: videoWidth, height: videoHeight })
  }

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
          <div
            className="video-stage"
            style={
              hasVideoDimensions
                ? ({
                    '--video-aspect': videoDimensions.width / videoDimensions.height,
                  } as CSSProperties)
                : undefined
            }
          >
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="camera-video"
              onLoadedMetadata={updateVideoDimensions}
              onResize={updateVideoDimensions}
            />
            {isHandDetectionEnabled && (
              <canvas
                ref={canvasRef}
                width={videoDimensions.width}
                height={videoDimensions.height}
                className="hand-canvas"
              />
            )}
            {isRingVisible && hasVideoDimensions && (
              <RingRenderer className="ring-renderer" handLandmarks={handLandmarks} />
            )}
          </div>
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
