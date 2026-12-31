import * as THREE from 'three'
import { locateOnFinger, type Placement } from '../jewelry/placement'
import {
  INDEX_KNUCKLE,
  MIDDLE_KNUCKLE,
  PINKY_KNUCKLE,
  RING_KNUCKLE,
  WRIST,
  type Finger,
  type Hand,
} from '../tracking/hand'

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

// Compared to the distance between the index and pinky knuckles
const WRIST_WIDTH = 0.95

// How far behind the wrist a bracelet can sit, in wrist widths. The hand bends at the wrist, so
// the whole width of the bracelet stays clear of it.
const FOREARM_RANGE = { start: 0.4, end: 1.5 }

/** Turns a model (hole along X, front along Z) onto a finger or the arm. */
function getRotation(direction: THREE.Vector3, outward: THREE.Vector3, isFlipped: boolean) {
  const axis = direction.clone().multiplyScalar(isFlipped ? -1 : 1)
  const front = outward.clone().projectOnPlane(direction).normalize()
  const side = new THREE.Vector3().crossVectors(front, axis)
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(axis, side, front)
  )
}

/**
 * Where a ring or a bracelet goes for a detected hand (MediaPipe landmarks).
 *
 * Landmarks are normalized to the video frame with y pointing down; the result is in
 * stage units with the origin in the centre and y pointing up. The stage must have the
 * same aspect ratio as the video.
 */
export function getJewelryTransform(
  { landmarks, isLeft }: Hand,
  stage: Stage,
  { spot, position, isFlipped }: Pick<Placement, 'spot' | 'position' | 'isFlipped'>
) {
  // MediaPipe z uses roughly the same scale as x and gets smaller towards the camera
  const toStage = (index: number) => {
    const { x, y, z } = landmarks[index]
    return new THREE.Vector3((x - 0.5) * stage.width, (0.5 - y) * stage.height, -z * stage.width)
  }

  const wrist = toStage(WRIST)
  const indexKnuckle = toStage(INDEX_KNUCKLE)
  const middleKnuckle = toStage(MIDDLE_KNUCKLE)
  const pinkyKnuckle = toStage(PINKY_KNUCKLE)
  const alongHand = middleKnuckle.clone().sub(wrist).normalize()
  const acrossKnuckles = pinkyKnuckle.clone().sub(indexKnuckle)

  if (spot === 'wrist') {
    const holeWidth = acrossKnuckles.length() * WRIST_WIDTH
    const { start, end } = FOREARM_RANGE
    // Only the hand is detected, so the arm is assumed to continue in line with it
    const distance = holeWidth * (start + position * (end - start))

    // The front of a bracelet is on the back of the hand and its gap on the palm side. The same
    // knuckles are mirrored on the other hand.
    const backOfHand = new THREE.Vector3().crossVectors(acrossKnuckles, alongHand)
    if (isLeft) backOfHand.negate()

    return {
      position: wrist.clone().addScaledVector(alongHand, -distance),
      direction: alongHand,
      rotation: getRotation(alongHand, backOfHand, isFlipped),
      holeWidth,
    }
  }

  const { from, to, along, phalanx } = locateOnFinger(spot, position)
  const lowerJoint = toStage(from)
  const upperJoint = toStage(to)
  const direction = upperJoint.clone().sub(lowerJoint).normalize()

  // Turns the ring together with the hand. The thumb points along the row of knuckles, so it
  // needs the direction of the palm instead of its own.
  const outward = new THREE.Vector3().crossVectors(
    acrossKnuckles,
    spot === 'thumb' ? alongHand : direction
  )

  return {
    // Depth is relative to the wrist; it decides which ring is in front when fingers overlap
    position: lowerJoint.clone().lerp(upperJoint, along),
    direction,
    rotation: getRotation(direction, outward, isFlipped),
    // Index and ring finger knuckles are two finger widths apart
    holeWidth:
      (indexKnuckle.distanceTo(toStage(RING_KNUCKLE)) / 2) *
      FINGER_THICKNESS[spot] *
      PHALANX_THICKNESS[phalanx],
  }
}
