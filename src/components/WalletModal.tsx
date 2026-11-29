import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Gift,
  Headphones,
  Home,
  Info,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  ShoppingBag,
  UserCircle2,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { PaymentNumbersConfig, VipSpendStatus, WalletDepositRequest } from '../types/spin';
import { soundEngine } from '../utils/sound';

export interface PendingWalletCheckoutInfo {
  gameName: string;
  packageLabel: string;
  playerUid: string;
  totalPayable: number;
  mode?: 'wallet' | 'instant';
}

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletBalanceBdt: number;
  cashbackPercent: number;
  vipStatus?: VipSpendStatus;
  paymentNumbers: PaymentNumbersConfig;
  walletRequests: WalletDepositRequest[];
  initialAmountBdt?: number | null;
  initialStep?: 1 | 2;
  pendingCheckout?: PendingWalletCheckoutInfo | null;
  onCompletePendingOrder?: () => Promise<void> | void;
  onCompleteInstantOrder?: (payment: {
    paymentMethod: string;
    senderNumber: string;
    trxId: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  userName?: string;
  userPhotoUrl?: string;
  onOpenAccount?: () => void;
  supportTelegramUrl?: string;
  logoUrl?: string;
  siteName?: string;
  uddoktapayEnabled?: boolean;
  onStartUddoktaPay?: (amountBdt: number) => Promise<{ ok: boolean; error?: string }>;
  onSubmitDeposit: (payload: {
    method: string;
    amountBdt: number;
    senderNumber: string;
    trxId: string;
    screenshotUrl?: string;
  }) => Promise<{ ok: boolean; error?: string; autoApproved?: boolean }>;
}

type GatewayMethodId = 'UddoktaPay' | 'Nagad' | 'Rocket' | 'Upay' | 'EPS' | 'bKash';

const GATEWAY_METHODS: Array<{ id: GatewayMethodId; label: string }> = [
  { id: 'UddoktaPay', label: 'UddoktaPay (Auto Verify)' },
  { id: 'Nagad', label: 'নগদ (Nagad)' },
  { id: 'Rocket', label: 'রকেট (Rocket)' },
  { id: 'Upay', label: 'উপায় (Upay)' },
  { id: 'EPS', label: 'EPS (bKash · নগদ · রকেট)' },
  { id: 'bKash', label: 'bKash Bangla QR' },
];

const METHOD_META: Record<
  Exclude<GatewayMethodId, 'bKash' | 'UddoktaPay'>,
  {
    ussd: string;
    appName: string;
    cardBg: string;
    btnBg: string;
    btnHover: string;
  }
> = {
  Nagad: {
    ussd: '*167#',
    appName: 'NAGAD',
    cardBg: '#d81b27',
    btnBg: '#b90e1c',
    btnHover: '#990b17',
  },
  Rocket: {
    ussd: '*322#',
    appName: 'ROCKET',
    cardBg: '#7c3aed',
    btnBg: '#5b21b6',
    btnHover: '#4c1d95',
  },
  Upay: {
    ussd: '*268#',
    appName: 'UPAY',
    cardBg: '#0f4eb8',
    btnBg: '#0b3a8c',
    btnHover: '#082c6b',
  },
  EPS: {
    ussd: '*247# / *167#',
    appName: 'MFS',
    cardBg: '#1d4ed8',
    btnBg: '#1e3a8a',
    btnHover: '#172554',
  },
};

// Deterministic crisp QR matrix generator seeded by merchant + amount
function buildQrMatrix(seedText: string): boolean[][] {
  const size = 25;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const edge = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[r0 + r][c0 + c] = edge || inner;
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTL = r < 8 && c < 8;
      const inTR = r < 8 && c >= size - 8;
      const inBL = r >= size - 8 && c < 8;
      if (inTL || inTR || inBL) continue;
      if (r === 6 || c === 6) {
        grid[r][c] = (r + c) % 2 === 0;
        continue;
      }
      h ^= (r * 31 + c * 17) & 0xff;
      h = Math.imul(h, 16777619);
      grid[r][c] = ((h >>> 16) & 1) === 1;
    }
  }
  return grid;
}

