import * as THREE from 'three'
import { locateOnFinger, type Finger, type RingPlacement } from './ringPlacement'

export interface Landmark {
  x: number
  y: number
  z: number
}

interface Stage {
  width: number
  height: number
}

// How thick each finger is compared to the middle one
const FINGER_THICKNESS: Record<Finger, number> = {
  thumb: 1.15,
  index: 1,
  middle: 1,
  ring: 0.95,
  pinky: 0.8,
}

// Fingers get thinner towards the tip
const PHALANX_THICKNESS = [1, 0.92, 0.84]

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

  const { from, to, along, phalanx } = locateOnFinger(placement)
  const lowerJoint = toStage(landmarks[from])
  const upperJoint = toStage(landmarks[to])
  const indexMcp = toStage(landmarks[5])
  const ringMcp = toStage(landmarks[13])

  return {
    // Depth is relative to the wrist; it decides which ring is in front when fingers overlap
    position: lowerJoint.clone().lerp(upperJoint, along),
    direction: upperJoint.clone().sub(lowerJoint).normalize(),
    // Index and ring finger knuckles are two finger widths apart
    fingerWidth:
      (indexMcp.distanceTo(ringMcp) / 2) *
      FINGER_THICKNESS[placement.finger] *
      PHALANX_THICKNESS[phalanx],
  }
}
