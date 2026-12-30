import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, N8AO } from '@react-three/postprocessing'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import ringModelUrl from './assets/ring.glb?url'
import { getRingTransform, type Landmark } from './ringTransform'

// Geometry of ring.glb: the finger hole runs along X and is off-centre
const MODEL_HOLE_AXIS = new THREE.Vector3(1, 0, 0)
const MODEL_CENTER = new THREE.Vector3(-10.083, 0, -0.507)
const MODEL_HOLE_DIAMETER = 20

// Stand-in for the finger, slightly thinner than the hole so it never cuts into the ring
const FINGER_RADIUS = 9.5
const FINGER_LENGTH = 40

// Smoothing factor (lower = smoother but more lag)
const SMOOTHING = 0.3

function RingModel({ landmarks }: { landmarks: Landmark[] }) {
  const groupRef = useRef<THREE.Group>(null)
  const targetRef = useRef<{
    position: THREE.Vector3
    quaternion: THREE.Quaternion
    scale: number
  } | null>(null)
  const isPlacedRef = useRef(false)
  const gltf = useLoader(GLTFLoader, ringModelUrl, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder)
  })
  const viewport = useThree((state) => state.viewport)

  // Clone and enhance model with PBR materials
  const enhancedModel = useMemo(() => {
    const clonedScene = gltf.scene.clone()
    const gold = new THREE.MeshStandardMaterial({
      metalness: 0.95,
      roughness: 0.15,
      color: new THREE.Color(0xffd700),
      envMapIntensity: 1.5,
    })

    clonedScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.material = gold
        child.castShadow = true
        child.receiveShadow = true
      }
    })

    clonedScene.position.copy(MODEL_CENTER).negate()
    return clonedScene
  }, [gltf])

  useEffect(() => {
    const { position, direction, fingerWidth } = getRingTransform(landmarks, viewport)
    targetRef.current = {
      position,
      quaternion: new THREE.Quaternion().setFromUnitVectors(MODEL_HOLE_AXIS, direction),
      scale: fingerWidth / MODEL_HOLE_DIAMETER,
    }
  }, [landmarks, viewport])

  useFrame(() => {
    const group = groupRef.current
    const target = targetRef.current
    if (!group || !target) return

    // Jump straight onto the finger the first time, then follow it smoothly
    const alpha = isPlacedRef.current ? SMOOTHING : 1
    isPlacedRef.current = true

    group.position.lerp(target.position, alpha)
    group.quaternion.slerp(target.quaternion, alpha)
    group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, target.scale, alpha))
  })

  return (
    <group ref={groupRef}>
      {/* Invisible finger: fills only the depth buffer, hiding the far side of the ring */}
      <mesh rotation={[0, 0, Math.PI / 2]} renderOrder={-1}>
        <cylinderGeometry args={[FINGER_RADIUS, FINGER_RADIUS, FINGER_LENGTH, 48]} />
        <meshBasicMaterial colorWrite={false} />
      </mesh>
      <primitive object={enhancedModel} />
    </group>
  )
}

interface RingRendererProps {
  className?: string
  handLandmarks?: Array<Array<{ x: number; y: number; z: number }>>
}

export function RingRenderer({ className, handLandmarks }: RingRendererProps) {
  const landmarks = handLandmarks?.[0]

  return (
    <div className={className}>
      <Canvas
        shadows
        orthographic
        camera={{
          position: [0, 0, 5],
          zoom: 200,
          near: 0.1,
          far: 1000,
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
        <pointLight position={[-2, -1, 2]} intensity={0.4} color="#ffd700" />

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
        {landmarks ? (
          <Suspense fallback={null}>
            <RingModel landmarks={landmarks} />
          </Suspense>
        ) : (
          /* Show centered ring when no hand detected */
          <mesh position={[0, 0, 0]} scale={0.15}>
            <torusGeometry args={[1, 0.3, 16, 32]} />
            <meshStandardMaterial color={0xffd700} metalness={0.95} roughness={0.15} />
          </mesh>
        )}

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
