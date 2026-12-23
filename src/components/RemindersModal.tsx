import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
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
  citadel: 'Citadelă (Azi)',
  barracks: 'Sală (Sală)',
  apothecary: 'Apotecar (Meniu & Apă)',
  library: 'Bibliotecă (Citit)',
  guild: 'Ghildă (Deep Work)',
  clocktower: 'Turn cu Ceas (Somn)',
  chronicle: 'Progres & Arhivă',
  stats: 'Statistici RPG',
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

  // Add custom reminder form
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
      body: newBody.trim() || 'Reminder personalizat pentru continuitatea ta zilnică.',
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
        title: '🔔 Cronica — Remindere & Notificări activat!',
        body: 'Vei primi remindere inteligente pentru continuitate (se opresc singure dacă ai bifat deja obiceiul).',
        tag: 'cronica-welcome',
        targetView: 'citadel',
      });
    }
  };

  const handleTestNotification = async () => {
    if (settings.soundEnabled) playGentleChime('step');
    const testRule: ReminderRule = {
      id: 'rem-test-preview',
      title: 'Test Remindere & Notificări',
      body: 'Notificările zilnice pentru continuitate funcționează! Apasă pentru a intra direct pe Azi.',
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
        ? 'Notificare nativă + banner în aplicație trimise cu succes ✓'
        : 'Banner în aplicație + semnal sonor testate ✓ (activează permisiunea browserului pentru notificări pe sistem)'
    );
    window.setTimeout(() => setTestNotice(null), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="ios-canvas ios-module-scope flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-black/10 shadow-2xl sm:rounded-[28px] dark:border-white/15">
        {/* Header */}
        <div className="shrink-0 bg-[#1C1C1E] px-4 py-3.5 text-[#FFFFFF]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#FF9500] text-white">
                {settings.masterEnabled ? <BellRing className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#FF9500]">
                  Remindere & Notificări · Continuitate
                </div>
                <h2 className="font-display text-base font-bold text-[#FFFFFF]">
                  Remindere & Notificări Zilnice
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
              aria-label="Închide reminderele"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3 Sub-Tabs */}
          <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-black/30 p-1">
            {(
              [
                {
                  id: 'today',
                  label: evaluation.dueItems.length > 0 ? `Azi (${evaluation.dueItems.length}!)` : 'Azi & Acum',
                },
                { id: 'rules', label: `Program (${enabledCount})` },
                { id: 'phone', label: 'Telefon & .ics' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg py-1.5 text-[11px] font-bold transition ${
                  tab === t.id ? 'bg-[#007AFF] text-white' : 'text-[#D6C6AE] hover:bg-white/10'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="cronica-scroll flex-1 space-y-3.5 overflow-y-auto p-4">
          {/* TAB 1: TODAY'S LIVE CONTINUITY TIMELINE */}
          {tab === 'today' && (
            <>
              {/* Streak Shield Banner */}
              <div
                className={`rounded-2xl border p-3.5 ${
                  evaluation.streakRiskLevel === 'safe'
                    ? 'border-[#248A3D]/40 bg-[#E6F1E7] text-[#1F422B]'
                    : evaluation.streakRiskLevel === 'critical'
                      ? 'border-[#B64734]/50 bg-[#FAE7E3] text-[#7D2418]'
                      : 'border-[#D4B170] bg-[#FAF1DA] text-[#573E18]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    {evaluation.streakRiskLevel === 'safe' ? (
                      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2E6B42]" />
                    ) : (
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#B65F24]" />
                    )}
                    <div>
                      <div className="text-xs font-bold">
                        Scut de Continuitate · {evaluation.streakRiskLevel === 'safe' ? 'Zi Câștigată ✓' : 'Protecție Streak'}
                      </div>
                      <p className="mt-0.5 text-[11px] leading-relaxed">{evaluation.streakMessage}</p>
                    </div>
                  </div>
                </div>
                {evaluation.streakRiskLevel !== 'safe' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateTarget('citadel');
                    }}
                    className="mt-2 inline-flex items-center gap-1 rounded-xl bg-[#1C1C1E] px-3 py-1.5 text-[11px] font-bold text-[#FFB340] hover:bg-[#3A3A3C]"
                  >
                    Deschide Checklist-ul de Azi <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {evaluation.inQuietHours && (
                <div className="flex items-center gap-2 rounded-xl border border-[#C6BEB0] bg-[#F2F2F7] px-3 py-2 text-[11px] font-semibold text-[#6E6E73]">
                  <Moon className="h-4 w-4 text-[#5856D6]" />
                  Ore de liniște active ({settings.quietStart} – {settings.quietEnd}). Notificările sunt pe pauză.
                </div>
              )}

              {/* Today's Reminder Timeline */}
              <div className="space-y-2">
                {evaluation.items.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#D1D1D6] bg-[#FFFFFF] p-5 text-center text-xs text-[#6E6E73]">
                    Niciun reminder activ programat pentru ziua de azi. Activează-le din tab-ul <strong>Program</strong>.
                  </div>
                ) : (
                  evaluation.items.map((item) => {
                    const isDue = item.status === 'due';
                    const isDone = item.status === 'done';
                    const isSnoozed = item.status === 'snoozed';
                    return (
                      <div
                        key={item.rule.id}
                        className={`rounded-2xl border p-3 transition ${
                          isDone
                            ? 'border-[#248A3D]/35 bg-[#EAF2EB] opacity-85'
                            : isDue
                              ? 'border-2 border-[#D4A03E] bg-[#FFF9E8] shadow-xs'
                              : 'border-[#E5E5EA] bg-[#FFFFFF]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#1C1C1E] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFB340] tabular-nums">
                                <Clock className="h-2.5 w-2.5" /> {item.rule.time}
                              </span>
                              <span className="font-display text-xs font-bold text-[#1C1C1E]">
                                {item.rule.title}
                              </span>
                              {isDone && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#248A3D] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                                  <CheckCircle2 className="h-2.5 w-2.5" /> Făcut (auto-tăcut)
                                </span>
                              )}
                              {isDue && (
                                <span className="rounded-full bg-[#C48324] px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                                  ACUM
                                </span>
                              )}
                              {item.status === 'upcoming' && (
                                <span className="rounded-full bg-[#E5E5EA] px-1.5 py-0.5 text-[9.5px] font-bold text-[#6E6E73] tabular-nums">
                                  {formatMinsUntil(item.minutesUntil)}
                                </span>
                              )}
                              {isSnoozed && (
                                <span className="rounded-full bg-[#E2D9EC] px-1.5 py-0.5 text-[9.5px] font-bold text-[#584573]">
                                  Amânat
                                </span>
                              )}
                              {item.status === 'dismissed' && (
                                <span className="rounded-full bg-[#E5DDD0] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#7A6B5C]">
                                  Închis azi
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-[11px] leading-snug text-[#3A3A3C]">{item.dynamicBody}</p>
                          </div>
                        </div>

                        {!isDone && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onNavigateTarget(item.rule.targetView);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#248A3D] px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-[#1E7E34]"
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
                                  className="rounded-lg border border-[#D1D1D6] bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#6E6E73] hover:bg-[#F2F2F7]"
                                >
                                  Amână 30m
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    dismissReminderToday(item.rule.id, todayISO);
                                    onRefreshEvaluation();
                                  }}
                                  className="rounded-lg border border-[#D1D1D6] bg-white px-2 py-1 text-[10.5px] font-semibold text-[#7A6B5C] hover:bg-[#F2F2F7]"
                                >
                                  Închide azi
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

          {/* TAB 2: EDITABLE DAILY SCHEDULE & CUSTOM REMINDERS */}
          {tab === 'rules' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#6E6E73]">
                <span>Editează orele, zilele sau adaugă remindere proprii.</span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      rules: createDefaultReminderRules(),
                    })
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D1D1D6] bg-[#FFFFFF] px-2 py-1 text-[10px] font-bold text-[#6E6E73] hover:bg-white"
                >
                  <RotateCcw className="h-3 w-3" /> Reset Biblia 2027
                </button>
              </div>

              <div className="space-y-2">
                {settings.rules.map((rule) => (
                  <div
                    key={rule.id}
                    className={`space-y-2 rounded-2xl border p-3 ${
                      rule.enabled ? 'border-[#E5E5EA] bg-[#FFFFFF]' : 'border-[#E2D8C7] bg-[#F2ECE0] opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={rule.enabled}
                          onChange={(e) => updateRule(rule.id, { enabled: e.target.checked })}
                          className="h-4 w-4 accent-[#248A3D]"
                        />
                        <span className="truncate font-display text-xs font-bold text-[#1C1C1E]">
                          {rule.title}
                        </span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="time"
                          value={rule.time}
                          onChange={(e) => updateRule(rule.id, { time: e.target.value })}
                          className="rounded-lg border border-[#D1D1D6] bg-white px-2 py-1 font-mono text-xs font-bold text-[#1C1C1E]"
                        />
                        {rule.isCustom && (
                          <button
                            type="button"
                            onClick={() => deleteRule(rule.id)}
                            className="rounded-lg p-1 text-[#9E8B7A] hover:text-[#D70015]"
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
                              className={`h-6 min-w-6 rounded-md px-1 text-[10px] font-bold transition ${
                                on ? 'bg-[#1C1C1E] text-[#FFB340]' : 'bg-[#E5E5EA] text-[#6E6E73]'
                              }`}
                            >
                              {wb.label}
                            </button>
                          );
                        })}
                      </div>
                      {rule.autoSilenceKind !== 'none' && (
                        <label className="flex cursor-pointer items-center gap-1 text-[10px] font-semibold text-[#6E6E73]">
                          <input
                            type="checkbox"
                            checked={rule.smartSilence}
                            onChange={(e) => updateRule(rule.id, { smartSilence: e.target.checked })}
                            className="h-3.5 w-3.5 accent-[#248A3D]"
                          />
                          Auto-tace dacă e bifat
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Custom Reminder Form */}
              <form
                onSubmit={handleAddRule}
                className="space-y-2.5 rounded-2xl border border-[#D1D1D6] bg-[#F2F2F7] p-3.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1E]">
                  <Plus className="h-4 w-4 text-[#FF9500]" /> Adaugă Reminder Personalizat
                </div>
                <div className="grid grid-cols-[1fr_auto] gap-2">
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="ex. Meal Prep Duminică / Aplicații QA..."
                    className="rounded-xl border border-[#D1D1D6] bg-white px-3 py-1.5 text-xs font-semibold"
                  />
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="rounded-xl border border-[#D1D1D6] bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                  />
                </div>
                <input
                  type="text"
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="Mesaj scurt motivant (opțional)..."
                  className="w-full rounded-xl border border-[#D1D1D6] bg-white px-3 py-1.5 text-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={newTarget}
                    onChange={(e) => setNewTarget(e.target.value as ReminderTargetView)}
                    className="rounded-xl border border-[#D1D1D6] bg-white px-2.5 py-1.5 text-xs font-semibold"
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
                          className={`h-6 min-w-6 rounded-md px-1 text-[10px] font-bold ${
                            on ? 'bg-[#248A3D] text-white' : 'bg-white text-[#6E6E73]'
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
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FF9500] py-2 text-xs font-bold text-white hover:bg-[#996820]"
                >
                  <Plus className="h-3.5 w-3.5" /> Adaugă în Program
                </button>
              </form>
            </div>
          )}

          {/* TAB 3: NATIVE BROWSER/PWA NOTIFICATIONS, QUIET HOURS & PHONE CALENDAR (.ICS) */}
          {tab === 'phone' && (
            <div className="space-y-3">
              {/* Master + Sound + In-App Banner Toggles */}
              <div className="space-y-2.5 rounded-2xl border border-[#E5E5EA] bg-[#FFFFFF] p-3.5">
                <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-bold text-[#1C1C1E]">
                  <span className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#FF9500]" /> Sistem Remindere Activ
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.masterEnabled}
                    onChange={(e) => onUpdateSettings({ ...settings, masterEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#248A3D]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 border-t border-[#E5E5EA] pt-2 text-xs font-semibold text-[#3A3A3C]">
                  <span>Banner discret în aplicație (cu Amână 30m)</span>
                  <input
                    type="checkbox"
                    checked={settings.inAppBannerEnabled}
                    onChange={(e) =>
                      onUpdateSettings({ ...settings, inAppBannerEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#248A3D]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-2 border-t border-[#E5E5EA] pt-2 text-xs font-semibold text-[#3A3A3C]">
                  <span className="flex items-center gap-1.5">
                    {settings.soundEnabled ? (
                      <Volume2 className="h-4 w-4 text-[#248A3D]" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-[#8E8E93]" />
                    )}
                    Sunet clopoțel blând (Web Audio)
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.soundEnabled}
                    onChange={(e) => onUpdateSettings({ ...settings, soundEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[#248A3D]"
                  />
                </label>

                {/* Quiet Hours */}
                <div className="border-t border-[#E5E5EA] pt-2">
                  <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-[#3A3A3C]">
                    <span className="flex items-center gap-1.5">
                      <Moon className="h-4 w-4 text-[#5856D6]" /> Ore de Liniște (fără alerte noaptea)
                    </span>
                    <input
                      type="checkbox"
                      checked={settings.quietHoursEnabled}
                      onChange={(e) =>
                        onUpdateSettings({ ...settings, quietHoursEnabled: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#248A3D]"
                    />
                  </label>
                  {settings.quietHoursEnabled && (
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      <span className="text-[#6E6E73]">De la:</span>
                      <input
                        type="time"
                        value={settings.quietStart}
                        onChange={(e) => onUpdateSettings({ ...settings, quietStart: e.target.value })}
                        className="rounded-lg border border-[#D1D1D6] bg-white px-2 py-1 font-mono font-bold"
                      />
                      <span className="text-[#6E6E73]">până la:</span>
                      <input
                        type="time"
                        value={settings.quietEnd}
                        onChange={(e) => onUpdateSettings({ ...settings, quietEnd: e.target.value })}
                        className="rounded-lg border border-[#D1D1D6] bg-white px-2 py-1 font-mono font-bold"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Native Browser / PWA Notification Permission Card */}
              <div className="space-y-2.5 rounded-2xl border border-[#E5E5EA] bg-[#F2F2F7] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1E]">
                    <Smartphone className="h-4 w-4 text-[#248A3D]" /> Notificări Browser & PWA
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      perm === 'granted'
                        ? 'bg-[#EBF5EE] text-[#244D32]'
                        : perm === 'denied'
                          ? 'bg-[#FFECEF] text-[#D70015]'
                          : 'bg-[#FFF4E5] text-[#8A5D1F]'
                    }`}
                  >
                    {perm === 'granted'
                      ? 'Permise ✓'
                      : perm === 'denied'
                        ? 'Blocate în browser'
                        : perm === 'unsupported'
                          ? 'Indisponibil'
                          : 'Neactivate'}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-[#3A3A3C]">
                  Când ai aplicația deschisă pe telefon sau PC (sau instalată ca PWA pe ecranul principal), primești notificări native care se opresc automat dacă ai bifat deja obiceiul!
                </p>
                <div className="flex flex-wrap gap-2">
                  {perm !== 'granted' && perm !== 'unsupported' && (
                    <button
                      type="button"
                      onClick={handleRequestPerm}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#248A3D] px-3 py-2 text-xs font-bold text-white hover:bg-[#1E7E34]"
                    >
                      <BellRing className="h-3.5 w-3.5" /> Activează Notificări
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleTestNotification}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1C1C1E] px-3 py-2 text-xs font-bold text-[#FFB340] hover:bg-[#3A3A3C]"
                  >
                    <Check className="h-3.5 w-3.5" /> Trimite Notificare Test
                  </button>
                </div>
                {testNotice && (
                  <div className="rounded-xl bg-[#E5F2E7] px-3 py-2 text-[11px] font-bold text-[#244D32]">
                    {testNotice}
                  </div>
                )}
              </div>

              {/* 100% Lock-Screen Reliable Phone Calendar Export (.ics) */}
              <div className="space-y-2.5 rounded-2xl border-2 border-[#D1D1D6] bg-gradient-to-br from-[#FCF6E6] to-[#F2E6CC] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1C1C1E]">
                  <CalendarPlus className="h-4 w-4 text-[#FF9500]" /> 100% Sigur cu Browserul Închis — Calendar Telefon (.ics)
                </div>
                <p className="text-[11px] leading-relaxed text-[#3A3A3C]">
                  Pe telefon (Android / iPhone), sistemul oprește tab-urile web închise peste noapte. Exportă o singură dată fișierul <code>.ics</code> și deschide-l în <strong>Google Calendar</strong> sau <strong>Apple Calendar</strong>: toate cele <strong>{enabledCount} remindere recurente</strong> vor suna nativ pe ecranul blocat, zi de zi, 100% gratuit!
                </p>
                <button
                  type="button"
                  onClick={() => downloadRemindersIcs(settings, todayISO)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF9500] py-2.5 text-xs font-bold text-white shadow hover:bg-[#996820] active:scale-[0.99]"
                >
                  <CalendarPlus className="h-4 w-4" /> Exportă Reminderele în Calendarul Telefonului (.ics)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
