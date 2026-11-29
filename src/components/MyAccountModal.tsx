import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ClipboardList,
  Copy,
  DollarSign,
  FileText,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  Shield,
  Sparkles,
  Star,
  User,
  X,
  Youtube,
} from 'lucide-react';
import { OrderRecord, SiteSettingsConfig, StoreSupportConfig } from '../types/spin';
import { AuthUser } from './SignInModal';
import { soundEngine } from '../utils/sound';
import { BRONZE_WHITE_SILHOUETTE_URI, RANK_ICON_URIS } from '../data/rankIcons';

export interface RankTier {
  level: number;
  name: string;
  min: number;
  max: number | null;
  rangeLabel: string;
  subtitle: string;
  cardGrad: string;
  shieldFill: string;
  shieldRim: string;
  shieldCore: string;
}

export const RANK_JOURNEY: RankTier[] = [
  {
    level: 1,
    name: 'Bronze',
    min: 0,
    max: 100,
    rangeLabel: '0 - 100 Tk',
    subtitle: 'Start your journey from Bronze.',
    cardGrad:
      'radial-gradient(circle at 90% 88%, rgba(226, 152, 74, 0.56) 0%, rgba(196, 122, 52, 0.22) 38%, transparent 66%), radial-gradient(circle at 50% 20%, rgba(255, 206, 145, 0.14) 0%, transparent 46%), linear-gradient(148deg, #47250d 0%, #7a451c 52%, #b57034 100%)',
    shieldFill: '#8c4a1b',
    shieldRim: '#f2a86b',
    shieldCore: '#ffffff',
  },
  {
    level: 2,
    name: 'Silver',
    min: 101,
    max: 1000,
    rangeLabel: '101 - 1,000 Tk',
    subtitle: 'Silver members unlock priority delivery.',
    cardGrad: 'linear-gradient(135deg, #475569 0%, #64748b 50%, #334155 100%)',
    shieldFill: '#64748b',
    shieldRim: '#e2e8f0',
    shieldCore: '#f8fafc',
  },
  {
    level: 3,
    name: 'Gold',
    min: 1001,
    max: 5000,
    rangeLabel: '1,001 - 5,000 Tk',
    subtitle: 'Gold tier boosts your spin luck and savings.',
    cardGrad: 'linear-gradient(135deg, #b45309 0%, #d97706 50%, #78350f 100%)',
    shieldFill: '#d97706',
    shieldRim: '#fde047',
    shieldCore: '#fef9c3',
  },
  {
    level: 4,
    name: 'Platinum',
    min: 5001,
    max: 10000,
    rangeLabel: '5,001 - 10,000 Tk',
    subtitle: 'Platinum unlocks special top-up rates.',
    cardGrad: 'linear-gradient(135deg, #0369a1 0%, #0284c7 50%, #1e3a8a 100%)',
    shieldFill: '#0284c7',
    shieldRim: '#7dd3fc',
    shieldCore: '#f0f9ff',
  },
  {
    level: 5,
    name: 'Diamond',
    min: 10001,
    max: 25000,
    rangeLabel: '10,001 - 25,000 Tk',
    subtitle: 'Diamond members enjoy VIP discounts & perks.',
    cardGrad: 'linear-gradient(135deg, #6d28d9 0%, #9333ea 50%, #4c1d95 100%)',
    shieldFill: '#7c3aed',
    shieldRim: '#d8b4fe',
    shieldCore: '#faf5ff',
  },
  {
    level: 6,
    name: 'Heroic',
    min: 25001,
    max: 50000,
    rangeLabel: '25,001 - 50,000 Tk',
    subtitle: 'Heroic champions get elite priority access.',
    cardGrad: 'linear-gradient(135deg, #b91c1c 0%, #dc2626 50%, #7f1d1d 100%)',
    shieldFill: '#dc2626',
    shieldRim: '#fca5a5',
    shieldCore: '#fef2f2',
  },
  {
    level: 7,
    name: 'Master',
    min: 50001,
    max: 100000,
    rangeLabel: '50,001 - 100,000 Tk',
    subtitle: 'Master rank commands top store privileges.',
    cardGrad: 'linear-gradient(135deg, #c2410c 0%, #ea580c 50%, #7c2d12 100%)',
    shieldFill: '#ea580c',
    shieldRim: '#fdba74',
    shieldCore: '#fff7ed',
  },
  {
    level: 8,
    name: 'Grand Master',
    min: 100001,
    max: null,
    rangeLabel: '100,000+ Tk',
    subtitle: 'Grand Master — supreme Crazy_Top_Up (24) legend!',
    cardGrad: 'linear-gradient(135deg, #b45309 0%, #dc2626 52%, #581c87 100%)',
    shieldFill: '#b91c1c',
    shieldRim: '#facc15',
    shieldCore: '#fef08a',
  },
];

