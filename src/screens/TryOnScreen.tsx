import { useRef, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from 'react'
import type { Camera } from '../camera/useCamera'
import { useTexts } from '../i18n/texts'
import { JewelryLayer, type JewelryStatus } from '../jewelry/JewelryLayer'
import type { FittingControls } from '../jewelry/useFitting'
import { ControlPanel } from '../panel/ControlPanel'
import { usePanel } from '../panel/usePanel'
import { PhotoDialog } from '../photo/PhotoDialog'
import { usePhoto } from '../photo/usePhoto'
import type { Settings } from '../settings/settings'
import { useHandDetection } from '../tracking/useHandDetection'
import { ErrorMessage } from '../ui/ErrorMessage'
import { Icon } from '../ui/Icon'
import { LoadingSteps } from '../ui/LoadingSteps'

interface TryOnScreenProps {
  header: ReactNode
  camera: Camera
  fitting: FittingControls
  settings: Settings
  updateSettings: (change: Partial<Settings>) => void
}

/** The camera with the jewelry on the hand, and the panel to adjust it. */
export function TryOnScreen({
  header,
  camera,
  fitting,
  settings,
  updateSettings,
}: TryOnScreenProps) {
  const texts = useTexts()
  const { videoRef, status: cameraStatus, facingMode, canSwitch, startCamera, stopCamera } = camera
  const { isJewelryVisible, arePointsVisible, isPanelVisible } = settings
  const isCameraOn = cameraStatus === 'on'
  const isMirrored = facingMode === 'user'
  // Loads alongside the permission prompt and survives switching cameras
  const isDetectionEnabled = isCameraOn || cameraStatus === 'starting'

  const [jewelryStatus, setJewelryStatus] = useState<JewelryStatus>('loading')
  const [videoSize, setVideoSize] = useState({ width: 1280, height: 720 })
  const viewRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const jewelryCanvasRef = useRef<HTMLCanvasElement>(null)

  const {
    frameCanvasRef,
    pointsCanvasRef,
    status: detectionStatus,
    handStore,
    isHandVisible,
    retry: retryDetection,
  } = useHandDetection(videoRef, isDetectionEnabled)

  const { photo, hasFailed: hasPhotoFailed, take: takePhoto, close: closePhoto } = usePhoto()
  const panel = usePanel({
    panelRef,
    viewRef,
    stageRef,
    isVisible: isPanelVisible,
    onChange: (isPanelVisible) => updateSettings({ isPanelVisible }),
  })

  const updateVideoSize = (event: SyntheticEvent<HTMLVideoElement>) => {
    const { videoWidth: width, videoHeight: height } = event.currentTarget
    if (width && height) setVideoSize({ width, height })
  }

  const switchCamera = () => {
    const nextCamera = facingMode === 'user' ? 'environment' : 'user'
    updateSettings({ camera: nextCamera })
    startCamera(nextCamera)
  }

  const handleShutter = () => {
    const layers = [frameCanvasRef.current, jewelryCanvasRef.current].filter(
      (layer) => layer !== null
    )
    if (viewRef.current && layers.length > 0) {
      takePhoto({ view: viewRef.current, layers, isMirrored })
    }
  }

  const getHint = () => {
    if (hasPhotoFailed) return texts.photoError
    if (isHandVisible) return ''
    const isBraceletOn = fitting.placements.some(({ spot }) => spot === 'wrist')
    return isBraceletOn ? texts.showHandAndWrist : texts.showHand
  }

  const renderStatus = () => {
    if (cameraStatus === 'error') {
      return (
        <ErrorMessage
          text={texts.cameraError}
          action={texts.tryAgain}
          onAction={() => startCamera(settings.camera)}
        />
      )
    }
    if (detectionStatus === 'error') {
      return (
        <ErrorMessage
          text={texts.trackingError}
          action={texts.tryAgain}
          onAction={retryDetection}
        />
      )
    }
    if (jewelryStatus === 'error') {
      return (
        <ErrorMessage
          text={texts.jewelryError}
          action={texts.reloadPage}
          onAction={() => window.location.reload()}
        />
      )
    }

    const steps = [
      { label: texts.camera, isDone: isCameraOn },
      { label: texts.jewelry, isDone: jewelryStatus === 'ready' },
      { label: texts.handTracking, isDone: detectionStatus === 'ready' },
    ]
    if (steps.some(({ isDone }) => !isDone)) return <LoadingSteps steps={steps} />

    return (
      <>
        <p className="stage-hint" role="status">
          {getHint()}
        </p>
        <button
          className="shutter-btn"
          disabled={!isHandVisible}
          onClick={handleShutter}
          aria-label={texts.takePhoto}
          title={texts.takePhoto}
        />
      </>
    )
  }

  return (
    <main className={isPanelVisible ? 'try-on' : 'try-on is-panel-hidden'} {...panel.swipeHandlers}>
      {header}
      <div ref={viewRef} className="view">
        <div
          ref={stageRef}
          className={isMirrored ? 'video-stage is-mirrored' : 'video-stage'}
          style={{ '--video-aspect': videoSize.width / videoSize.height } as CSSProperties}
        >
          {isCameraOn && (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="stage-layer"
                onLoadedMetadata={updateVideoSize}
                onResize={updateVideoSize}
              />
              <canvas ref={frameCanvasRef} className="stage-layer" />
            </>
          )}
          {arePointsVisible && (
            <canvas ref={pointsCanvasRef} {...videoSize} className="stage-layer" />
          )}
          <JewelryLayer
            isVisible={isJewelryVisible}
            isCameraOn={isCameraOn}
            status={jewelryStatus}
            onStatusChange={setJewelryStatus}
            canvasRef={jewelryCanvasRef}
            handStore={handStore}
            placements={fitting.placements}
          />
        </div>
        {renderStatus()}
        <button className="close-btn" onClick={stopCamera} aria-label={texts.closeCamera}>
          <Icon name="close" />
        </button>
      </div>

      <ControlPanel
        ref={panelRef}
        fitting={fitting}
        settings={settings}
        updateSettings={updateSettings}
        isJewelryReady={jewelryStatus === 'ready'}
        isCameraOn={isCameraOn}
        onSwitchCamera={canSwitch ? switchCamera : undefined}
        onToggle={panel.toggle}
      />
      {photo && <PhotoDialog photo={photo} onClose={closePhoto} />}
    </main>
  )
}
