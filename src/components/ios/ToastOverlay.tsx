import React from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import type { FloatingToast } from '../../context/CronicaContext';

interface ToastOverlayProps {
  toasts: FloatingToast[];
}

export const ToastOverlay: React.FC<ToastOverlayProps> = ({ toasts }) => {
  if (toasts.length === 0) return null;
  const latest = toasts[toasts.length - 1];

  return (
    <div className="pointer-events-none fixed inset-x-3 top-14 z-50 flex justify-center sm:top-4">
      <div
        key={latest.id}
        role="status"
        className="animate-ios-pop flex items-center gap-2 rounded-full border border-black/10 bg-[#1C1C1E]/92 px-4 py-2 text-xs font-semibold text-white shadow-[0_10px_30px_rgba(0,0,0,0.22)] backdrop-blur-xl dark:border-white/15 dark:bg-[#2C2C2E]/95"
      >
        {latest.tone === 'upgrade' ? (
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#FFD60A]" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#30D158]" />
        )}
        <span className="truncate">{latest.label}</span>
      </div>
    </div>
  );
};
