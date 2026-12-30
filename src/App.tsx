import {
  lazy,
  Suspense,
  useCallback,
  useState,
  type CSSProperties,
  type SyntheticEvent,
} from 'react'
import { ErrorBoundary } from './ErrorBoundary'
import { Icon } from './Icon'
import { LoadingSteps } from './LoadingSteps'
import { RingFitting } from './RingFitting'
import { DEFAULT_RING_POSITION, type RingPlacement } from './ringPlacement'
import { useCamera } from './useCamera'
import { useHandDetection } from './useHandDetection'

// three.js is most of the bundle, so the start screen doesn't wait for it
const RingRenderer = lazy(() =>
  import('./RingRenderer').then((module) => ({ default: module.RingRenderer }))
)

function App() {
  const {
    videoRef,
    status: cameraStatus,
    facingMode,
    canSwitch,
    startCamera,
    stopCamera,
    switchCamera,
  } = useCamera()
  const [rings, setRings] = useState<RingPlacement[]>([
    { finger: 'ring', position: DEFAULT_RING_POSITION },
  ])
  const [isRingVisible, setIsRingVisible] = useState(true)
  const [arePointsVisible, setArePointsVisible] = useState(false)
  const [ringStatus, setRingStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [videoDimensions, setVideoDimensions] = useState({ width: 1280, height: 720 })

  const isCameraOn = cameraStatus === 'on'
  // Loads alongside the permission prompt and survives switching cameras
  const isDetectionEnabled = isCameraOn || cameraStatus === 'starting'
  const {
    frameCanvasRef,
    pointsCanvasRef,
    status: detectionStatus,
    handStore,
    isHandVisible,
    retry: retryDetection,
  } = useHandDetection(videoRef, isDetectionEnabled)

  const handleRingReady = useCallback(() => setRingStatus('ready'), [])
  const handleRingError = useCallback(() => setRingStatus('error'), [])

  const updateVideoDimensions = (event: SyntheticEvent<HTMLVideoElement>) => {
    const { videoWidth, videoHeight } = event.currentTarget
    if (videoWidth && videoHeight) setVideoDimensions({ width: videoWidth, height: videoHeight })
  }

  if (cameraStatus === 'off') {
    return (
      <>
        <header className="site-header">Ring Try-On</header>
        <main className="start-screen">
          <div className="start-intro">
            <h1 className="start-title">Try rings on your own hand</h1>
            <p className="start-text">
              Pick one or more fingers, then point your camera at your hand.
            </p>
          </div>
          <RingFitting rings={rings} onChange={setRings} size="large" />
          <div className="start-action">
            <button className="primary-btn" onClick={() => startCamera()}>
              Open camera
            </button>
            <p className="start-note">Video is processed on your device and never uploaded.</p>
          </div>
        </main>
      </>
    )
  }

  const renderMessage = () => {
    if (cameraStatus === 'error') {
      return (
        <div className="stage-message" role="alert">
          <p>
            The camera didn’t open. Allow camera access in your browser settings, then try again.
          </p>
          <button className="primary-btn" onClick={() => startCamera()}>
            Try again
          </button>
        </div>
      )
    }
    if (detectionStatus === 'error') {
      return (
        <div className="stage-message" role="alert">
          <p>Hand tracking didn’t load. Check your connection, then try again.</p>
          <button className="primary-btn" onClick={retryDetection}>
            Try again
          </button>
        </div>
      )
    }
    if (ringStatus === 'error') {
      return (
        <div className="stage-message" role="alert">
          <p>The ring didn’t load. Check your connection, then reload the page.</p>
          <button className="primary-btn" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      )
    }
    if (!isCameraOn || detectionStatus === 'loading' || ringStatus === 'loading') {
      return (
        <LoadingSteps
          steps={[
            { label: 'Camera', isDone: isCameraOn },
            { label: 'Ring', isDone: ringStatus === 'ready' },
            { label: 'Hand tracking', isDone: detectionStatus === 'ready' },
          ]}
        />
      )
    }
    return (
      <p className="stage-hint" role="status">
        {isHandVisible ? '' : 'Show your hand to the camera'}
      </p>
    )
  }

  return (
    <main className="try-on">
      <header className="site-header">Ring Try-On</header>
      <div className="camera-container">
        <div
          className={facingMode === 'user' ? 'video-stage is-mirrored' : 'video-stage'}
          style={
            { '--video-aspect': videoDimensions.width / videoDimensions.height } as CSSProperties
          }
        >
          {isCameraOn && (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="stage-layer"
                onLoadedMetadata={updateVideoDimensions}
                onResize={updateVideoDimensions}
              />
              <canvas ref={frameCanvasRef} className="stage-layer" />
            </>
          )}
          {arePointsVisible && (
            <canvas
              ref={pointsCanvasRef}
              width={videoDimensions.width}
              height={videoDimensions.height}
              className="stage-layer"
            />
          )}
          {isRingVisible && (
            <ErrorBoundary onError={handleRingError}>
              <Suspense fallback={null}>
                <RingRenderer
                  className={isCameraOn ? 'stage-layer' : 'stage-layer is-hidden'}
                  handStore={handStore}
                  rings={rings}
                  onReady={handleRingReady}
                />
              </Suspense>
            </ErrorBoundary>
          )}
        </div>
        {renderMessage()}
        <button className="close-btn" onClick={stopCamera} aria-label="Close camera">
          <Icon name="close" />
        </button>
      </div>

      <div className="controls">
        <RingFitting rings={rings} onChange={setRings} size="compact" />
        <div className="tools">
          <button
            className="tool-btn"
            aria-pressed={isRingVisible}
            // Hiding the ring unmounts it, so let it finish loading first
            disabled={ringStatus !== 'ready'}
            onClick={() => setIsRingVisible(!isRingVisible)}
          >
            <Icon name="ring" />
            Show rings
          </button>
          <button
            className="tool-btn"
            aria-pressed={arePointsVisible}
            onClick={() => setArePointsVisible(!arePointsVisible)}
          >
            <Icon name="points" />
            Hand points
          </button>
          {canSwitch && (
            <button className="tool-btn" disabled={!isCameraOn} onClick={switchCamera}>
              <Icon name="flip" />
              Flip camera
            </button>
          )}
        </div>
      </div>
    </main>
  )
}

export default App
