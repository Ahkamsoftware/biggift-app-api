import { Component, type ErrorInfo, type ReactNode } from 'react';
import { BiggyState } from '@/components/errors/BiggyState';
import { isChunkLoadError } from '@/lib/errors';

interface Props {
  children: ReactNode;
  /** When this value changes (e.g. the route), a shown error is cleared. */
  resetKey?: string;
  /** Show a small notice in place of one section instead of a whole screen. */
  compact?: boolean;
}

interface State {
  error: Error | null;
  errorId: string;
}

const RELOAD_FLAG = 'biggift-chunk-reload';

class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, errorId: '' };

  static getDerivedStateFromError(error: Error): State {
    return { error, errorId: `web-${Math.random().toString(36).slice(2, 10)}` };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isChunkLoadError(error) && navigator.onLine) {
      // Reload once to pick up the new build; don't loop if it keeps failing.
      try {
        const last = Number(sessionStorage.getItem(RELOAD_FLAG) || 0);
        if (Date.now() - last > 30000) {
          sessionStorage.setItem(RELOAD_FLAG, String(Date.now()));
          window.location.reload();
          return;
        }
      } catch {
        /* storage blocked: fall through to the error screen */
      }
    }
    if (import.meta.env.DEV) {
      console.error('Error caught by boundary:', error, info.componentStack);
    } else {
      console.error('Application error', this.state.errorId, error?.message);
    }
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) {
      this.setState({ error: null, errorId: '' });
    }
  }

  render() {
    const { error, errorId } = this.state;
    if (!error) return this.props.children;

    const kind = !navigator.onLine ? 'offline' : isChunkLoadError(error) ? 'update' : 'crash';
    return (
      <BiggyState
        kind={kind}
        requestId={errorId}
        detail={error.message}
        compact={this.props.compact}
        onRetry={() => window.location.reload()}
      />
    );
  }
}

export default ErrorBoundary;
