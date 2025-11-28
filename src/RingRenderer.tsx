import { Canvas, useLoader } from '@react-three/fiber'
import { useRef, useEffect } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

interface RingModelProps {
  position: [number, number, number]
  rotation: [number, number, number]
  scale: number
  isTracking: boolean
}

function RingModel({ position, rotation, scale, isTracking }: RingModelProps) {
  const meshRef = useRef<THREE.Group>(null)
  const gltf = useLoader(GLTFLoader, '/src/assets/untitled_4.glb')

  useEffect(() => {
    if (meshRef.current) {
      meshRef.current.position.set(position[0], position[1], position[2])
      meshRef.current.rotation.set(rotation[0], rotation[1], rotation[2])
      meshRef.current.scale.set(scale, scale, scale)
    }
  }, [position, rotation, scale])

  return (
    <group ref={meshRef}>
      <primitive object={gltf.scene.clone()} />
    </group>
  )
}

interface RingRendererProps {
  className?: string
  handLandmarks?: Array<Array<{ x: number; y: number; z: number }>>
  videoWidth: number
  videoHeight: number
}

export function RingRenderer({ className, handLandmarks, videoWidth, videoHeight }: RingRendererProps) {
  const hasHand = handLandmarks && handLandmarks.length > 0

  // Calculate ring position, rotation, and scale based on hand landmarks
  const getRingTransform = (): {
    position: [number, number, number]
    rotation: [number, number, number]
    scale: number
  } => {
    if (!hasHand || !videoWidth || !videoHeight) {
      return {
        position: [0, 0, 0],
        rotation: [Math.PI / 2, 0, 0],
        scale: 0.15,
      }
    }

    const landmarks = handLandmarks[0]

    // Middle finger landmarks: 9 (base), 10 (middle), 11 (top), 12 (tip)
    const fingerBase = landmarks[9]  // MCP joint (where ring sits)
    const fingerMid = landmarks[10]   // PIP joint

    // Convert normalized coordinates to pixel coordinates
    const baseX = fingerBase.x * videoWidth
    const baseY = fingerBase.y * videoHeight
    const midX = fingerMid.x * videoWidth
    const midY = fingerMid.y * videoHeight

    // Calculate finger width (approximate ring size) using index and ring finger bases
    const indexBase = landmarks[5]   // Index finger base
    const ringFingerBase = landmarks[13]  // Ring finger base
    const fingerWidth = Math.abs(indexBase.x - ringFingerBase.x) * videoWidth

    // Convert pixel coordinates to normalized device coordinates (-1 to 1)
    // Adjusting for canvas coordinate system
    const x = (baseX / videoWidth) * 2 - 1
    const y = -((baseY / videoHeight) * 2 - 1)
    const z = -fingerBase.z * 2

    // Calculate rotation based on finger direction
    const dx = midX - baseX
    const dy = midY - baseY
    const angleZ = Math.atan2(dy, dx)

    // Scale based on finger width and distance from camera
    const baseScale = 0.15
    const depthScale = 1 - fingerBase.z * 0.5  // Closer = larger
    const widthScale = fingerWidth / 100  // Normalize to reasonable size
    const finalScale = baseScale * depthScale * widthScale

    return {
      position: [x, y, z],
      rotation: [Math.PI / 2, 0, angleZ],  // Rotate to match finger orientation
      scale: finalScale,
    }
  }

  const { position, rotation, scale } = getRingTransform()

  return (
    <div className={className}>
      <Canvas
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
        }}
        dpr={[1, 2]}
      >
        <ambientLight intensity={1.2} />
        <directionalLight position={[5, 5, 5]} intensity={0.8} />
        <directionalLight position={[-5, -5, -5]} intensity={0.3} />
        <RingModel
          position={position}
          rotation={rotation}
          scale={scale}
          isTracking={hasHand}
        />
      </Canvas>
    </div>
  )
}