export function computeUserPin(seed: string): string {
  const s = (seed || 'guest').toLowerCase();
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const num = 100000 + (Math.abs(h) % 899999);
  return String(num);
}

export function getRankJourneyProgress(totalSpend: number) {
  const spend = Math.max(0, Math.round(totalSpend || 0));
  let current = RANK_JOURNEY[0];
  for (let i = RANK_JOURNEY.length - 1; i >= 0; i--) {
    if (spend >= RANK_JOURNEY[i].min) {
      current = RANK_JOURNEY[i];
      break;
    }
  }
  const next = RANK_JOURNEY.find((r) => r.level === current.level + 1) || null;
  let pct = 100;
  let needMore = 0;
  if (next && current.max !== null) {
    const span = Math.max(1, next.min - current.min);
    const done = Math.max(0, spend - current.min);
    pct = Math.max(1, Math.min(99, Math.round((done / span) * 100)));
    if (spend === 0) pct = 1;
    needMore = Math.max(0, next.min - spend);
  }
  return { spend, current, next, pct, needMore };
}

const RankShieldSvg: React.FC<{ tier: RankTier; size?: number; isJourneyCurrent?: boolean }> = ({
  tier,
  size = 34,
  isJourneyCurrent = false,
}) => {
  const lvl = Math.min(8, Math.max(1, Number(tier.level || 1)));
  const src =
    isJourneyCurrent && lvl === 1
      ? BRONZE_WHITE_SILHOUETTE_URI
      : RANK_ICON_URIS[lvl] || RANK_ICON_URIS[1];
  return (
    <img
      src={src}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      decoding="async"
      className="shrink-0 block object-contain pointer-events-none select-none"
      style={{
        width: size,
        height: size,
        filter: isJourneyCurrent
          ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))'
          : 'drop-shadow(0 2px 5px rgba(0,0,0,0.22))',
      }}
    />
  );
};

interface MyAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AuthUser | null;
  walletBalanceBdt: number;
  lifetimeSpendBdt: number;
  orders: OrderRecord[];
  supportConfig: StoreSupportConfig;
  siteSettings?: SiteSettingsConfig;
  onOpenAddMoney: () => void;
  onOpenSignIn: () => void;
  onSignOut: () => void;
  onRefresh?: () => void;
  onOpenBrandShowcase?: () => void;
}

