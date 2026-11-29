import React, { useState } from 'react';
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallGuideModalProps {
  isOpen: boolean;
  isIOS: boolean;
  logoUrl?: string;
  siteName?: string;
  onClose: () => void;
}

function normalizeDownloadUrl(raw?: string): string {
  const u = String(raw || '').trim();
  if (!u || u === '#') return '';
  if (!/^https?:\/\//i.test(u) && !u.startsWith('/')) return `https://${u}`;
  return u;
}

export function triggerAppDownloadAction(options: {
  mode?: 'auto' | 'play_store' | 'direct_apk';
  url?: string;
  isInstallable?: boolean;
  install?: () => Promise<boolean>;
  onFallbackGuide?: () => void;
}) {
  const mode = options.mode || 'auto';
  const cleanUrl = normalizeDownloadUrl(options.url);
  const triggerAnchor = (href: string, download: boolean) => {
    const a = document.createElement('a');
    a.href = href;
    if (download) {
      a.setAttribute('download', '');
    } else {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  if (mode === 'play_store' && cleanUrl) {
    triggerAnchor(cleanUrl, false);
    return;
  }
  if (mode === 'direct_apk' && cleanUrl) {
    triggerAnchor(cleanUrl, true);
    return;
  }
  if (options.isInstallable && options.install) {
    void options.install().then((ok) => {
      if (!ok) {
        if (cleanUrl) triggerAnchor(cleanUrl, /\.apk(\?|$)/i.test(cleanUrl));
        else options.onFallbackGuide?.();
      }
    });
    return;
  }
  if (cleanUrl) {
    triggerAnchor(cleanUrl, /\.apk(\?|$)/i.test(cleanUrl));
    return;
  }
  options.onFallbackGuide?.();
}

const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  isOpen,
  isIOS,
  logoUrl,
  siteName,
  onClose,
}) => {
  if (!isOpen) return null;
  const brandName = siteName || 'Crazy_top_up (24)';
  const brandLogo = logoUrl || '/pwa-192x192.png';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Install Web App"
    >
      <div className="relative w-full max-w-sm rounded-2xl border border-slate-700 bg-[#121923] p-6 shadow-2xl animate-modal-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <img
            src={brandLogo}
            alt={brandName}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/pwa-192x192.png';
            }}
            className="w-12 h-12 rounded-xl object-cover border border-amber-400/40 shadow-md shrink-0"
          />
          <div>
            <h3 className="text-base font-extrabold text-white leading-tight">
              Install {brandName}
            </h3>
            <p className="text-[11px] text-emerald-300 font-semibold mt-0.5">
              Fast launch • Full-screen • Offline catalog
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-3 text-xs text-slate-200">
          {isIOS ? (
            <>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                  1
                </span>
                <p className="leading-relaxed">
                  Tap the <strong className="text-amber-300 inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 inline" /> Share</strong> button in Safari&apos;s toolbar.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                  2
                </span>
                <p className="leading-relaxed">
                  Scroll down and tap <strong className="text-amber-300 inline-flex items-center gap-1"><PlusSquare className="w-3.5 h-3.5 inline" /> Add to Home Screen</strong>, then tap <strong>Add</strong>.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                  1
                </span>
                <p className="leading-relaxed">
                  Open the browser menu (<strong className="text-amber-300 inline-flex items-center"><MoreVertical className="w-3.5 h-3.5 inline" /></strong>) or look for the install icon in the address bar.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 font-bold text-[11px] flex items-center justify-center shrink-0">
                  2
                </span>
                <p className="leading-relaxed">
                  Tap <strong className="text-amber-300">Install App</strong> or <strong className="text-amber-300">Add to Home Screen</strong> to install directly.
                </p>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
};

interface PWAInstallProps {
  appDownloadMode?: 'auto' | 'play_store' | 'direct_apk';
  appDownloadUrl?: string;
  logoUrl?: string;
  siteName?: string;
}

export const PWAInstallButton: React.FC<PWAInstallProps> = ({
  appDownloadMode = 'auto',
  appDownloadUrl = '',
  logoUrl,
  siteName,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  const hasExternalUrl = Boolean(normalizeDownloadUrl(appDownloadUrl)) && appDownloadMode !== 'auto';
  if (isInstalled && !hasExternalUrl) return null;

  const handleClick = () => {
    triggerAppDownloadAction({
      mode: appDownloadMode,
      url: appDownloadUrl,
      isInstallable,
      install,
      onFallbackGuide: () => setShowGuideModal(true),
    });
  };

  if (isInstallable || hasExternalUrl) {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/45 text-emerald-300 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title={`Install ${siteName || 'Crazy_top_up (24)'} App`}
      >
        <Download className="w-3.5 h-3.5" />
        <span>{appDownloadMode === 'direct_apk' ? 'Download App' : 'Install App'}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title={`Install ${siteName || 'Crazy_top_up (24)'} App`}
      >
        <Smartphone className="w-3.5 h-3.5 text-sky-400" />
        <span className="hidden lg:inline">Install App</span>
        <span className="lg:hidden">App</span>
      </button>

      <InstallGuideModal
        isOpen={showGuideModal}
        isIOS={isIOS}
        logoUrl={logoUrl}
        siteName={siteName}
        onClose={() => setShowGuideModal(false)}
      />
    </>
  );
};

export const PWAInstallBanner: React.FC<PWAInstallProps> = ({
  appDownloadMode = 'auto',
  appDownloadUrl = '',
  logoUrl,
  siteName,
}) => {
  const { isInstallable, isInstalled, isIOS, bannerDismissed, dismissBanner, install } =
    usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled || bannerDismissed) return null;

  const brandName = siteName || 'Crazy_top_up (24)';
  const brandLogo = logoUrl || '/pwa-192x192.png';

  const handleAction = () => {
    triggerAppDownloadAction({
      mode: appDownloadMode,
      url: appDownloadUrl,
      isInstallable,
      install,
      onFallbackGuide: () => setShowGuideModal(true),
    });
  };

  return (
    <>
      <div
        className="fixed bottom-4 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-[440px] z-40 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 shadow-[0_12px_30px_rgba(15,23,42,0.16)] animate-modal-in"
        role="region"
        aria-label="Install App"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-[#e8f1ff] text-[#1d4ed8] flex items-center justify-center shrink-0">
            <Download className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-extrabold text-slate-900 leading-tight truncate">
              Install App
            </div>
            <p className="text-[11px] font-medium text-slate-500 truncate mt-0.5">
              Install the app for better experience!
            </p>
          </div>
          <button
            type="button"
            onClick={handleAction}
            className="px-3.5 py-2 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            Install
          </button>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss install banner"
            className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <InstallGuideModal
        isOpen={showGuideModal}
        isIOS={isIOS}
        logoUrl={brandLogo}
        siteName={brandName}
        onClose={() => setShowGuideModal(false)}
      />
    </>
  );
};
