import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { X, Volume2, VolumeX, Sparkles, Gift, Ticket, CheckCircle2, ArrowRight, RotateCw, History, Clock, Lock, LogIn, Flame, Crown } from 'lucide-react';
import { GOLDEN_WHEEL_WEDGES, REGULAR_WHEEL_WEDGES, SCRATCH_REWARDS, VIP_RANKS } from '../data/spinData';
import { LiveWinnerItem, MysteryBoxItem, RewardType, SpinHistoryEntry, SpinTab, StreakInfo, VipSpendStatus, WheelWedge, WonOffer } from '../types/spin';
import { soundEngine } from '../utils/sound';
import { SpinWheel } from './SpinWheel';
import { ScratchCardPanel } from './ScratchCardPanel';
import { BoxesVaultPanel } from './BoxesVaultPanel';
import { MarqueeTrack } from './MarqueeTrack';

const VIP_MEDAL_PALETTES: Record<
  VipSpendStatus['rank'],
  {
    rimStops: [string, string, string, string];
    innerStops: [string, string, string];
    crownFill: string;
    crownStroke: string;
    vipText: string;
    multClass: string;
    ribbonClass: string;
    glowClass: string;
  }
> = {
  Bronze: {
    rimStops: ['#fff7ed', '#fed7aa', '#ea8c55', '#9a3412'],
    innerStops: ['#3a2012', '#1b0e08', '#0f0704'],
    crownFill: '#fde68a',
    crownStroke: '#78350f',
    vipText: '#fff7dc',
    multClass: 'text-[#fbbf24]',
    ribbonClass: 'from-[#ef4444] to-[#991b1b]',
    glowClass: 'drop-shadow-[0_4px_8px_rgba(0,0,0,0.8)]',
  },
  Silver: {
    rimStops: ['#ffffff', '#e2e8f0', '#94a3b8', '#475569'],
    innerStops: ['#1e293b', '#0f172a', '#060911'],
    crownFill: '#e0f2fe',
    crownStroke: '#334155',
    vipText: '#f8fafc',
    multClass: 'text-sky-300',
    ribbonClass: 'from-[#38bdf8] to-[#0369a1]',
    glowClass: 'drop-shadow-[0_4px_10px_rgba(148,163,184,0.45)]',
  },
  Gold: {
    rimStops: ['#fffbeb', '#fef08a', '#eab308', '#854d0e'],
    innerStops: ['#422006', '#1f1003', '#0d0601'],
    crownFill: '#fef08a',
    crownStroke: '#713f12',
    vipText: '#fef9c3',
    multClass: 'text-yellow-300',
    ribbonClass: 'from-[#f59e0b] to-[#991b1b]',
    glowClass: 'drop-shadow-[0_4px_12px_rgba(250,204,21,0.55)]',
  },
  Diamond: {
    rimStops: ['#ecfeff', '#67e8f9', '#0284c7', '#312e81'],
    innerStops: ['#1e1b4b', '#0c1438', '#050816'],
    crownFill: '#a5f3fc',
    crownStroke: '#1e3a8a',
    vipText: '#e0f2fe',
    multClass: 'text-cyan-300',
    ribbonClass: 'from-[#22d3ee] to-[#4f46e5]',
    glowClass: 'drop-shadow-[0_4px_14px_rgba(34,211,238,0.65)]',
  },
};

const REWARD_TYPE_LABELS: Record<RewardType, { label: string; badgeClass: string }> = {
  percent_discount: {
    label: '% Discount',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
  },
  flat_discount: {
    label: 'Cash Voucher',
    badgeClass: 'bg-pink-500/15 text-pink-300 border-pink-400/35',
  },
  bonus_percent: {
    label: 'Bonus Credits',
    badgeClass: 'bg-lime-500/15 text-lime-300 border-lime-400/35',
  },
  mystery_box: {
    label: 'Mystery Box',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-400/35',
  },
  scratcher: {
    label: 'Scratch Card',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  },
};

