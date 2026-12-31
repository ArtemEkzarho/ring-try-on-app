import { useEffect, useState } from 'react'
import { takePhoto, type PhotoOptions } from './takePhoto'

export interface Photo {
  file: File
  url: string
}

// Long enough to read a short message
const FAILURE_SHOWN_MS = 5000

/** The photo that is looked at right now, and whether the last try has just failed. */
export function usePhoto() {
  const [photo, setPhoto] = useState<Photo | null>(null)
  const [hasFailed, setHasFailed] = useState(false)

  useEffect(() => {
    if (!hasFailed) return
    const timer = setTimeout(() => setHasFailed(false), FAILURE_SHOWN_MS)
    return () => clearTimeout(timer)
  }, [hasFailed])

  const take = async (options: PhotoOptions) => {
    setHasFailed(false)
    try {
      const file = await takePhoto(options)
      setPhoto({ file, url: URL.createObjectURL(file) })
    } catch (err) {
      console.error('Photo error:', err)
      setHasFailed(true)
    }
  }

  const close = () => {
    if (photo) URL.revokeObjectURL(photo.url)
    setPhoto(null)
  }

  return { photo, hasFailed, take, close }
}
