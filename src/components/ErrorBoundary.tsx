import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  compact?: boolean;
  silentFallback?: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.silentFallback !== undefined) {
      return this.props.silentFallback;
    }

    if (this.props.compact) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-amber-500/35 bg-[#081226]/90 p-6 text-center">
          <AlertTriangle className="h-6 w-6 text-amber-300" />
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-white">
              {this.props.fallbackTitle || 'Section temporarily unavailable'}
            </h3>
            <p className="text-xs text-slate-300 max-w-md">
              {this.props.fallbackMessage || 'Something went wrong while displaying this section.'}
            </p>
          </div>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-950/50 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/60 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry Section
          </button>
        </div>
      );
    }

    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-16 bg-[#030712]">
        <div className="w-full max-w-lg rounded-2xl border border-cyan-500/30 bg-[#071126] p-8 text-center shadow-2xl space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/10 text-amber-300">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-white">
              {this.props.fallbackTitle || 'Unable to load this view'}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {this.props.fallbackMessage ||
                'A temporary display issue interrupted this workspace. You can retry or reload the page safely.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-950/60 px-4 py-2.5 text-sm font-semibold text-cyan-100 hover:bg-cyan-900/60 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="twr-btn-gradient inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Reload Page
            </button>
            <a
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-medium text-slate-200 hover:text-white"
            >
              <Home className="h-4 w-4" />
              Home
            </a>
          </div>
        </div>
      </div>
    );
  }
}
