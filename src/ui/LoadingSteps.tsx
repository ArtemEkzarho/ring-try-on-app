import { useTexts } from '../i18n/texts'

interface LoadingStepsProps {
  steps: Array<{ label: string; isDone: boolean }>
}

export function LoadingSteps({ steps }: LoadingStepsProps) {
  const texts = useTexts()

  return (
    <div className="stage-message" role="status">
      <span className="ring-spinner" aria-hidden="true" />
      <ul className="loading-steps">
        {steps.map(({ label, isDone }) => (
          <li key={label} className={isDone ? 'loading-step is-done' : 'loading-step'}>
            {label}
            <span className="visually-hidden"> {isDone ? texts.stepDone : texts.stepLoading}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
