import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useState, type Ref } from 'react'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Placement } from '../jewelry/placement'
import type { HandStore } from '../tracking/handStore'
import { Piece } from './Piece'
import { StudioLights } from './StudioLights'
import { WarmUp } from './WarmUp'
import { EXPOSURE, getExposure } from './metal'
import { getModel, MODELS } from './models'

interface JewelryProps {
  handStore: HandStore
  placements: Placement[]
  /** Called once everything can be drawn without a delay */
  onReady: () => void
}

function Jewelry({ handStore, placements, onReady }: JewelryProps) {
  const invalidate = useThree((state) => state.invalidate)
  const scenes = useLoader(
    GLTFLoader,
    MODELS.map(({ url }) => url),
    (loader) => {
      loader.setMeshoptDecoder(MeshoptDecoder)
    }
  ).map(({ scene }) => scene)

  const [isWarm, setIsWarm] = useState(false)

  // Draw once per detected frame and leave the GPU to the hand detection in between
  useEffect(() => handStore.subscribe(() => invalidate()), [handStore, invalidate])

  useFrame(({ gl }) => {
    gl.toneMappingExposure = getExposure(handStore.getLight())
  })

  const handleWarm = () => {
    setIsWarm(true)
    onReady()
  }

  if (!isWarm) return <WarmUp scenes={scenes} onDone={handleWarm} />

  return placements.map((placement) => {
    const model = getModel(placement.spot)
    return (
      <Piece
        key={placement.spot}
        scene={scenes[MODELS.indexOf(model)]}
        model={model}
        handStore={handStore}
        placement={placement}
      />
    )
  })
}

interface JewelryRendererProps extends JewelryProps {
  className?: string
  canvasRef?: Ref<HTMLCanvasElement>
}

export function JewelryRenderer({ className, canvasRef, ...jewelry }: JewelryRendererProps) {
  return (
    <div className={className}>
      <Canvas
        ref={canvasRef}
        // Ignores the scaling while the camera view glides to another size
        resize={{ offsetSize: true, scroll: false }}
        shadows
        frameloop="demand"
        orthographic
        camera={{
          position: [0, 0, 20],
          zoom: 200,
          near: 0.1,
          far: 40,
        }}
        style={{ background: 'transparent' }}
        gl={{
          // Photos are taken after the frame was drawn
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
          antialias: true,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: EXPOSURE,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        dpr={[1, 2]}
      >
        <StudioLights />
        <Suspense fallback={null}>
          <Jewelry {...jewelry} />
        </Suspense>
      </Canvas>
    </div>
  )
}
