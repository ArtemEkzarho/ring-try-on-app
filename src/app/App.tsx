import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type SyntheticEvent,
} from 'react'
import { useCamera } from '../camera/useCamera'
import { TEXTS, TextsContext } from '../i18n/texts'
import { JewelryFitting } from '../jewelry/JewelryFitting'
import { usePanel } from '../panel/usePanel'
import { PhotoDialog, type Photo } from '../photo/PhotoDialog'
import { takePhoto } from '../photo/takePhoto'
import { useSettings } from '../settings/useSettings'
import { useHandDetection } from '../tracking/useHandDetection'
import { Icon } from '../ui/Icon'
import { LoadingSteps } from '../ui/LoadingSteps'
import { ErrorBoundary } from './ErrorBoundary'
import { SiteHeader } from './SiteHeader'

// three.js is most of the bundle, so the start screen doesn't wait for it
const JewelryRenderer = lazy(() =>
  import('../scene/JewelryRenderer').then((module) => ({ default: module.JewelryRenderer }))
)

function App() {
  const [settings, updateSettings] = useSettings()
  const { language, placements, isJewelryVisible, arePointsVisible, isPanelVisible, camera } =
    settings
  const texts = TEXTS[language]
  const {
    videoRef,
    status: cameraStatus,
    facingMode,
    canSwitch,
    startCamera,
    stopCamera,
  } = useCamera()
  const [jewelryStatus, setJewelryStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [videoDimensions, setVideoDimensions] = useState({ width: 1280, height: 720 })

  const viewRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const panel = usePanel({
    panelRef,
    stageRef,
    isVisible: isPanelVisible,
    onChange: (isPanelVisible) => updateSettings({ isPanelVisible }),
  })
  const jewelryCanvasRef = useRef<HTMLCanvasElement>(null)
  const [photo, setPhoto] = useState<Photo | null>(null)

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

  const switchCamera = () => {
    const nextCamera = facingMode === 'user' ? 'environment' : 'user'
    updateSettings({ camera: nextCamera })
    startCamera(nextCamera)
  }

  const handleTakePhoto = async () => {
    const layers = [frameCanvasRef.current, jewelryCanvasRef.current].filter(
      (layer) => layer !== null
    )
    if (!viewRef.current || layers.length === 0) return
    try {
      const file = await takePhoto({
        view: viewRef.current,
        layers,
        isMirrored: facingMode === 'user',
      })
      setPhoto({ file, url: URL.createObjectURL(file) })
    } catch (err) {
      console.error('Photo error:', err)
    }
  }

  const closePhoto = () => {
    if (photo) URL.revokeObjectURL(photo.url)
    setPhoto(null)
  }

  useEffect(() => {
    document.documentElement.lang = language
    document.title = texts.title
  }, [language, texts])

  const header = (
    <SiteHeader language={language} onLanguageChange={(language) => updateSettings({ language })} />
  )

  if (cameraStatus === 'off') {
    return (
      <TextsContext value={texts}>
        {header}
        <main className="start-screen">
          <div className="start-intro">
            <h1 className="start-title">{texts.startTitle}</h1>
            <p className="start-text">{texts.startText}</p>
          </div>
          <JewelryFitting
            placements={placements}
            onChange={(placements) => updateSettings({ placements })}
            size="large"
          />
          <div className="start-action">
            <button className="primary-btn" onClick={() => startCamera(camera)}>
              {texts.openCamera}
            </button>
            <p className="start-note">{texts.privacyNote}</p>
          </div>
        </main>
      </TextsContext>
    )
  }

  const renderMessage = () => {
    if (cameraStatus === 'error') {
      return (
        <div className="stage-message" role="alert">
          <p>{texts.cameraError}</p>
          <button className="primary-btn" onClick={() => startCamera(camera)}>
            {texts.tryAgain}
          </button>
        </div>
      )
    }
    if (detectionStatus === 'error') {
      return (
        <div className="stage-message" role="alert">
          <p>{texts.trackingError}</p>
          <button className="primary-btn" onClick={retryDetection}>
            {texts.tryAgain}
          </button>
        </div>
      )
    }
    if (jewelryStatus === 'error') {
      return (
        <div className="stage-message" role="alert">
          <p>{texts.jewelryError}</p>
          <button className="primary-btn" onClick={() => window.location.reload()}>
            {texts.reloadPage}
          </button>
        </div>
      )
    }
    if (!isCameraOn || detectionStatus === 'loading' || jewelryStatus === 'loading') {
      return (
        <LoadingSteps
          steps={[
            { label: texts.camera, isDone: isCameraOn },
            { label: texts.jewelry, isDone: jewelryStatus === 'ready' },
            { label: texts.handTracking, isDone: detectionStatus === 'ready' },
          ]}
        />
      )
    }
    return (
      <>
        <p className="stage-hint" role="status">
          {isHandVisible ? '' : isBraceletOn ? texts.showHandAndWrist : texts.showHand}
        </p>
        <button
          className="shutter-btn"
          disabled={!isHandVisible}
          onClick={handleTakePhoto}
          aria-label={texts.takePhoto}
          title={texts.takePhoto}
        />
      </>
    )
  }

  return (
    <TextsContext value={texts}>
      <main
        className={isPanelVisible ? 'try-on' : 'try-on is-panel-hidden'}
        {...panel.swipeHandlers}
      >
        {header}
        <div ref={viewRef} className="camera-container">
          <div
            ref={stageRef}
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
            {/* Loads even if it starts hidden, so showing it later is instant */}
            {(isJewelryVisible || jewelryStatus === 'loading') && (
              <ErrorBoundary onError={handleJewelryError}>
                <Suspense fallback={null}>
                  <JewelryRenderer
                    className={
                      isCameraOn && isJewelryVisible ? 'stage-layer' : 'stage-layer is-hidden'
                    }
                    canvasRef={jewelryCanvasRef}
                    handStore={handStore}
                    placements={placements}
                    onReady={handleJewelryReady}
                  />
                </Suspense>
              </ErrorBoundary>
            )}
          </div>
          {renderMessage()}
          <button className="close-btn" onClick={stopCamera} aria-label={texts.closeCamera}>
            <Icon name="close" />
          </button>
        </div>

        <div ref={panelRef} className="controls">
          <button
            className="panel-tab"
            onClick={panel.toggle}
            aria-label={isPanelVisible ? texts.hidePanel : texts.showPanel}
            title={isPanelVisible ? texts.hidePanel : texts.showPanel}
          >
            <Icon name="chevron" />
          </button>
          <JewelryFitting
            placements={placements}
            onChange={(placements) => updateSettings({ placements })}
            size="compact"
          />
          <div className="tools">
            <button
              className="tool-btn"
              aria-pressed={isJewelryVisible}
              // Hiding the jewelry unmounts it, so let it finish loading first
              disabled={jewelryStatus !== 'ready'}
              onClick={() => updateSettings({ isJewelryVisible: !isJewelryVisible })}
            >
              <Icon name="ring" />
              {texts.showJewelry}
            </button>
            <button
              className="tool-btn"
              aria-pressed={arePointsVisible}
              onClick={() => updateSettings({ arePointsVisible: !arePointsVisible })}
            >
              <Icon name="points" />
              {texts.handPoints}
            </button>
            {canSwitch && (
              <button className="tool-btn" disabled={!isCameraOn} onClick={switchCamera}>
                <Icon name="flip" />
                {texts.flipCamera}
              </button>
            )}
          </div>
        </div>
        {photo && <PhotoDialog photo={photo} onClose={closePhoto} />}
      </main>
    </TextsContext>
  )
}

export default App
