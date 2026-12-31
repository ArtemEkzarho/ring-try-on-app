import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState, type Ref } from 'react'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Metal, Placement } from '../jewelry/placement'
import type { HandStore } from '../tracking/handStore'
import { NEUTRAL_LIGHT, type Light } from '../tracking/light'
import { getJewelryTransform } from './jewelryTransform'
import braceletModelUrl from './models/bracelet.glb?url'
import ringModelUrl from './models/ring.glb?url'

interface Model {
  url: string
  /** Middle of the hole, which runs along X */
  center: THREE.Vector3
  holeWidth: number
  /** Compared to the width: a finger is round, a wrist is flatter */
  holeDepth: number
  /** How much of the finger or arm hides the far side of the piece, in hole widths */
  occluderLength: number
}

const RING: Model = {
  url: ringModelUrl,
  center: new THREE.Vector3(-10.083, 0, -0.507),
  holeWidth: 20,
  holeDepth: 1,
  occluderLength: 2,
}

const BRACELET: Model = {
  url: braceletModelUrl,
  center: new THREE.Vector3(),
  holeWidth: 1,
  holeDepth: 0.78,
  occluderLength: 1.4,
}

const MODELS = [RING, BRACELET]

// Slightly thinner than the hole, so the finger or arm never cuts into the piece
const OCCLUDER_THICKNESS = 0.95

// Share of the distance left after each frame when a piece moves to a new place on the hand
const PLACEMENT_EASING = 0.75
const NO_ROTATION = new THREE.Quaternion()

const METAL_COLORS: Record<Metal, number> = {
  silver: 0xe4e5e8,
  gold: 0xffcb76,
  rose: 0xfcc0aa,
}

const EXPOSURE = 1.2
// Metal reflects more than the room the camera sees, so it follows the brightness only partly
const BRIGHTNESS_INFLUENCE = 0.65
const BRIGHTNESS_RANGE = { min: 0.2, max: 1.15 }

// Clone and enhance model with PBR materials
function createMetalModel(scene: THREE.Object3D, { center }: Model, metal: Metal) {
  const clonedScene = scene.clone()
  const material = new THREE.MeshStandardMaterial({
    metalness: 1,
    roughness: 0.16,
    color: new THREE.Color(METAL_COLORS[metal]),
    envMapIntensity: 2,
  })

  clonedScene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.material = material
      child.castShadow = true
      child.receiveShadow = true
    }
  })

  clonedScene.position.copy(center).negate()
  return clonedScene
}

const tintedColor = new THREE.Color()

/** Colors the metal as it looks in the light of the room. */
function lightMetalModel(metalModel: THREE.Object3D, metal: Metal, { tint }: Light) {
  tintedColor.set(METAL_COLORS[metal])
  tintedColor.r *= tint[0]
  tintedColor.g *= tint[1]
  tintedColor.b *= tint[2]
  metalModel.traverse((child) => {
    if (child instanceof THREE.Mesh) child.material.color.copy(tintedColor)
  })
}

const getExposure = ({ brightness }: Light) =>
  EXPOSURE *
  THREE.MathUtils.clamp(
    (brightness / NEUTRAL_LIGHT.brightness) ** BRIGHTNESS_INFLUENCE,
    BRIGHTNESS_RANGE.min,
    BRIGHTNESS_RANGE.max
  )

// Enough frames for the environment and shadows to have been used at least once
const WARM_UP_FRAMES = 3

/**
 * Draws unnoticeably small pieces for a few frames. The first draw compiles the shaders and
 * briefly blocks the page, so it has to happen before the jewelry is reported as ready.
 */
function WarmUp({ scenes, onDone }: { scenes: THREE.Object3D[]; onDone: () => void }) {
  const metalModels = useMemo(
    () => scenes.map((scene, i) => createMetalModel(scene, MODELS[i], 'silver')),
    [scenes]
  )
  const frameRef = useRef(0)

  useFrame(({ invalidate }) => {
    frameRef.current++
    invalidate()
    if (frameRef.current === WARM_UP_FRAMES + 1) onDone()
  })

  return (
    <group scale={0.0001}>
      {metalModels.map((metalModel) => (
        <primitive key={metalModel.uuid} object={metalModel} />
      ))}
    </group>
  )
}

interface PieceProps {
  scene: THREE.Object3D
  model: Model
  handStore: HandStore
  placement: Placement
}

