import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellRing,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Moon,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ReminderRule, ReminderSettings, ReminderTargetView } from '../types/cronica';
import { useCronica } from '../context/CronicaContext';
import {
  createDefaultReminderRules,
  dismissReminderToday,
  dispatchSystemNotification,
  downloadRemindersIcs,
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
  snoozeReminder,
  type ContinuityEvaluation,
  type NotificationPermState,
} from '../engine/reminderEngine';
import { playGentleChime } from '../lib/chime';

interface RemindersModalProps {
  open: boolean;
  onClose: () => void;
  settings: ReminderSettings;
  evaluation: ContinuityEvaluation;
  onUpdateSettings: (next: ReminderSettings) => void;
  onRefreshEvaluation: () => void;
  onNavigateTarget: (target: ReminderTargetView) => void;
  onTriggerTestBanner: (rule: ReminderRule) => void;
}

const WEEKDAY_BTNS = [
  { d: 1, label: 'L' },
  { d: 2, label: 'Ma' },
  { d: 3, label: 'Mi' },
  { d: 4, label: 'J' },
  { d: 5, label: 'V' },
  { d: 6, label: 'S' },
  { d: 7, label: 'D' },
];

const TARGET_LABELS: Record<ReminderTargetView, string> = {
  citadel: 'Azi',
  barracks: 'Sală',
  apothecary: 'Nutriție & Apă',
  library: 'Lectură',
  guild: 'Focus & Bani',
  clocktower: 'Somn',
  chronicle: 'Progres & Jurnal',
  stats: 'Statistici',
  taverna: 'Cultură',
};

function formatMinsUntil(mins: number): string {
  if (mins <= 0) return 'acum';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `peste ${m} min`;
  return m === 0 ? `peste ${h}h` : `peste ${h}h ${m}m`;
}

