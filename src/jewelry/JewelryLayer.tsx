import { lazy, Suspense, type Ref } from 'react'
import type { HandStore } from '../tracking/handStore'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import type { Placement } from './placement'

// three.js is most of the bundle, so the start screen doesn't wait for it
const JewelryRenderer = lazy(() =>
  import('../scene/JewelryRenderer').then((module) => ({ default: module.JewelryRenderer }))
)

export type JewelryStatus = 'loading' | 'ready' | 'error'

interface JewelryLayerProps {
  isVisible: boolean
  isCameraOn: boolean
  status: JewelryStatus
  onStatusChange: (status: JewelryStatus) => void
  canvasRef: Ref<HTMLCanvasElement>
  handStore: HandStore
  placements: Placement[]
}

/** The jewelry drawn over the video. Failing to load it doesn't take the camera down. */
export function JewelryLayer({
  isVisible,
  isCameraOn,
  status,
  onStatusChange,
  ...renderer
}: JewelryLayerProps) {
  // Loads even if it starts hidden, so showing it later is instant
  if (!isVisible && status !== 'loading') return null

  return (
    <ErrorBoundary onError={() => onStatusChange('error')}>
      <Suspense fallback={null}>
        <JewelryRenderer
          className={isCameraOn && isVisible ? 'stage-layer' : 'stage-layer is-hidden'}
          onReady={() => onStatusChange('ready')}
          {...renderer}
        />
      </Suspense>
    </ErrorBoundary>
  )
}
