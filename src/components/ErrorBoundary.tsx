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
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF3B30]/12 text-[#FF3B30]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-lg font-bold text-[#1D1D1F] dark:text-white">
              A apărut o eroare temporară
            </h1>
            <p className="text-xs leading-relaxed text-[#6E6E73] dark:text-[#98989D]">
              Datele tale sunt 100% în siguranță în baza de date locală. Reîncarcă aplicația pentru a continua.
            </p>
          </div>
          {this.state.message && (
            <div className="rounded-xl bg-[#F2F2F7] p-2.5 text-left font-mono text-[10px] break-all text-[#D70015] dark:bg-[#2C2C2E] dark:text-[#FF6482]">
              {this.state.message}
            </div>
          )}
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#007AFF] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#0066D6]"
          >
            <RefreshCw className="h-4 w-4" /> Reîncarcă Cronica
          </button>
        </div>
      </div>
    );
  }
}
