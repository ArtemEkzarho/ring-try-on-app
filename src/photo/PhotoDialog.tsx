import { useEffect, useRef, useState } from 'react'
import { useTexts } from '../i18n/texts'
import { Icon } from '../ui/Icon'

export interface Photo {
  file: File
  url: string
}

/** Some apps accept only the photo, others also the link that opens the same look. */
const getShareData = (file: File, title: string): ShareData | null => {
  const withLink = { files: [file], title, url: window.location.href }
  const options = [withLink, { files: [file] }]
  return options.find((data) => navigator.canShare?.(data)) ?? null
}

interface PhotoDialogProps {
  photo: Photo
  onClose: () => void
}

export function PhotoDialog({ photo: { file, url }, onClose }: PhotoDialogProps) {
  const texts = useTexts()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [linkStatus, setLinkStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const shareData = getShareData(file, texts.title)
  const linkMessage = { idle: '', copied: texts.linkCopied, failed: texts.copyFailed }[linkStatus]

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const share = async (data: ShareData) => {
    try {
      await navigator.share(data)
    } catch (err) {
      // Closing the share menu is reported as an error too
      if ((err as Error).name !== 'AbortError') console.error('Sharing error:', err)
    }
  }

  const copyLink = () =>
    navigator.clipboard.writeText(window.location.href).then(
      () => setLinkStatus('copied'),
      () => setLinkStatus('failed')
    )

  return (
    <dialog
      ref={dialogRef}
      className="photo-dialog"
      aria-label={texts.photo}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      // Only the area around the content belongs to the dialog itself
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="photo-content">
        <img className="photo" src={url} alt={texts.photo} />
        <div className="photo-actions">
          {shareData && (
            <button className="primary-btn" onClick={() => share(shareData)}>
              {texts.share}
            </button>
          )}
          <a
            className={shareData ? 'secondary-btn' : 'primary-btn'}
            href={url}
            download={file.name}
          >
            {texts.save}
          </a>
          <button className="text-btn" onClick={copyLink}>
            {linkMessage || texts.copyLink}
          </button>
          <span className="visually-hidden" role="status">
            {linkMessage}
          </span>
        </div>
        <button className="close-btn" onClick={onClose} aria-label={texts.closePhoto}>
          <Icon name="close" />
        </button>
      </div>
    </dialog>
  )
}
