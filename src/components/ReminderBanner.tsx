import React from 'react';
import { ArrowRight, BellRing, Clock, X } from 'lucide-react';
import type { ReminderRule, ReminderTargetView } from '../types/cronica';

interface ReminderBannerProps {
  rule: ReminderRule | null;
  body: string;
  onAction: (target: ReminderTargetView) => void;
  onSnooze: () => void;
  onDismiss: () => void;
}

export const ReminderBanner: React.FC<ReminderBannerProps> = ({
  rule,
  body,
  onAction,
  onSnooze,
  onDismiss,
}) => {
  if (!rule) return null;

  return (
    <div className="pointer-events-none fixed inset-x-3 top-14 z-50 flex justify-center sm:top-4">
      <div className="animate-ios-pop ios-tab-pill pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-[24px] p-3.5 text-[#1C1C1E] dark:text-white">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FF9500] text-white shadow-xs">
          <BellRing className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#8E8E93]">
              <span>CRONICA</span>
              {rule.time !== '00:00' && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-black/[0.06] px-2 py-0.5 text-[10px] font-semibold tabular-nums dark:bg-white/10">
                  <Clock className="h-2.5 w-2.5" /> {rule.time}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-full p-1 text-[#8E8E93] hover:bg-black/[0.06] dark:hover:bg-white/10"
              aria-label="Închide reminder"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-0.5 text-sm font-bold">{rule.title}</div>
          <p className="mt-0.5 text-xs leading-snug text-[#6E6E73] dark:text-[#98989D]">{body}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onAction(rule.targetView)}
              className="inline-flex items-center gap-1 rounded-full bg-[#007AFF] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#0066D6]"
            >
              Deschide <ArrowRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={onSnooze}
              className="rounded-full bg-black/[0.06] px-3 py-1.5 text-xs font-semibold text-[#3A3A3C] hover:bg-black/10 dark:bg-white/10 dark:text-[#D1D1D6]"
            >
              Amână 30m
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
