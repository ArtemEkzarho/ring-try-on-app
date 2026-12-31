import { Environment, Lightformer } from '@react-three/drei'

/** The same studio everywhere. The light of the room changes the metal and the exposure instead. */
export function StudioLights() {
  return (
    <>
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
    </>
  )
}
