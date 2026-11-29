import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let parsedMessage = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        parsedMessage = parsed.error;
      }
    } catch {}
    return {
      hasError: true,
      errorMessage: parsedMessage,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-6 max-w-2xl rounded-xl bg-[#93000a]/30 border border-[#ffb4ab]/40 p-5 text-[#ffdad6]">
          <h2 className="font-display text-lg font-bold">
            {this.props.fallbackTitle || 'Something went wrong'}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed opacity-90">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
            className="mt-4 rounded-lg bg-[#ffb4ab] px-4 py-2 text-xs font-bold text-[#690005] hover:opacity-90"
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
