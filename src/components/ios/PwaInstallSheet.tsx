import React from 'react';
import { CheckCircle2, Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePwaInstall } from '../../lib/usePwaInstall';

interface PwaInstallSheetProps {
  open: boolean;
  onClose: () => void;
}

export const PwaInstallSheet: React.FC<PwaInstallSheetProps> = ({ open, onClose }) => {
  const pwa = usePwaInstall();

  if (!open) return null;

  const handleInstallNow = async () => {
    const res = await pwa.triggerInstall();
    if (res === 'accepted') {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ios-canvas animate-ios-pop w-full max-w-md overflow-hidden rounded-t-[28px] border border-black/10 shadow-2xl sm:rounded-[28px] dark:border-white/15"
      >
        <div className="ios-glass-bar flex items-center justify-between border-b px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <img
              src="/icon-192.png"
              alt="Cronica"
              className="h-9 w-9 rounded-xl shadow-sm ring-1 ring-white/20"
            />
            <div>
              <h2 className="font-display text-base font-extrabold text-[#1E2623] dark:text-white">
                Instalează Cronica pe telefon
              </h2>
              <p className="text-[11px] text-[#606B66] dark:text-[#9CB8B1]">
                Aplicație full-screen, offline & sincronizată în cloud
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Închide"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.06] text-[#606B66] hover:bg-black/10 dark:bg-white/10 dark:text-[#CFD7D2]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="safe-bottom space-y-3.5 p-5">
          {pwa.isInstalled ? (
            <div className="flex items-center gap-2.5 rounded-2xl bg-[#38A169]/15 p-3.5 text-xs font-bold text-[#227248] dark:bg-[#5EE09A]/18 dark:text-[#86F0B3]">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>Cronica este deja instalată ca aplicație pe acest dispozitiv!</span>
            </div>
          ) : pwa.canPromptInstall ? (
            <div className="space-y-3">
              <p className="text-xs leading-relaxed text-[#485B56] dark:text-[#B4CCC6]">
                Telefonul tău suportă instalarea directă într-un singur tap. Iconița{' '}
                <strong>Cronica</strong> va apărea direct pe ecranul principal și se va deschide
                fără bara browserului.
              </p>
              <button
                type="button"
                disabled={pwa.installing}
                onClick={handleInstallNow}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#2E856E] to-[#2F95B8] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-[#2E856E]/25 transition hover:brightness-105 active:scale-[0.98] disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                {pwa.installing ? 'Se instalează...' : 'Instalează aplicația acum'}
              </button>
            </div>
          ) : pwa.isIos ? (
            <div className="space-y-2.5">
              {!pwa.isIosSafari && (
                <div className="rounded-xl border border-[#E09132]/30 bg-[#E09132]/12 px-3 py-2 text-[11.5px] font-semibold text-[#9E5E10] dark:text-[#FFC878]">
                  Pe iPhone, deschide link-ul în <strong>Safari</strong> (nu în Chrome/Instagram)
                  pentru a instala aplicația.
                </div>
              )}
              <ol className="space-y-2 text-xs text-[#2B3734] dark:text-[#D5E6E1]">
                <li className="flex items-center gap-2.5 rounded-xl bg-black/[0.04] p-2.5 dark:bg-white/[0.06]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2F95B8]/18 text-[#1C6E8C] dark:text-[#7CD9F7]">
                    <Share className="h-4 w-4" />
                  </span>
                  <span>
                    1. Apasă butonul <strong>Share (↑)</strong> din bara de jos a Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl bg-black/[0.04] p-2.5 dark:bg-white/[0.06]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2E856E]/18 text-[#1D6B57] dark:text-[#7CE8C4]">
                    <PlusSquare className="h-4 w-4" />
                  </span>
                  <span>
                    2. Derulează și alege <strong>Add to Home Screen</strong> (<em>Adaugă la ecranul principal</em>).
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl bg-black/[0.04] p-2.5 dark:bg-white/[0.06]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E09132]/18 text-[#A86515] dark:text-[#FFC878]">
                    <Smartphone className="h-4 w-4" />
                  </span>
                  <span>
                    3. Apasă <strong>Add</strong> sus dreapta — gata, o ai pe ecran ca orice aplicație!
                  </span>
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs leading-relaxed text-[#485B56] dark:text-[#B4CCC6]">
                Poți instala <strong>Cronica</strong> direct din browser (Android Chrome / Samsung
                Internet / Edge sau PC):
              </p>
              <ol className="space-y-2 text-xs text-[#2B3734] dark:text-[#D5E6E1]">
                <li className="flex items-center gap-2.5 rounded-xl bg-black/[0.04] p-2.5 dark:bg-white/[0.06]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2E856E]/18 text-[#1D6B57] dark:text-[#7CE8C4]">
                    <MoreVertical className="h-4 w-4" />
                  </span>
                  <span>
                    1. În <strong>Chrome (Android)</strong>, apasă meniul <strong>⋮</strong> din colțul din dreapta sus.
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl bg-black/[0.04] p-2.5 dark:bg-white/[0.06]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2F95B8]/18 text-[#1C6E8C] dark:text-[#7CD9F7]">
                    <Download className="h-4 w-4" />
                  </span>
                  <span>
                    2. Alege <strong>Install app</strong> (<em>Instalează aplicația</em>) sau <strong>Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl bg-black/[0.04] p-2.5 dark:bg-white/[0.06]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E09132]/18 text-[#A86515] dark:text-[#FFC878]">
                    <Smartphone className="h-4 w-4" />
                  </span>
                  <span>
                    3. Confirmă <strong>Install</strong> — apare în lista de aplicații și pe ecranul principal, cu acces offline.
                  </span>
                </li>
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
