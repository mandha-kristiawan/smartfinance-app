import React, { useEffect, useState } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt: () => Promise<void>;
}

const DISMISS_STORAGE_KEY = 'smartfinance_pwa_prompt_dismissed_at';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIOSBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIOSDevice =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return isIOSDevice;
}

function isDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_STORAGE_KEY);
    if (!raw) return false;
    const timestamp = Number(raw);
    return !Number.isNaN(timestamp) && Date.now() - timestamp < DISMISS_COOLDOWN_MS;
  } catch {
    return false;
  }
}

export const InstallPWAPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [dismissed, setDismissed] = useState(() => isRunningStandalone() || isDismissedRecently());

  useEffect(() => {
    if (isRunningStandalone()) {
      setDismissed(true);
      return;
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setShowIOSGuide(false);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowIOSGuide(false);
      setDismissed(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    if (isIOSBrowser() && !isDismissedRecently()) {
      setShowIOSGuide(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (dismissed || (!deferredPrompt && !showIOSGuide)) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    setDeferredPrompt(null);
    setShowIOSGuide(false);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors in private mode
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDismissed(true);
      }
      setDeferredPrompt(null);
    } catch {
      setDeferredPrompt(null);
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      data-preserve-surface="true"
      className="fixed bottom-20 sm:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:w-[360px] z-50 animate-in fade-in slide-in-from-bottom-4 duration-300"
    >
      <div className="bg-[#041121] text-white rounded-[24px] p-4 shadow-2xl border border-white/15 flex items-start gap-3">
        <img
          src="/icons/icon-192x192.png"
          alt="SmartFinance"
          className="w-11 h-11 rounded-2xl shrink-0 border border-white/15 shadow-sm"
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold text-sm tracking-tight leading-tight">
                Install SmartFinance
              </p>
              <p className="text-[11px] text-gray-300 mt-0.5 leading-snug">
                {deferredPrompt
                  ? 'Tambahkan ke layar utama HP untuk akses cepat layar penuh seperti aplikasi asli.'
                  : 'Pasang ke Home Screen agar terbuka layar penuh seperti aplikasi asli.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Tutup"
              className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 text-gray-300 hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {deferredPrompt ? (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={installing}
                onClick={handleInstallClick}
                className="px-3.5 py-1.5 rounded-full bg-[#24D0FE] hover:bg-[#52DCFF] text-[#041121] text-xs font-bold inline-flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{installing ? 'Memasang...' : 'Add to Home Screen'}</span>
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-gray-200 text-xs font-medium cursor-pointer"
              >
                Nanti
              </button>
            </div>
          ) : (
            <div className="mt-2.5 flex items-center flex-wrap gap-1.5 text-[11px] text-sky-200 bg-white/[0.07] rounded-xl px-2.5 py-2 border border-white/10">
              <span>Ketuk</span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/15 text-white font-semibold">
                <Share className="w-3 h-3" /> Share
              </span>
              <span>lalu pilih</span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-white/15 text-white font-semibold">
                <PlusSquare className="w-3 h-3" /> Add to Home Screen
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
