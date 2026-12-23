import React, { useMemo, useState } from 'react';
import { Award, Check, Plus, Sparkles, Trash2, Trophy } from 'lucide-react';
import { useCronica } from '../context/CronicaContext';
import { computeLegendaryCampaigns } from '../engine/campaignsEngine';
import type { CustomCampaign } from '../types/cronica';

export const CampaignsView: React.FC = () => {
  const {
    state,
    city,
    addCustomCampaign,
    toggleCustomCampaignMilestone,
    deleteCustomCampaign,
  } = useCronica();

  const legendary = useMemo(() => computeLegendaryCampaigns(state, city), [state, city]);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [horizonDays, setHorizonDays] = useState(60);
  const [domain, setDomain] = useState<CustomCampaign['domain']>('guild');
  const [stepsText, setStepsText] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const rawLines = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const milestones = (rawLines.length > 0 ? rawLines : ['Etapa 1 — Start', 'Etapa 2 — Ritm', 'Etapa 3 — Finalizare']).map(
      (label, i) => ({
        id: `ms-${Date.now().toString(36)}-${i}`,
        label,
        done: false,
      })
    );
    addCustomCampaign({ title: title.trim(), horizonDays, domain, milestones });
    setTitle('');
    setStepsText('');
    setShowCreate(false);
  };

  return (
    <div className="space-y-5">
      {/* Main 90–120 Day Personal Objectives */}
      <div className="space-y-3">
        <div className="px-1">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#86868B]">
            Obiective Majore (90–120 Zile)
          </h3>
          <p className="mt-0.5 text-xs text-[#6E6E73] dark:text-[#98989D]">
            Calculate automat din activitatea ta reală.
          </p>
        </div>

        {legendary.map((camp) => (
          <div
            key={camp.id}
            className={`ios-card rounded-[24px] p-4 transition ${
              camp.completed ? 'ring-1.5 ring-[#34C759]' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-[#F2F2F7] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#6E6E73] dark:bg-[#2C2C2E] dark:text-[#98989D]">
                    {camp.horizonLabel}
                  </span>
                  {camp.completed && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-[#34C759]/15 px-2 py-0.5 text-[10px] font-bold text-[#248A3D] dark:text-[#30D158]">
                      <Trophy className="h-3 w-3" /> Finalizat
                    </span>
                  )}
                </div>
                <h4 className="mt-1.5 font-display text-[15px] font-bold text-[#1D1D1F] dark:text-white">
                  {camp.title}
                </h4>
                <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">{camp.subtitle}</p>
              </div>
              <span className="shrink-0 font-display text-lg font-bold text-[#007AFF] tabular-nums dark:text-[#409CFF]">
                {camp.overallPercent}%
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
              <div
                style={{ width: `${Math.max(3, camp.overallPercent)}%` }}
                className={`h-full rounded-full transition-all duration-500 ${
                  camp.completed ? 'bg-[#34C759]' : 'bg-gradient-to-r from-[#007AFF] to-[#34C759]'
                }`}
              />
            </div>

            <div className="mt-3 space-y-1.5">
              {camp.steps.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#F5F5F7] px-3 py-2 text-xs dark:bg-[#2C2C2E]"
                >
                  <span
                    className={`font-medium ${
                      s.done
                        ? 'text-[#248A3D] line-through dark:text-[#30D158]'
                        : 'text-[#1D1D1F] dark:text-white'
                    }`}
                  >
                    {s.done ? '✓ ' : '· '}
                    {s.label}
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold text-[#6E6E73] tabular-nums dark:text-[#98989D]">
                    {s.currentText}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#6E6E73] dark:text-[#98989D]">
              <Award className="h-3.5 w-3.5 shrink-0 text-[#FF9500]" />
              <span>
                <strong className="text-[#1D1D1F] dark:text-white">{camp.rewardMonumentName}</strong> —{' '}
                {camp.rewardNote}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Objectives Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#86868B]">
            Obiective Personalizate ({state.customCampaigns.length})
          </h4>
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full bg-[#007AFF] px-3 py-1.5 text-xs font-semibold text-white transition active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" /> Adaugă
          </button>
        </div>

        {showCreate && (
          <form onSubmit={handleCreate} className="ios-card space-y-2.5 rounded-[24px] p-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="ex. Lansare Portofoliu Foto / 5 Cărți în 90 Zile"
              className="w-full rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-3 py-2 text-xs font-medium dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={horizonDays}
                onChange={(e) => setHorizonDays(Number(e.target.value))}
                className="rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-2.5 py-2 text-xs font-medium dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
              >
                <option value={30}>30 zile</option>
                <option value={60}>60 zile</option>
                <option value={90}>90 zile</option>
              </select>
              <select
                value={domain}
                onChange={(e) => setDomain(e.target.value as CustomCampaign['domain'])}
                className="rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-2.5 py-2 text-xs font-medium dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
              >
                <option value="guild">Focus & Bani</option>
                <option value="barracks">Sală & Sport</option>
                <option value="library">Lectură & Studiu</option>
                <option value="apothecary">Nutriție & Sănătate</option>
                <option value="clocktower">Somn & Detox</option>
                <option value="citadel">General</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder="Pașii obiectivului (câte unul pe linie)..."
              className="w-full rounded-xl border border-[#D1D1D6] bg-[#F5F5F7] px-3 py-2 text-xs dark:border-white/15 dark:bg-[#2C2C2E] dark:text-white"
            />
            <button
              type="submit"
              className="w-full rounded-full bg-[#34C759] py-2.5 text-xs font-semibold text-white"
            >
              Salvează Obiectivul
            </button>
          </form>
        )}

        {state.customCampaigns.map((c) => {
          const doneCnt = c.milestones.filter((m) => m.done).length;
          const pct = Math.round((doneCnt / Math.max(1, c.milestones.length)) * 100);
          return (
            <div key={c.id} className="ios-card rounded-[22px] p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#007AFF]" />
                  <span className="text-sm font-bold text-[#1D1D1F] dark:text-white">{c.title}</span>
                  <span className="text-xs text-[#86868B] tabular-nums">
                    ({c.horizonDays}z · {pct}%)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCustomCampaign(c.id)}
                  className="p-1 text-[#86868B] hover:text-[#FF3B30]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2.5 space-y-1">
                {c.milestones.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleCustomCampaignMilestone(c.id, m.id)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left text-xs hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                  >
                    <span
                      className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border ${
                        m.done
                          ? 'border-[#34C759] bg-[#34C759] text-white'
                          : 'border-[#C7C7CC] dark:border-[#636366]'
                      }`}
                    >
                      {m.done && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span
                      className={
                        m.done
                          ? 'text-[#86868B] line-through'
                          : 'text-[#1D1D1F] dark:text-white'
                      }
                    >
                      {m.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
