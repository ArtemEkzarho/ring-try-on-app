import { MIDDLE_KNUCKLE, WRIST, type Landmark } from './hand'

/** The light in the room, as the camera shows it */
export interface Light {
  /** How bright well-lit things look: 0 = black, 1 = white, linear */
  brightness: number
  /** Red, green and blue compared to white light: [1.1, 1, 0.8] is warm */
  tint: [number, number, number]
}

// Well-lit white clothes or walls in an ordinary room
export const NEUTRAL_LIGHT: Light = { brightness: 0.55, tint: [1, 1, 1] }

interface Picture {
  /** RGBA */
  data: Uint8ClampedArray
  width: number
  height: number
}

// Bright things show how much light there is, dark ones may just be dark. The very brightest
// may be lamps and windows.
const BRIGHTNESS_PERCENTILE = 0.85

// The color of things and of light can't be fully told apart, so only a part of it is believed
const TINT_STRENGTH = 0.6
const TINT_RANGE = { min: 0.7, max: 1.3 }
// Average weight of the pixels around the hand at which the measured tint is trusted fully
const FULL_CONFIDENCE = 0.02
// Channels this bright are cut off, which hides the tint
const OVEREXPOSED = 250
// Landmarks lie inside the hand, its outline is a bit further out
const HAND_MARGIN = 0.05
// How far the bare arm may be seen, compared to the palm
const ARM_LENGTH = 2

const LINEAR = Float32Array.from({ length: 256 }, (_, value) => (value / 255) ** 2.2)

const getLuminance = (red: number, green: number, blue: number) =>
  0.2126 * red + 0.7152 * green + 0.0722 * blue

const clamp = (value: number, { min, max }: { min: number; max: number }) =>
  Math.min(Math.max(value, min), max)

const isInHandOrArm = (landmarks: Landmark[] | null) => {
  if (!landmarks) return () => false
  const [wrist, middleKnuckle] = [landmarks[WRIST], landmarks[MIDDLE_KNUCKLE]]
  const elbow = {
    x: wrist.x + (wrist.x - middleKnuckle.x) * ARM_LENGTH,
    y: wrist.y + (wrist.y - middleKnuckle.y) * ARM_LENGTH,
  }
  const xs = [...landmarks, elbow].map(({ x }) => x)
  const ys = [...landmarks, elbow].map(({ y }) => y)
  const [left, right] = [Math.min(...xs) - HAND_MARGIN, Math.max(...xs) + HAND_MARGIN]
  const [top, bottom] = [Math.min(...ys) - HAND_MARGIN, Math.max(...ys) + HAND_MARGIN]
  return (x: number, y: number) => x > left && x < right && y > top && y < bottom
}

/** Estimates the light from a video frame. A tiny copy of the frame is enough. */
export function measureLight(
  { data, width, height }: Picture,
  landmarks: Landmark[] | null
): Light {
  // Skin looks like something grey in warm light, so the hand says nothing about it
  const isSkin = isInHandOrArm(landmarks)
  const pixelCount = width * height
  const luminances = new Float32Array(pixelCount)
  const sum = [0, 0, 0]
  let totalWeight = 0
  let judgedCount = 0

  for (let i = 0; i < pixelCount; i++) {
    const [r, g, b] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
    const [red, green, blue] = [LINEAR[r], LINEAR[g], LINEAR[b]]
    const luminance = getLuminance(red, green, blue)
    luminances[i] = luminance

    if (isSkin((i % width) / width, Math.floor(i / width) / height)) continue
    judgedCount++
    const strongest = Math.max(red, green, blue)
    if (strongest === 0 || Math.max(r, g, b) >= OVEREXPOSED) continue

    // The closer to grey a thing looks, the more likely its tint comes from the light
    const saturation = 1 - Math.min(red, green, blue) / strongest
    const weight = luminance * (1 - saturation)
    sum[0] += (red / luminance) * weight
    sum[1] += (green / luminance) * weight
    sum[2] += (blue / luminance) * weight
    totalWeight += weight
  }

  luminances.sort()
  const brightness = luminances[Math.floor((pixelCount - 1) * BRIGHTNESS_PERCENTILE)]
  if (totalWeight === 0) return { brightness, tint: [1, 1, 1] }

  const confidence = Math.min(totalWeight / judgedCount / FULL_CONFIDENCE, 1)
  const getTint = (channel: number) =>
    clamp(1 + (sum[channel] / totalWeight - 1) * confidence * TINT_STRENGTH, TINT_RANGE)
  return { brightness, tint: [getTint(0), getTint(1), getTint(2)] }
}

/** Moves from one light to another; share: 0 = stay, 1 = arrive. */
export function mixLight(from: Light, to: Light, share: number): Light {
  const mix = (a: number, b: number) => a + (b - a) * share
  return {
    brightness: mix(from.brightness, to.brightness),
    tint: [
      mix(from.tint[0], to.tint[0]),
      mix(from.tint[1], to.tint[1]),
      mix(from.tint[2], to.tint[2]),
    ],
  }
}
