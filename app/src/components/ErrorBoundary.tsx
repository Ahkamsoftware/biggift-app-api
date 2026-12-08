import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** When this value changes (e.g. the route), a shown error is cleared. */
  resetKey?: string;
}

interface State {
  error: Error | null;
  errorId: string;
}

const RELOAD_FLAG = 'biggift-chunk-reload';

/** A lazy page chunk that no longer exists, usually after a new deploy. */
function isChunkLoadError(error: Error) {
  return /Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i
    .test(error?.message || '');
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, errorId: '' };

  static getDerivedStateFromError(error: Error): State {
    return { error, errorId: Math.random().toString(36).slice(2, 11) };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (isChunkLoadError(error)) {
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
    if (!this.state.error) return this.props.children;

    const chunk = isChunkLoadError(this.state.error);
    return (
      <div role="alert" className="min-h-[60vh] flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-6 text-center">
          <div className="w-16 h-16 bg-brand-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg aria-hidden="true" className="w-8 h-8 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {chunk ? 'A new version is available' : 'Something went wrong'}
          </h2>
          <p className="text-gray-600 mb-4">
            {chunk
              ? 'Please reload the page to continue.'
              : 'This page hit an unexpected error. Reloading usually fixes it.'}
          </p>
          {!chunk && (
            <p className="text-sm text-gray-500 mb-6">
              Error reference: <code className="bg-gray-100 px-2 py-1 rounded">{this.state.errorId}</code>
            </p>
          )}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full bg-brand-600 text-white px-4 py-2 rounded hover:bg-brand-700 transition-colors font-medium"
            >
              Reload page
            </button>
            <a
              href="/"
              className="block w-full bg-gray-200 text-gray-800 px-4 py-2 rounded hover:bg-gray-300 transition-colors"
            >
              Go to home page
            </a>
          </div>
          {!chunk && (
            <p className="text-xs text-gray-500 mt-4">
              If it keeps happening, contact support and quote the reference above.
            </p>
          )}
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
