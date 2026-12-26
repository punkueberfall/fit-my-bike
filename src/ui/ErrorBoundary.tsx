import { Component, type ErrorInfo, type ReactNode } from 'react'
import type { Lang } from './i18n.ts'

interface Props {
  lang: Lang
  onReset: () => void
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Fit My Bike UI error:', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    const de = this.props.lang === 'de'
    return (
      <section className="refer" role="alert">
        <h2>{de ? 'Etwas ist schiefgelaufen' : 'Something went wrong'}</h2>
        <p>
          {de
            ? 'Diese Ansicht konnte nicht geladen werden (z. B. nach einem Verbindungsabbruch oder Update).'
            : 'This view could not be loaded (for example after a connection drop or app update).'}
        </p>
        <div className="next">
          <button className="primary" onClick={() => location.reload()}>
            {de ? 'Seite neu laden' : 'Reload page'}
          </button>
          <button onClick={() => { this.props.onReset(); this.setState({ hasError: false }) }}>
            {de ? 'Eingaben zurücksetzen' : 'Reset entries'}
          </button>
        </div>
      </section>
    )
  }
}
