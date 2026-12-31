import * as THREE from 'three'
import type { Spot } from '../jewelry/placement'
import braceletModelUrl from './models/bracelet.glb?url'
import ringModelUrl from './models/ring.glb?url'

export interface Model {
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

export const MODELS = [RING, BRACELET]

export const getModel = (spot: Spot) => (spot === 'wrist' ? BRACELET : RING)
