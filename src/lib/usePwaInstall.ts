import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

const DISMISS_KEY = 'cronica_pwa_install_dismissed_v1';

// Module-level capture so even an early `beforeinstallprompt` before React mounts is never missed
let deferredPromptGlobal: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    deferredPromptGlobal = e as BeforeInstallPromptEvent;
    listeners.forEach((fn) => fn());
  });
  window.addEventListener('appinstalled', () => {
    deferredPromptGlobal = null;
    listeners.forEach((fn) => fn());
  });
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(display-mode: standalone)')?.matches;
  const iosStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return Boolean(mq || iosStandalone);
}

function detectPlatform() {
  if (typeof navigator === 'undefined') {
    return { isIos: false, isAndroid: false, isIosSafari: false, isMobile: false };
  }
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isIosSafari = isIos && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(ua);
  const isMobile = isIos || isAndroid || /Mobile/i.test(ua);
  return { isIos, isAndroid, isIosSafari, isMobile };
}

export function usePwaInstall() {
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [hasPrompt, setHasPrompt] = useState<boolean>(() => Boolean(deferredPromptGlobal));
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [installing, setInstalling] = useState(false);

  const platform = detectPlatform();

  useEffect(() => {
    const sync = () => {
      setHasPrompt(Boolean(deferredPromptGlobal));
      setIsInstalled(detectStandalone());
    };
    listeners.add(sync);
    const mq = window.matchMedia?.('(display-mode: standalone)');
    const onMqChange = () => setIsInstalled(detectStandalone());
    mq?.addEventListener?.('change', onMqChange);
    return () => {
      listeners.delete(sync);
      mq?.removeEventListener?.('change', onMqChange);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    const promptEvent = deferredPromptGlobal;
    if (!promptEvent) return 'unavailable';
    setInstalling(true);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        deferredPromptGlobal = null;
        setHasPrompt(false);
        setIsInstalled(true);
        return 'accepted';
      }
      return 'dismissed';
    } catch {
      return 'unavailable';
    } finally {
      setInstalling(false);
    }
  }, []);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  return {
    isInstalled,
    canPromptInstall: hasPrompt && !isInstalled,
    installing,
    dismissed,
    ...platform,
    triggerInstall,
    dismissBanner,
  };
}
