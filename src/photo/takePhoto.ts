type Box = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

const MAX_PHOTO_SIDE = 2048
const PHOTO_NAME = 'jewelry-try-on.jpg'
const JPEG_QUALITY = 0.92

/**
 * Finds the size of the photo and where the video goes on it.
 * view: what is seen on the screen, stage: the whole video, which may reach beyond it
 */
export function getPhotoLayout(view: Box, stage: Box, sharpestLayerWidth: number) {
  const scale = Math.min(
    sharpestLayerWidth / stage.width,
    MAX_PHOTO_SIDE / Math.max(view.width, view.height)
  )
  return {
    width: Math.round(view.width * scale),
    height: Math.round(view.height * scale),
    stage: {
      x: (stage.left - view.left) * scale,
      y: (stage.top - view.top) * scale,
      width: stage.width * scale,
      height: stage.height * scale,
    },
  }
}

// The 3D scene is drawn just before the next repaint, so by then it matches the video frame
const waitForRepaint = () =>
  new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))

export interface PhotoOptions {
  view: HTMLElement
  /** Canvases of the same shape, from the bottom to the top */
  layers: HTMLCanvasElement[]
  isMirrored: boolean
}

/** Takes a photo of what is on the screen, without the buttons. */
export async function takePhoto({ view, layers, isMirrored }: PhotoOptions): Promise<File> {
  await waitForRepaint()

  const { width, height, stage } = getPhotoLayout(
    view.getBoundingClientRect(),
    layers[0].getBoundingClientRect(),
    Math.max(...layers.map((layer) => layer.width))
  )
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')
  if (!context) throw new Error('No canvas to draw the photo on')
  context.imageSmoothingQuality = 'high'
  if (isMirrored) {
    context.translate(width, 0)
    context.scale(-1, 1)
  }
  for (const layer of layers) {
    context.drawImage(layer, stage.x, stage.y, stage.width, stage.height)
  }

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
  )
  if (!blob) throw new Error('The photo could not be saved')
  return new File([blob], PHOTO_NAME, { type: blob.type })
}
