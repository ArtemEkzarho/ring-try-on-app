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
import { JewelryFitting } from './JewelryFitting'
import { LoadingSteps } from './LoadingSteps'
import { createPlacement, type Placement } from './placement'
import { useCamera } from './useCamera'
import { useHandDetection } from './useHandDetection'

// three.js is most of the bundle, so the start screen doesn't wait for it
const JewelryRenderer = lazy(() =>
  import('./JewelryRenderer').then((module) => ({ default: module.JewelryRenderer }))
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
  const [placements, setPlacements] = useState<Placement[]>([createPlacement('ring')])
  const [isJewelryVisible, setIsJewelryVisible] = useState(true)
  const [arePointsVisible, setArePointsVisible] = useState(false)
  const [jewelryStatus, setJewelryStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [videoDimensions, setVideoDimensions] = useState({ width: 1280, height: 720 })

  const isBraceletOn = placements.some(({ spot }) => spot === 'wrist')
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

  const handleJewelryReady = useCallback(() => setJewelryStatus('ready'), [])
  const handleJewelryError = useCallback(() => setJewelryStatus('error'), [])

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
            <h1 className="start-title">Try jewelry on your own hand</h1>
            <p className="start-text">Pick fingers for rings or the wrist for a bracelet.</p>
          </div>
          <JewelryFitting placements={placements} onChange={setPlacements} size="large" />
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
    if (jewelryStatus === 'error') {
      return (
        <div className="stage-message" role="alert">
          <p>The jewelry didn’t load. Check your connection, then reload the page.</p>
          <button className="primary-btn" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      )
    }
    if (!isCameraOn || detectionStatus === 'loading' || jewelryStatus === 'loading') {
      return (
        <LoadingSteps
          steps={[
            { label: 'Camera', isDone: isCameraOn },
            { label: 'Jewelry', isDone: jewelryStatus === 'ready' },
            { label: 'Hand tracking', isDone: detectionStatus === 'ready' },
          ]}
        />
      )
    }
    return (
      <p className="stage-hint" role="status">
        {isHandVisible
          ? ''
          : isBraceletOn
            ? 'Show your hand and wrist to the camera'
            : 'Show your hand to the camera'}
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
          {isJewelryVisible && (
            <ErrorBoundary onError={handleJewelryError}>
              <Suspense fallback={null}>
                <JewelryRenderer
                  className={isCameraOn ? 'stage-layer' : 'stage-layer is-hidden'}
                  handStore={handStore}
                  placements={placements}
                  onReady={handleJewelryReady}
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
        <JewelryFitting placements={placements} onChange={setPlacements} size="compact" />
        <div className="tools">
          <button
            className="tool-btn"
            aria-pressed={isJewelryVisible}
            // Hiding the jewelry unmounts it, so let it finish loading first
            disabled={jewelryStatus !== 'ready'}
            onClick={() => setIsJewelryVisible(!isJewelryVisible)}
          >
            <Icon name="ring" />
            Show jewelry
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
