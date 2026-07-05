import { Component, type ErrorInfo, type ReactNode } from 'react';
import { error as logError } from '../lib/logger';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Catches render errors so a crash shows a recoverable screen, not a blank page. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    logError('app', 'render error', error, info.componentStack);
  }

  private reset = () => this.setState({ error: null });

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="crash">
        <h2>Something went wrong</h2>
        <pre className="crash__msg">{error.message}</pre>
        <div className="crash__actions">
          <button className="btn btn--primary" onClick={this.reset}>
            Try again
          </button>
          <button className="btn" onClick={() => globalThis.location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }
}
