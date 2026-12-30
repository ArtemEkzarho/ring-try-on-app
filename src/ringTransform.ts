import * as THREE from 'three'

export interface Landmark {
  x: number
  y: number
  z: number
}

interface Stage {
  width: number
  height: number
}

export type Finger = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky'

// MediaPipe landmarks of the bone that carries the ring, and how thick the finger is
// compared to the middle one
const FINGER_BONES: Record<Finger, { base: number; joint: number; thickness: number }> = {
  thumb: { base: 2, joint: 3, thickness: 1.15 },
  index: { base: 5, joint: 6, thickness: 1 },
  middle: { base: 9, joint: 10, thickness: 1 },
  ring: { base: 13, joint: 14, thickness: 0.95 },
  pinky: { base: 17, joint: 18, thickness: 0.8 },
}

export const DEFAULT_RING_POSITION = 0.4

export interface RingPlacement {
  finger: Finger
  /** How far along the finger bone the ring sits: 0 = knuckle, 1 = next joint */
  position: number
}

/**
 * Where the ring goes for a detected hand (MediaPipe landmarks).
 *
 * Landmarks are normalized to the video frame with y pointing down; the result is in
 * stage units with the origin in the centre and y pointing up. The stage must have the
 * same aspect ratio as the video.
 */
export function getRingTransform(landmarks: Landmark[], stage: Stage, placement: RingPlacement) {
  // MediaPipe z uses roughly the same scale as x and gets smaller towards the camera
  const toStage = ({ x, y, z }: Landmark) =>
    new THREE.Vector3((x - 0.5) * stage.width, (0.5 - y) * stage.height, -z * stage.width)

  const bone = FINGER_BONES[placement.finger]
  const base = toStage(landmarks[bone.base])
  const joint = toStage(landmarks[bone.joint])
  const indexMcp = toStage(landmarks[5])
  const ringMcp = toStage(landmarks[13])

  return {
    // Depth is relative to the wrist; it decides which ring is in front when fingers overlap
    position: base.clone().lerp(joint, placement.position),
    direction: joint.clone().sub(base).normalize(),
    // Index and ring finger knuckles are two finger widths apart
    fingerWidth: (indexMcp.distanceTo(ringMcp) / 2) * bone.thickness,
  }
}