export const MyAccountModal: React.FC<MyAccountModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  walletBalanceBdt,
  lifetimeSpendBdt,
  orders,
  supportConfig,
  siteSettings,
  onOpenAddMoney,
  onOpenSignIn,
  onSignOut,
  onRefresh,
  onOpenBrandShowcase,
}) => {
  const [copiedPin, setCopiedPin] = useState(false);
  const [spinningRefresh, setSpinningRefresh] = useState(false);

  const computed = useMemo(() => {
    const ordersSpend = orders.reduce((acc, o) => {
      if (o.status === 'Rejected') return acc;
      return acc + Number(o.finalPrice || 0);
    }, 0);
    const totalSpend = Math.max(Number(lifetimeSpendBdt || 0), ordersSpend);
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weeklySpend = orders.reduce((acc, o) => {
      if (o.status === 'Rejected') return acc;
      const t = new Date(o.createdAt || 0).getTime();
      return t >= weekAgo ? acc + Number(o.finalPrice || 0) : acc;
    }, 0);
    const progress = getRankJourneyProgress(totalSpend);
    const supportPin = currentUser
      ? computeUserPin(currentUser.identifier || currentUser.name)
      : '—';
    return { totalSpend, weeklySpend, progress, supportPin };
  }, [orders, lifetimeSpendBdt, currentUser]);

  if (!isOpen) return null;

  const { progress, weeklySpend, supportPin } = computed;
  const { current, next, pct, needMore } = progress;
  const displayName = currentUser?.name || 'Guest User';
  const displayEmail = currentUser?.identifier || 'Sign in to sync your account';
  const initial = displayName.trim().charAt(0).toUpperCase() || 'G';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/75 backdrop-blur-sm animate-modal-in">
      <div className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-[26px] bg-[#f1f5fb] text-slate-900 shadow-2xl border border-slate-200 p-3.5 sm:p-4 space-y-3.5">
        {/* Top Close Bar */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              My Account
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="w-8 h-8 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center shadow-sm cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 1. Profile + Wallet Balance Card */}
        <section className="rounded-[24px] bg-white border border-slate-200/80 shadow-sm p-4 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="relative shrink-0">
              {currentUser?.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-[68px] h-[68px] rounded-full object-cover border-[3px] border-purple-200 shadow-md"
                />
              ) : (
                <div className="w-[68px] h-[68px] rounded-full bg-gradient-to-br from-[#a855f7] to-[#7e22ce] border-[3px] border-purple-200 shadow-md flex items-center justify-center text-white text-2xl font-black">
                  {initial}
                </div>
              )}
              <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[19px] font-black text-slate-900 truncate">{displayName}</h2>
                {currentUser ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10.5px] font-bold text-emerald-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onClose();
                      onOpenSignIn();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10.5px] font-bold cursor-pointer"
                  >
                    <LogIn className="w-3 h-3" />
                    Sign In
                  </button>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-500 font-medium">
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) return;
                    navigator.clipboard?.writeText(supportPin).catch(() => {});
                    setCopiedPin(true);
                    window.setTimeout(() => setCopiedPin(false), 1600);
                  }}
                  className="inline-flex items-center gap-1 hover:text-slate-800 cursor-pointer"
                  title="Copy Support PIN"
                >
                  <Shield className="w-3 h-3 text-slate-400" />
                  <span>Support PIN: {copiedPin ? 'Copied!' : supportPin}</span>
                </button>
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3 h-3 text-slate-400 fill-slate-400" />
                  <span>{currentUser ? 'Verified Account' : 'Guest Session'}</span>
                </span>
              </div>

              <div className="mt-2 inline-flex items-center gap-2 rounded-xl bg-[#f8fafc] border border-slate-200/80 px-2.5 py-1.5">
                <RankShieldSvg tier={current} size={26} />
                <div className="leading-tight">
                  <div className="text-[11.5px] font-extrabold text-slate-800">
                    {current.name} Member
                  </div>
                  <div className="text-[10px] text-slate-400 font-semibold">
                    Level {current.level} / Current Rank
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Wallet Balance Box */}
          <div className="rounded-2xl bg-[#f8fbff] border border-slate-200/80 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Wallet Balance</span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSpinningRefresh(true);
                  onRefresh?.();
                  window.setTimeout(() => setSpinningRefresh(false), 600);
                }}
                aria-label="Refresh balance"
                className="w-7 h-7 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center shadow-sm cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${spinningRefresh ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="text-base font-bold text-slate-500">Tk</span>
              <span className="text-3xl font-black text-slate-900 font-mono-num">
                {walletBalanceBdt}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
                onOpenAddMoney();
              }}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#1d4ed8] to-[#0284c7] hover:from-[#1e40af] hover:to-[#0369a1] text-white text-sm font-extrabold shadow-md shadow-blue-600/20 cursor-pointer"
            >
              Add Money
            </button>
          </div>
        </section>

        {/* 2. Current Rank Gradient Card (with diagonal sheen animation) */}
        <section
          className="rank-hero-sheen rounded-[20px] px-[18px] pt-[26px] pb-[20px] text-white shadow-[0_10px_26px_rgba(68,34,10,0.24)] border border-white/15 text-center"
          style={{ background: current.cardGrad }}
        >
          <div className="flex items-center justify-center gap-3.5 mb-3.5">
            <div className="w-[82px] h-[82px] rounded-full bg-[radial-gradient(circle_at_50%_45%,rgba(255,195,130,0.14)_0%,rgba(0,0,0,0.18)_100%)] border border-white/28 flex items-center justify-center shadow-[0_0_26px_rgba(245,175,95,0.22),inset_0_1px_6px_rgba(255,255,255,0.14)]">
              <RankShieldSvg tier={current} size={62} />
            </div>
            <span className="text-[13px] font-medium text-white/90">Level {current.level}</span>
          </div>

          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.15em] text-white/78">
              CURRENT RANK
            </div>
            <h3 className="text-[29px] font-extrabold leading-tight mt-1">{current.name}</h3>
            <p className="text-[13px] text-white/88 mt-1 mb-[18px]">{current.subtitle}</p>
          </div>

          <div>
            <div className="flex items-center justify-between text-[12px] font-semibold text-white/95 mb-[7px]">
              <span>{current.rangeLabel}</span>
              <span>{pct}%</span>
            </div>
            <div className="relative h-1.5 w-full rounded-full bg-white/20 overflow-visible mb-[9px]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-200 transition-all"
                style={{ width: `${pct}%` }}
              />
              <span
                className="absolute top-1/2 -translate-y-1/2 w-[11px] h-[11px] rounded-full bg-[#facc15] border-2 border-white shadow z-10"
                style={{ left: pct <= 3 ? '0px' : `calc(${Math.min(96, pct)}% - 5px)` }}
              />
              <span
                className="absolute right-0 top-1/2 -translate-y-1/2 w-[5px] h-[9px] rounded-full bg-white/85"
                aria-hidden="true"
              />
            </div>
            <p className="text-[12px] text-white/92 mb-4">
              {next ? (
                <>
                  Need only <strong className="font-bold">{needMore} Tk</strong> to unlock{' '}
                  <strong className="font-bold">{next.name}</strong>
                </>
              ) : (
                <strong className="font-bold">Grand Master maximum rank unlocked!</strong>
              )}
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.09] border border-white/[0.22] p-[15px] text-left flex items-start gap-[13px]">
            <div className="w-[38px] h-[38px] rounded-[11px] bg-[rgba(255,212,130,0.24)] flex items-center justify-center shrink-0 text-[#fef3c7]">
              <Sparkles className="w-[18px] h-[18px]" />
            </div>
            <div>
              <div className="text-[13.5px] font-bold text-white">
                Unlock More Premium Products
              </div>
              <p className="text-[11.8px] text-white/85 leading-[1.48] mt-1">
                Top up more to increase your Total Spend and Rank, then unlock premium products,
                low-rate topups, verified profile icons, and future VIP benefits.
              </p>
            </div>
          </div>
        </section>

        {/* 3. 2x2 Stats Grid */}
        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white border border-[#eef2f7] shadow-[0_2px_10px_rgba(15,23,42,0.035)] px-4 py-[15px] flex items-center gap-3.5">
            <div className="w-6 h-6 text-[#1d4ed8] flex items-center justify-center shrink-0">
              <ClipboardList className="w-[19px] h-[19px]" />
            </div>
            <div>
              <div className="text-[10.5px] font-semibold text-slate-500 uppercase tracking-[0.04em]">
                ORDERS
              </div>
              <div className="text-base font-extrabold text-slate-900 font-mono-num mt-0.5">
                {orders.length}
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#eef2f7] shadow-[0_2px_10px_rgba(15,23,42,0.035)] px-4 py-[15px] flex items-center gap-3.5">
            <div className="w-6 h-6 text-[#d97706] flex items-center justify-center shrink-0">
              <DollarSign className="w-[19px] h-[19px]" />
            </div>
            <div>
              <div className="text-[10.5px] font-semibold text-slate-500 uppercase tracking-[0.04em]">
                TOTAL SPEND
              </div>
              <div className="text-base font-extrabold text-slate-900 font-mono-num mt-0.5">
                {computed.totalSpend} Tk
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#eef2f7] shadow-[0_2px_10px_rgba(15,23,42,0.035)] px-4 py-[15px] flex items-center gap-3.5">
            <div className="w-6 h-6 text-[#ef4444] flex items-center justify-center shrink-0">
              <Calendar className="w-[19px] h-[19px]" />
            </div>
            <div>
              <div className="text-[10.5px] font-semibold text-slate-500 uppercase tracking-[0.04em]">
                WEEKLY SPEND
              </div>
              <div className="text-base font-extrabold text-slate-900 font-mono-num mt-0.5">
                {weeklySpend} Tk
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#eef2f7] shadow-[0_2px_10px_rgba(15,23,42,0.035)] px-4 py-[15px] flex items-center gap-3.5">
            <div className="w-6 h-6 text-[#10b981] flex items-center justify-center shrink-0">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <polygon points="12 2 14.8 7 20.5 7 17.6 12 20.5 17 14.8 17 12 22 9.2 17 3.5 17 6.4 12 3.5 7 9.2 7" />
              </svg>
            </div>
            <div>
              <div className="text-[10.5px] font-semibold text-slate-500 uppercase tracking-[0.04em]">
                RANK
              </div>
              <div className="text-base font-extrabold text-slate-900 mt-0.5">{current.name}</div>
            </div>
          </div>
        </section>

        {/* 4. Rank Journey: Your Path (1/8) */}
        <section className="rounded-[22px] bg-white border border-[#eef2f7] shadow-[0_4px_18px_rgba(15,23,42,0.04)] px-4 py-5 space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#1e40af]">
                RANK JOURNEY
              </div>
              <h3 className="text-[19px] font-extrabold text-slate-900 leading-tight mt-0.5">
                Your Path
              </h3>
            </div>
            <span className="text-[15px] font-semibold text-[#2563eb]">{current.level}/8</span>
          </div>

          <div className="relative space-y-[9px]">
            <div
              className="pointer-events-none absolute left-[35px] top-8 bottom-8 w-[2px] bg-gradient-to-b from-blue-300 via-[#d8e1ec] to-slate-200"
              aria-hidden="true"
            />
            {RANK_JOURNEY.map((tier) => {
              const isCurrent = tier.level === current.level;
              const isUnlocked = tier.level < current.level;
              const isGoldSubtleRow = !isCurrent && tier.level === 3;
              return (
                <div
                  key={tier.level}
                  className={`relative flex items-center justify-between gap-2 rounded-2xl transition-colors ${
                    isCurrent
                      ? 'bg-[#eff5ff] border border-[#e2ecfc] border-l-[3px] border-l-[#2563eb] py-3 pr-3.5 pl-[10px] shadow-[0_4px_14px_rgba(37,99,235,0.05)]'
                      : isGoldSubtleRow
                      ? 'bg-[#f8fafc] border border-transparent py-[11px] px-3.5'
                      : 'border border-transparent hover:bg-slate-50 py-[11px] px-3.5'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`relative z-10 rounded-full flex items-center justify-center shrink-0 ${
                        isCurrent
                          ? 'w-[46px] h-[46px] bg-[#2563eb] shadow-[0_0_0_6px_rgba(59,130,246,0.14),0_6px_14px_rgba(37,99,235,0.28)]'
                          : 'w-[42px] h-[42px] bg-white border border-[#eef2f7] shadow-[0_2px_6px_rgba(15,23,42,0.04)]'
                      }`}
                    >
                      <RankShieldSvg tier={tier} size={isCurrent ? 26 : 36} isJourneyCurrent={isCurrent} />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[14.5px] font-bold truncate leading-snug ${
                          isCurrent ? 'text-[#2563eb]' : 'text-slate-900'
                        }`}
                      >
                        {tier.name}
                      </div>
                      <div className="text-[12px] text-slate-500 font-medium mt-0.5">
                        {tier.rangeLabel}
                      </div>
                    </div>
                  </div>

                  {isCurrent ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-[5px] rounded-full bg-[#e8f1ff] border border-[#d4e4ff] text-[11.5px] font-semibold text-[#2563eb] shrink-0">
                      <Check className="w-3 h-3 stroke-[2.6]" />
                      Current
                    </span>
                  ) : isUnlocked ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-[5px] rounded-full bg-emerald-50 border border-emerald-200 text-[11.5px] font-semibold text-emerald-600 shrink-0">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                      Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-[5px] rounded-full bg-[#f8fafc] border border-[#e6ebf2] text-[11.5px] font-semibold text-slate-600 shrink-0">
                      <Lock className="w-3 h-3" />
                      Locked
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Account User Information Card */}
        <section className="rounded-[24px] bg-white border border-slate-200/80 shadow-sm p-4 space-y-3">
          <div>
            <div className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-blue-600">
              ACCOUNT
            </div>
            <h3 className="text-[18px] font-black text-slate-900 mt-0.5">User Information</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-[#f8fbff] border border-slate-200/70 p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  NAME
                </div>
                <div className="text-xs font-extrabold text-slate-900 truncate">{displayName}</div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#f8fbff] border border-slate-200/70 p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  PHONE
                </div>
                <div className="text-xs font-extrabold text-slate-700 truncate">
                  {/^\+?\d{7,15}$/.test(currentUser?.identifier || '')
                    ? currentUser?.identifier
                    : 'Not added'}
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#f8fbff] border border-slate-200/70 p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  EMAIL
                </div>
                <div className="text-xs font-extrabold text-slate-900 truncate">{displayEmail}</div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#f8fbff] border border-slate-200/70 p-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">
                  USER ID
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black text-slate-900 font-mono-num">
                    {supportPin}
                  </span>
                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(supportPin).catch(() => {});
                        setCopiedPin(true);
                        window.setTimeout(() => setCopiedPin(false), 1600);
                      }}
                      aria-label="Copy User ID"
                      className="text-slate-400 hover:text-blue-600 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {currentUser && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
                onSignOut();
              }}
              className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </section>

        {/* 6. Notice & Contact Us Footer */}
        {(() => {
          const normUrl = (raw?: string, isTg?: boolean) => {
            const u = String(raw || '').trim();
            if (!u || u === '#') return '';
            if (isTg && u.startsWith('@')) return `https://t.me/${u.slice(1)}`;
            if (!/^https?:\/\//i.test(u)) return `https://${u}`;
            return u;
          };
          const brandName = siteSettings?.siteName || 'Crazy_Top_Up (24)';
          const brandLogo = siteSettings?.logoUrl || '/Main logo.jpg';
          const tgUrl = normUrl(siteSettings?.telegramChannel || supportConfig.telegram, true) || 'https://t.me/crazy_top_up_24';
          const ytUrl = normUrl(siteSettings?.youtubeChannel, false) || tgUrl;
          const helplineTitle = siteSettings?.helplineTitle || 'Telegram HelpLine';
          const helplineHours = siteSettings?.helplineHours || 'সকাল ৮টা থেকে রাত ১২টা';
          const noticeTitle = siteSettings?.footerNoticeTitle || 'নোটিশ:';
          const noticeText = siteSettings?.footerNoticeText || 'কোন সমস্যায় পড়লে Telegram এ যোগাযোগ করবেন। তাহলে দ্রুত সমাধান পেয়ে যাবেন।';
          return (
            <section className="pt-2 pb-1 space-y-3 text-slate-600">
              <div className="flex items-center gap-2.5">
                <img
                  src={brandLogo}
                  alt={brandName}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/Main logo.jpg';
                  }}
                  className="w-8 h-8 rounded-full object-cover border border-slate-300"
                />
                <span className="text-base font-black text-slate-900">{brandName}</span>
              </div>

              <p className="text-xs font-extrabold text-slate-800">
                {brandName} | Trusted by Gamers, Loved by Everyone.
              </p>

              <div className="text-xs text-slate-500 leading-relaxed">
                <strong className="text-slate-700">{noticeTitle}</strong> {noticeText}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={ytUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-white border border-slate-200 py-2.5 px-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-800 shadow-xs hover:border-slate-300"
                >
                  <Youtube className="w-4 h-4 text-red-600" />
                  <span>YouTube</span>
                </a>
                <a
                  href={tgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-white border border-slate-200 py-2.5 px-3 flex items-center justify-center gap-2 text-xs font-bold text-slate-800 shadow-xs hover:border-slate-300"
                >
                  <span className="w-4 h-4 rounded-full bg-[#2AABEE] text-white flex items-center justify-center shrink-0">
                    <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" clipRule="evenodd" d="M21.5 3.2 2.7 10.6c-1 .4-1 1.2-.2 1.4l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.2-.5-1.8-1.2-1.5zM8.4 13l9.2-5.8c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2z" />
                    </svg>
                  </span>
                  <span>Telegram</span>
                </a>
              </div>

              <div className="pt-1">
                <h4 className="text-sm font-black text-slate-900 mb-2">Contact Us</h4>
                <a
                  href={tgUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-2xl bg-white border border-slate-200 p-3.5 flex items-center gap-3 shadow-xs hover:border-sky-300"
                >
                  <span className="w-10 h-10 rounded-full bg-[#2AABEE] text-white flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" clipRule="evenodd" d="M21.5 3.2 2.7 10.6c-1 .4-1 1.2-.2 1.4l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.2-.5-1.8-1.2-1.5zM8.4 13l9.2-5.8c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2z" />
                    </svg>
                  </span>
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1">
                      <span>{helplineTitle}</span>
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#0088cc" d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.67-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.34 2.19c-1.39-.46-2.9-.2-3.91.81s-1.27 2.52-.81 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.27 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z" />
                        <polygon fill="#ffffff" points="9.65 16.4 5.8 12.55 7.2 11.15 9.65 13.6 16.8 6.45 18.2 7.85" />
                      </svg>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{helplineHours}</div>
                  </div>
                </a>
              </div>

              <div className="text-center text-[11px] text-slate-400 pt-2">
                All Rights Reserved |{' '}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                    onOpenBrandShowcase?.();
                  }}
                  className="font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  {brandName}
                </button>
              </div>
            </section>
          );
        })()}
      </div>
    </div>
  );
};
