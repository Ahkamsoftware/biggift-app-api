
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { escapeHtml } from '@/utils/sanitize';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorId: string;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorId: '' };
  }

  static getDerivedStateFromError(_: Error): State {
    // Generate a safe error ID without exposing internal details
    const errorId = Math.random().toString(36).substr(2, 9);
    return { hasError: true, errorId };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error safely without exposing sensitive information
    if (process.env.NODE_ENV === 'development') {
      // Only log in development
      console.error('Error caught by boundary:', {
        message: error.message,
        stack: error.stack?.split('\n').slice(0, 5).join('\n'), // Limit stack trace
        errorId: this.state.errorId
      });
    } else {
      // In production, log minimal info
      console.error('Application error occurred:', this.state.errorId);
    }
  }

  private handleRefresh = () => {
    // Clear any potentially corrupted local storage
    try {
      // Only clear our app's data, not all localStorage
      Object.keys(localStorage).forEach(key => {
        if (key.includes('cart-storage-key') || key.includes('corporate-gifts')) {
          localStorage.removeItem(key);
        }
      });
    } catch (e) {
      // If localStorage is not available, ignore
    }
    
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const safeErrorId = escapeHtml(this.state.errorId);
      
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-6 text-center">
            <div className="mb-4">
              <div className="w-16 h-16 bg-brand-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-brand-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Something went wrong
              </h2>
              <p className="text-gray-600 mb-4">
                We're sorry, but something unexpected happened. Our team has been notified and we're working to fix this issue.
              </p>
              <p className="text-sm text-gray-500 mb-6">
                Error Reference: <code className="bg-gray-100 px-2 py-1 rounded">{safeErrorId}</code>
              </p>
            </div>
            
            <div className="space-y-3">
              <button
                onClick={this.handleRefresh}
                className="w-full bg-brand-600 text-white px-4 py-2 rounded hover:bg-brand-700 transition-colors font-medium"
              >
                Refresh Application
              </button>
              
              <button
                onClick={() => window.history.back()}
                className="w-full bg-gray-200 text-gray-800 px-4 py-2 rounded hover:bg-gray-300 transition-colors"
              >
                Go Back
              </button>
            </div>
            
            <p className="text-xs text-gray-500 mt-4">
              If this problem persists, please contact our support team with the error reference above.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
