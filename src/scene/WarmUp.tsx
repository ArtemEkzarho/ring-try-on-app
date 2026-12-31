import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { createMetalModel } from './metal'
import { MODELS } from './models'

// Enough frames for the environment and shadows to have been used at least once
const WARM_UP_FRAMES = 3

interface WarmUpProps {
  /** In the order of MODELS */
  scenes: THREE.Object3D[]
  onDone: () => void
}

/**
 * Draws unnoticeably small pieces for a few frames. The first draw compiles the shaders and
 * briefly blocks the page, so it has to happen before the jewelry is reported as ready.
 */
export function WarmUp({ scenes, onDone }: WarmUpProps) {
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
