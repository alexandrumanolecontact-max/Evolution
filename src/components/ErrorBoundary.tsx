import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Eroare neașteptată în interfață.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Cronica ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="ios-canvas flex min-h-screen w-full items-center justify-center p-5">
        <div className="ios-card w-full max-w-sm space-y-4 rounded-[28px] p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#C2524B]/12 text-[#C2524B]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-lg font-bold text-[#1E2623] dark:text-white">
              A apărut o eroare temporară
            </h1>
            <p className="text-xs leading-relaxed text-[#606B66] dark:text-[#9BA6A0]">
              Datele tale sunt 100% în siguranță în baza de date locală. Reîncarcă aplicația pentru a continua.
            </p>
          </div>
          {this.state.message && (
            <div className="rounded-xl bg-[#EFECE4] p-2.5 text-left font-mono text-[10px] break-all text-[#B84B44] dark:bg-[#242C28] dark:text-[#FF6482]">
              {this.state.message}
            </div>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#3B7A69] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#2E6455]"
          >
            <RefreshCw className="h-4 w-4" /> Reîncarcă Cronica
          </button>
        </div>
      </div>
    );
  }
}
