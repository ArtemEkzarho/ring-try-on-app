/** A joint of the hand as MediaPipe finds it, relative to the size of the video frame */
export interface Landmark {
  x: number
  y: number
  z: number
}

export interface Hand {
  /** 21 joints in the order of MediaPipe */
  landmarks: Landmark[]
  isLeft: boolean
}

// Numbers of the landmarks the app relies on
export const WRIST = 0
export const INDEX_KNUCKLE = 5
export const MIDDLE_KNUCKLE = 9
export const RING_KNUCKLE = 13
export const PINKY_KNUCKLE = 17

/**
 * Joints of each finger from the knuckle to the fingertip. The thumb has one phalanx less:
 * the bone below landmark 2 is inside the palm.
 */
export const FINGER_JOINTS = {
  thumb: [2, 3, 4],
  index: [INDEX_KNUCKLE, 6, 7, 8],
  middle: [MIDDLE_KNUCKLE, 10, 11, 12],
  ring: [RING_KNUCKLE, 14, 15, 16],
  pinky: [PINKY_KNUCKLE, 18, 19, 20],
}

export type Finger = keyof typeof FINGER_JOINTS
