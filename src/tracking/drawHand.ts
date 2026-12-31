import {
  FINGER_JOINTS,
  INDEX_KNUCKLE,
  MIDDLE_KNUCKLE,
  PINKY_KNUCKLE,
  RING_KNUCKLE,
  WRIST,
  type Landmark,
} from './hand'

const { thumb, ...fingers } = FINGER_JOINTS

// Joints connected one after another
const LINES = [
  [WRIST, INDEX_KNUCKLE, MIDDLE_KNUCKLE, RING_KNUCKLE, PINKY_KNUCKLE, WRIST],
  // The thumb has one more joint inside the palm
  [WRIST, 1, ...thumb],
  ...Object.values(fingers),
]

/** Draws the detected joints and the lines between them over the video. */
export function drawHand(canvas: HTMLCanvasElement, landmarks: Landmark[] | null) {
  const context = canvas.getContext('2d')
  if (!context) return

  const { width, height } = canvas
  context.clearRect(0, 0, width, height)
  context.strokeStyle = '#00FF00'
  context.fillStyle = '#FF0000'
  context.lineWidth = 2

  if (!landmarks) return

  context.beginPath()
  for (const joints of LINES) {
    const [start, ...rest] = joints.map((joint) => landmarks[joint])
    context.moveTo(start.x * width, start.y * height)
    for (const { x, y } of rest) context.lineTo(x * width, y * height)
  }
  context.stroke()

  for (const { x, y } of landmarks) {
    context.beginPath()
    context.arc(x * width, y * height, 4, 0, 2 * Math.PI)
    context.fill()
  }
}
