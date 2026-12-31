interface ErrorMessageProps {
  text: string
  /** Name of the button that may help */
  action: string
  onAction: () => void
}

export function ErrorMessage({ text, action, onAction }: ErrorMessageProps) {
  return (
    <div className="stage-message" role="alert">
      <p>{text}</p>
      <button className="primary-btn" onClick={onAction}>
        {action}
      </button>
    </div>
  )
}