function Piece({ scene, model, handStore, placement }: PieceProps) {
  const groupRef = useRef<THREE.Group>(null)
  const turnRef = useRef<THREE.Group>(null)
  // The place the ring was last drawn for, and what is left of the way from there
  const drawnPlacementRef = useRef<Placement | null>(null)
  const offsetRef = useRef({ position: new THREE.Vector3(), rotation: new THREE.Quaternion() })
  const viewport = useThree((state) => state.viewport)
  const invalidate = useThree((state) => state.invalidate)
  const { metal } = placement
  const metalModel = useMemo(() => createMetalModel(scene, model, metal), [scene, model, metal])

  useEffect(() => invalidate(), [invalidate, placement, metalModel, viewport])

  useFrame(() => {
    const group = groupRef.current
    const turnGroup = turnRef.current
    if (!group || !turnGroup) return

    const hand = handStore.get()
    group.visible = hand !== null
    if (!hand) {
      drawnPlacementRef.current = null
      return
    }

    lightMetalModel(metalModel, metal, handStore.getLight())

    const target = getJewelryTransform(hand, viewport, placement)
    const targetTurn = THREE.MathUtils.degToRad(placement.turn)
    const offset = offsetRef.current

    if (drawnPlacementRef.current === null) {
      offset.position.set(0, 0, 0)
      offset.rotation.identity()
      turnGroup.rotation.x = targetTurn
    } else if (drawnPlacementRef.current !== placement) {
      offset.position.subVectors(group.position, target.position)
      offset.rotation.copy(group.quaternion).multiply(target.rotation.clone().invert())
    }
    drawnPlacementRef.current = placement

    // Only a change of place is eased; the hand itself is followed directly
    offset.position.multiplyScalar(PLACEMENT_EASING)
    offset.rotation.slerp(NO_ROTATION, 1 - PLACEMENT_EASING)
    const isMoving = offset.position.length() > target.holeWidth * 0.01
    turnGroup.rotation.x = THREE.MathUtils.lerp(targetTurn, turnGroup.rotation.x, PLACEMENT_EASING)
    const isTurning =
      offset.rotation.angleTo(NO_ROTATION) > 0.01 ||
      Math.abs(turnGroup.rotation.x - targetTurn) > 0.01
    if (isMoving || isTurning) invalidate()

    group.position.addVectors(target.position, offset.position)
    group.quaternion.multiplyQuaternions(offset.rotation, target.rotation)
    group.scale.setScalar(target.holeWidth / model.holeWidth)
  })

  const radius = (model.holeWidth / 2) * OCCLUDER_THICKNESS

  return (
    <group ref={groupRef} visible={false}>
      {/* Invisible finger or arm: fills only the depth buffer, hiding the far side of the piece */}
      <mesh
        rotation={[0, 0, Math.PI / 2]}
        scale={[radius, model.occluderLength * model.holeWidth, radius * model.holeDepth]}
        renderOrder={-1}
      >
        <cylinderGeometry args={[1, 1, 1, 48]} />
        <meshBasicMaterial colorWrite={false} />
      </mesh>
      {/* A cuff bends to the flat shape of the arm however it is turned, so it is turned while round */}
      <group scale={[1, 1, model.holeDepth]}>
        <group ref={turnRef}>
          <group scale={[1, 1, 1 / model.holeDepth]}>
            <primitive object={metalModel} />
          </group>
        </group>
      </group>
    </group>
  )
}

interface JewelryProps {
  handStore: HandStore
  placements: Placement[]
  /** Called once everything can be drawn without a delay */
  onReady: () => void
}

function Jewelry({ handStore, placements, onReady }: JewelryProps) {
  const invalidate = useThree((state) => state.invalidate)
  const [ring, bracelet] = useLoader(
    GLTFLoader,
    MODELS.map(({ url }) => url),
    (loader) => {
      loader.setMeshoptDecoder(MeshoptDecoder)
    }
  )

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

  if (!isWarm) return <WarmUp scenes={[ring.scene, bracelet.scene]} onDone={handleWarm} />

  return placements.map((placement) => (
    <Piece
      key={placement.spot}
      scene={placement.spot === 'wrist' ? bracelet.scene : ring.scene}
      model={placement.spot === 'wrist' ? BRACELET : RING}
      handStore={handStore}
      placement={placement}
    />
  ))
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
        {/* Advanced lighting for photorealism */}
        <ambientLight intensity={0.4} />

        {/* Key light - simulates main light source */}
        <directionalLight
          position={[5, 5, 5]}
          intensity={1.5}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          // Without it, the pieces cast speckled shadows on themselves
          shadow-normalBias={0.03}
        />

        {/* Fill light - softens shadows */}
        <directionalLight position={[-3, 2, -3]} intensity={0.5} />

        {/* Rim light - adds edge definition */}
        <directionalLight position={[0, -2, -5]} intensity={0.3} />

        {/* Point lights for sparkle effect on metal */}
        <pointLight position={[2, 3, 2]} intensity={0.8} color="#ffffff" />
        <pointLight position={[-2, -1, 2]} intensity={0.4} color="#ffffff" />

        {/* Hemisphere light for natural ambient */}
        <hemisphereLight color="#ffffff" groundColor="#888888" intensity={0.6} />

        {/* Polished metal is black without something to reflect */}
        <Environment resolution={256}>
          <Lightformer intensity={2} position={[0, 3, 4]} scale={[8, 3, 1]} />
          <Lightformer intensity={1} position={[-5, 0, 2]} scale={[3, 6, 1]} />
          <Lightformer intensity={1} position={[5, 0, 2]} scale={[3, 6, 1]} />
          <Lightformer intensity={0.5} position={[0, -4, 3]} scale={[8, 2, 1]} />
        </Environment>

        {/* Render ring with hand tracking data */}
        <Suspense fallback={null}>
          <Jewelry {...jewelry} />
        </Suspense>
      </Canvas>
    </div>
  )
}
