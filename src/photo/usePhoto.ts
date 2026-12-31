import { useState } from 'react'
import { takePhoto, type PhotoOptions } from './takePhoto'

export interface Photo {
  file: File
  url: string
}

/** The photo that is looked at right now. */
export function usePhoto() {
  const [photo, setPhoto] = useState<Photo | null>(null)

  const take = async (options: PhotoOptions) => {
    try {
      const file = await takePhoto(options)
      setPhoto({ file, url: URL.createObjectURL(file) })
    } catch (err) {
      console.error('Photo error:', err)
    }
  }

  const close = () => {
    if (photo) URL.revokeObjectURL(photo.url)
    setPhoto(null)
  }

  return { photo, take, close }
}
