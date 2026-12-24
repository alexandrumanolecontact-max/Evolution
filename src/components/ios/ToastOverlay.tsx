import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import type { FloatingToast } from '../../context/CronicaContext';

interface ToastOverlayProps {
  toasts: FloatingToast[];
}

export const ToastOverlay: React.FC<ToastOverlayProps> = ({ toasts }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex flex-col items-center gap-2 px-4 sm:top-5">
      {toasts.slice(-3).map((t) => {
        const isUpgrade = t.tone === 'upgrade';
        return (
          <div
            key={t.id}
            role="status"
            className={`animate-ios-pop relative inline-flex max-w-full items-center gap-2.5 overflow-hidden rounded-full border px-4 py-2 text-xs font-semibold shadow-[0_14px_34px_-6px_rgba(0,0,0,0.32)] backdrop-blur-2xl ${
              isUpgrade
                ? 'border-[#52BFA0]/45 bg-gradient-to-r from-[#17352D]/95 via-[#1D4036]/95 to-[#1A333D]/95 text-white'
                : 'border-white/15 bg-[#192420]/92 text-[#F4F2EB]'
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                isUpgrade
                  ? 'bg-gradient-to-br from-[#61CF93] to-[#5CC3E3] text-[#11231D]'
                  : 'bg-[#38A169] text-white'
              }`}
            >
              {isUpgrade ? (
                <Sparkles className="h-3 w-3" />
              ) : (
                <Check className="h-3 w-3 stroke-[3]" />
              )}
            </span>
            <span className="truncate">{t.label}</span>
          </div>
        );
      })}
    </div>
  );
};