const MethodLogo: React.FC<{ id: GatewayMethodId }> = ({ id }) => {
  if (id === 'UddoktaPay') {
    return (
      <div className="flex items-center justify-between w-full gap-2 px-1">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4 fill-white" />
          </div>
          <div className="text-left leading-tight">
            <div className="text-sm font-black text-slate-900">UddoktaPay</div>
            <div className="text-[10.5px] font-bold text-emerald-700">
              bKash · নগদ · রকেট · Cards
            </div>
          </div>
        </div>
        <span className="px-2 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-extrabold text-emerald-700 shrink-0">
          ⚡ 1-SEC AUTO VERIFY
        </span>
      </div>
    );
  }
  if (id === 'Nagad') {
    return (
      <div className="flex items-center justify-center gap-2">
        <svg className="w-8 h-8 shrink-0" viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="17" fill="#FFF7ED" stroke="#EA580C" strokeWidth="2.4" />
          <path d="M12 24c3-7 9-12 16-11-3 2-5 5-5 8 2-2 4-3 6-3-2 4-6 8-12 9-2 0-4-1-5-3Z" fill="#DC2626" />
        </svg>
        <span className="text-[22px] font-black tracking-tight text-[#EA580C]">নগদ</span>
      </div>
    );
  }
  if (id === 'Rocket') {
    return (
      <div className="flex flex-col items-center justify-center leading-none">
        <div className="flex items-center gap-1">
          <span className="text-[11px] font-black tracking-wider text-[#7C3AED]">ROCKET</span>
          <svg className="w-4 h-4 text-[#7C3AED]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M14 2c3.5 0 6.5 1 8 2.5-1.5 1.5-3 4.5-3 8l-5 5-4-4 4-11.5ZM7 13l4 4-3 3H4v-4l3-3Z" />
          </svg>
        </div>
        <span className="text-[20px] font-black text-[#7C3AED] -mt-0.5">রকেট</span>
      </div>
    );
  }
  if (id === 'Upay') {
    return (
      <div className="flex flex-col items-center justify-center leading-none">
        <svg className="w-8 h-6" viewBox="0 0 48 32" aria-hidden="true">
          <path d="M8 6c0 12 6 20 16 20s16-8 16-20h-7c0 8-3.5 13-9 13s-9-5-9-13H8Z" fill="#FACC15" />
          <circle cx="15" cy="6" r="3.5" fill="#1E3A8A" />
          <circle cx="33" cy="6" r="3.5" fill="#1E3A8A" />
        </svg>
        <span className="text-xs font-black text-slate-700 mt-0.5">উপায়</span>
      </div>
    );
  }
  if (id === 'EPS') {
    return (
      <div className="flex flex-col items-center justify-center leading-tight">
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] font-extrabold text-slate-500 uppercase">PAY WITH</span>
          <span className="text-xs font-black tracking-wide text-[#DC2626]">≡EPS</span>
        </div>
        <div className="flex items-center gap-1.5 mt-1 text-[10px] font-extrabold">
          <span className="text-[#E11D48]">bKash</span>
          <span className="text-[#EA580C]">নগদ</span>
          <span className="text-[#7C3AED]">রকেট</span>
        </div>
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border-2 border-[#16A34A] bg-white">
      <div className="w-5 h-5 rounded-sm bg-slate-100 border border-slate-300 grid grid-cols-2 gap-0.5 p-0.5">
        <span className="bg-slate-800 block" />
        <span className="bg-slate-400 block" />
        <span className="bg-slate-400 block" />
        <span className="bg-slate-800 block" />
      </div>
      <span className="text-sm font-black text-[#E11D48]">bKash</span>
      <svg className="w-4 h-4 text-[#E11D48]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M3 10l9-6 3 6 6 2-7 5-5 4-1-6-5-5Z" />
      </svg>
    </div>
  );
};

function renderEpsChannelLogo(ch: string): React.ReactNode {
  if (ch === 'bKash') {
    return (
      <div className="flex items-center justify-center gap-1.5">
        <span className="text-[15px] font-black text-[#e2136e]">bKash</span>
        <svg className="w-5 h-5 fill-[#e2136e]" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 10l9-6 3 6 6 2-7 5-5 4-1-6-5-5Z" />
        </svg>
      </div>
    );
  }
  if (ch === 'নগদ') {
    return (
      <div className="flex items-center gap-1.5">
        <svg className="w-7 h-7 shrink-0" viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="16" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2.8" />
          <path
            d="M12 24c3-7 9-12 16-11-3 2-5 5-5 8 2-2 4-3 6-3-2 4-6 8-12 9-2 0-4-1-5-3Z"
            fill="#dc2626"
          />
        </svg>
        <div className="text-left leading-none">
          <div className="text-base font-black text-[#dc2626]">নগদ</div>
          <div className="text-[6px] font-bold text-[#dc2626]">ডাক বিভাগের ডিজিটাল লেনদেন</div>
        </div>
      </div>
    );
  }
  if (ch === 'উপায়') {
    return (
      <div className="flex items-center gap-1.5">
        <svg className="w-7 h-5 shrink-0" viewBox="0 0 48 32" aria-hidden="true">
          <path d="M8 6c0 12 6 20 16 20s16-8 16-20h-7c0 8-3.5 13-9 13s-9-5-9-13H8Z" fill="#facc15" />
          <circle cx="15" cy="6" r="3.5" fill="#1e3a8a" />
          <circle cx="33" cy="6" r="3.5" fill="#1e3a8a" />
        </svg>
        <span className="text-sm font-black text-[#1e3a8a]">উপায়</span>
      </div>
    );
  }
  if (ch === 'OK Wallet') {
    return (
      <div className="flex items-center justify-center gap-1.5 font-black text-sm text-[#d97706]">
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9.5" />
          <circle cx="9" cy="10" r="1" fill="currentColor" stroke="none" />
          <circle cx="15" cy="10" r="1" fill="currentColor" stroke="none" />
          <path d="M8.5 14.5c1 1.6 2.2 2.2 3.5 2.2s2.5-.6 3.5-2.2" />
        </svg>
        <span>OK Wallet</span>
      </div>
    );
  }
  if (ch === 'mCash') {
    return (
      <div className="flex items-center justify-center gap-1.5">
        <span className="w-5 h-6 bg-[#007b40] text-white text-[10px] font-black flex items-center justify-center rounded-xs">
          M
        </span>
        <div className="text-left leading-none text-[#007b40]">
          <div className="text-[11px] font-black">এম</div>
          <div className="text-[10px] font-bold">ক্যাশ</div>
        </div>
      </div>
    );
  }
  if (ch === 'Islamic Wallet') {
    return (
      <div className="text-center leading-none">
        <div className="text-xs font-black italic text-[#00875a]">Islamic</div>
        <div className="text-[10px] font-bold text-[#059669]">Wallet</div>
      </div>
    );
  }
  if (ch === 'Meghna Pay') {
    return (
      <div className="text-center leading-none">
        <div className="text-[10px] font-bold italic text-[#0284c7]">meghna</div>
        <div className="text-sm font-black italic text-[#0369a1] -mt-0.5">pay</div>
      </div>
    );
  }
  if (ch === 'Islami Bank Bangladesh') {
    return (
      <div className="flex items-center justify-center gap-1.5">
        <svg className="w-8 h-6 shrink-0" viewBox="0 0 80 46" aria-hidden="true">
          <ellipse cx="40" cy="23" rx="32" ry="17" fill="none" stroke="#007b40" strokeWidth="3" strokeDasharray="4 2" />
          <circle cx="40" cy="23" r="11" fill="#007b40" />
          <path d="M35 27v-7l5-4 5 4v7h-10Z" fill="#ffffff" />
        </svg>
        <span className="text-[11px] font-black text-[#007b40] leading-tight text-left">IBBL</span>
      </div>
    );
  }
  if (ch === 'Southeast Bank PLC') {
    return (
      <div className="text-center leading-none">
        <div className="text-[17px] font-black tracking-tighter text-[#dc2626]">
          <span className="text-[#1e3a8a]">S</span>B
        </div>
        <div className="text-[8px] font-extrabold text-[#1e293b]">Southeast Bank</div>
      </div>
    );
  }
  if (ch === 'Citytouch') {
    return (
      <div className="text-center leading-tight">
        <div className="text-[13px] font-black text-[#dc2626]">Citytouch</div>
        <div className="text-[8.5px] font-bold text-[#b91c1c]">City Bank</div>
      </div>
    );
  }
  return <span className="text-sm font-black text-[#006a4e]">{ch}</span>;
}

export const WalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  onClose,
  walletBalanceBdt,
  paymentNumbers,
  initialAmountBdt,
  initialStep = 1,
  pendingCheckout,
  onCompletePendingOrder,
  onCompleteInstantOrder,
  userName,
  userPhotoUrl,
  onOpenAccount,
  supportTelegramUrl,
  logoUrl,
  siteName,
  uddoktapayEnabled = false,
  onStartUddoktaPay,
  onSubmitDeposit,
}) => {
  const brandName = siteName || 'Crazy_Top_Up (24)';
  const brandLogo = logoUrl || '/Main logo.jpg';
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [method, setMethod] = useState<GatewayMethodId>('bKash');
  const [amountBdt, setAmountBdt] = useState<string>('');
  const [last4Digits, setLast4Digits] = useState<string>('');
  const [trxId, setTrxId] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [completingOrder, setCompletingOrder] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedNum, setCopiedNum] = useState<boolean>(false);
  const [epsLang, setEpsLang] = useState<'En' | 'Bn'>('En');
  const [epsTab, setEpsTab] = useState<'CARD' | 'WALLET' | 'INTERNET BANK'>('WALLET');
  const [epsChannel, setEpsChannel] = useState<string>('');
  const [epsPhase, setEpsPhase] = useState<'gateway' | 'connecting' | 'easy_pay'>('gateway');
  const [epsEasyLang, setEpsEasyLang] = useState<'বাং' | 'Eng'>('Eng');
  const [epsAcctDigits, setEpsAcctDigits] = useState<string[]>(Array(11).fill(''));
  const [epsEasyStep, setEpsEasyStep] = useState<'phone' | 'trx'>('phone');
  const [epsInvoiceNo, setEpsInvoiceNo] = useState<string>('');
  const [pickingMethod, setPickingMethod] = useState<GatewayMethodId | null>(null);
  const [stepTransition, setStepTransition] = useState<{
    title: string;
    subtitle: string;
    methodLogo?: GatewayMethodId;
    durationType: 'fast' | 'gw';
  } | null>(null);
  const epsPickTimerRef = React.useRef<number | null>(null);
  const stepTransTimerRef = React.useRef<number | null>(null);

  const triggerStepTransition = (
    opts: {
      title: string;
      subtitle: string;
      methodLogo?: GatewayMethodId;
      durationType: 'fast' | 'gw';
      delayMs: number;
    },
    onDone: () => void
  ) => {
    if (stepTransTimerRef.current) {
      window.clearTimeout(stepTransTimerRef.current);
      stepTransTimerRef.current = null;
    }
    setStepTransition({
      title: opts.title,
      subtitle: opts.subtitle,
      methodLogo: opts.methodLogo,
      durationType: opts.durationType,
    });
    stepTransTimerRef.current = window.setTimeout(() => {
      stepTransTimerRef.current = null;
      setStepTransition(null);
      setPickingMethod(null);
      onDone();
    }, opts.delayMs);
  };

  const startEpsConnect = (channelOverride?: string) => {
    const chosen = channelOverride || epsChannel;
    if (!chosen) {
      setFeedback({ ok: false, text: 'দয়া করে আগে একটি ওয়ালেট বা ব্যাংক সিলেক্ট করুন।' });
      return;
    }
    if (epsPickTimerRef.current) {
      window.clearTimeout(epsPickTimerRef.current);
      epsPickTimerRef.current = null;
    }
    setFeedback(null);
    setEpsInvoiceNo(`261120${Date.now().toString().slice(-6)}TW`);
    setEpsPhase('connecting');
  };

  useEffect(() => {
    if (!isOpen) {
      if (epsPickTimerRef.current) {
        window.clearTimeout(epsPickTimerRef.current);
        epsPickTimerRef.current = null;
      }
      if (stepTransTimerRef.current) {
        window.clearTimeout(stepTransTimerRef.current);
        stepTransTimerRef.current = null;
      }
      setStepTransition(null);
      setPickingMethod(null);
      return;
    }
    const targetStep = initialStep === 2 ? 2 : 1;
    setStep(targetStep);
    setFeedback(null);
    setEpsPhase('gateway');
    setStepTransition(null);
    setPickingMethod(null);
    if (targetStep === 2 && typeof initialAmountBdt === 'number' && initialAmountBdt > 0) {
      setAmountBdt(String(Math.round(initialAmountBdt)));
    } else {
      setAmountBdt('');
    }
  }, [isOpen, initialAmountBdt, initialStep]);

  useEffect(() => {
    return () => {
      if (epsPickTimerRef.current) window.clearTimeout(epsPickTimerRef.current);
      if (stepTransTimerRef.current) window.clearTimeout(stepTransTimerRef.current);
    };
  }, []);

  const parsedAmount = Math.max(0, Math.round(Number(amountBdt) || 0));
  const qrMatrix = useMemo(
    () => buildQrMatrix(`CRAZY_TOP_UP_24|${paymentNumbers.bkash}|${parsedAmount}`),
    [paymentNumbers.bkash, parsedAmount]
  );

  useEffect(() => {
    if (!isOpen || step !== 3 || method !== 'bKash') return;
    setSecondsLeft(15 * 60);
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, step, method]);

  useEffect(() => {
    if (!isOpen || epsPhase !== 'connecting') return;
    const t = window.setTimeout(() => {
      setEpsEasyStep('phone');
      setEpsPhase('easy_pay');
    }, 1600);
    return () => window.clearTimeout(t);
  }, [isOpen, epsPhase]);

  if (!isOpen) return null;

  const canAutoCompletePending =
    Boolean(pendingCheckout && onCompletePendingOrder) &&
    walletBalanceBdt >= (pendingCheckout?.totalPayable || Infinity);
  const avatarInitial = (userName?.trim().charAt(0) || 'P').toUpperCase();

  const activeNumber =
    method === 'Nagad'
      ? paymentNumbers.nagad
      : method === 'Rocket'
      ? paymentNumbers.rocket
      : paymentNumbers.bkash;

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleContinueStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (stepTransition) return;
    if (!Number.isFinite(parsedAmount) || parsedAmount < 20) {
      setFeedback({ ok: false, text: 'Minimum Add Money amount is ৳20.' });
      return;
    }
    setFeedback(null);
    soundEngine.playClick();
    triggerStepTransition(
      {
        title: 'নিরাপদ পেমেন্ট গেটওয়ে চালু হচ্ছে...',
        subtitle: `৳${parsedAmount} Add Money করার জন্য পেমেন্ট মেথড লোড হচ্ছে`,
        durationType: 'fast',
        delayMs: 780,
      },
      () => setStep(2)
    );
  };

  const handleSelectMethod = (m: GatewayMethodId) => {
    if (stepTransition) return;
    soundEngine.playClick();
    setPickingMethod(m);
    if (m === 'UddoktaPay') {
      setFeedback(null);
      triggerStepTransition(
        {
          title: 'UddoktaPay নিরাপদ গেটওয়ে চালু হচ্ছে...',
          subtitle: `৳${parsedAmount}.00 পেমেন্ট পেজে নেওয়া হচ্ছে (১ সেকেন্ডে অটো ভেরিফাই)`,
          methodLogo: 'UddoktaPay',
          durationType: 'fast',
          delayMs: 420,
        },
        () => {
          if (!onStartUddoktaPay) {
            setPickingMethod(null);
            setFeedback({ ok: false, text: 'UddoktaPay বর্তমানে উপলব্ধ নয়।' });
            return;
          }
          void onStartUddoktaPay(parsedAmount).then((res) => {
            if (!res.ok) {
              setPickingMethod(null);
              setFeedback({ ok: false, text: res.error || 'UddoktaPay পেমেন্ট শুরু করা যায়নি।' });
            }
          });
        }
      );
      return;
    }
    const labelMap: Record<Exclude<GatewayMethodId, 'UddoktaPay'>, string> = {
      Nagad: 'নগদ (Nagad)',
      Rocket: 'রকেট (Rocket)',
      Upay: 'উপায় (Upay)',
      EPS: 'PAY WITH ≡EPS',
      bKash: 'bKash Bangla QR',
    };
    triggerStepTransition(
      {
        title: `${labelMap[m]} গেটওয়ে চালু হচ্ছে...`,
        subtitle: `৳${parsedAmount}.00 নিরাপদ পেমেন্ট সেশন তৈরি হচ্ছে`,
        methodLogo: m,
        durationType: 'gw',
        delayMs: 520,
      },
      () => {
        setMethod(m);
        setFeedback(null);
        setEpsPhase('gateway');
        setEpsTab('WALLET');
        setEpsChannel('');
        setEpsEasyStep('phone');
        setEpsAcctDigits(Array(11).fill(''));
        setStep(3);
      }
    );
  };

  const handleDownloadQr = () => {
    try {
      const cell = 10;
      const pad = 20;
      const size = qrMatrix.length * cell + pad * 2;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#0f172a';
      qrMatrix.forEach((row, r) =>
        row.forEach((on, c) => {
          if (on) ctx.fillRect(pad + c * cell, pad + r * cell, cell, cell);
        })
      );
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `Crazy_Top_Up_24_QR_${parsedAmount}BDT.png`;
      a.click();
    } catch {
      // Ignore canvas failure
    }
  };

  const handleVerifyQr = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = last4Digits.replace(/\D/g, '');
    if (digits.length !== 4) {
      setFeedback({ ok: false, text: 'আপনার নম্বরের শেষ ৪টি সংখ্যা (4 digits) লিখুন।' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    const uniqueTrx = `QR-${digits}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
    if (pendingCheckout?.mode === 'instant' && onCompleteInstantOrder) {
      const ordRes = await onCompleteInstantOrder({
        paymentMethod: 'bKash (Bangla QR)',
        senderNumber: `Last4: ${digits}`,
        trxId: uniqueTrx,
      });
      setSubmitting(false);
      if (ordRes.ok) {
        setLast4Digits('');
      } else {
        setFeedback({ ok: false, text: `❌ ${ordRes.error || 'অর্ডার জমা দেওয়া যায়নি।'}` });
      }
      return;
    }
    const res = await onSubmitDeposit({
      method: 'bKash (Bangla QR)',
      amountBdt: parsedAmount,
      senderNumber: `Last4: ${digits}`,
      trxId: uniqueTrx,
    });
    setSubmitting(false);
    if (res.ok) {
      soundEngine.playWinFanfare(false);
      setLast4Digits('');
      if (res.autoApproved && pendingCheckout && onCompletePendingOrder) {
        await onCompletePendingOrder();
        return;
      }
      setFeedback({
        ok: true,
        text: res.autoApproved
          ? `✅ অটো-ভেরিফাই সফল! ৳${parsedAmount}.00 BDT সাথে সাথে Crazy_Top_Up (24) ওয়ালেটে যোগ হয়েছে!`
          : `✅ ৳${parsedAmount}.00 BDT ভেরিফাই রিকোয়েস্ট পাঠানো হয়েছে (Ref: ${uniqueTrx})! অ্যাডমিন বা অটো-SMS সিস্টেম যাচাই করে ওয়ালেটে ব্যালেন্স যোগ করবে।`,
      });
    } else {
      setFeedback({ ok: false, text: `❌ ${res.error || 'Verify failed. Please try again.'}` });
    }
  };

  const handleVerifyMfs = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTrx = trxId.trim().toUpperCase();
    if (cleanTrx.length < 4) {
      setFeedback({ ok: false, text: 'সঠিক ট্রানজেকশন আইডি (Transaction ID) দিন।' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    if (pendingCheckout?.mode === 'instant' && onCompleteInstantOrder) {
      const ordRes = await onCompleteInstantOrder({
        paymentMethod: method,
        senderNumber: `${method} MFS`,
        trxId: cleanTrx,
      });
      setSubmitting(false);
      if (ordRes.ok) {
        setTrxId('');
      } else {
        setFeedback({ ok: false, text: `❌ ${ordRes.error || 'অর্ডার জমা দেওয়া যায়নি।'}` });
      }
      return;
    }
    const res = await onSubmitDeposit({
      method,
      amountBdt: parsedAmount,
      senderNumber: `${method} MFS`,
      trxId: cleanTrx,
    });
    setSubmitting(false);
    if (res.ok) {
      soundEngine.playWinFanfare(false);
      setTrxId('');
      if (res.autoApproved && pendingCheckout && onCompletePendingOrder) {
        await onCompletePendingOrder();
        return;
      }
      setFeedback({
        ok: true,
        text: res.autoApproved
          ? `✅ অটো-ভেরিফাই সফল! ৳${parsedAmount} (${method}) TrxID ${cleanTrx} সাথে সাথে ওয়ালেটে যোগ হয়েছে!`
          : `✅ ৳${parsedAmount} (${method}) TrxID ${cleanTrx} ভেরিফাইয়ের জন্য জমা হয়েছে!`,
      });
    } else {
      setFeedback({ ok: false, text: `❌ ${res.error || 'Verify failed. Please try again.'}` });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#eef4fc] text-slate-900 overflow-y-auto flex flex-col animate-modal-in">
      {/* Top White App Bar matching Add Money screenshot */}
      {step === 1 && (
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
          <div className="max-w-md mx-auto px-4 h-14 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 text-left cursor-pointer shrink-0"
            >
              <img
                src={brandLogo}
                alt={brandName}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/Main logo.jpg';
                }}
                className="w-7 h-7 rounded-lg object-cover border border-slate-200"
              />
              <span className="text-[15px] font-black tracking-tight text-[#0f3b8c] whitespace-nowrap">
                {brandName}
              </span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setStep(1);
                  setFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1558c0] text-white text-xs font-extrabold shadow-sm font-mono-num whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>{walletBalanceBdt}৳</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  if (onOpenAccount) {
                    onClose();
                    onOpenAccount();
                  } else {
                    onClose();
                  }
                }}
                aria-label="Account"
                className="w-9 h-9 rounded-full border-2 border-[#a855f7] bg-[#a21caf] text-white font-extrabold text-sm flex items-center justify-center overflow-hidden shadow-sm shrink-0 cursor-pointer"
              >
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt={userName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  avatarInitial
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      <div className={`relative w-full max-w-md mx-auto flex-1 ${step === 1 ? 'pb-24' : 'pb-16'}`}>
        {step === 1 && pendingCheckout && (
          <div className="mx-3.5 sm:mx-4 mt-3.5 rounded-2xl bg-white border border-blue-200 shadow-sm p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-extrabold text-[#1558c0] uppercase tracking-wider">
                Wallet Pay Top-Up
              </div>
              <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                {pendingCheckout.gameName} · {pendingCheckout.packageLabel}
              </div>
              <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                UID: {pendingCheckout.playerUid} · Payable: ৳{pendingCheckout.totalPayable}
              </div>
            </div>
            {canAutoCompletePending ? (
              <button
                type="button"
                disabled={completingOrder}
                onClick={async () => {
                  if (!onCompletePendingOrder) return;
                  setCompletingOrder(true);
                  await onCompletePendingOrder();
                  setCompletingOrder(false);
                }}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {completingOrder ? '...' : `Pay ৳${pendingCheckout.totalPayable}`}
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Change
              </button>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="p-3.5 sm:p-4 space-y-3.5 animate-step-in">
            <div
              className="relative overflow-hidden rounded-[22px] px-5 pt-5 pb-6 text-white shadow-lg"
              style={{
                background: 'linear-gradient(135deg, #0b1b32 0%, #0d4b5e 58%, #0a3647 100%)',
              }}
            >
              <div className="pointer-events-none absolute -right-8 -top-10 w-44 h-44 rounded-full bg-white/[0.04]" />
              <div className="pointer-events-none absolute right-2 -bottom-10 w-36 h-36 rounded-full bg-white/[0.05]" />

              <div className="flex items-center justify-between gap-3 relative z-10">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1558c0] border border-blue-400/35 text-[10.5px] font-extrabold tracking-wider uppercase mb-3 shadow-sm">
                    <Zap className="w-3 h-3 text-sky-300 fill-sky-300" />
                    <span>INSTANT &amp; SECURE</span>
                  </div>
                  <h2 className="text-[25px] font-black leading-[1.12] tracking-tight text-white">
                    Add Money to
                    <span className="block text-[#63b9c8] mt-0.5">Crazy_Top_Up (24)</span>
                  </h2>
                  <p className="text-[12.5px] text-slate-200/90 mt-2 max-w-[235px] leading-[1.45]">
                    Fast, protected wallet recharge for uninterrupted top-ups.
                  </p>
                </div>

                <div className="relative shrink-0 mr-1 mt-5">
                  <div className="w-[74px] h-[54px] rounded-2xl bg-gradient-to-br from-[#3b82f6] to-[#1d4ed8] shadow-xl border border-white/20 flex items-center justify-end pr-2.5 -rotate-6">
                    <div className="w-7 h-5 rounded-md bg-white/20 flex items-center justify-center text-white font-extrabold text-xs">
                      ৳
                    </div>
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-[#22c55e] border-[2.5px] border-[#0c3f50] flex items-center justify-center shadow-md">
                    <Plus className="w-4 h-4 text-white stroke-[3]" />
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[22px] bg-white border border-slate-200/80 shadow-sm p-5">
              <form onSubmit={handleContinueStep} className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#1565d8] text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
                    <Wallet className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-[18px] font-extrabold text-slate-900 leading-tight">
                      Enter Amount
                    </h3>
                    <p className="text-[12.5px] text-slate-500 mt-0.5">
                      Type the amount you want to add.
                    </p>
                  </div>
                </div>

                <div className="pt-1">
                  <label
                    htmlFor="wal-amt-step1"
                    className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5"
                  >
                    AMOUNT
                  </label>
                  <div className="relative flex items-center rounded-2xl border-[1.5px] border-[#2563eb] bg-white px-4 py-3 shadow-[0_0_0_3px_rgba(37,99,235,0.08)]">
                    <span className="text-[22px] font-bold text-slate-500 mr-2.5">৳</span>
                    <input
                      id="wal-amt-step1"
                      type="number"
                      min={20}
                      value={amountBdt}
                      onChange={(e) => {
                        setAmountBdt(e.target.value);
                        setFeedback(null);
                      }}
                      placeholder="Enter amount"
                      className="w-full bg-transparent text-[22px] font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    {amountBdt && (
                      <button
                        type="button"
                        onClick={() => setAmountBdt('')}
                        aria-label="Clear amount"
                        className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-center gap-2 text-[12px] text-slate-500 font-medium">
                    <span className="w-4 h-4 rounded-full bg-[#16a34a] text-white inline-flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                    <span>Amount will be added to your Crazy_Top_Up (24) wallet</span>
                  </div>
                </div>

                {feedback && !feedback.ok && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {feedback.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={Boolean(stepTransition)}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#1565d8] to-[#0f4eb8] hover:from-[#1255ba] hover:to-[#0c429e] text-white font-bold text-[15px] shadow-md shadow-blue-600/25 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-80 transition-all"
                >
                  {stepTransition ? (
                    <>
                      <Loader2 className="w-[18px] h-[18px] animate-spin" />
                      <span>গেটওয়ে প্রস্তুত হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Wallet className="w-[18px] h-[18px]" />
                      <span>Add Money Securely</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="grid grid-cols-3 divide-x divide-slate-200/80 rounded-2xl border border-slate-200/80 bg-[#f8fbff] py-3.5 text-center">
                  <div className="px-2">
                    <Zap className="w-4 h-4 text-[#1565d8] fill-[#1565d8] mx-auto mb-1.5" />
                    <div className="text-[12px] font-bold text-slate-800">Instant</div>
                    <div className="text-[10.5px] text-slate-400 leading-tight mt-0.5">
                      Quick balance update
                    </div>
                  </div>
                  <div className="px-2">
                    <Lock className="w-4 h-4 text-[#1565d8] mx-auto mb-1.5" />
                    <div className="text-[12px] font-bold text-slate-800">Secure</div>
                    <div className="text-[10.5px] text-slate-400 leading-tight mt-0.5">
                      Protected payment
                    </div>
                  </div>
                  <div className="px-2">
                    <Headphones className="w-4 h-4 text-[#1565d8] mx-auto mb-1.5" />
                    <div className="text-[12px] font-bold text-slate-800">Support</div>
                    <div className="text-[10.5px] text-slate-400 leading-tight mt-0.5">
                      Help when needed
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-emerald-200/80 bg-[#f2fbf7] p-3.5 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#dff5ea] text-[#16a34a] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[13px] font-bold text-[#0f5132]">
                      100% Safe &amp; Secure
                    </div>
                    <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                      Your payment is encrypted and handled through trusted payment partners.
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {step === 2 && (
          <div
            className="p-4 sm:p-5 min-h-[calc(100vh-56px)] flex flex-col animate-step-in"
            style={{
              backgroundColor: '#f1f5fb',
              backgroundImage:
                'radial-gradient(rgba(148,163,184,0.18) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          >
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm px-4 py-2.5 flex items-center justify-between mb-6">
              <button
                type="button"
                onClick={() => {
                  if (initialStep === 2) {
                    onClose();
                  } else {
                    setStep(1);
                  }
                }}
                aria-label="Back"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close gateway"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center text-center mb-5">
              <div className="w-20 h-20 rounded-full bg-white shadow-md border border-slate-200 flex items-center justify-center p-1.5 mb-2.5 overflow-hidden">
                <img
                  src={brandLogo}
                  alt={brandName}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/Main logo.jpg';
                  }}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <h3 className="text-lg font-extrabold text-slate-600 tracking-wide">
                {brandName}
              </h3>
            </div>

            <div className="w-full rounded-lg bg-[#0b5ed7] text-white text-center text-sm font-bold py-2.5 shadow-sm mb-4">
              Payment Method
            </div>

            {feedback && !feedback.ok && (
              <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700 text-center">
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {GATEWAY_METHODS.filter(
                (gm) => gm.id !== 'UddoktaPay' || uddoktapayEnabled
              ).map((gm) => {
                const isPicking = pickingMethod === gm.id;
                const isUdp = gm.id === 'UddoktaPay';
                return (
                  <button
                    key={gm.id}
                    type="button"
                    onClick={() => handleSelectMethod(gm.id)}
                    className={`${isUdp ? 'col-span-2 h-[68px]' : 'h-16'} rounded-xl bg-white border flex items-center justify-center px-3 transition-all cursor-pointer active:scale-[0.97] ${
                      isPicking
                        ? 'border-blue-500 ring-2 ring-blue-500/35 bg-blue-50/70 scale-[0.98] shadow-md'
                        : isUdp
                        ? 'border-emerald-400/90 hover:border-emerald-600 shadow-sm hover:shadow-md'
                        : 'border-slate-200/90 hover:border-blue-500 shadow-sm hover:shadow-md'
                    }`}
                    aria-label={gm.label}
                  >
                    <MethodLogo id={gm.id} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="fixed bottom-0 inset-x-0 z-30 bg-[#dbeafe] border-t border-blue-200/90 py-3.5 text-center">
            <span className="text-[15px] font-extrabold text-[#1d4ed8] font-mono-num">
              Pay {parsedAmount}.00
            </span>
          </div>
        )}

        {/* Step 3A: Bangla QR bKash Page (Screenshots 1 & 2) */}
        {step === 3 && method === 'bKash' && (
          <div className="p-3 sm:p-4 bg-[#eef4fc] animate-step-in">
            <div className="rounded-3xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
              {/* Top Recipient Header */}
              <div className="px-4 py-4 flex items-center justify-between gap-2 border-b border-slate-100">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setStep(2);
                      setFeedback(null);
                    }}
                    aria-label="Back"
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="w-9 h-9 rounded-full bg-[#e6f4f7] text-[#1a7f96] font-extrabold text-sm flex items-center justify-center shrink-0">
                    C
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-400 font-medium">Payment recipient</div>
                    <div className="text-[14px] font-extrabold text-slate-900 truncate">
                      Crazy_Top_Up (24)
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-slate-400 font-medium">Total to be paid</div>
                  <div className="text-[15px] font-black text-slate-900">
                    {parsedAmount}.00 BDT
                  </div>
                </div>
              </div>

              {/* Bangla QR Strip */}
              <div className="px-4 py-2.5 bg-[#f8fafc] border-b border-slate-100 flex items-center gap-3">
                <MethodLogo id="bKash" />
                <span className="text-[15px] font-bold text-slate-800">Bangla QR</span>
              </div>

              <div className="p-4 space-y-4">
                {/* 4-Step Pink bKash Bengali Visual Guide */}
                <div className="rounded-xl overflow-hidden border border-pink-200 bg-gradient-to-br from-[#e2136e] via-[#c8105d] to-[#9b0844] text-white p-3 shadow-sm">
                  <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-white/20">
                    <div className="bg-white text-[#e2136e] rounded-md px-2 py-0.5 text-xs font-black">
                      বিকাশ
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-extrabold">বিকাশ পেমেন্ট করুন</div>
                      <div className="text-[10px] text-amber-200 font-bold">মাত্র কয়েকটি ধাপে!</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-[9.5px] leading-tight text-center">
                    <div className="rounded-lg bg-white/95 text-slate-800 p-1.5 font-bold">
                      <span className="inline-block w-4 h-4 rounded-full bg-[#e2136e] text-white text-[9px] leading-4 mb-1">
                        ১
                      </span>
                      <div>QR স্ক্যান বা ডাউনলোড করুন</div>
                    </div>
                    <div className="rounded-lg bg-white/95 text-slate-800 p-1.5 font-bold">
                      <span className="inline-block w-4 h-4 rounded-full bg-[#e2136e] text-white text-[9px] leading-4 mb-1">
                        ২
                      </span>
                      <div>পেমেন্ট অপশন সিলেক্ট করুন</div>
                    </div>
                    <div className="rounded-lg bg-white/95 text-slate-800 p-1.5 font-bold">
                      <span className="inline-block w-4 h-4 rounded-full bg-[#e2136e] text-white text-[9px] leading-4 mb-1">
                        ৩
                      </span>
                      <div>{parsedAmount}.00 টাকা সেন্ড করুন</div>
                    </div>
                    <div className="rounded-lg bg-white/95 text-slate-800 p-1.5 font-bold">
                      <span className="inline-block w-4 h-4 rounded-full bg-[#16a34a] text-white text-[9px] leading-4 mb-1">
                        ৪
                      </span>
                      <div>শেষ ৪ ডিজিট লিখে ভেরিফাই করুন</div>
                    </div>
                  </div>
                </div>

                {/* Pay easily heading & 3 steps */}
                <div className="text-center">
                  <h3 className="text-[16px] font-extrabold text-slate-900">
                    Pay easily with bank or MFS app
                  </h3>
                  <div className="mt-3 flex items-center justify-center gap-3 text-xs text-slate-500 font-medium">
                    <span>Open the app.</span>
                    <span className="w-6 h-6 rounded-full bg-[#1565d8] text-white inline-flex items-center justify-center shrink-0">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                    <span>Scan QR</span>
                    <span className="w-6 h-6 rounded-full bg-[#1565d8] text-white inline-flex items-center justify-center shrink-0">
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                    <span>Confirm payment.</span>
                  </div>
                </div>

                {/* QR Box */}
                <div className="relative mx-auto max-w-[270px] rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
                  <div className="flex items-center justify-center gap-1 text-base font-black text-[#e2136e] mb-1">
                    <span>bKash</span>
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M3 10l9-6 3 6 6 2-7 5-5 4-1-6-5-5Z" />
                    </svg>
                  </div>
                  <div className="inline-block px-3.5 py-0.5 rounded-full bg-[#e2136e] text-white text-[10px] font-extrabold tracking-wide mb-3">
                    BANGLA QR PAYMENT
                  </div>

                  <div className="relative mx-auto w-[172px] h-[172px] p-2.5 bg-white flex items-center justify-center">
                    <span className="pointer-events-none absolute top-0 left-0 w-5 h-5 border-t-[2.5px] border-l-[2.5px] border-[#e2136e] rounded-tl-md" />
                    <span className="pointer-events-none absolute top-0 right-0 w-5 h-5 border-t-[2.5px] border-r-[2.5px] border-[#e2136e] rounded-tr-md" />
                    <span className="pointer-events-none absolute bottom-0 left-0 w-5 h-5 border-b-[2.5px] border-l-[2.5px] border-[#e2136e] rounded-bl-md" />
                    <span className="pointer-events-none absolute bottom-0 right-0 w-5 h-5 border-b-[2.5px] border-r-[2.5px] border-[#e2136e] rounded-br-md" />
                    <svg viewBox="0 0 25 25" className="w-full h-full">
                      {qrMatrix.map((row, r) =>
                        row.map((on, c) =>
                          on ? <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0f172a" /> : null
                        )
                      )}
                    </svg>
                  </div>

                  <div className="mt-2.5 inline-block px-3.5 py-0.5 rounded-full bg-[#e2136e] text-white text-[10px] font-extrabold tracking-wide uppercase">
                    Crazy_Top_Up (24)
                  </div>
                  <div className="mt-1 text-[10.5px] font-mono-num font-bold text-slate-600">
                    Number: {paymentNumbers.bkash}
                  </div>
                  <div className="mt-2.5 mx-1 rounded-lg border border-[#e2136e]/30 px-2 py-1.5 grid grid-cols-3 divide-x divide-slate-200 text-[8.5px] font-bold text-slate-600">
                    <div className="px-1">
                      <span className="inline-block w-3.5 h-3.5 rounded-full bg-[#e2136e] text-white leading-[14px] mr-0.5">১</span>
                      বিকাশ অ্যাপ খুলুন
                    </div>
                    <div className="px-1">
                      <span className="inline-block w-3.5 h-3.5 rounded-full bg-[#e2136e] text-white leading-[14px] mr-0.5">২</span>
                      QR স্ক্যান করুন
                    </div>
                    <div className="px-1">
                      <span className="inline-block w-3.5 h-3.5 rounded-full bg-[#e2136e] text-white leading-[14px] mr-0.5">৩</span>
                      পেমেন্ট করুন
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadQr}
                    aria-label="Download QR"
                    title="Download QR"
                    className="absolute -bottom-3 -right-3 w-11 h-11 rounded-full bg-[#1565d8] hover:bg-[#1255ba] text-white shadow-lg flex items-center justify-center cursor-pointer"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                </div>

                <p className="text-center text-[11.5px] text-slate-500 leading-relaxed pt-1">
                  Send exactly <strong className="text-slate-800">{parsedAmount}.00 BDT</strong> . Verify
                  the recipient&apos;s name in the app after scanning the QR code.
                </p>

                {/* Countdown Timer Box */}
                <div className="rounded-xl bg-[#f1f5fb] border border-slate-200/80 px-4 py-3 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-[#1565d8]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#1565d8] animate-pulse shrink-0" />
                    <span>Waiting for payment confirmation...</span>
                  </div>
                  <span className="font-extrabold text-slate-700 font-mono-num shrink-0">
                    {mins}m {secs}s বাকি
                  </span>
                </div>

                {/* Last 4 digits Verify Box */}
                <form
                  onSubmit={handleVerifyQr}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <label
                    htmlFor="qr-last4"
                    className="block text-[14px] font-extrabold text-slate-800 mb-3"
                  >
                    Enter the last 4 digits of your number.
                  </label>
                  <div className="flex items-center gap-2.5">
                    <input
                      id="qr-last4"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={last4Digits}
                      onChange={(e) => {
                        setLast4Digits(e.target.value.replace(/\D/g, '').slice(0, 4));
                        setFeedback(null);
                      }}
                      placeholder="Last 4 digits"
                      className="flex-1 min-w-0 rounded-xl border border-slate-300 focus:border-[#1565d8] focus:outline-none px-3.5 py-2.5 text-sm font-mono-num text-slate-900"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2.5 rounded-xl bg-[#1565d8] hover:bg-[#1255ba] text-white text-sm font-bold cursor-pointer disabled:opacity-60 shrink-0"
                    >
                      {submitting ? '...' : 'Verify'}
                    </button>
                  </div>
                  {feedback && (
                    <div
                      className={`mt-3 rounded-xl border px-3 py-2 text-xs font-semibold ${
                        feedback.ok
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                          : 'border-red-300 bg-red-50 text-red-700'
                      }`}
                    >
                      {feedback.text}
                    </div>
                  )}
                  {canAutoCompletePending && pendingCheckout && onCompletePendingOrder && (
                    <button
                      type="button"
                      disabled={completingOrder}
                      onClick={async () => {
                        setCompletingOrder(true);
                        await onCompletePendingOrder();
                        setCompletingOrder(false);
                      }}
                      className="mt-3 w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      {completingOrder ? '...' : `✅ অর্ডার সম্পন্ন করুন (Pay ৳${pendingCheckout.totalPayable})`}
                    </button>
                  )}
                </form>

                {/* Supported Apps Row */}
                <div className="pt-1 text-center">
                  <div className="text-[11px] text-slate-400 mb-2">Supported apps:</div>
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    {['bKash', 'নগদ', 'রকেট', 'City Bank', 'IBBL'].map((app) => (
                      <span
                        key={app}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[10px] font-extrabold text-slate-700"
                      >
                        {app}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 3B: Mobile Bank Instruction Checkout (Nagad / Rocket / Upay - Screenshot 3) */}
        {step === 3 && method !== 'bKash' && method !== 'EPS' && method !== 'UddoktaPay' && (
          <div
            className="p-4 sm:p-5 animate-step-in"
            style={{
              backgroundColor: '#f1f5fb',
              backgroundImage:
                'radial-gradient(rgba(148,163,184,0.18) 1px, transparent 1px)',
              backgroundSize: '18px 18px',
            }}
          >
            {/* Top Bar */}
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm px-3.5 py-2.5 flex items-center justify-between mb-3">
              <button
                type="button"
                onClick={() => {
                  setStep(2);
                  setFeedback(null);
                }}
                aria-label="Back to payment methods"
                className="w-7 h-7 rounded-full border border-slate-300 text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Method Banner Card */}
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm py-3 px-4 flex items-center justify-center mb-3">
              <MethodLogo id={method} />
            </div>

            {/* Merchant Card */}
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm px-4 py-2.5 flex items-center gap-3 mb-2.5">
              <div className="w-9 h-9 rounded-full border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src={brandLogo}
                  alt={brandName}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/Main logo.jpg';
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="text-[14px] font-extrabold text-slate-600">
                {brandName}
              </span>
            </div>

            {/* Amount Card */}
            <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm px-4 py-2.5 text-[16px] font-extrabold text-slate-600 mb-3">
              ৳ {parsedAmount}
            </div>

            {/* Colored TrxID & Bengali Instructions Card */}
            <form onSubmit={handleVerifyMfs} className="space-y-3">
              <div
                className="rounded-2xl p-4 text-white shadow-md"
                style={{ backgroundColor: METHOD_META[method].cardBg }}
              >
                <div className="text-center text-[15px] font-extrabold mb-3">
                  ট্রানজেকশন আইডি দিন
                </div>
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => {
                    setTrxId(e.target.value.toUpperCase());
                    setFeedback(null);
                  }}
                  placeholder="ট্রানজেকশন আইডি দিন"
                  className="w-full rounded-xl bg-white text-slate-900 placeholder:text-slate-400 px-3.5 py-2.5 text-sm font-bold focus:outline-none mb-3"
                />

                <ul className="space-y-2 text-[12px] leading-relaxed divide-y divide-white/20">
                  <li className="pt-1 flex items-start gap-2">
                    <span>•</span>
                    <span>
                      {METHOD_META[method].ussd} ডায়াল করে আপনার {METHOD_META[method].appName} মোবাইল মেনুতে
                      যান অথবা {METHOD_META[method].appName} অ্যাপে যান।
                    </span>
                  </li>
                  <li className="pt-2 flex items-start gap-2">
                    <span>•</span>
                    <span>Send Money -এ ক্লিক করুন।</span>
                  </li>
                  <li className="pt-2 flex flex-wrap items-center gap-2">
                    <span>• এই নম্বরে টাকা পাঠানঃ</span>
                    <strong className="font-mono-num text-[13px] text-amber-200">
                      {activeNumber}
                    </strong>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeNumber).catch(() => {});
                        setCopiedNum(true);
                        window.setTimeout(() => setCopiedNum(false), 1800);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedNum ? 'কপি হয়েছে' : 'কপি'}</span>
                    </button>
                  </li>
                  <li className="pt-2 flex items-start gap-2">
                    <span>•</span>
                    <span>
                      টাকার পরিমাণঃ <strong className="text-amber-200">{parsedAmount}</strong>
                    </span>
                  </li>
                  <li className="pt-2 flex items-start gap-2">
                    <span>•</span>
                    <span>
                      নিশ্চিত করে এখন আপনার {METHOD_META[method].appName} মোবাইল মেনু PIN লিখুন।
                    </span>
                  </li>
                  <li className="pt-2 flex items-start gap-2">
                    <span>•</span>
                    <span>টাকা পাঠান এবং ট্রানজ্যাকশন আইডি কপি করুন।</span>
                  </li>
                  <li className="pt-2 flex items-start gap-2">
                    <span>•</span>
                    <span>ট্রানজ্যাকশন আইডি লিখে ভেরিফাই চাপুন।</span>
                  </li>
                </ul>
              </div>

              {feedback && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                    feedback.ok
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-red-300 bg-red-50 text-red-700'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {canAutoCompletePending && pendingCheckout && onCompletePendingOrder && (
                <button
                  type="button"
                  disabled={completingOrder}
                  onClick={async () => {
                    setCompletingOrder(true);
                    await onCompletePendingOrder();
                    setCompletingOrder(false);
                  }}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {completingOrder ? '...' : `✅ অর্ডার সম্পন্ন করুন (Pay ৳${pendingCheckout.totalPayable})`}
                </button>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl text-white font-extrabold text-[15px] shadow-md cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: METHOD_META[method].btnBg }}
              >
                {submitting ? 'ভেরিফাই হচ্ছে...' : 'ভেরিফাই'}
              </button>
            </form>
          </div>
        )}

        {/* Step 3C: EPS Payment Gateway (PAY WITH ≡EPS) */}
        {step === 3 && method === 'EPS' && (
          <div className="p-3.5 sm:p-4 bg-[#dfe3e8] animate-step-in">
            <div className="rounded-xl bg-white border border-slate-200 shadow-lg p-3.5 sm:p-4 space-y-2.5 text-slate-800">
              {/* Merchant Header Card */}
              <div className="rounded-lg border border-slate-200 bg-white shadow-xs px-3 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-lg border border-slate-100 bg-white overflow-hidden flex items-center justify-center shrink-0 p-1">
                    <img
                      src={brandLogo}
                      alt={brandName}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/Main logo.jpg';
                      }}
                      className="w-full h-full object-cover rounded"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-slate-900 truncate">
                      {brandName}
                    </div>
                    <div className="text-[11px] font-mono-num text-slate-500">
                      MID: CTU24910450515D21
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <div className="inline-flex rounded border border-slate-200 overflow-hidden text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setEpsLang('En')}
                      className={`px-1.5 py-0.5 cursor-pointer ${
                        epsLang === 'En' ? 'bg-[#006a4e] text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      En
                    </button>
                    <button
                      type="button"
                      onClick={() => setEpsLang('Bn')}
                      className={`px-1.5 py-0.5 cursor-pointer ${
                        epsLang === 'Bn' ? 'bg-[#006a4e] text-white' : 'bg-white text-slate-600'
                      }`}
                    >
                      Bn
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStep(2);
                      setFeedback(null);
                    }}
                    aria-label="Back to Payment Methods"
                    className="text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Support | FAQ | Offers | Login Strip */}
              <div className="rounded-lg border border-slate-200 bg-white shadow-xs grid grid-cols-4 divide-x divide-slate-200 py-2 text-center">
                <button
                  type="button"
                  onClick={() =>
                    setFeedback({
                      ok: true,
                      text: `হেল্পলাইন নম্বর: ${paymentNumbers.bkash} (bKash) / ${paymentNumbers.nagad} (Nagad)`,
                    })
                  }
                  className="flex flex-col items-center gap-1 text-[10.5px] font-semibold text-slate-600 hover:text-[#006a4e] cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full border border-slate-300 bg-slate-50 flex items-center justify-center">
                    <Headphones className="w-3.5 h-3.5 text-slate-500" />
                  </span>
                  <span>{epsLang === 'Bn' ? 'সাপোর্ট' : 'Support'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFeedback({
                      ok: true,
                      text: 'যেকোনো ওয়ালেট সিলেক্ট করে Pay বাটনে চাপুন এবং TrxID দিয়ে ভেরিফাই করুন।',
                    })
                  }
                  className="flex flex-col items-center gap-1 text-[10.5px] font-semibold text-slate-600 hover:text-[#006a4e] cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full border border-slate-300 bg-slate-50 flex items-center justify-center">
                    <Info className="w-3.5 h-3.5 text-slate-500" />
                  </span>
                  <span>FAQ</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFeedback({
                      ok: true,
                      text: 'Crazy_Top_Up (24) ওয়ালেট অ্যাড মানিতে ৩% ক্যাশব্যাক ও স্পিন অফার প্রযোজ্য!',
                    })
                  }
                  className="flex flex-col items-center gap-1 text-[10.5px] font-semibold text-slate-600 hover:text-[#006a4e] cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full border border-slate-300 bg-slate-50 flex items-center justify-center">
                    <Gift className="w-3.5 h-3.5 text-slate-500" />
                  </span>
                  <span>{epsLang === 'Bn' ? 'অফার' : 'Offers'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex flex-col items-center gap-1 text-[10.5px] font-semibold text-slate-600 hover:text-[#006a4e] cursor-pointer"
                >
                  <span className="w-7 h-7 rounded-full border border-slate-300 bg-slate-50 flex items-center justify-center">
                    <UserCircle2 className="w-3.5 h-3.5 text-slate-500" />
                  </span>
                  <span>{epsLang === 'Bn' ? 'মেথড' : 'Login'}</span>
                </button>
              </div>

              {/* CARD | WALLET | INTERNET BANK Tabs + Color-on-Select Logos */}
              <div className="rounded-lg border border-slate-200 overflow-hidden bg-white">
                <div className="grid grid-cols-3 border-b border-slate-200 text-[10.5px] font-bold">
                  {(['CARD', 'WALLET', 'INTERNET BANK'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setEpsTab(tab);
                        setEpsChannel(tab === 'CARD' ? 'VISA/Mastercard' : '');
                        setEpsPhase('gateway');
                        setFeedback(null);
                      }}
                      className={`py-2.5 px-1 text-center cursor-pointer transition-colors ${
                        epsTab === tab
                          ? 'bg-[#006a4e] text-white'
                          : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Channels Grid with faint EPS watermark */}
                <div className="relative p-3.5 pr-4 min-h-[200px] max-h-[225px] overflow-y-auto">
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[64px] font-black tracking-widest text-slate-100/90 select-none -rotate-12">
                    EPS
                  </div>

                  {epsTab === 'WALLET' && (
                    <div className="relative z-10 grid grid-cols-3 gap-x-2 gap-y-5 items-center pt-1">
                      {[
                        {
                          id: 'bKash',
                          renderLogo: (active: boolean) => (
                            <div className="flex items-center justify-center gap-1">
                              <span
                                className={`text-[12.5px] font-bold tracking-tight ${
                                  active ? 'text-[#e2136e]' : 'text-slate-700'
                                }`}
                              >
                                bKash
                              </span>
                              <svg
                                className={`w-5 h-5 ${active ? 'fill-[#e2136e]' : 'fill-slate-600'}`}
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                              >
                                <path d="M3 10l9-6 3 6 6 2-7 5-5 4-1-6-5-5Z" />
                              </svg>
                            </div>
                          ),
                        },
                        {
                          id: 'নগদ',
                          renderLogo: (active: boolean) => (
                            <div className="flex items-center justify-center gap-1.5">
                              <svg className="w-6 h-6 shrink-0" viewBox="0 0 40 40" aria-hidden="true">
                                <circle
                                  cx="20"
                                  cy="20"
                                  r="16"
                                  fill={active ? '#fef3c7' : 'none'}
                                  stroke={active ? '#f59e0b' : '#64748b'}
                                  strokeWidth="2.8"
                                />
                                <path
                                  d="M12 24c3-7 9-12 16-11-3 2-5 5-5 8 2-2 4-3 6-3-2 4-6 8-12 9-2 0-4-1-5-3Z"
                                  fill={active ? '#dc2626' : '#64748b'}
                                />
                              </svg>
                              <div className="text-left leading-none">
                                <div
                                  className={`text-[13.5px] font-black ${
                                    active ? 'text-[#dc2626]' : 'text-slate-600'
                                  }`}
                                >
                                  নগদ
                                </div>
                                {active && (
                                  <div className="text-[6px] font-bold text-[#dc2626] mt-0.5 whitespace-nowrap">
                                    ডাক বিভাগের ডিজিটাল লেনদেন
                                  </div>
                                )}
                              </div>
                            </div>
                          ),
                        },
                        {
                          id: 'উপায়',
                          renderLogo: (active: boolean) => (
                            <div className="flex flex-col items-center leading-none">
                              <svg className="w-6 h-4" viewBox="0 0 48 32" aria-hidden="true">
                                <path
                                  d="M8 6c0 12 6 20 16 20s16-8 16-20h-7c0 8-3.5 13-9 13s-9-5-9-13H8Z"
                                  fill={active ? '#facc15' : '#94a3b8'}
                                />
                                <circle cx="15" cy="6" r="3.5" fill={active ? '#1e3a8a' : '#475569'} />
                                <circle cx="33" cy="6" r="3.5" fill={active ? '#1e3a8a' : '#475569'} />
                              </svg>
                              <span
                                className={`text-[10px] font-black mt-0.5 ${
                                  active ? 'text-[#1e3a8a]' : 'text-slate-600'
                                }`}
                              >
                                উপায়
                              </span>
                            </div>
                          ),
                        },
                        {
                          id: 'OK Wallet',
                          renderLogo: (active: boolean) => (
                            <div
                              className={`flex items-center justify-center gap-1 font-black text-[13px] ${
                                active ? 'text-[#d97706]' : 'text-slate-700'
                              }`}
                            >
                              <svg
                                className="w-5 h-5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                              >
                                <circle cx="12" cy="12" r="9.5" />
                                <circle cx="9" cy="10" r="1" fill="currentColor" stroke="none" />
                                <circle cx="15" cy="10" r="1" fill="currentColor" stroke="none" />
                                <path d="M8.5 14.5c1 1.6 2.2 2.2 3.5 2.2s2.5-.6 3.5-2.2" />
                              </svg>
                              <span>OK</span>
                            </div>
                          ),
                        },
                        {
                          id: 'mCash',
                          renderLogo: (active: boolean) => (
                            <div className="flex items-center justify-center gap-1">
                              <span
                                className={`w-5 h-6 text-white text-[9px] font-black flex items-center justify-center rounded-xs ${
                                  active ? 'bg-[#007b40]' : 'bg-slate-600'
                                }`}
                              >
                                M
                              </span>
                              <div
                                className={`text-left leading-none ${
                                  active ? 'text-[#007b40]' : 'text-slate-700'
                                }`}
                              >
                                <div className="text-[10px] font-black">এম</div>
                                <div className="text-[9px] font-bold">ক্যাশ</div>
                              </div>
                            </div>
                          ),
                        },
                        {
                          id: 'Islamic Wallet',
                          renderLogo: (active: boolean) => (
                            <div className="text-center leading-none">
                              <div
                                className={`text-[11px] font-black italic tracking-tight ${
                                  active ? 'text-[#00875a]' : 'text-slate-600'
                                }`}
                              >
                                Islamic
                              </div>
                              <div
                                className={`text-[9px] font-bold ${
                                  active ? 'text-[#059669]' : 'text-slate-400'
                                }`}
                              >
                                Wallet
                              </div>
                            </div>
                          ),
                        },
                        {
                          id: 'Meghna Pay',
                          renderLogo: (active: boolean) => (
                            <div className="text-left leading-none pl-1">
                              <div
                                className={`text-[9px] font-bold italic ${
                                  active ? 'text-[#0284c7]' : 'text-slate-600'
                                }`}
                              >
                                meghna
                              </div>
                              <div
                                className={`text-[14px] font-black italic -mt-0.5 ${
                                  active ? 'text-[#0369a1]' : 'text-slate-600'
                                }`}
                              >
                                pay
                              </div>
                            </div>
                          ),
                        },
                      ].map((w) => {
                        const active = epsChannel === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setEpsChannel(w.id);
                              setFeedback(null);
                              if (epsPickTimerRef.current) {
                                window.clearTimeout(epsPickTimerRef.current);
                              }
                              epsPickTimerRef.current = window.setTimeout(() => {
                                epsPickTimerRef.current = null;
                                startEpsConnect(w.id);
                              }, 220);
                            }}
                            className={`relative px-1.5 py-2 rounded-lg flex items-center justify-center cursor-pointer transition-all duration-200 active:scale-95 ${
                              active ? 'bg-emerald-50/90 ring-2 ring-emerald-500/45 scale-[1.03]' : 'hover:bg-slate-50'
                            }`}
                          >
                            {active && (
                              <span className="animate-chk-pop absolute -top-0.5 right-1 w-4 h-4 rounded-full bg-[#22c55e] text-white flex items-center justify-center shadow-xs z-20">
                                <Check className="w-2.5 h-2.5 stroke-[3.2]" />
                              </span>
                            )}
                            {w.renderLogo(active)}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {epsTab === 'CARD' && (
                    <div className="relative z-10 space-y-2">
                      <div className="flex items-center gap-2.5 pb-1">
                        <span className="text-[13px] font-black italic tracking-tight text-[#1e3a8a]">
                          VISA
                        </span>
                        <span className="inline-flex items-center -space-x-1.5" aria-hidden="true">
                          <span className="w-3.5 h-3.5 rounded-full bg-[#eb001b] inline-block" />
                          <span className="w-3.5 h-3.5 rounded-full bg-[#f79e1b]/90 inline-block" />
                        </span>
                        <span className="text-[11px] font-semibold text-[#0284c7]">
                          Other Cards
                        </span>
                      </div>
                      <input
                        type="text"
                        placeholder="Enter Card Number"
                        onChange={() => setEpsChannel('Card')}
                        className="w-full rounded border border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#006a4e]"
                      />
                      <div className="grid grid-cols-2">
                        <input
                          type="text"
                          placeholder="MM/YY"
                          className="w-full rounded-l border border-r-0 border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#006a4e]"
                        />
                        <input
                          type="text"
                          placeholder="CVC/CVV"
                          className="w-full rounded-r border border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#006a4e]"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Card Holder Name"
                        className="w-full rounded border border-slate-300 bg-white/90 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#006a4e]"
                      />
                      <label className="flex items-center gap-2 rounded border border-slate-200 bg-white/80 px-3 py-2 text-[11px] font-medium text-slate-700 cursor-pointer">
                        <input type="checkbox" className="rounded border-slate-300 accent-[#006a4e]" />
                        <span>Save &amp; remember me</span>
                      </label>
                    </div>
                  )}

                  {epsTab === 'INTERNET BANK' && (
                    <div className="relative z-10 grid grid-cols-3 gap-x-2 gap-y-5 items-center pt-1">
                      {[
                        {
                          id: 'Islami Bank Bangladesh',
                          renderLogo: (active: boolean) => (
                            <div className="flex flex-col items-center leading-tight">
                              <svg className="w-14 h-9" viewBox="0 0 80 46" aria-hidden="true">
                                <ellipse
                                  cx="40"
                                  cy="23"
                                  rx="32"
                                  ry="17"
                                  fill="none"
                                  stroke={active ? '#007b40' : '#475569'}
                                  strokeWidth="2.4"
                                  strokeDasharray="4 2"
                                />
                                <circle
                                  cx="40"
                                  cy="23"
                                  r="11"
                                  fill={active ? '#007b40' : '#64748b'}
                                />
                                <path d="M35 27v-7l5-4 5 4v7h-10Z" fill="#ffffff" />
                              </svg>
                            </div>
                          ),
                        },
                        {
                          id: 'Southeast Bank PLC',
                          renderLogo: (active: boolean) => (
                            <div className="flex flex-col items-center leading-none">
                              <div
                                className={`text-[18px] font-black tracking-tighter ${
                                  active ? 'text-[#dc2626]' : 'text-slate-700'
                                }`}
                              >
                                <span className={active ? 'text-[#1e3a8a]' : 'text-slate-600'}>
                                  S
                                </span>
                                B
                              </div>
                              <div
                                className={`text-[7.5px] font-extrabold mt-0.5 whitespace-nowrap ${
                                  active ? 'text-[#1e293b]' : 'text-slate-600'
                                }`}
                              >
                                Southeast Bank PLC
                              </div>
                            </div>
                          ),
                        },
                        {
                          id: 'Citytouch',
                          renderLogo: (active: boolean) => (
                            <div className="text-center leading-tight">
                              <div
                                className={`text-[11.5px] font-black ${
                                  active ? 'text-[#dc2626]' : 'text-slate-600'
                                }`}
                              >
                                Citytouch
                              </div>
                              <div
                                className={`text-[8px] font-bold ${
                                  active ? 'text-[#b91c1c]' : 'text-slate-400'
                                }`}
                              >
                                City Bank
                              </div>
                            </div>
                          ),
                        },
                      ].map((b) => {
                        const active = epsChannel === b.id;
                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setEpsChannel(b.id);
                              setFeedback(null);
                              if (epsPickTimerRef.current) {
                                window.clearTimeout(epsPickTimerRef.current);
                              }
                              epsPickTimerRef.current = window.setTimeout(() => {
                                epsPickTimerRef.current = null;
                                startEpsConnect(b.id);
                              }, 220);
                            }}
                            className={`relative px-1 py-2 rounded-lg flex items-center justify-center cursor-pointer transition-all duration-200 active:scale-95 ${
                              active ? 'bg-emerald-50/90 ring-2 ring-emerald-500/45 scale-[1.03]' : 'hover:bg-slate-50'
                            }`}
                          >
                            {active && (
                              <span className="animate-chk-pop absolute -top-0.5 right-1 w-4 h-4 rounded-full bg-[#22c55e] text-white flex items-center justify-center shadow-xs z-20">
                                <Check className="w-2.5 h-2.5 stroke-[3.2]" />
                              </span>
                            )}
                            {b.renderLogo(active)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {feedback && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                    feedback.ok
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-red-300 bg-red-50 text-red-700'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              {/* Green PAY BDT CTA with crisp white tap SVG */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  startEpsConnect();
                }}
                className="w-full py-2.5 rounded-md bg-[#006a4e] hover:bg-[#00553e] text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <svg className="w-4 h-4 stroke-white fill-none" viewBox="0 0 24 24" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M10 11V4.5a1.5 1.5 0 0 1 3 0V11" />
                  <path d="M13 10.5V9a1.5 1.5 0 0 1 3 0v2" />
                  <path d="M16 11v-1a1.5 1.5 0 0 1 3 0v5a6 6 0 0 1-6 6h-2a6 6 0 0 1-5.2-3l-2.3-4a1.5 1.5 0 0 1 2.6-1.5L10 15" />
                  <circle cx="11.5" cy="4.5" r="3.5" strokeDasharray="2 2" strokeOpacity="0.65" />
                </svg>
                <span>PAY BDT {parsedAmount}.00</span>
              </button>

              <p className="text-[10.5px] text-slate-600 leading-relaxed">
                By clicking this pay button you agree our terms and conditions which is limited to
                facilitating your payment to the merchant mentioned above{' '}
                <span className="text-[#0284c7] font-semibold">Terms of Service</span>
              </p>

              {/* Compliance Badges + Verified by EPS */}
              <div className="pt-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center gap-1 px-2 py-1 rounded border border-emerald-700/40 text-emerald-800">
                    <span className="text-[11px] font-black leading-none">PSO</span>
                    <span className="text-[7px] font-bold uppercase tracking-wider">LICENSED</span>
                  </div>
                  <div className="inline-flex items-center gap-1 text-[#0f5132]">
                    <span className="bg-[#0e4f5c] text-white px-1.5 py-0.5 rounded-xs text-[10px] font-black">
                      PCI✓
                    </span>
                    <span className="text-[7.5px] font-extrabold leading-tight uppercase text-[#0e4f5c]">
                      DSS<br />COMPLIANT
                    </span>
                  </div>
                </div>
                <div className="text-right flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-slate-500">Verified by</span>
                  <div className="leading-none">
                    <div className="text-[13px] font-black text-[#dc2626] tracking-tight">≡EPS</div>
                    <div className="text-[5.5px] font-bold text-slate-500 tracking-wider">
                      EASY PAYMENT SYSTEM
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Connecting Overlay Modal (Screenshot 3) */}
            {epsPhase === 'connecting' && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-black/55 backdrop-blur-sm">
                <div className="animate-step-in relative w-full max-w-[320px] rounded-2xl bg-white shadow-2xl overflow-hidden text-center border border-slate-100">
                  <div
                    className="h-1.5 w-full"
                    style={{
                      background: 'linear-gradient(90deg, #006a4e 0%, #f59e0b 52%, #e11d48 100%)',
                    }}
                  />
                  <div className="px-6 py-7 space-y-4">
                    <div className="animate-eps-halo mx-auto min-w-[116px] w-fit h-14 rounded-xl bg-white border border-slate-100 flex items-center justify-center px-3.5">
                      {renderEpsChannelLogo(epsChannel)}
                    </div>

                    <div className="flex items-center justify-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#006a4e] animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 rounded-full bg-[#006a4e] animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 rounded-full bg-[#006a4e] animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>

                    <div>
                      <h4 className="text-[17px] font-extrabold text-slate-900">
                        Connecting to {epsChannel === 'নগদ' ? 'Nagad' : epsChannel}
                      </h4>
                      <p className="text-[12px] text-slate-500 mt-1.5 leading-relaxed">
                        Please wait while we securely redirect you for MFS / Wallet payment.
                      </p>
                    </div>

                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full w-full rounded-full animate-progress-fill-eps"
                        style={{
                          background: 'linear-gradient(90deg, #006a4e 0%, #f59e0b 60%, #e11d48 100%)',
                        }}
                      />
                    </div>

                    <div className="pt-1 space-y-1">
                      <div className="inline-flex items-center justify-center gap-1.5 text-[11.5px] font-bold text-slate-700">
                        <Lock className="w-3.5 h-3.5 text-amber-500" />
                        <span>Secure payment processing</span>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Please do not refresh, go back, or close this page.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Easy Payment System Checkout Page (Screenshot 2) */}
            {epsPhase === 'easy_pay' && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
                <div
                  className="animate-step-in relative w-full max-w-[330px] rounded-md border-[3px] border-neutral-900 shadow-2xl px-5 pt-4 pb-6 text-white"
                  style={{
                    background:
                      epsChannel === 'bKash'
                        ? 'radial-gradient(circle at 50% 45%, #e11d74 0%, #9b0b48 75%, #750735 100%)'
                        : epsChannel === 'উপায়' || epsChannel === 'Meghna Pay'
                        ? 'radial-gradient(circle at 50% 45%, #1d4ed8 0%, #1e3a8a 75%, #172554 100%)'
                        : epsChannel.includes('Bank') || epsChannel === 'mCash' || epsChannel === 'Islamic Wallet'
                        ? 'radial-gradient(circle at 50% 45%, #007b40 0%, #00553e 75%, #003828 100%)'
                        : 'radial-gradient(circle at 50% 45%, #dc2626 0%, #991b1b 72%, #780f0f 100%)',
                  }}
                >
                  {/* Top-right বাং | Eng toggle */}
                  <div className="flex justify-end">
                    <div className="inline-flex rounded border border-white/75 overflow-hidden text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => setEpsEasyLang('বাং')}
                        className={`px-1.5 py-0.5 cursor-pointer ${
                          epsEasyLang === 'বাং' ? 'bg-white text-red-700' : 'text-white'
                        }`}
                      >
                        বাং
                      </button>
                      <button
                        type="button"
                        onClick={() => setEpsEasyLang('Eng')}
                        className={`px-1.5 py-0.5 cursor-pointer ${
                          epsEasyLang === 'Eng' ? 'bg-white text-red-700' : 'text-white'
                        }`}
                      >
                        Eng
                      </button>
                    </div>
                  </div>

                  {/* Cart SVG + Easy Payment System Header */}
                  <div className="flex flex-col items-center text-center mt-1 mb-5">
                    <svg className="w-11 h-9 stroke-white fill-none mb-1.5" viewBox="0 0 48 36" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="20" cy="30" r="2.2" />
                      <circle cx="32" cy="30" r="2.2" />
                      <path d="M12 7h5l3 16h15l4-11H18" />
                      <path d="M23 12l3-6 5 2-2 4M29 12l4-5 4 3-2 2" />
                      <path d="M7 11h4M5 15h6M8 19h5" strokeOpacity="0.65" />
                    </svg>
                    <h3 className="text-[14px] font-bold tracking-wide text-white">
                      {epsEasyLang === 'বাং' ? 'ইজি পেমেন্ট সিস্টেম' : 'Easy Payment System'}
                    </h3>
                  </div>

                  {/* Invoice Metadata */}
                  <div className="space-y-1.5 text-[11.5px] text-white/95 mb-5">
                    <div className="flex gap-2">
                      <span className="font-bold">Invoice No:</span>
                      <span className="font-mono-num tracking-wide">{epsInvoiceNo}</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-bold">Total Amount:</span>
                      <span className="font-bold">BDT {parsedAmount}.00</span>
                    </div>
                    <div className="flex gap-2">
                      <span className="font-bold">Charge:</span>
                      <span className="font-bold">BDT 0</span>
                    </div>
                  </div>

                  {epsEasyStep === 'phone' ? (
                    <div className="space-y-4">
                      <div className="text-center">
                        <div className="text-[12.5px] font-semibold text-white mb-2.5">
                          {epsEasyLang === 'বাং'
                            ? `আপনার ${epsChannel} অ্যাকাউন্ট নম্বর`
                            : `Your ${epsChannel === 'নগদ' ? 'Nagad' : epsChannel} Account Number`}
                        </div>
                        <div className="flex items-center justify-center gap-1">
                          {epsAcctDigits.map((d, idx) => (
                            <React.Fragment key={idx}>
                              {(idx === 3 || idx === 7) && (
                                <span className="text-white/90 font-bold text-xs px-0.5">-</span>
                              )}
                              <input
                                id={`eps-d-${idx}`}
                                type="text"
                                inputMode="numeric"
                                maxLength={1}
                                value={d}
                                onChange={(e) => {
                                  const val = e.target.value.replace(/\D/g, '').slice(-1);
                                  const next = [...epsAcctDigits];
                                  next[idx] = val;
                                  setEpsAcctDigits(next);
                                  setFeedback(null);
                                  if (val && idx < 10) {
                                    document.getElementById(`eps-d-${idx + 1}`)?.focus();
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Backspace' && !epsAcctDigits[idx] && idx > 0) {
                                    document.getElementById(`eps-d-${idx - 1}`)?.focus();
                                  }
                                }}
                                onPaste={(e) => {
                                  const txt = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 11);
                                  if (!txt) return;
                                  e.preventDefault();
                                  const next = Array(11)
                                    .fill('')
                                    .map((_, i) => txt[i] || '');
                                  setEpsAcctDigits(next);
                                }}
                                className="w-[19px] h-[23px] rounded-[3px] bg-white text-slate-900 text-center text-xs font-extrabold focus:outline-none focus:ring-2 focus:ring-amber-300"
                              />
                            </React.Fragment>
                          ))}
                        </div>
                      </div>

                      <p className="text-center text-[9.5px] text-white/90 leading-snug">
                        By clicking/tapping &quot;Proceed&quot; you are agreeing to our{' '}
                        <strong className="text-white">Terms and Conditions</strong>
                      </p>

                      {feedback && !feedback.ok && (
                        <div className="rounded bg-black/30 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 text-center">
                          {feedback.text}
                        </div>
                      )}

                      <div className="flex items-center justify-center gap-6 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            const fullNum = epsAcctDigits.join('');
                            if (fullNum.length < 11) {
                              setFeedback({
                                ok: false,
                                text: 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।',
                              });
                              return;
                            }
                            soundEngine.playClick();
                            setFeedback(null);
                            setEpsEasyStep('trx');
                          }}
                          className="min-w-[84px] py-1.5 px-4 rounded-[3px] bg-white text-[#991b1b] text-xs font-extrabold shadow cursor-pointer hover:bg-slate-100"
                        >
                          Proceed
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setEpsPhase('gateway');
                            setFeedback(null);
                          }}
                          className="min-w-[84px] py-1.5 px-4 rounded-[3px] bg-white text-[#991b1b] text-xs font-extrabold shadow cursor-pointer hover:bg-slate-100"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const cleanTrx = trxId.trim().toUpperCase();
                        if (cleanTrx.length < 4) {
                          setFeedback({ ok: false, text: 'সঠিক ট্রানজেকশন আইডি দিন।' });
                          return;
                        }
                        setSubmitting(true);
                        setFeedback(null);
                        const sender = epsAcctDigits.join('');
                        if (pendingCheckout?.mode === 'instant' && onCompleteInstantOrder) {
                          const ordRes = await onCompleteInstantOrder({
                            paymentMethod: `EPS (${epsChannel})`,
                            senderNumber: sender || `EPS ${epsChannel}`,
                            trxId: cleanTrx,
                          });
                          setSubmitting(false);
                          if (ordRes.ok) {
                            setTrxId('');
                          } else {
                            setFeedback({ ok: false, text: ordRes.error || 'অর্ডার জমা দেওয়া যায়নি।' });
                          }
                          return;
                        }
                        const res = await onSubmitDeposit({
                          method: `EPS (${epsChannel})`,
                          amountBdt: parsedAmount,
                          senderNumber: sender || `EPS ${epsChannel}`,
                          trxId: cleanTrx,
                        });
                        setSubmitting(false);
                        if (res.ok) {
                          soundEngine.playWinFanfare(false);
                          setTrxId('');
                          if (res.autoApproved && pendingCheckout && onCompletePendingOrder) {
                            await onCompletePendingOrder();
                            return;
                          }
                          setFeedback({
                            ok: true,
                            text: res.autoApproved
                              ? `✅ অটো-ভেরিফাই সফল! EPS (${epsChannel}) ৳${parsedAmount}.00 সাথে সাথে ওয়ালেটে যোগ হয়েছে!`
                              : `✅ EPS (${epsChannel}) ৳${parsedAmount}.00 TrxID ${cleanTrx} সফলভাবে জমা হয়েছে!`,
                          });
                        } else {
                          setFeedback({ ok: false, text: res.error || 'Verify failed.' });
                        }
                      }}
                      className="space-y-3"
                    >
                      <div className="rounded bg-black/25 border border-white/20 p-2.5 text-[11px] space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span>
                            Send Money ({epsChannel}):{' '}
                            <strong className="font-mono-num text-amber-200">
                              {epsChannel === 'নগদ' ? paymentNumbers.nagad : paymentNumbers.bkash}
                            </strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const target =
                                epsChannel === 'নগদ' ? paymentNumbers.nagad : paymentNumbers.bkash;
                              navigator.clipboard?.writeText(target).catch(() => {});
                              setCopiedNum(true);
                              window.setTimeout(() => setCopiedNum(false), 1600);
                            }}
                            className="px-2 py-0.5 rounded bg-white text-[#991b1b] text-[10px] font-extrabold cursor-pointer"
                          >
                            {copiedNum ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                        <input
                          type="text"
                          value={trxId}
                          onChange={(e) => {
                            setTrxId(e.target.value.toUpperCase());
                            setFeedback(null);
                          }}
                          placeholder="Transaction ID (TrxID) লিখুন"
                          className="w-full rounded bg-white text-slate-900 px-2.5 py-2 text-xs font-bold focus:outline-none"
                        />
                      </div>

                      {feedback && (
                        <div className="rounded bg-black/30 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200 text-center">
                          {feedback.text}
                        </div>
                      )}

                      <div className="flex items-center justify-center gap-4">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="min-w-[96px] py-1.5 px-4 rounded-[3px] bg-white text-[#991b1b] text-xs font-extrabold shadow cursor-pointer disabled:opacity-60"
                        >
                          {submitting ? '...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEpsEasyStep('phone')}
                          className="min-w-[80px] py-1.5 px-4 rounded-[3px] bg-white/20 text-white border border-white/40 text-xs font-bold cursor-pointer"
                        >
                          Back
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Bottom Brand Logo (নগদ / Channel) */}
                  <div className="mt-6 flex items-center justify-center gap-2">
                    {epsChannel === 'নগদ' ? (
                      <>
                        <svg className="w-7 h-7" viewBox="0 0 40 40" aria-hidden="true">
                          <circle cx="20" cy="20" r="16" fill="#ffffff" />
                          <path
                            d="M12 24c3-7 9-12 16-11-3 2-5 5-5 8 2-2 4-3 6-3-2 4-6 8-12 9-2 0-4-1-5-3Z"
                            fill="#dc2626"
                          />
                        </svg>
                        <div className="text-left leading-none">
                          <div className="text-[17px] font-black text-white">নগদ</div>
                          <div className="text-[5.5px] font-semibold text-white/85">
                            ডাক বিভাগের ডিজিটাল লেনদেন
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center leading-tight">
                        <div className="text-[16px] font-black text-white">{epsChannel}</div>
                        <div className="text-[7px] font-semibold text-white/80 tracking-wide uppercase">
                          Easy Payment System
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Sticky App Navigation Bar matching Add Money screenshot */}
      {step === 1 && (
        <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90">
          <div className="max-w-md mx-auto px-3 h-16 flex items-center justify-around relative">
            <button
              type="button"
              onClick={onClose}
              className="flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-[#1558c0] text-[10.5px] font-semibold cursor-pointer min-w-[56px]"
            >
              <Home className="w-5 h-5" />
              <span className="whitespace-nowrap">Home</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                if (onOpenAccount) {
                  onClose();
                  onOpenAccount();
                } else {
                  onClose();
                }
              }}
              className="flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-[#1558c0] text-[10.5px] font-semibold cursor-pointer min-w-[56px]"
            >
              <ShoppingBag className="w-5 h-5" />
              <span className="whitespace-nowrap">My Orders</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setStep(1);
                setFeedback(null);
              }}
              className="flex flex-col items-center justify-center gap-0.5 text-[#1558c0] text-[10.5px] font-extrabold cursor-pointer -mt-5 min-w-[64px]"
            >
              <span className="w-11 h-11 rounded-full bg-[#1558c0] text-white shadow-lg shadow-blue-600/35 flex items-center justify-center border-[3px] border-white">
                <Plus className="w-5 h-5 stroke-[2.8]" />
              </span>
              <span className="whitespace-nowrap">Add Money</span>
            </button>

            <a
              href={supportTelegramUrl || 'https://t.me/crazy_top_up_24'}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-[#1558c0] text-[10.5px] font-semibold cursor-pointer min-w-[56px]"
            >
              <Headphones className="w-5 h-5" />
              <span className="whitespace-nowrap">Support</span>
            </a>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                if (onOpenAccount) {
                  onClose();
                  onOpenAccount();
                } else {
                  onClose();
                }
              }}
              className="flex flex-col items-center justify-center gap-0.5 text-slate-500 hover:text-[#1558c0] text-[10.5px] font-semibold cursor-pointer min-w-[56px]"
            >
              <UserCircle2 className="w-5 h-5" />
              <span className="whitespace-nowrap">My Account</span>
            </button>
          </div>
        </nav>
      )}

      {/* Animated Security & Gateway Step Transition Overlay */}
      {stepTransition && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-5 bg-slate-950/65 backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          <div className="animate-step-in w-full max-w-[325px] rounded-2xl bg-white border border-slate-100 shadow-2xl overflow-hidden text-center">
            <div
              className="h-1.5 w-full"
              style={{
                background: 'linear-gradient(90deg, #0b5ed7 0%, #006a4e 52%, #e11d48 100%)',
              }}
            />
            <div className="px-6 py-6 space-y-4">
              {stepTransition.methodLogo ? (
                <div className="animate-eps-halo mx-auto w-fit min-w-[132px] h-16 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center px-4">
                  <MethodLogo id={stepTransition.methodLogo} />
                </div>
              ) : (
                <div className="relative mx-auto w-14 h-14 flex items-center justify-center">
                  <span className="absolute inset-0 rounded-full border-[3px] border-blue-100 border-t-[#0b5ed7] border-r-[#006a4e] animate-spin" />
                  <ShieldCheck className="w-6 h-6 text-[#0b5ed7]" />
                </div>
              )}

              <div className="flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#0b5ed7] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#006a4e] animate-bounce" style={{ animationDelay: '140ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#e11d48] animate-bounce" style={{ animationDelay: '280ms' }} />
              </div>

              <div>
                <h4 className="text-[16px] font-extrabold text-slate-900">
                  {stepTransition.title}
                </h4>
                <p className="text-[12px] text-slate-500 mt-1 leading-relaxed">
                  {stepTransition.subtitle}
                </p>
              </div>

              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full w-full rounded-full ${
                    stepTransition.durationType === 'gw'
                      ? 'animate-progress-fill-gw'
                      : 'animate-progress-fill-fast'
                  }`}
                  style={{
                    background: 'linear-gradient(90deg, #0b5ed7 0%, #006a4e 55%, #f59e0b 100%)',
                  }}
                />
              </div>

              <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-600">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>256-Bit SSL Encrypted Gateway</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
