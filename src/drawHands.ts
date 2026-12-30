import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

// Pairs of MediaPipe landmarks joined by a bone
const BONES = [
  ...[
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
  ],
  ...[
    [0, 5],
    [5, 6],
    [6, 7],
    [7, 8],
  ],
  ...[
    [5, 9],
    [9, 10],
    [10, 11],
    [11, 12],
  ],
  ...[
    [9, 13],
    [13, 14],
    [14, 15],
    [15, 16],
  ],
  ...[
    [13, 17],
    [0, 17],
    [17, 18],
    [18, 19],
    [19, 20],
  ],
]

/** Draws the detected bones and joints over the video. */
export function drawHands(canvas: HTMLCanvasElement, hands: NormalizedLandmark[][]) {
  const context = canvas.getContext('2d')
  if (!context) return

  const { width, height } = canvas
  context.clearRect(0, 0, width, height)
  context.strokeStyle = '#00FF00'
  context.fillStyle = '#FF0000'
  context.lineWidth = 2

  for (const landmarks of hands) {
    context.beginPath()
    for (const [from, to] of BONES) {
      context.moveTo(landmarks[from].x * width, landmarks[from].y * height)
      context.lineTo(landmarks[to].x * width, landmarks[to].y * height)
    }
    context.stroke()

    for (const { x, y } of landmarks) {
      context.beginPath()
      context.arc(x * width, y * height, 4, 0, 2 * Math.PI)
      context.fill()
    }
  }
}