interface SpinAndWinModalProps {
  isOpen: boolean;
  isSignedIn: boolean;
  hasSpunToday: boolean;
  activeTab: SpinTab;
  onTabChange: (tab: SpinTab) => void;
  onClose: () => void;
  onRequireSignIn: () => void;
  spins: number;
  goldenSpins: number;
  scratchers: number;
  vipMultiplier: number;
  vipStatus?: VipSpendStatus;
  vipModalOpenTrigger?: number;
  totalSpinsPerformed?: number;
  boxes: MysteryBoxItem[];
  offers: WonOffer[];
  spinHistory?: SpinHistoryEntry[];
  activeOfferId: string | null;
  recentOfferIds?: string[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRegularSpinStart: () => void;
  onGoldenSpinStart: () => void;
  onRequestServerSpin?: (isGolden: boolean) => Promise<number | null>;
  onWheelWin: (wedge: WheelWedge, isGolden: boolean) => WonOffer | MysteryBoxItem | 'scratcher';
  onScratchWin: (reward: (typeof SCRATCH_REWARDS)[number]) => Promise<WonOffer | null> | WonOffer;
  onOpenBox: (boxId: string) => Promise<WonOffer | null> | WonOffer | null;
  onApplyOffer: (offerId: string) => void;
  onGoToStoreForSpins: () => void;
  streak?: StreakInfo;
  recentWinners?: LiveWinnerItem[];
}

function formatCountdownToMidnight(): string {
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((nextMidnight.getTime() - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}h : ${m}m : ${s}s`;
}

export const SpinAndWinModal: React.FC<SpinAndWinModalProps> = ({
  isOpen,
  isSignedIn,
  hasSpunToday,
  activeTab,
  onTabChange,
  onClose,
  onRequireSignIn,
  spins,
  goldenSpins,
  scratchers,
  vipMultiplier,
  vipStatus,
  vipModalOpenTrigger = 0,
  totalSpinsPerformed = 0,
  boxes,
  offers,
  spinHistory = [],
  activeOfferId,
  recentOfferIds = [],
  soundEnabled,
  onToggleSound,
  onRegularSpinStart,
  onGoldenSpinStart,
  onRequestServerSpin,
  onWheelWin,
  onScratchWin,
  onOpenBox,
  onApplyOffer,
  onGoToStoreForSpins,
  streak,
  recentWinners = [],
}) => {
  const [winResult, setWinResult] = useState<{
    wedge: WheelWedge;
    wonOffer?: WonOffer;
    wonBox?: MysteryBoxItem;
    isScratcher?: boolean;
  } | null>(null);

  const [openedBoxReward, setOpenedBoxReward] = useState<WonOffer | null>(null);
  const [isGoldenMode, setIsGoldenMode] = useState(false);
  const [showNoSpinsModal, setShowNoSpinsModal] = useState(false);
  const [showHistoryPanel, setShowHistoryPanel] = useState(false);
  const [showVipModal, setShowVipModal] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);
  const [showDailyLimitModal, setShowDailyLimitModal] = useState(false);
  const [countdownText, setCountdownText] = useState<string>(() => formatCountdownToMidnight());

  const showingGolden = activeTab === 'spin' && isGoldenMode;
  const showingRegularSpin = activeTab === 'spin' && !isGoldenMode;

  const activeVip: VipSpendStatus = vipStatus ?? {
    rank:
      vipMultiplier >= 4
        ? 'Diamond'
        : vipMultiplier === 3
        ? 'Gold'
        : vipMultiplier === 2
        ? 'Silver'
        : 'Bronze',
    multiplier: vipMultiplier,
    lifetimeSpendBdt: 0,
    discountPercent:
      vipMultiplier >= 4 ? 7 : vipMultiplier === 3 ? 4 : vipMultiplier === 2 ? 2 : 0,
    nextRank:
      vipMultiplier >= 4
        ? null
        : vipMultiplier === 3
        ? 'Diamond'
        : vipMultiplier === 2
        ? 'Gold'
        : 'Silver',
    nextThresholdBdt:
      vipMultiplier >= 4 ? 8000 : vipMultiplier === 3 ? 8000 : vipMultiplier === 2 ? 3000 : 1000,
    progressPercent: 0,
  };
  const vipPalette = VIP_MEDAL_PALETTES[activeVip.rank] ?? VIP_MEDAL_PALETTES.Bronze;

  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiInstanceRef = useRef<confetti.CreateTypes | null>(null);
  const particleTimersRef = useRef<number[]>([]);

  const clearParticleTimers = useCallback(() => {
    particleTimersRef.current.forEach((id) => window.clearTimeout(id));
    particleTimersRef.current = [];
  }, []);

  useEffect(() => {
    if (!isOpen) {
      clearParticleTimers();
      confettiInstanceRef.current?.reset();
      confettiInstanceRef.current = null;
      return;
    }
    if (confettiCanvasRef.current) {
      confettiInstanceRef.current = confetti.create(confettiCanvasRef.current, {
        resize: true,
        useWorker: false,
      });
    }
    return () => {
      clearParticleTimers();
      confettiInstanceRef.current?.reset();
      confettiInstanceRef.current = null;
    };
  }, [isOpen, clearParticleTimers]);

  useEffect(() => {
    if (isSignedIn) {
      setShowAuthPrompt(false);
    }
  }, [isSignedIn]);

  useEffect(() => {
    if (vipModalOpenTrigger > 0) {
      setShowVipModal(true);
    }
  }, [vipModalOpenTrigger]);

  useEffect(() => {
    if (!isOpen || !isSignedIn || !hasSpunToday) return;
    setCountdownText(formatCountdownToMidnight());
    const id = window.setInterval(() => {
      setCountdownText(formatCountdownToMidnight());
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, isSignedIn, hasSpunToday]);

  const fireHighValueCelebration = useCallback(
    (isJackpot: boolean) => {
      if (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ) {
        return;
      }

      const fire = confettiInstanceRef.current;
      if (!fire) return;

      clearParticleTimers();
      const goldPalette = ['#facc15', '#fde047', '#f59e0b', '#ffffff', '#38bdf8'];
      const jackpotPalette = ['#facc15', '#ef4444', '#ec4899', '#38bdf8', '#a855f7', '#ffffff'];

      if (isJackpot) {
        // Multi-burst firework finale for Jackpot / Legendary wins
        const burstOffsets = [0, 260, 540, 880, 1220];
        burstOffsets.forEach((delay, idx) => {
          const timerId = window.setTimeout(() => {
            const originX = idx === 0 ? 0.5 : idx % 2 === 1 ? 0.24 + Math.random() * 0.14 : 0.62 + Math.random() * 0.14;
            const originY = idx === 0 ? 0.48 : 0.24 + Math.random() * 0.22;
            fire({
              particleCount: idx === 0 ? 85 : 55,
              spread: idx === 0 ? 95 : 75,
              startVelocity: idx === 0 ? 44 : 36,
              ticks: 130,
              gravity: 0.85,
              scalar: 1.05,
              origin: { x: originX, y: originY },
              colors: jackpotPalette,
              disableForReducedMotion: true,
            });
          }, delay);
          particleTimersRef.current.push(timerId);
        });
      } else {
        // Dual side cannons + center gold burst for high-value rewards
        fire({
          particleCount: 55,
          angle: 60,
          spread: 60,
          startVelocity: 45,
          origin: { x: 0.12, y: 0.65 },
          colors: goldPalette,
          disableForReducedMotion: true,
        });
        fire({
          particleCount: 55,
          angle: 120,
          spread: 60,
          startVelocity: 45,
          origin: { x: 0.88, y: 0.65 },
          colors: goldPalette,
          disableForReducedMotion: true,
        });
        const centerTimer = window.setTimeout(() => {
          fire({
            particleCount: 45,
            spread: 80,
            startVelocity: 32,
            origin: { x: 0.5, y: 0.45 },
            colors: goldPalette,
            disableForReducedMotion: true,
          });
        }, 180);
        particleTimersRef.current.push(centerTimer);
      }
    },
    [clearParticleTimers]
  );

  if (!isOpen) return null;

  const unopenedBoxCount = boxes.filter((b) => !b.opened).length;

  const isHighValueWedge = (wedge: WheelWedge, isGolden: boolean) => {
    if (wedge.color === 'red') return { high: true, jackpot: true };
    if (wedge.rewardType === 'percent_discount' && wedge.value >= 25) {
      return { high: true, jackpot: wedge.value >= 75 };
    }
    if (wedge.rewardType === 'flat_discount' && wedge.value >= 150) {
      return { high: true, jackpot: wedge.value >= 300 };
    }
    if (wedge.rewardType === 'bonus_percent' && wedge.value >= 35) {
      return { high: true, jackpot: wedge.value >= 100 };
    }
    if (wedge.rewardType === 'mystery_box' && wedge.value >= 2) {
      return { high: true, jackpot: wedge.value >= 3 };
    }
    if (isGolden) {
      return { high: true, jackpot: false };
    }
    return { high: false, jackpot: false };
  };

  const handleWheelComplete = (wedge: WheelWedge, isGolden: boolean) => {
    const res = onWheelWin(wedge, isGolden);
    const { jackpot } = isHighValueWedge(wedge, isGolden);
    fireHighValueCelebration(jackpot);

    if (res === 'scratcher') {
      setWinResult({ wedge, isScratcher: true });
    } else if ('tier' in res) {
      setWinResult({ wedge, wonBox: res });
    } else {
      setWinResult({ wedge, wonOffer: res });
    }
  };

  const handleBoxCrack = async (boxId: string): Promise<WonOffer | null> => {
    if (!isSignedIn) {
      soundEngine.playClick();
      setShowAuthPrompt(true);
      return null;
    }
    const targetBox = boxes.find((b) => b.id === boxId);
    const reward = await onOpenBox(boxId);
    if (reward) {
      soundEngine.playBoxOpen();
      setOpenedBoxReward(reward);
      const isJackpot =
        targetBox?.tier === 'Legendary Box' ||
        (reward.rewardType === 'percent_discount' && reward.value >= 70) ||
        (reward.rewardType === 'flat_discount' && reward.value >= 300);
      fireHighValueCelebration(isJackpot);
      return reward;
    }
    return null;
  };

  const topBottomBulbs = Array.from({ length: 22 });
  const sideBulbs = Array.from({ length: 18 });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Spin and Win Top-Up Offers"
    >
      {/* Dedicated Celebration Confetti & Fireworks Canvas */}
      <canvas
        ref={confettiCanvasRef}
        className="fixed inset-0 z-[60] w-full h-full pointer-events-none"
        aria-hidden="true"
      />
      {/* Atmospheric Backdrop with Subtle Warm Top Sunbeam matching screenshot */}
      <div
        className="fixed inset-0 bg-[#0b150e]/88 backdrop-blur-[3px]"
        onClick={onClose}
      />
      <div
        className="fixed inset-0 pointer-events-none opacity-45"
        style={{
          background:
            'radial-gradient(ellipse at 50% 10%, rgba(251, 191, 36, 0.25) 0%, rgba(16, 24, 20, 0) 62%)',
        }}
      />

      {/* Modal + Left Tabs Wrapper */}
      <div className="relative z-10 flex items-center justify-center w-full max-w-[770px] my-auto">
        {/* LEFT SIDEBAR TABS (Boxes, Golden Spin, Spin, Scratch) */}
        <div className="flex flex-col gap-2 shrink-0 -mr-[2px] z-20">
          {/* Tab 1: Boxes */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setWinResult(null);
              setIsGoldenMode(false);
              onTabChange('boxes');
            }}
            className={`relative flex flex-col items-center justify-center w-[56px] min-[390px]:w-[62px] sm:w-[78px] h-[68px] min-[390px]:h-[72px] sm:h-[86px] rounded-l-lg border-y border-l transition-all cursor-pointer ${
              activeTab === 'boxes'
                ? 'bg-gradient-to-b from-[#8f96aa] via-[#62697a] to-[#434857] border-[#b4bcd1]/90 border-r-0 shadow-[-4px_0_16px_rgba(0,0,0,0.45)] translate-x-0.5'
                : 'bg-gradient-to-b from-[#24262f] to-[#17181e] hover:from-[#2b2e38] hover:to-[#1d1f26] border-[#52586b]/65 text-slate-300'
            }`}
          >
            {unopenedBoxCount > 0 && (
              <span className="absolute -top-1.5 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white text-[11px] font-extrabold text-white flex items-center justify-center shadow">
                {unopenedBoxCount}
              </span>
            )}
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-[#0d0e12] border border-amber-500/80 flex items-center justify-center shadow-inner">
              <svg viewBox="0 0 32 32" className="w-6 h-6">
                <circle cx="16" cy="16" r="12" fill="none" stroke="#eab308" strokeWidth="2.5" />
                <circle cx="16" cy="13" r="3.5" fill="#fde047" />
                <path d="M14 15 L18 15 L19 22 L13 22 Z" fill="#fde047" />
              </svg>
            </div>
            <span className="mt-1 text-[10px] sm:text-[11px] font-bold text-white leading-none">
              Boxes
            </span>
          </button>

          {/* Tab 2: Golden Spin */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setWinResult(null);
              setIsGoldenMode(true);
              onTabChange('spin');
            }}
            className={`relative flex flex-col items-center justify-center w-[56px] min-[390px]:w-[62px] sm:w-[78px] h-[68px] min-[390px]:h-[72px] sm:h-[86px] rounded-l-lg border-y border-l transition-all cursor-pointer ${
              showingGolden
                ? 'bg-gradient-to-b from-[#8f96aa] via-[#62697a] to-[#434857] border-[#b4bcd1]/90 border-r-0 shadow-[-4px_0_16px_rgba(0,0,0,0.45)] translate-x-0.5'
                : 'bg-gradient-to-b from-[#24262f] to-[#17181e] hover:from-[#2b2e38] hover:to-[#1d1f26] border-[#52586b]/65 text-slate-300'
            }`}
          >
            {goldenSpins > 0 && (
              <span className="absolute -top-1.5 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white text-[11px] font-extrabold text-white flex items-center justify-center shadow">
                {goldenSpins}
              </span>
            )}
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-br from-slate-800 to-slate-950 border border-amber-400/75 flex items-center justify-center overflow-hidden shadow-inner">
              <svg viewBox="0 0 36 36" className="w-8 h-8">
                <circle cx="18" cy="18" r="15" fill="#1e293b" />
                <path d="M18,18 L18,3 A15,15 0 0,1 31,11 Z" fill="#facc15" />
                <path d="M18,18 L31,11 A15,15 0 0,1 31,25 Z" fill="#ec4899" />
                <path d="M18,18 L31,25 A15,15 0 0,1 18,33 Z" fill="#38bdf8" />
                <path d="M18,18 L18,33 A15,15 0 0,1 5,25 Z" fill="#84cc16" />
                <path d="M18,18 L5,25 A15,15 0 0,1 5,11 Z" fill="#a855f7" />
                <path d="M18,18 L5,11 A15,15 0 0,1 18,3 Z" fill="#ef4444" />
                <circle cx="18" cy="18" r="6" fill="#0f172a" stroke="#ffffff" strokeWidth="1" />
                <text x="18" y="20.5" textAnchor="middle" fill="#ffffff" fontSize="7.5" fontWeight="900">
                  8
                </text>
              </svg>
            </div>
            <span className="mt-1 text-[10px] sm:text-[11px] font-bold text-white leading-tight text-center px-1">
              Golden Spin
            </span>
          </button>

          {/* Tab 3: Spin (Active style matches screenshot silvery-slate gradient) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setWinResult(null);
              setIsGoldenMode(false);
              onTabChange('spin');
            }}
            className={`relative flex flex-col items-center justify-center w-[56px] min-[390px]:w-[62px] sm:w-[78px] h-[68px] min-[390px]:h-[72px] sm:h-[86px] rounded-l-lg border-y border-l transition-all cursor-pointer ${
              showingRegularSpin
                ? 'bg-gradient-to-b from-[#8f96aa] via-[#62697a] to-[#434857] border-[#b4bcd1]/90 border-r-0 shadow-[-4px_0_16px_rgba(0,0,0,0.5)] translate-x-0.5'
                : 'bg-gradient-to-b from-[#24262f] to-[#17181e] hover:from-[#2b2e38] hover:to-[#1d1f26] border-[#52586b]/65 text-slate-300'
            }`}
          >
            {spins > 0 && (
              <span className="absolute -top-1.5 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white text-[11px] font-extrabold text-white flex items-center justify-center shadow">
                {spins}
              </span>
            )}
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-b from-[#38bdf8] via-[#0284c7] to-[#1d4ed8] border border-sky-200/80 flex items-center justify-center shadow-md">
              <div className="w-6 h-6 rounded-full bg-[#090d14] border border-white/75 flex items-center justify-center">
                <span className="text-[11px] font-black text-white leading-none">8</span>
              </div>
            </div>
            <span className="mt-1 text-[10px] sm:text-[11px] font-bold text-white leading-none">
              Spin
            </span>
          </button>

          {/* Tab 4: Scratch */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setWinResult(null);
              setIsGoldenMode(false);
              onTabChange('scratch');
            }}
            className={`relative flex flex-col items-center justify-center w-[56px] min-[390px]:w-[62px] sm:w-[78px] h-[68px] min-[390px]:h-[72px] sm:h-[86px] rounded-l-lg border-y border-l transition-all cursor-pointer ${
              activeTab === 'scratch'
                ? 'bg-gradient-to-b from-[#8f96aa] via-[#62697a] to-[#434857] border-[#b4bcd1]/90 border-r-0 shadow-[-4px_0_16px_rgba(0,0,0,0.45)] translate-x-0.5'
                : 'bg-gradient-to-b from-[#24262f] to-[#17181e] hover:from-[#2b2e38] hover:to-[#1d1f26] border-[#52586b]/65 text-slate-300'
            }`}
          >
            {scratchers > 0 && (
              <span className="absolute -top-1.5 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white text-[11px] font-extrabold text-white flex items-center justify-center shadow">
                {scratchers}
              </span>
            )}
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-gradient-to-b from-[#fde047] to-[#ca8a04] border border-yellow-100/80 flex items-center justify-center shadow-inner">
              <div className="w-6 h-6 rounded-full bg-amber-900/50 border border-yellow-200/80 flex items-center justify-center">
                <span className="text-[11px] font-black text-yellow-100 leading-none">8</span>
              </div>
            </div>
            <span className="mt-1 text-[10px] sm:text-[11px] font-bold text-white leading-none">
              Scratch
            </span>
          </button>
        </div>

        {/* MAIN MARQUEE-BORDERED MODAL FRAME (Dark Recessed LED Channel + Charcoal Interior) */}
        <div className="relative flex-1 min-w-0 rounded-xl bg-[#15161c] border-[2px] border-[#6a7088] shadow-[0_24px_60px_rgba(0,0,0,0.92)] p-3.5 min-[390px]:p-4 sm:p-6 overflow-visible">
          {/* Top-Right Glossy Red Close Button (Exact Screenshot Match) */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Close Spin and Win"
            className="absolute -top-3.5 -right-3.5 z-40 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-b from-[#ef4444] to-[#b91c1c] hover:from-[#f87171] hover:to-[#dc2626] border-[3px] border-white shadow-[0_4px_14px_rgba(0,0,0,0.65)] flex items-center justify-center text-white transition-transform hover:scale-105 cursor-pointer"
          >
            <X className="w-5 h-5 stroke-[3.2]" />
          </button>

          {/* Inner Charcoal-Slate Radial Panel inside the Dark LED Channel */}
          <div
            className="absolute inset-[13px] sm:inset-[16px] rounded-lg border border-[#565b6e]/55 overflow-hidden pointer-events-none shadow-inner"
            style={{
              background:
                'radial-gradient(circle at 50% 45%, #444755 0%, #2d2f39 58%, #1e2027 100%)',
            }}
          />

          {/* Perimeter Golden LED Marquee Light Bulbs Seated Inside Dark Recessed Channel */}
          <div className="absolute inset-[4px] sm:inset-[5px] rounded-xl pointer-events-none">
            {/* Top Bulbs */}
            <div className="absolute top-0 left-2 right-2 flex items-center justify-between">
              {topBottomBulbs.map((_, i) => (
                <span
                  key={`tb-${i}`}
                  className={`w-1.5 h-1.5 rounded-full bg-yellow-200 ${
                    i % 2 === 0 ? 'animate-marquee-even' : 'animate-marquee-odd'
                  }`}
                />
              ))}
            </div>
            {/* Bottom Bulbs */}
            <div className="absolute bottom-0 left-2 right-2 flex items-center justify-between">
              {topBottomBulbs.map((_, i) => (
                <span
                  key={`bb-${i}`}
                  className={`w-1.5 h-1.5 rounded-full bg-yellow-200 ${
                    i % 2 === 1 ? 'animate-marquee-even' : 'animate-marquee-odd'
                  }`}
                />
              ))}
            </div>
            {/* Left Bulbs */}
            <div className="absolute top-3 bottom-3 left-0 flex flex-col items-center justify-between">
              {sideBulbs.map((_, i) => (
                <span
                  key={`lb-${i}`}
                  className={`w-1.5 h-1.5 rounded-full bg-yellow-200 ${
                    i % 2 === 0 ? 'animate-marquee-even' : 'animate-marquee-odd'
                  }`}
                />
              ))}
            </div>
            {/* Right Bulbs */}
            <div className="absolute top-3 bottom-3 right-0 flex flex-col items-center justify-between">
              {sideBulbs.map((_, i) => (
                <span
                  key={`rb-${i}`}
                  className={`w-1.5 h-1.5 rounded-full bg-yellow-200 ${
                    i % 2 === 1 ? 'animate-marquee-even' : 'animate-marquee-odd'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* MODAL CONTENT AREA */}
          <div className="relative z-10 min-h-[370px] sm:min-h-[410px] flex flex-col justify-between">
            {/* TOP ROW: "SPIN AND WIN" Title (Left) + VIP Laurel Medal (Right) */}
            <div className="flex items-start justify-between">
              {/* Top-Left 3D Gold Title (Wide Bold Montserrat matching screenshot) */}
              <div className="leading-none select-none pt-1 pl-1.5 flex flex-col items-center">
                {showingGolden && (
                  <div className="font-arcade text-xs sm:text-sm font-black tracking-[0.2em] text-amber-300 drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)] mb-0.5">
                    GOLDEN
                  </div>
                )}
                <div
                  className="font-arcade text-2xl sm:text-3xl md:text-[34px] font-black tracking-tight leading-[0.9]"
                  style={{
                    background:
                      'linear-gradient(180deg, #fffbeb 0%, #fef08a 38%, #facc15 68%, #b45309 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 3px 1.5px rgba(0,0,0,0.92))',
                  }}
                >
                  {activeTab === 'boxes'
                    ? 'OFFER'
                    : activeTab === 'scratch'
                    ? 'SCRATCH'
                    : 'SPIN'}
                </div>
                <div className="font-arcade text-[11px] sm:text-xs font-black tracking-[0.2em] text-[#fef3c7] my-0.5 drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]">
                  AND
                </div>
                <div
                  className="font-arcade text-2xl sm:text-3xl md:text-[34px] font-black tracking-tight leading-[0.9]"
                  style={{
                    background:
                      'linear-gradient(180deg, #fffbeb 0%, #fef08a 38%, #facc15 68%, #b45309 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 3px 1.5px rgba(0,0,0,0.92))',
                  }}
                >
                  WIN
                </div>
              </div>

              {/* Top-Right Dynamic VIP Laurel Medal (Bronze x1, Silver x2, Gold x3, Diamond x4) — Clickable */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setShowVipModal(true);
                }}
                title={`${activeVip.rank} VIP (x${activeVip.multiplier}) — Click to view VIP tier perks`}
                aria-label={`${activeVip.rank} VIP x${activeVip.multiplier} — View VIP tiers and perks`}
                className="relative flex flex-col items-center pr-1.5 pt-1 select-none group cursor-pointer transition-transform hover:scale-105 focus:outline-none"
              >
                <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center">
                  {/* Ribbon Tails */}
                  <div className="absolute -bottom-3 flex gap-1">
                    <div className={`w-3.5 h-6 bg-gradient-to-b ${vipPalette.ribbonClass} -rotate-12 rounded-b-sm shadow`} />
                    <div className={`w-3.5 h-6 bg-gradient-to-b ${vipPalette.ribbonClass} rotate-12 rounded-b-sm shadow`} />
                  </div>
                  {/* Dynamic Metallic VIP Laurel Medal */}
                  <svg viewBox="0 0 64 64" className={`w-full h-full ${vipPalette.glowClass}`}>
                    <defs>
                      <linearGradient id={`vipRim-${activeVip.rank}`} x1="15%" y1="0%" x2="85%" y2="100%">
                        <stop offset="0%" stopColor={vipPalette.rimStops[0]} />
                        <stop offset="30%" stopColor={vipPalette.rimStops[1]} />
                        <stop offset="65%" stopColor={vipPalette.rimStops[2]} />
                        <stop offset="100%" stopColor={vipPalette.rimStops[3]} />
                      </linearGradient>
                      <radialGradient id={`vipInner-${activeVip.rank}`} cx="50%" cy="35%" r="65%">
                        <stop offset="0%" stopColor={vipPalette.innerStops[0]} />
                        <stop offset="65%" stopColor={vipPalette.innerStops[1]} />
                        <stop offset="100%" stopColor={vipPalette.innerStops[2]} />
                      </radialGradient>
                    </defs>
                    {/* Outer Metallic Rim */}
                    <circle
                      cx="32"
                      cy="30"
                      r="25"
                      fill={`url(#vipInner-${activeVip.rank})`}
                      stroke={`url(#vipRim-${activeVip.rank})`}
                      strokeWidth="3.2"
                    />
                    <circle cx="32" cy="30" r="21.5" fill="none" stroke="rgba(255,255,255,0.32)" strokeWidth="0.8" />
                    {/* Small Top Crown / Star Gem */}
                    <path
                      d="M27 17 L29 13 L32 15.5 L35 13 L37 17 Z"
                      fill={vipPalette.crownFill}
                      stroke={vipPalette.crownStroke}
                      strokeWidth="0.6"
                    />
                    {/* Symmetrical Bottom-to-Side Laurel Wreath Leaves */}
                    {[-145, -122, -98, -74, -50, -28].map((deg, idx) => {
                      const rad = ((deg - 90) * Math.PI) / 180;
                      const lx = 32 + 18 * Math.cos(rad);
                      const ly = 30 + 18 * Math.sin(rad);
                      return (
                        <ellipse
                          key={`ll-${idx}`}
                          cx={lx}
                          cy={ly}
                          rx="3.2"
                          ry="1.5"
                          fill={`url(#vipRim-${activeVip.rank})`}
                          transform={`rotate(${deg} ${lx} ${ly})`}
                        />
                      );
                    })}
                    {[145, 122, 98, 74, 50, 28].map((deg, idx) => {
                      const rad = ((deg - 90) * Math.PI) / 180;
                      const lx = 32 + 18 * Math.cos(rad);
                      const ly = 30 + 18 * Math.sin(rad);
                      return (
                        <ellipse
                          key={`lr-${idx}`}
                          cx={lx}
                          cy={ly}
                          rx="3.2"
                          ry="1.5"
                          fill={`url(#vipRim-${activeVip.rank})`}
                          transform={`rotate(${deg} ${lx} ${ly})`}
                        />
                      );
                    })}
                    {/* Classic Serif VIP Lettering */}
                    <text
                      x="32"
                      y="32"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={vipPalette.vipText}
                      fontSize="14.5"
                      fontWeight="900"
                      fontFamily="Cinzel, Georgia, serif"
                      letterSpacing="0.04em"
                    >
                      VIP
                    </text>
                  </svg>
                </div>
                <span className={`mt-2.5 font-arcade text-base sm:text-lg font-black ${vipPalette.multClass} drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)]`}>
                  x{activeVip.multiplier}
                </span>
              </button>
            </div>

            {/* DAILY LIMIT NOTICE BANNER (shown only after today's spin is used) */}
            {isSignedIn && hasSpunToday && (
              <div className="mt-2 mb-1 rounded-xl border border-sky-400/45 bg-[#0b1017]/85 px-3 py-2 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 min-w-0 text-xs font-semibold text-sky-200">
                  <Clock className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span className="truncate">Today&apos;s 1 spin used · Next spin: <span className="font-mono-num text-white">{countdownText}</span></span>
                </div>
              </div>
            )}

            {/* 7-DAY DAILY LOGIN STREAK STRIP */}
            {streak && (
              <div className="mt-2 mb-1 rounded-lg border border-amber-400/25 bg-[#111319]/85 px-2.5 py-1.5 flex items-center justify-between gap-2 flex-nowrap">
                <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-amber-300 whitespace-nowrap min-w-0">
                  <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                  <span className="truncate">7-Day Streak: {streak.streakCount}/7</span>
                  {streak.streakUnlockedToday && (
                    <span className="text-emerald-300 font-extrabold">· 🏆 Day 7!</span>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                    const done = streak.streakCount >= day;
                    return (
                      <span
                        key={day}
                        title={day === 7 ? 'Day 7: Golden Spin + Legend Box' : `Day ${day}`}
                        className={`w-[18px] h-[18px] sm:w-5 sm:h-5 rounded text-[10px] font-extrabold flex items-center justify-center border ${
                          done
                            ? 'bg-amber-400 text-slate-950 border-amber-200'
                            : day === 7
                            ? 'bg-purple-500/25 text-purple-200 border-purple-400/50'
                            : 'bg-[#252834] text-slate-300 border-slate-600/70'
                        }`}
                      >
                        {day === 7 ? '🎁' : day}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CENTER INTERACTIVE STAGE */}
            <div className="my-2 sm:my-1 flex items-center justify-center">
              {showingRegularSpin && (
                <SpinWheel
                  key="regular-wheel"
                  wedges={REGULAR_WHEEL_WEDGES}
                  spinsLeft={spins}
                  isSignedIn={isSignedIn}
                  hasSpunToday={hasSpunToday}
                  onSpinStart={onRegularSpinStart}
                  onRequestServerSpin={onRequestServerSpin ? () => onRequestServerSpin(false) : undefined}
                  onSpinComplete={(w) => handleWheelComplete(w, false)}
                  onNoSpinsClick={() => setShowNoSpinsModal(true)}
                  onRequireSignIn={() => setShowAuthPrompt(true)}
                  onDailyLimitReached={() => setShowDailyLimitModal(true)}
                />
              )}

              {showingGolden && (
                <SpinWheel
                  key="golden-wheel"
                  wedges={GOLDEN_WHEEL_WEDGES}
                  spinsLeft={goldenSpins}
                  isGolden
                  isSignedIn={isSignedIn}
                  hasSpunToday={hasSpunToday}
                  onSpinStart={onGoldenSpinStart}
                  onRequestServerSpin={onRequestServerSpin ? () => onRequestServerSpin(true) : undefined}
                  onSpinComplete={(w) => handleWheelComplete(w, true)}
                  onNoSpinsClick={() => setShowNoSpinsModal(true)}
                  onRequireSignIn={() => setShowAuthPrompt(true)}
                  onDailyLimitReached={() => setShowDailyLimitModal(true)}
                />
              )}

              {activeTab === 'scratch' && (
                <div className="py-6 w-full">
                  <ScratchCardPanel
                    scratchers={scratchers}
                    isSignedIn={isSignedIn}
                    onRequireSignIn={() => setShowAuthPrompt(true)}
                    onScratchWin={async (reward) => {
                      const won = await Promise.resolve(onScratchWin(reward));
                      const isBigScratch =
                        (reward.rewardType === 'percent_discount' && reward.value >= 45) ||
                        (reward.rewardType === 'flat_discount' && reward.value >= 250) ||
                        (reward.rewardType === 'bonus_percent' && reward.value >= 45);
                      fireHighValueCelebration(isBigScratch);
                      return won ?? null;
                    }}
                    onApplyOffer={(offerId) => {
                      onApplyOffer(offerId);
                      onClose();
                    }}
                    onGoToStoreForSpins={() => {
                      setIsGoldenMode(false);
                      onGoToStoreForSpins();
                    }}
                  />
                </div>
              )}

              {activeTab === 'boxes' && (
                <div className="py-4 w-full">
                  <BoxesVaultPanel
                    boxes={boxes}
                    offers={offers}
                    activeOfferId={activeOfferId}
                    recentOfferIds={recentOfferIds}
                    streak={streak}
                    isSignedIn={isSignedIn}
                    onOpenBox={handleBoxCrack}
                    onApplyOffer={(offerId) => {
                      onApplyOffer(offerId);
                      onClose();
                    }}
                  />
                </div>
              )}
            </div>

            {/* COMPACT LIVE WINNERS TICKER */}
            {recentWinners.length > 0 && (
              <div className="mb-1.5 rounded-lg border border-white/10 bg-[#0b0e14]/85 px-2.5 py-1 overflow-hidden winner-ticker-mask">
                <MarqueeTrack
                  speedPxPerSec={46}
                  className="text-[11px] font-semibold text-slate-300"
                  groupClassName="gap-6 pr-6"
                  renderGroup={(dupIdx) =>
                    recentWinners.map((w) => (
                      <span key={`${dupIdx}-${w.id}`} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span>🎉</span>
                        <span className="text-amber-300 font-bold">{w.userName}</span>
                        <span>just won</span>
                        <span className="text-emerald-300 font-bold">{w.rewardTitle.replace('ভাউচার', 'Voucher')}</span>
                        <span className="text-slate-600 mx-1">·</span>
                      </span>
                    ))
                  }
                />
              </div>
            )}

            {/* BOTTOM BAR: Audio Toggle (Left) + "Spins: X" Counter (Right) */}
            <div className="flex items-end justify-between pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
                  className="w-8 h-8 rounded-lg bg-[#0b0c10]/85 hover:bg-black border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setShowHistoryPanel((prev) => !prev);
                  }}
                  aria-label="Toggle Spin History"
                  className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-[#0b0c10]/85 hover:bg-black border border-white/15 text-xs font-semibold text-slate-200 hover:text-white transition-colors cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="whitespace-nowrap">
                    History{spinHistory.length > 0 ? ` (${spinHistory.length})` : ''}
                  </span>
                </button>
                {offers.filter((o) => !o.used).length > 0 && activeTab !== 'boxes' && (
                  <button
                    type="button"
                    onClick={() => onTabChange('boxes')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b0c10]/85 hover:bg-black border border-white/15 text-xs font-semibold text-amber-200 transition-colors cursor-pointer ${
                      recentOfferIds.length > 0 ? 'animate-offer-pulse' : ''
                    }`}
                  >
                    <Ticket className="w-3.5 h-3.5 text-amber-300" />
                    <span>Offers ({offers.filter((o) => !o.used).length})</span>
                  </button>
                )}
              </div>

              {/* Bottom-Right "Spins: 1" Solid Black Box matching screenshot */}
              <div className="flex items-center gap-2">
                {((showingRegularSpin && spins === 0) ||
                  (showingGolden && goldenSpins === 0)) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isSignedIn) {
                        setShowAuthPrompt(true);
                      } else if (hasSpunToday) {
                        setShowDailyLimitModal(true);
                      } else {
                        setShowNoSpinsModal(true);
                      }
                    }}
                    className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {hasSpunToday ? '⏳ 1/Day Done' : '+ Get Spins'}
                  </button>
                )}

                <div className="rounded-lg bg-[#08090c] border border-black/80 px-5 py-2.5 shadow-lg">
                  <span className="font-arcade text-sm sm:text-base font-extrabold text-white tracking-wide font-mono-num">
                    {showingGolden
                      ? `Golden: ${goldenSpins}`
                      : activeTab === 'scratch'
                      ? `Cards: ${scratchers}`
                      : activeTab === 'boxes'
                      ? `Boxes: ${unopenedBoxCount}`
                      : `Spins: ${spins}`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* WIN CELEBRATION OVERLAY INSIDE MODAL */}
          {winResult && (
            <div className="absolute inset-0 z-30 rounded-2xl bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-5 overflow-hidden">
              {/* Rotating Golden Sunburst Aura */}
              <div
                className="pointer-events-none absolute w-[520px] h-[520px] opacity-35 animate-sunburst"
                style={{
                  background:
                    'repeating-conic-gradient(from 0deg, rgba(250, 204, 21, 0.35) 0deg 10deg, transparent 10deg 22deg)',
                  maskImage: 'radial-gradient(circle, black 0%, transparent 68%)',
                  WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 68%)',
                }}
              />
              <div className="relative w-full max-w-sm rounded-2xl border-2 border-amber-400/90 bg-gradient-to-b from-[#2f3548] via-[#212533] to-[#151821] p-6 text-center shadow-[0_0_65px_rgba(250,204,21,0.45)] animate-win-pop win-shine-overlay">
                <div className="relative inline-flex items-center justify-center mb-3">
                  <Sparkles className="w-4 h-4 text-yellow-200 absolute -top-2 -left-4 animate-twinkle-1" />
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300 absolute -top-1 -right-4 animate-twinkle-2" />
                  <Sparkles className="w-3.5 h-3.5 text-sky-300 absolute -bottom-1 -right-5 animate-twinkle-3" />
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-600 border-2 border-yellow-100/90 text-slate-950 shadow-[0_8px_28px_rgba(251,191,36,0.55)] animate-win-trophy">
                    <Sparkles className="w-8 h-8 stroke-[2.4]" />
                  </div>
                </div>
                <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
                  🎉 Discount Unlocked! 🎉
                </div>
                <h3
                  className="font-display-game text-3xl sm:text-4xl font-black mt-1 tracking-tight"
                  style={{
                    background: 'linear-gradient(180deg, #ffffff 0%, #fef08a 52%, #f59e0b 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 2px 6px rgba(251,191,36,0.3))',
                  }}
                >
                  {winResult.wedge.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
                  {winResult.wedge.description}
                </p>
                {winResult.wonOffer && (
                  <div className="mt-3 flex flex-col items-center gap-1.5">
                    <div className="inline-flex items-center gap-2 rounded-lg border border-amber-400/50 bg-[#0c1018]/90 px-3 py-1.5 shadow-inner">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                        Voucher Code
                      </span>
                      <span className="font-mono-num text-xs font-extrabold text-amber-300 tracking-wider">
                        {winResult.wonOffer.code}
                      </span>
                    </div>
                    <div className="text-[11px] text-sky-300 font-semibold">
                      ⏳ 24h Validity
                      {(winResult.wonOffer.minOrderBdt ?? 0) > 0
                        ? ` · Min ৳${winResult.wonOffer.minOrderBdt} order`
                        : ''}
                      {(winResult.wonOffer.maxDiscountBdt ?? 0) > 0
                        ? ` · Max ৳${winResult.wonOffer.maxDiscountBdt} off`
                        : ''}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex flex-col sm:flex-row items-center gap-2.5">
                  {winResult.wonOffer && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyOffer(winResult.wonOffer!.id);
                        setWinResult(null);
                        onClose();
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-sm font-extrabold shadow-lg transition-all cursor-pointer"
                    >
                      Apply to Top-Up
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  {winResult.wonBox && (
                    <button
                      type="button"
                      onClick={() => {
                        setWinResult(null);
                        onTabChange('boxes');
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-sm font-extrabold shadow-lg cursor-pointer"
                    >
                      <Gift className="w-4 h-4" />
                      Open in Boxes
                    </button>
                  )}

                  {winResult.isScratcher && (
                    <button
                      type="button"
                      onClick={() => {
                        setWinResult(null);
                        onTabChange('scratch');
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 text-sm font-extrabold shadow-lg cursor-pointer"
                    >
                      Scratch Card Now
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setWinResult(null)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold transition-colors cursor-pointer"
                  >
                    {hasSpunToday ? 'Done (1/Day)' : 'Keep Spinning'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BOX OPENED CELEBRATION OVERLAY */}
          {openedBoxReward && (
            <div className="absolute inset-0 z-30 rounded-2xl bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-5 overflow-hidden">
              <div
                className="pointer-events-none absolute w-[500px] h-[500px] opacity-35 animate-sunburst"
                style={{
                  background:
                    'repeating-conic-gradient(from 0deg, rgba(52, 211, 153, 0.35) 0deg 10deg, transparent 10deg 22deg)',
                  maskImage: 'radial-gradient(circle, black 0%, transparent 68%)',
                  WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 68%)',
                }}
              />
              <div className="relative w-full max-w-sm rounded-2xl border-2 border-emerald-400/85 bg-gradient-to-b from-[#24303e] via-[#18202a] to-[#11151d] p-6 text-center shadow-[0_0_60px_rgba(16,185,129,0.38)] animate-win-pop win-shine-overlay">
                <div className="relative inline-flex items-center justify-center mb-3">
                  <Sparkles className="w-4 h-4 text-emerald-200 absolute -top-2 -left-4 animate-twinkle-1" />
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 absolute -top-1 -right-4 animate-twinkle-2" />
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-300 via-emerald-400 to-teal-600 border-2 border-emerald-100/85 text-slate-950 shadow-[0_8px_28px_rgba(16,185,129,0.5)] animate-win-trophy">
                    <CheckCircle2 className="w-8 h-8 stroke-[2.4]" />
                  </div>
                </div>
                <div className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-300">
                  🎁 Mystery Box Unlocked!
                </div>
                <h3
                  className="font-display-game text-3xl font-black mt-1"
                  style={{
                    background: 'linear-gradient(180deg, #ffffff 0%, #a7f3d0 55%, #10b981 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {openedBoxReward.title}
                </h3>
                <p className="text-xs text-slate-300 mt-1.5">{openedBoxReward.description}</p>
                <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-emerald-400/45 bg-[#0c1018]/90 px-3 py-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    Code
                  </span>
                  <span className="font-mono-num text-xs font-extrabold text-amber-300 tracking-wider">
                    {openedBoxReward.code}
                  </span>
                </div>
                <div className="mt-5 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onApplyOffer(openedBoxReward.id);
                      setOpenedBoxReward(null);
                      onClose();
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold cursor-pointer shadow-lg"
                  >
                    Use on Top-Up →
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenedBoxReward(null)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SPIN HISTORY PANEL (Last 5 Results) */}
          {showHistoryPanel && (
            <div className="absolute inset-0 z-30 rounded-xl bg-[#0e1015]/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
              <div className="w-full max-w-md rounded-xl border border-[#6a7088]/80 bg-gradient-to-b from-[#2b2e38] to-[#171921] p-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3.5">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-amber-300" />
                    <h3 className="font-arcade text-base font-extrabold text-white tracking-wide uppercase">
                      Spin History
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400">
                      (Last 5)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHistoryPanel(false)}
                    aria-label="Close Spin History"
                    className="p-1 rounded-lg bg-black/40 hover:bg-black/70 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {spinHistory.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#121319]/80 px-4 py-7 text-center">
                    <Clock className="w-7 h-7 text-slate-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-200">No Spins Recorded Yet</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Spin the wheel to track your last 5 rewards and luck here.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {spinHistory.slice(0, 5).map((entry, idx) => {
                      const typeInfo = REWARD_TYPE_LABELS[entry.rewardType];
                      return (
                        <div
                          key={entry.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#12141b]/90 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-num text-[11px] font-bold text-slate-500">
                                #{idx + 1}
                              </span>
                              <span className="text-xs sm:text-sm font-bold text-white truncate">
                                {entry.rewardTitle}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 pl-5">
                              <span className="font-mono-num">{entry.timestamp}</span>
                              <span aria-hidden="true">·</span>
                              <span>{entry.source}</span>
                            </div>
                          </div>

                          <span
                            className={`text-[10px] font-bold px-2 py-1 rounded-md border whitespace-nowrap shrink-0 ${typeInfo.badgeClass}`}
                          >
                            {typeInfo.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowHistoryPanel(false)}
                  className="mt-4 w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
                >
                  Back to Wheel
                </button>
              </div>
            </div>
          )}

          {/* AUTH REQUIRED OVERLAY */}
          {showAuthPrompt && !isSignedIn && (
            <div className="absolute inset-0 z-30 rounded-2xl bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-5">
              <div className="w-full max-w-sm rounded-2xl border-2 border-amber-400/75 bg-gradient-to-b from-[#242836] to-[#151821] p-6 text-center shadow-2xl">
                <div className="inline-flex items-center justify-center w-13 h-13 rounded-full bg-amber-400/15 border border-amber-400/50 text-amber-300 mb-3">
                  <Lock className="w-6 h-6" />
                </div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                  Sign In Required
                </div>
                <h3 className="font-display-game text-2xl sm:text-3xl font-black text-white mt-1">
                  Sign In to Spin &amp; Win
                </h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Please <span className="text-amber-300 font-semibold">Sign In</span> to spin the wheel, use scratch cards, and collect instant Top-Up discounts.
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setShowAuthPrompt(false);
                      onRequireSignIn();
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    Sign In Now
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAuthPrompt(false)}
                    className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* DAILY 1-SPIN LIMIT REACHED OVERLAY */}
          {showDailyLimitModal && isSignedIn && (
            <div className="absolute inset-0 z-30 rounded-2xl bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-5">
              <div className="w-full max-w-sm rounded-2xl border-2 border-sky-400/70 bg-gradient-to-b from-[#23293a] to-[#141822] p-6 text-center shadow-2xl">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-sky-400/15 border border-sky-400/50 text-sky-300 mb-3">
                  <Clock className="w-6 h-6" />
                </div>
                <div className="text-[11px] font-bold uppercase tracking-widest text-sky-300">
                  Daily Limit: 1 Spin / Day
                </div>
                <h3 className="font-display-game text-2xl sm:text-3xl font-black text-white mt-1">
                  Daily Spin Limit Reached!
                </h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  You can spin <span className="text-amber-300 font-semibold">1 time</span> per day. Your next spin unlocks after midnight.
                </p>
                <div className="mt-3 rounded-xl border border-sky-400/35 bg-[#0b1017] px-3 py-2 font-mono-num text-sm font-extrabold text-sky-300">
                  Next Spin: {countdownText}
                </div>
                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setShowDailyLimitModal(false);
                      onTabChange('boxes');
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-sm font-extrabold cursor-pointer"
                  >
                    View My Offers / Boxes
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDailyLimitModal(false)}
                    className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* NO SPINS LEFT PROMPT */}
          {showNoSpinsModal && (
            <div className="absolute inset-0 z-30 rounded-2xl bg-slate-950/88 backdrop-blur-sm flex items-center justify-center p-5">
              <div className="w-full max-w-sm rounded-2xl border border-slate-500/60 bg-[#1e222d] p-6 text-center shadow-2xl">
                <RotateCw className="w-10 h-10 text-amber-400 mx-auto mb-2" />
                <h3 className="font-display-game text-2xl font-black text-white uppercase">
                  No Spins Available
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                  Get 1 free daily spin every day, or place a top-up order to earn bonus spins!
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNoSpinsModal(false);
                      onGoToStoreForSpins();
                    }}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold cursor-pointer"
                  >
                    Go to Top-Up Store
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNoSpinsModal(false)}
                    className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* VIP RANK MULTIPLIER & PERKS MODAL */}
          {showVipModal && (
            <div className="absolute inset-0 z-30 rounded-xl bg-[#0b0d13]/92 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
              <div className="w-full max-w-md max-h-full overflow-y-auto rounded-xl border border-amber-400/50 bg-gradient-to-b from-[#252836] to-[#13161f] p-4 sm:p-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                    <h3 className="font-arcade text-sm sm:text-base font-extrabold text-white tracking-wide uppercase">
                      VIP Rank Multiplier (x1 – x4)
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVipModal(false)}
                    aria-label="Close VIP Tiers"
                    className="p-1 rounded-lg bg-black/40 hover:bg-black/70 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Current VIP Progress Card */}
                <div className="rounded-xl border border-purple-400/35 bg-[#0e111a]/90 p-3 mb-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                    <span className="text-amber-300">
                      Current: {activeVip.rank} VIP (x{activeVip.multiplier})
                    </span>
                    <span className="font-mono-num text-emerald-300">
                      {activeVip.discountPercent}% Auto OFF
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 via-purple-400 to-cyan-400 transition-all duration-300"
                      style={{ width: `${activeVip.progressPercent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-300 mt-1.5 font-mono-num">
                    <span>Lifetime Top-Up: ৳{activeVip.lifetimeSpendBdt}</span>
                    <span>
                      {activeVip.nextRank
                        ? `Next: ${activeVip.nextRank} (৳${activeVip.nextThresholdBdt})`
                        : 'Max Tier Unlocked'}
                    </span>
                  </div>
                </div>

                {/* All 4 VIP Tiers Breakdown */}
                <div className="flex flex-col gap-2">
                  {VIP_RANKS.map((tier) => {
                    const isCurrent = tier.rank === activeVip.rank;
                    const isUnlocked = activeVip.lifetimeSpendBdt >= tier.minSpendBdt;
                    return (
                      <div
                        key={tier.rank}
                        className={`rounded-xl border px-3 py-2.5 transition-colors ${
                          isCurrent
                            ? 'border-amber-400/80 bg-amber-400/10'
                            : isUnlocked
                            ? 'border-emerald-500/40 bg-emerald-950/20'
                            : 'border-white/10 bg-[#11131b]/90 opacity-85'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-base leading-none">{tier.emoji}</span>
                            <span className="text-xs sm:text-sm font-extrabold text-white">
                              {tier.rank}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 font-mono-num text-[10px] font-extrabold text-amber-300">
                              x{tier.multiplier}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[10px] font-bold">
                            <span className="font-mono-num text-slate-400">
                              {tier.minSpendBdt === 0 ? '৳0+' : `৳${tier.minSpendBdt}+`}
                            </span>
                            {isCurrent ? (
                              <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold uppercase">
                                Active
                              </span>
                            ) : isUnlocked ? (
                              <span className="text-emerald-400 font-extrabold">✓ Unlocked</span>
                            ) : (
                              <span className="text-slate-400">Locked</span>
                            )}
                          </div>
                        </div>
                        <ul className="mt-1.5 space-y-0.5 text-[11px] text-slate-300 pl-6 list-disc">
                          {tier.perks.map((perk, pIdx) => (
                            <li key={pIdx}>{perk}</li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setShowVipModal(false);
                      onGoToStoreForSpins();
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    Top-Up to Level Up VIP
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowVipModal(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