export const RemindersModal: React.FC<RemindersModalProps> = ({
  open,
  onClose,
  settings,
  evaluation,
  onUpdateSettings,
  onRefreshEvaluation,
  onNavigateTarget,
  onTriggerTestBanner,
}) => {
  const { todayISO } = useCronica();
  const [tab, setTab] = useState<'today' | 'rules' | 'phone'>('today');
  const [perm, setPerm] = useState<NotificationPermState>(() => getBrowserNotificationPermission());
  const [testNotice, setTestNotice] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newTime, setNewTime] = useState('15:00');
  const [newTarget, setNewTarget] = useState<ReminderTargetView>('citadel');
  const [newDays, setNewDays] = useState<number[]>([1, 2, 3, 4, 5, 6, 7]);

  const enabledCount = useMemo(
    () => settings.rules.filter((r) => r.enabled).length,
    [settings.rules]
  );

  if (!open) return null;

  const updateRule = (ruleId: string, patch: Partial<ReminderRule>) => {
    onUpdateSettings({
      ...settings,
      rules: settings.rules.map((r) => (r.id === ruleId ? { ...r, ...patch } : r)),
    });
  };

  const toggleRuleDay = (rule: ReminderRule, day: number) => {
    const has = rule.daysOfWeek.includes(day);
    const nextDays = has
      ? rule.daysOfWeek.length > 1
        ? rule.daysOfWeek.filter((d) => d !== day)
        : rule.daysOfWeek
      : [...rule.daysOfWeek, day].sort((a, b) => a - b);
    updateRule(rule.id, { daysOfWeek: nextDays });
  };

  const deleteRule = (ruleId: string) => {
    onUpdateSettings({
      ...settings,
      rules: settings.rules.filter((r) => r.id !== ruleId),
    });
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const rule: ReminderRule = {
      id: `rem-custom-${Date.now().toString(36)}`,
      title: newTitle.trim(),
      body: newBody.trim() || 'Reminder personalizat pentru rutina ta zilnică.',
      time: newTime || '15:00',
      daysOfWeek: newDays.length > 0 ? newDays : [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      smartSilence: false,
      autoSilenceKind: 'none',
      targetView: newTarget,
      isCustom: true,
    };
    onUpdateSettings({
      ...settings,
      rules: [...settings.rules, rule],
    });
    setNewTitle('');
    setNewBody('');
  };

  const handleRequestPerm = async () => {
    const res = await requestBrowserNotificationPermission();
    setPerm(res);
    if (res === 'granted') {
      onUpdateSettings({ ...settings, browserNotificationsEnabled: true });
      await dispatchSystemNotification({
        title: 'Cronica — Notificări activate',
        body: 'Vei primi remindere discrete care se opresc automat dacă ai bifat deja obiceiul.',
        tag: 'cronica-welcome',
        targetView: 'citadel',
      });
    }
  };

  const handleTestNotification = async () => {
    if (settings.soundEnabled) playGentleChime('step');
    const testRule: ReminderRule = {
      id: 'rem-test-preview',
      title: 'Test Notificare',
      body: 'Notificările zilnice funcționează. Apasă pentru a deschide ecranul Azi.',
      time: '00:00',
      daysOfWeek: [1, 2, 3, 4, 5, 6, 7],
      enabled: true,
      smartSilence: false,
      autoSilenceKind: 'none',
      targetView: 'citadel',
    };
    onTriggerTestBanner(testRule);
    const sentNative = await dispatchSystemNotification({
      title: 'Cronica — Test Notificare',
      body: testRule.body,
      tag: `cronica-test-${Date.now()}`,
      targetView: 'citadel',
    });
    setTestNotice(
      sentNative
        ? 'Notificare nativă + banner în aplicație trimise ✓'
        : 'Banner în aplicație testat ✓ (activează permisiunea browserului pentru notificări pe sistem)'
    );
    window.setTimeout(() => setTestNotice(null), 4000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ios-canvas flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-black/10 shadow-2xl sm:rounded-[28px] dark:border-white/15"
      >
        {/* Clean Native iOS Frosted Header */}
        <div className="ios-glass-bar shrink-0 border-b px-5 pb-3 pt-3">
          <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-black/15 sm:hidden dark:bg-white/20" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1D1D1F] dark:text-white">
                Notificări & Remindere
              </h2>
              <p className="text-xs text-[#86868B]">
                Se opresc automat când ai bifat deja activitatea
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] text-[#6E6E73] hover:bg-black/10 dark:bg-white/10 dark:text-[#D1D1D6]"
              aria-label="Închide reminderele"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Native iOS Segmented Control */}
          <div className="ios-segmented mt-3 grid grid-cols-3 gap-1 rounded-xl p-1">
            {(
              [
                {
                  id: 'today',
                  label: evaluation.dueItems.length > 0 ? `Azi (${evaluation.dueItems.length})` : 'Azi',
                },
                { id: 'rules', label: `Program (${enabledCount})` },
                { id: 'phone', label: 'Setări & .ics' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-[10px] py-1.5 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-white text-[#1D1D1F] shadow-2xs dark:bg-[#3A3A3C] dark:text-white'
                    : 'text-[#6E6E73] dark:text-[#98989D]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="ios-scroll safe-bottom flex-1 space-y-4 overflow-y-auto p-4">
          {/* TAB 1: TODAY'S TIMELINE */}
          {tab === 'today' && (
            <>
              {/* Calm Continuity Status Banner */}
              <div
                className={`rounded-2xl p-4 ${
                  evaluation.streakRiskLevel === 'safe'
                    ? 'bg-[#EBF5EE] text-[#1E7E34] dark:bg-[#30D158]/15 dark:text-[#30D158]'
                    : evaluation.streakRiskLevel === 'critical'
                      ? 'bg-[#FFECEF] text-[#D70015] dark:bg-[#FF453A]/15 dark:text-[#FF6482]'
                      : 'bg-[#FFF4E5] text-[#9A5300] dark:bg-[#FF9F0A]/15 dark:text-[#FFB340]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {evaluation.streakRiskLevel === 'safe' ? (
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold">
                      {evaluation.streakRiskLevel === 'safe' ? 'Zi validată ✓' : 'Protecție continuitate'}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed opacity-90">{evaluation.streakMessage}</p>
                    {evaluation.streakRiskLevel !== 'safe' && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigateTarget('citadel');
                        }}
                        className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-[#007AFF] px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        Deschide Azi <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {evaluation.inQuietHours && (
                <div className="ios-card flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs text-[#6E6E73] dark:text-[#98989D]">
                  <Moon className="h-4 w-4 text-[#5856D6]" />
                  Ore de liniște active ({settings.quietStart} – {settings.quietEnd}).
                </div>
              )}

              <div className="space-y-2.5">
                {evaluation.items.length === 0 ? (
                  <div className="ios-card rounded-2xl p-6 text-center text-xs text-[#86868B]">
                    Niciun reminder programat pentru azi. Activează-le din tab-ul <strong>Program</strong>.
                  </div>
                ) : (
                  evaluation.items.map((item) => {
                    const isDue = item.status === 'due';
                    const isDone = item.status === 'done';
                    const isSnoozed = item.status === 'snoozed';
                    return (
                      <div
                        key={item.rule.id}
                        className={`ios-card rounded-2xl p-3.5 transition ${
                          isDone
                            ? 'opacity-65'
                            : isDue
                              ? 'ring-1.5 ring-[#FF9500]/60'
                              : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-[#1D1D1F] tabular-nums dark:bg-white/10 dark:text-white">
                            <Clock className="h-3 w-3 opacity-70" /> {item.rule.time}
                          </span>
                          <span className="text-xs font-bold text-[#1D1D1F] dark:text-white">
                            {item.rule.title}
                          </span>
                          {isDone && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#34C759]/15 px-2 py-0.5 text-[10px] font-semibold text-[#248A3D] dark:text-[#30D158]">
                              <CheckCircle2 className="h-3 w-3" /> Bifat
                            </span>
                          )}
                          {isDue && (
                            <span className="rounded-full bg-[#FF9500] px-2 py-0.5 text-[10px] font-bold text-white">
                              Acum
                            </span>
                          )}
                          {item.status === 'upcoming' && (
                            <span className="text-[11px] text-[#86868B] tabular-nums">
                              {formatMinsUntil(item.minutesUntil)}
                            </span>
                          )}
                          {isSnoozed && (
                            <span className="rounded-full bg-[#5856D6]/15 px-2 py-0.5 text-[10px] font-semibold text-[#5856D6] dark:text-[#9E9CFF]">
                              Amânat
                            </span>
                          )}
                          {item.status === 'dismissed' && (
                            <span className="text-[10.5px] text-[#86868B]">Închis azi</span>
                          )}
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-[#6E6E73] dark:text-[#98989D]">
                          {item.dynamicBody}
                        </p>

                        {!isDone && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onNavigateTarget(item.rule.targetView);
                              }}
                              className="inline-flex items-center gap-1 rounded-full bg-[#007AFF] px-3 py-1.5 text-[11px] font-semibold text-white transition active:scale-95"
                            >
                              {TARGET_LABELS[item.rule.targetView]} <ArrowRight className="h-3 w-3" />
                            </button>
                            {isDue && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    snoozeReminder(item.rule.id, 30);
                                    onRefreshEvaluation();
                                  }}
                                  className="rounded-full bg-black/[0.05] px-3 py-1.5 text-[11px] font-medium text-[#3A3A3C] dark:bg-white/10 dark:text-[#D1D1D6]"
                                >
                                  Amână 30m
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    dismissReminderToday(item.rule.id, todayISO);
                                    onRefreshEvaluation();
                                  }}
                                  className="rounded-full px-2.5 py-1.5 text-[11px] font-medium text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white"
                                >
                                  Închide
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {/* TAB 2: EDITABLE SCHEDULE */}
          {tab === 'rules' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 px-1 text-xs text-[#86868B]">
                <span>Editează orele, zilele sau adaugă remindere noi.</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      rules: createDefaultReminderRules(),
                    })
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-1 text-[11px] font-semibold text-[#1D1D1F] dark:bg-white/10 dark:text-white"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>

              <div className="space-y-2.5">
                {settings.rules.map((rule) => (
                  <div
                    key={rule.id}
                    className={`ios-card space-y-2.5 rounded-2xl p-3.5 transition ${
                      rule.enabled ? '' : 'opacity-55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                          className="h-4 w-4 accent-[#007AFF]"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#1D1D1F] dark:text-white">
                            {rule.title}
                          </div>
                          <div className="text-[10.5px] text-[#86868B]">
                            Deschide: {TARGET_LABELS[rule.targetView]}
                          </div>
                        </div>
                      </label>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="time"
                          value={rule.time}
                          onChange={(e) => updateRule(rule.id, { time: e.target.value })}
                          className="rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-2.5 py-1 text-xs font-semibold text-[#1D1D1F] tabular-nums dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                        />
                        {rule.isCustom && (
                          <button
                            type="button"
                            onClick={() => deleteRule(rule.id)}
                            className="rounded-full p-1 text-[#86868B] hover:text-[#FF3B30]"
                            aria-label="Șterge reminder"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        {WEEKDAY_BTNS.map((wb) => {
                          const on = rule.daysOfWeek.includes(wb.d);
                          return (
                            <button
                              key={wb.d}
                              type="button"
                              onClick={() => toggleRuleDay(rule, wb.d)}
                              className={`h-6 min-w-6 rounded-full px-1 text-[10px] font-semibold transition ${
                                on
                                  ? 'bg-[#007AFF] text-white'
                                  : 'bg-black/[0.05] text-[#6E6E73] dark:bg-white/10 dark:text-[#98989D]'
                              }`}
                            >
                              {wb.label}
                            </button>
                          );
                        })}
                      </div>

                      {rule.autoSilenceKind !== 'none' && (
                        <label className="flex cursor-pointer items-center gap-1.5 text-[10.5px] text-[#86868B]">
                          <input
                            type="checkbox"
                            checked={rule.smartSilence}
                            onChange={(e) => updateRule(rule.id, { smartSilence: e.target.checked })}
                            className="h-3.5 w-3.5 accent-[#34C759]"
                          />
                          Auto-oprește dacă e bifat
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Custom Reminder */}
              <form onSubmit={handleAddRule} className="ios-card space-y-2.5 rounded-2xl p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D1D1F] dark:text-white">
                  <Plus className="h-4 w-4 text-[#007AFF]" /> Reminder nou
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="ex. Pregătire mese Duminică..."
                    className="rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-3 py-2 text-xs font-medium text-[#1D1D1F] dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                  />
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-2.5 py-2 text-xs font-semibold tabular-nums dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                  />
                </div>
                <input
                  type="text"
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="Mesaj scurt (opțional)..."
                  className="w-full rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value as ReminderTargetView)}
                    className="rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-2.5 py-1.5 text-xs font-medium dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                  >
                    {(Object.keys(TARGET_LABELS) as ReminderTargetView[]).map((k) => (
                      <option key={k} value={k}>
                        Deschide: {TARGET_LABELS[k]}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1">
                    {WEEKDAY_BTNS.map((wb) => {
                      const on = newDays.includes(wb.d);
                      return (
                        <button
                          key={wb.d}
                          type="button"
                          onClick={() =>
                            setNewDays((prev) =>
                              prev.includes(wb.d)
                                ? prev.length > 1
                                  ? prev.filter((x) => x !== wb.d)
                                  : prev
                                : [...prev, wb.d].sort((a, b) => a - b)
                            )
                          }
                          className={`h-6 min-w-6 rounded-full px-1 text-[10px] font-semibold ${
                            on
                              ? 'bg-[#007AFF] text-white'
                              : 'bg-black/[0.05] text-[#6E6E73] dark:bg-white/10 dark:text-[#98989D]'
                          }`}
                        >
                          {wb.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#007AFF] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0066D6]"
                >
                  <Plus className="h-3.5 w-3.5" /> Adaugă în program
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: PHONE & .ICS SETTINGS */}
          {tab === 'phone' && (
            <div className="space-y-4">
              <div className="ios-card divide-y divide-black/[0.06] overflow-hidden rounded-2xl dark:divide-white/10">
                <label className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-xs font-semibold text-[#1D1D1F] dark:text-white">
                  <span className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#007AFF]" /> Remindere active
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.masterEnabled}
                    onChange={(e) => onUpdateSettings({ ...settings, masterEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#007AFF]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-xs font-medium text-[#1D1D1F] dark:text-white">
                  <span>Banner discret în aplicație</span>
                  <input
                    type="checkbox"
                    checked={settings.inAppBannerEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, inAppBannerEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#007AFF]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-xs font-medium text-[#1D1D1F] dark:text-white">
                  <span className="flex items-center gap-2">
                    {settings.soundEnabled ? (
                      <Volume2 className="h-4 w-4 text-[#34C759]" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-[#86868B]" />
                    )}
                    Sunet discret
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.soundEnabled}
                    onChange={(e) => onUpdateSettings({ ...settings, soundEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#007AFF]"
                  />
                </label>

                <div className="px-4 py-3">
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-[#1D1D1F] dark:text-white">
                    <span className="flex items-center gap-2">
                      <Moon className="h-4 w-4 text-[#5856D6]" /> Ore de liniște noaptea
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.quietHoursEnabled}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, quietHoursEnabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#007AFF]"
                    />
                  </label>
                  {settings.quietHoursEnabled && (
                    <div className="mt-2.5 flex items-center gap-2 text-xs text-[#6E6E73]">
                      <span>De la</span>
                      <input
                        type="time"
                        value={settings.quietStart}
                        onChange={(e) => onUpdateSettings({ ...settings, quietStart: e.target.value })}
                        className="rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-2.5 py-1 font-semibold text-[#1D1D1F] dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                      />
                      <span>până la</span>
                      <input
                        type="time"
                        value={settings.quietEnd}
                        onChange={(e) => onUpdateSettings({ ...settings, quietEnd: e.target.value })}
                        className="rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-2.5 py-1 font-semibold text-[#1D1D1F] dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Native Browser/PWA Permission */}
              <div className="ios-card space-y-2.5 rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-[#1D1D1F] dark:text-white">
                    <Smartphone className="h-4 w-4 text-[#007AFF]" /> Notificări browser & telefon
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      perm === 'granted'
                        ? 'bg-[#EBF5EE] text-[#248A3D] dark:bg-[#30D158]/15 dark:text-[#30D158]'
                        : perm === 'denied'
                          ? 'bg-[#FFECEF] text-[#D70015] dark:bg-[#FF453A]/15 dark:text-[#FF6482]'
                          : 'bg-[#F2F2F7] text-[#6E6E73] dark:bg-[#2C2C2E] dark:text-[#98989D]'
                    }`}
                  >
                    {perm === 'granted'
                      ? 'Permise ✓'
                      : perm === 'denied'
                        ? 'Blocate'
                        : perm === 'unsupported'
                          ? 'Indisponibil'
                          : 'Neactivate'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#6E6E73] dark:text-[#98989D]">
                  Primești notificări native cât aplicația e deschisă sau instalată pe ecranul principal.
                </p>
                <div className="flex flex-wrap gap-2">
                  {perm !== 'granted' && perm !== 'unsupported' && (
                    <button
                      type="button"
                      onClick={handleRequestPerm}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#007AFF] px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <BellRing className="h-3.5 w-3.5" /> Activează
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleTestNotification}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-black/[0.06] px-3.5 py-2 text-xs font-semibold text-[#1D1D1F] dark:bg-white/10 dark:text-white"
                  >
                    <Check className="h-3.5 w-3.5" /> Trimite test
                  </button>
                </div>
                {testNotice && (
                  <div className="rounded-xl bg-[#EBF5EE] px-3 py-2 text-xs font-medium text-[#1E7E34] dark:bg-[#30D158]/15 dark:text-[#30D158]">
                    {testNotice}
                  </div>
                )}
              </div>

              {/* Calendar .ics Export */}
              <div className="ios-card space-y-2.5 rounded-2xl p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1D1D1F] dark:text-white">
                  <CalendarPlus className="h-4 w-4 text-[#FF9500]" /> Calendar telefon (.ics)
                </div>
                <p className="text-xs leading-relaxed text-[#6E6E73] dark:text-[#98989D]">
                  Exportă o singură dată fișierul <code>.ics</code> în Apple Calendar sau Google Calendar
                  pentru ca cele <strong>{enabledCount} remindere</strong> să sune sigur și cu browserul închis.
                </p>
                <button
                  type="button"
                  onClick={() => downloadRemindersIcs(settings, todayISO)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] py-2.5 text-xs font-semibold text-white transition active:scale-[0.99] dark:bg-white dark:text-[#1C1C1E]"
                >
                  <CalendarPlus className="h-4 w-4" /> Exportă în Calendar (.ics)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
