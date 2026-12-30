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

// How far along the MCP -> PIP bone a ring sits (0 = knuckle, 1 = middle joint)
const RING_POSITION_ON_BONE = 0.4

/**
 * Where the ring goes for a detected hand (MediaPipe landmarks, middle finger).
 *
 * Landmarks are normalized to the video frame with y pointing down; the result is in
 * stage units with the origin in the centre and y pointing up. The stage must have the
 * same aspect ratio as the video.
 */
export function getRingTransform(landmarks: Landmark[], stage: Stage) {
  // MediaPipe z uses roughly the same scale as x and gets smaller towards the camera
  const toStage = ({ x, y, z }: Landmark) =>
    new THREE.Vector3((x - 0.5) * stage.width, (0.5 - y) * stage.height, -z * stage.width)

  const mcp = toStage(landmarks[9])
  const pip = toStage(landmarks[10])
  const indexMcp = toStage(landmarks[5])
  const ringMcp = toStage(landmarks[13])

  const position = mcp.clone().lerp(pip, RING_POSITION_ON_BONE)
  // The camera is orthographic, so depth would only risk clipping the ring
  position.z = 0

  return {
    position,
    direction: pip.clone().sub(mcp).normalize(),
    // Index and ring finger knuckles are two finger widths apart
    fingerWidth: indexMcp.distanceTo(ringMcp) / 2,
  }
}
