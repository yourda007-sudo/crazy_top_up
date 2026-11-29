import React, { useState } from 'react';
import { CheckCircle2, Hourglass, RefreshCw, ShoppingBag } from 'lucide-react';
import { PublicRecentOrder, SiteSettingsConfig, StoreSupportConfig } from '../types/spin';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { triggerAppDownloadAction } from './PWAInstallButton';
import { soundEngine } from '../utils/sound';

const AVATAR_PALETTES = [
  'bg-[#e11d74]',
  'bg-[#4f46e5]',
  'bg-[#0f766e]',
  'bg-[#0284c7]',
  'bg-[#854d0e]',
  'bg-[#7c3aed]',
  'bg-[#16a34a]',
  'bg-[#d97706]',
];

function normalizeTgLink(raw?: string): string {
  const u = String(raw || '').trim();
  if (!u || u === '#') return 'https://t.me/crazy_top_up_24';
  if (u.startsWith('@')) return `https://t.me/${u.slice(1)}`;
  if (!/^https?:\/\//i.test(u)) return `https://${u}`;
  return u;
}

interface RecentOrdersLiveCardProps {
  recentOrders: PublicRecentOrder[];
  supportConfig: StoreSupportConfig;
  siteSettings?: SiteSettingsConfig;
  onRefresh: () => Promise<void> | void;
}

export const RecentOrdersLiveCard: React.FC<RecentOrdersLiveCardProps> = ({
  recentOrders,
  supportConfig,
  siteSettings,
  onRefresh,
}) => {
  const [refreshing, setRefreshing] = useState(false);
  const { isInstallable, install } = usePWAInstall();

  const handleRefresh = async () => {
    soundEngine.playClick();
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      window.setTimeout(() => setRefreshing(false), 500);
    }
  };

  const telegramHref = normalizeTgLink(siteSettings?.telegramChannel || supportConfig.telegram);

  return (
    <section className="mt-8 space-y-4">
      <div className="rounded-[24px] bg-white text-slate-900 border border-slate-200/90 shadow-lg overflow-hidden">
        {/* Card Header */}
        <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-slate-100 relative">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#fce7f3] text-[#e11d48] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[17px] font-black text-slate-900 leading-tight">
                  Recent Orders
                </h3>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-extrabold text-[#16a34a]">
                  <span className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse" />
                  <span>Live</span>
                  <svg
                    className="w-6 h-3 text-[#22c55e]"
                    viewBox="0 0 32 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M1 7h6l2.5-5 3.5 10 3-7 2 2h13" />
                  </svg>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              aria-label="Refresh recent orders"
              className="w-9 h-9 rounded-full bg-[#f8fafc] hover:bg-slate-100 border border-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <div className="mt-3 h-[2.5px] w-16 rounded-full bg-[#e11d48]" />
        </div>

        {/* Orders List */}
        <div className="divide-y divide-slate-100">
          {recentOrders.map((item, idx) => {
            const initial = (item.customerName || 'P').trim().charAt(0).toUpperCase() || 'P';
            const colorCls = AVATAR_PALETTES[idx % AVATAR_PALETTES.length];
            const isDone = item.status === 'Done';
            return (
              <div
                key={item.id || `ro-${idx}`}
                className="px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-full ${colorCls} text-white font-black text-base flex items-center justify-center shrink-0 shadow-xs`}
                  >
                    {initial}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-extrabold text-slate-900 truncate">
                      {item.customerName}
                    </div>
                    <div className="text-[12px] text-slate-500 font-medium truncate">
                      {item.packageLabel} - ৳{item.finalPrice}
                    </div>
                  </div>
                </div>

                {isDone ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ecfdf5] border border-[#bbf7d0] text-[#16a34a] text-[11px] font-extrabold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 fill-[#16a34a] text-white" />
                    <span>Done</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#fff7ed] border border-[#fed7aa] text-[#d97706] text-[11px] font-extrabold shrink-0">
                    <Hourglass className="w-3 h-3" />
                    <span>In Progress</span>
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Download App & Join Telegram Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            triggerAppDownloadAction({
              mode: siteSettings?.appDownloadMode,
              url: siteSettings?.appDownloadUrl,
              isInstallable,
              install,
              onFallbackGuide: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
            });
          }}
          className="rounded-2xl bg-white border border-slate-200 hover:border-sky-400 px-4 py-3 flex items-center gap-3 shadow-sm text-left cursor-pointer"
        >
          <span className="w-11 h-10 flex flex-col items-center justify-center gap-0.5 shrink-0">
            <svg className="w-6 h-6" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#00d2ff" d="M3.5 2.4c-.3.32-.5.82-.5 1.48v16.24c0 .66.2 1.16.5 1.48L12.6 12 3.5 2.4z" />
              <path fill="#00e676" d="M3.5 2.4c.3-.32.8-.38 1.38-.05l10.53 6.84L12.6 12 3.5 2.4z" />
              <path fill="#ffbc00" d="M15.41 9.19l3.7 2.13c.9.52.9 1.36 0 1.88l-3.7 1.61L12.6 12l2.81-2.81z" />
              <path fill="#ff3d54" d="M15.41 14.81L4.88 21.65c-.58.33-1.08.27-1.38-.05L12.6 12l2.81 2.81z" />
            </svg>
            <span className="text-[7.5px] font-bold text-slate-600 leading-none tracking-tight">
              Google Play
            </span>
          </span>
          <div className="min-w-0">
            <div className="text-[12.5px] font-black text-slate-900 truncate">
              Download Our Mobile App
            </div>
            <div className="text-[13px] font-black text-[#0f172a]">
              {siteSettings?.appDownloadMode === 'play_store'
                ? siteSettings?.appStoreLabel || 'Google Play →'
                : siteSettings?.appDownloadMode === 'direct_apk'
                ? 'Download App →'
                : 'Click Here →'}
            </div>
          </div>
        </button>

        <a
          href={telegramHref}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-2xl bg-white border border-slate-200 hover:border-sky-400 px-4 py-3 flex items-center gap-3 shadow-sm text-left"
        >
          <span className="w-10 h-10 rounded-full bg-[#2AABEE] text-white flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M21.5 3.2 2.7 10.6c-1 .4-1 1.2-.2 1.4l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.2-.5-1.8-1.2-1.5zM8.4 13l9.2-5.8c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2z"
              />
            </svg>
          </span>
          <div className="min-w-0">
            <div className="text-[12.5px] font-black text-slate-900 truncate">
              Giveway &amp; Offer Update
            </div>
            <div className="text-[13.5px] font-black text-[#2AABEE]">Join Telegram</div>
          </div>
        </a>
      </div>
    </section>
  );
};
