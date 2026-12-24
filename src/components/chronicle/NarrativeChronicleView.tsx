import React, { useMemo, useState } from 'react';
import { BookMarked, Feather, Sparkles } from 'lucide-react';
import { useCronica } from '../../context/CronicaContext';
import {
  buildChroniclerPreviewState,
  generateNarrativeChapters,
} from '../../engine/chroniclerEngine';

export const NarrativeChronicleView: React.FC = () => {
  const { state, saveChroniclePostscript } = useCronica();
  const [filter, setFilter] = useState<'all' | 'monthly' | 'weekly'>('all');
  const [demoPreview, setDemoPreview] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');

  const realChapters = useMemo(() => generateNarrativeChapters(state), [state]);
  const previewChapters = useMemo(
    () => (demoPreview ? generateNarrativeChapters(buildChroniclerPreviewState(state)) : []),
    [demoPreview, state]
  );

  const sourceChapters = demoPreview ? previewChapters : realChapters;
  const visibleChapters = useMemo(
    () => sourceChapters.filter((c) => filter === 'all' || c.kind === filter),
    [sourceChapters, filter]
  );

  const postscripts = state.profile.chroniclePostscripts || {};

  return (
    <div className="space-y-4">
      {/* Apple Journal Header */}
      <div className="rounded-2xl border border-[#E4DFD4] bg-[#FFFFFF] p-4 shadow-2xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#3B7A69]">
              <Feather className="h-3.5 w-3.5" /> Jurnal Automat
            </div>
            <h3 className="mt-0.5 font-display text-base font-bold text-[#1E2623]">
              Povestea Ta · {state.profile.displayName || 'Cronica'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#606B66]">
              Fiecare săptămână și fiecare lună se rezumă automat din activitatea ta reală — ca peste ani să poți
              răsfoi întreaga evoluție.
            </p>
          </div>
        </div>

        {/* Filter + 60-Day Story Preview Toggle */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1 rounded-xl bg-[#E4DFD4] p-1">
            {(
              [
                { id: 'all', label: 'Toate' },
                { id: 'monthly', label: 'Lunar' },
                { id: 'weekly', label: 'Săptămânal' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  filter === opt.id ? 'bg-[#1E2925] text-[#FFFFFF]' : 'text-[#606B66]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDemoPreview((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
              demoPreview
                ? 'border-[#C78A42] bg-[#C78A42] text-white'
                : 'border-[#D3CEC2] bg-[#FFFFFF] text-[#3B4540] hover:bg-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {demoPreview ? 'Înapoi la Cronica Ta' : 'Exemplu 2 Luni'}
          </button>
        </div>
      </div>

      {/* Prologue Card when starting out */}
      {visibleChapters.length === 0 ? (
        <article className="rounded-2xl border border-[#D4C3A3] bg-[#FAF5E9] p-5 text-center">
          <BookMarked className="mx-auto h-7 w-7 text-[#8D5C21]" />
          <div className="mt-2 font-display text-sm font-bold text-[#1E2623]">
            Prolog — Poiana Așteaptă Prima Pagină
          </div>
          <p className="mx-auto mt-1.5 max-w-sm font-serif-editorial text-sm italic leading-relaxed text-[#606B66]">
            Îndată ce bifezi primul obicei, salvezi un antrenament sau notezi o experiență, Jurnalul va
            compune automat primul tău capitol săptămânal și lunar. Apasă <strong>„Exemplu 2 Luni”</strong> mai sus
            ca să vezi cum va arăta jurnalul tău!
          </p>
        </article>
      ) : (
        <div className="space-y-3.5">
          {visibleChapters.map((ch) => {
            const savedNote = postscripts[ch.id] || '';
            const isEditing = editingId === ch.id;

            return (
              <article
                key={ch.id}
                className={`relative overflow-hidden rounded-2xl border p-4 shadow-2xs ${
                  ch.kind === 'monthly'
                    ? 'border-[#C78A42] bg-gradient-to-b from-[#FBF4E3] to-[#F3E8CE]'
                    : 'border-[#E4DFD4] bg-[#FFFFFF]'
                }`}
              >
                {/* Chapter Ribbon */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFD2B8] pb-2">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#9A6A2C]">
                      {ch.frierenHeader}
                    </div>
                    <h4 className="mt-0.5 font-display text-sm font-bold text-[#1E2623]">{ch.title}</h4>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      ch.kind === 'monthly'
                        ? 'bg-[#1E2925] text-[#E3AA64]'
                        : 'bg-[#E4DFD4] text-[#606B66]'
                    }`}
                  >
                    {ch.dateRangeLabel}
                  </span>
                </div>

                {/* Literary Frieren Prose */}
                <div className="mt-3 space-y-2.5 font-serif-editorial text-[15px] leading-relaxed text-[#332920]">
                  {ch.paragraphs.map((p, idx) => (
                    <p key={idx} className={idx === 0 ? 'first-letter:float-left first-letter:mr-1.5 first-letter:font-display first-letter:text-2xl first-letter:font-bold first-letter:leading-none first-letter:text-[#C78A42]' : ''}>
                      {p}
                    </p>
                  ))}
                </div>

                {/* Grounding Real-Stat Chips */}
                <div className="mt-3.5 flex flex-wrap gap-1.5 border-t border-[#E5D8C0] pt-2.5 text-[10px] font-bold text-[#606B66] tabular-nums">
                  {ch.stats.daysActive > 0 && (
                    <span className="rounded-lg bg-[#EFE6D4] px-2 py-1">{ch.stats.daysActive} zile active</span>
                  )}
                  {ch.stats.tonnageKg > 0 && (
                    <span className="rounded-lg bg-[#F1E0D8] px-2 py-1 text-[#7A3F2B]">
                      {(ch.stats.tonnageKg / 1000).toFixed(1)} t ridicate
                    </span>
                  )}
                  {ch.stats.pagesRead > 0 && (
                    <span className="rounded-lg bg-[#DCE6EE] px-2 py-1 text-[#355269]">
                      {ch.stats.pagesRead} pagini
                    </span>
                  )}
                  {ch.stats.deepWorkHours > 0 && (
                    <span className="rounded-lg bg-[#F4E7CC] px-2 py-1 text-[#82591C]">
                      {ch.stats.deepWorkHours} h Deep Work
                    </span>
                  )}
                  {ch.stats.waterLiters > 0 && (
                    <span className="rounded-lg bg-[#DCEFDF] px-2 py-1 text-[#29573B]">
                      {ch.stats.waterLiters} L apă
                    </span>
                  )}
                  {ch.stats.experiencesCount > 0 && (
                    <span className="rounded-lg bg-[#EFE1F4] px-2 py-1 text-[#5E4170]">
                      {ch.stats.experiencesCount} în Cultură
                    </span>
                  )}
                </div>

                {/* Personal Postscript (only on real chronicle chapters) */}
                {!demoPreview && (
                  <div className="mt-3">
                    {isEditing ? (
                      <div className="space-y-1.5">
                        <textarea
                          rows={2}
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value)}
                          placeholder="Adaugă un gând personal de păstrat peste ani la finalul acestui capitol..."
                          className="w-full rounded-xl border border-[#D3CEC2] bg-white px-2.5 py-2 text-xs text-[#1E2623]"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg bg-[#E4DFD4] px-2.5 py-1 text-[11px] font-bold text-[#606B66]"
                          >
                            Anulează
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              saveChroniclePostscript(ch.id, draftNote);
                              setEditingId(null);
                            }}
                            className="rounded-lg bg-[#2D6A4E] px-3 py-1 text-[11px] font-bold text-white"
                          >
                            Salvează Gândul
                          </button>
                        </div>
                      </div>
                    ) : savedNote ? (
                      <div className="rounded-xl border border-[#E4DFD4] bg-white/75 p-2.5 text-xs">
                        <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#8D5C21]">
                          <span>Nota Ta Personală</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(ch.id);
                              setDraftNote(savedNote);
                            }}
                            className="underline hover:text-[#1E2623]"
                          >
                            Editează
                          </button>
                        </div>
                        <p className="mt-1 italic text-[#3F3329]">„{savedNote}”</p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(ch.id);
                          setDraftNote('');
                        }}
                        className="text-[11px] font-semibold text-[#8D5C21] hover:underline"
                      >
                        + Adaugă un gând personal la finalul capitolului
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
