import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO } from '@react-three/postprocessing'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import ringModelUrl from './assets/ring.glb?url'
import type { HandStore } from './handStore'
import type { Finger, RingPlacement } from './ringPlacement'
import { getRingTransform } from './ringTransform'

// Geometry of ring.glb: the finger hole runs along X and is off-centre
const MODEL_HOLE_AXIS = new THREE.Vector3(1, 0, 0)
const MODEL_CENTER = new THREE.Vector3(-10.083, 0, -0.507)
const MODEL_HOLE_DIAMETER = 20

// Stand-in for the finger, slightly thinner than the hole so it never cuts into the ring
const FINGER_RADIUS = 9.5
const FINGER_LENGTH = 40

// Share of the distance left after each frame when a ring moves to a new place on the finger
const PLACEMENT_EASING = 0.75
const NO_ROTATION = new THREE.Quaternion()

// Clone and enhance model with PBR materials
function createSilverModel(model: THREE.Object3D) {
  const clonedScene = model.clone()
  const silver = new THREE.MeshStandardMaterial({
    metalness: 1,
    roughness: 0.16,
    color: new THREE.Color(0xe4e5e8),
    envMapIntensity: 2,
  })

  clonedScene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.material = silver
      child.castShadow = true
      child.receiveShadow = true
    }
  })

  clonedScene.position.copy(MODEL_CENTER).negate()
  return clonedScene
}

// Enough frames for the environment, shadows and effects to have been used at least once
const WARM_UP_FRAMES = 3

/**
 * Draws an unnoticeably small ring for a few frames. The first draw compiles the shaders and
 * briefly blocks the page, so it has to happen before the ring is reported as ready.
 */
function WarmUp({ model, onDone }: { model: THREE.Object3D; onDone: () => void }) {
  const silverModel = useMemo(() => createSilverModel(model), [model])
  const frameRef = useRef(0)

  useFrame(({ invalidate }) => {
    frameRef.current++
    invalidate()
    if (frameRef.current === WARM_UP_FRAMES + 1) onDone()
  })

  return (
    <group scale={0.0001}>
      <primitive object={silverModel} />
    </group>
  )
}

interface RingModelProps {
  model: THREE.Object3D
  handStore: HandStore
  finger: Finger
  position: number
}

function RingModel({ model, handStore, finger, position }: RingModelProps) {
  const groupRef = useRef<THREE.Group>(null)
  // The place the ring was last drawn for, and what is left of the way from there
  const placedAtRef = useRef<number | null>(null)
  const offsetRef = useRef({ position: new THREE.Vector3(), rotation: new THREE.Quaternion() })
  const viewport = useThree((state) => state.viewport)
  const invalidate = useThree((state) => state.invalidate)
  const silverModel = useMemo(() => createSilverModel(model), [model])

  useEffect(() => invalidate(), [invalidate, position, viewport])

  useFrame(() => {
    const group = groupRef.current
    if (!group) return

    const landmarks = handStore.get()
    group.visible = landmarks !== null
    if (!landmarks) {
      placedAtRef.current = null
      return
    }

    const ring = getRingTransform(landmarks, viewport, { finger, position })
    const rotation = new THREE.Quaternion().setFromUnitVectors(MODEL_HOLE_AXIS, ring.direction)
    const offset = offsetRef.current

    if (placedAtRef.current === null) {
      offset.position.set(0, 0, 0)
      offset.rotation.identity()
    } else if (placedAtRef.current !== position) {
      offset.position.subVectors(group.position, ring.position)
      offset.rotation.copy(group.quaternion).multiply(rotation.clone().invert())
    }
    placedAtRef.current = position

    // Only a change of place is eased; the hand itself is followed directly
    offset.position.multiplyScalar(PLACEMENT_EASING)
    offset.rotation.slerp(NO_ROTATION, 1 - PLACEMENT_EASING)
    if (offset.position.length() > ring.fingerWidth * 0.01) invalidate()

    group.position.addVectors(ring.position, offset.position)
    group.quaternion.multiplyQuaternions(offset.rotation, rotation)
    group.scale.setScalar(ring.fingerWidth / MODEL_HOLE_DIAMETER)
  })

  return (
    <group ref={groupRef} visible={false}>
      {/* Invisible finger: fills only the depth buffer, hiding the far side of the ring */}
      <mesh rotation={[0, 0, Math.PI / 2]} renderOrder={-1}>
        <cylinderGeometry args={[FINGER_RADIUS, FINGER_RADIUS, FINGER_LENGTH, 48]} />
        <meshBasicMaterial colorWrite={false} />
      </mesh>
      <primitive object={silverModel} />
    </group>
  )
}

interface RingsProps {
  handStore: HandStore
  rings: RingPlacement[]
  /** Called once the rings can be drawn without a delay */
  onReady: () => void
}

function Rings({ handStore, rings, onReady }: RingsProps) {
  const invalidate = useThree((state) => state.invalidate)
  const gltf = useLoader(GLTFLoader, ringModelUrl, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder)
  })

  const [isWarm, setIsWarm] = useState(false)

  // Draw once per detected frame and leave the GPU to the hand detection in between
  useEffect(() => handStore.subscribe(() => invalidate()), [handStore, invalidate])

  const handleWarm = () => {
    setIsWarm(true)
    onReady()
  }

  if (!isWarm) return <WarmUp model={gltf.scene} onDone={handleWarm} />

  return rings.map((ring) => (
    <RingModel key={ring.finger} model={gltf.scene} handStore={handStore} {...ring} />
  ))
}

export function RingRenderer({ className, ...rings }: RingsProps & { className?: string }) {
  return (
    <div className={className}>
      <Canvas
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
          preserveDrawingBuffer: true,
          powerPreference: 'high-performance',
          antialias: true,
          alpha: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.2,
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
          <Rings {...rings} />
        </Suspense>

        {/* Post-processing for realism */}
        <EffectComposer>
          {/* N8AO - Modern ambient occlusion without needing NormalPass */}
          <N8AO
            aoRadius={0.5}
            intensity={1.5}
            quality="performance"
            distanceFalloff={1}
            color="black"
          />

          {/* Bloom - adds glow to highlights for jewelry sparkle */}
          <Bloom intensity={0.3} luminanceThreshold={0.9} luminanceSmoothing={0.9} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
