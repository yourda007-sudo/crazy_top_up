import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Disc3,
  Tag,
  ShieldCheck,
  CheckCircle2,
  X,
  Wallet,
  Sparkles,
  Receipt,
  LogIn,
  LogOut,
  UserCheck,
  Shield,
  Clock,
  Share2,
  Copy,
  Check,
  Flame,
  Crown,
  Trophy,
  Zap,
  MessageCircle,
  PlusCircle,
  Bookmark,
  Trash2,
  AlertTriangle,
  Bell,
  BellRing,
  Camera,
  Palette,
  MessageSquare,
  Megaphone,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Lock,
  Search,
} from 'lucide-react';
import type { CheckoutPayload, CheckoutResult } from '../App';
import {
  TOPUP_GAMES,
  TOPUP_PACKAGES,
  evaluateOfferPricing,
  formatOfferExpiry,
  isOfferExpired,
  validatePlayerUid,
} from '../data/spinData';
import {
  AnnouncementConfig,
  AutoOrderBotPublicStatus,
  DynamicCatalogData,
  FlashSaleConfig,
  LeaderboardData,
  LiveWinnerItem,
  OrderRecord,
  OrderStatus,
  PaymentNumbersConfig,
  PromoBannerSlide,
  PublicRecentOrder,
  ReferralInfo,
  SavedPlayerProfile,
  SiteSettingsConfig,
  SpinTab,
  StoreSupportConfig,
  StoreTheme,
  StreakInfo,
  TopUpPackage,
  VipSpendStatus,
  WalletDepositRequest,
  WonOffer,
} from '../types/spin';
import { compressScreenshotFile } from '../utils/imageUpload';
import { soundEngine } from '../utils/sound';
import { OfflineIndicator } from './OfflineIndicator';
import { OrderSummaryModal } from './OrderSummaryModal';
import { OrderSupportModal } from './OrderSupportModal';
import { PWAInstallButton } from './PWAInstallButton';
import { MarqueeTrack } from './MarqueeTrack';
import { AuthUser } from './SignInModal';
import { MyAccountModal } from './MyAccountModal';
import { BrandShowcaseModal } from './BrandShowcaseModal';
import { RecentOrdersLiveCard } from './RecentOrdersLiveCard';
import { SpendLeaderboard } from './SpendLeaderboard';
import { PendingWalletCheckoutInfo, WalletModal } from './WalletModal';

interface TopUpStorefrontProps {
  currentUser: AuthUser | null;
  onOpenSignIn: () => void;
  onSignOut: () => void;
  totalSpinsAvailable: number;
  offers: WonOffer[];
  activeOfferId: string | null;
  recentOfferIds?: string[];
  discountCelebrateKey?: number;
  orders: OrderRecord[];
  recentWinners?: LiveWinnerItem[];
  recentOrders?: PublicRecentOrder[];
  onRefreshRecentOrders?: () => Promise<void> | void;
  streak?: StreakInfo;
  referral?: ReferralInfo | null;
  walletBalanceBdt: number;
  walletRequests: WalletDepositRequest[];
  walletCashbackPercent: number;
  vipStatus: VipSpendStatus;
  paymentNumbers: PaymentNumbersConfig;
  supportConfig: StoreSupportConfig;
  flashSale: FlashSaleConfig | null;
  catalog: DynamicCatalogData;
  savedProfiles: SavedPlayerProfile[];
  leaderboard: LeaderboardData;
  announcement?: AnnouncementConfig | null;
  banners?: PromoBannerSlide[];
  siteSettings?: SiteSettingsConfig;
  stockWatchlist: string[];
  onToggleWatchlist: (packageId: string) => Promise<void>;
  onSendOrderSupport: (
    orderId: string,
    message: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onSaveProfile: (payload: {
    gameId: string;
    playerUid: string;
    nickname: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onDeleteProfile: (profileId: string) => Promise<void>;
  onSubmitWalletDeposit: (payload: {
    method: string;
    amountBdt: number;
    senderNumber: string;
    trxId: string;
    screenshotUrl?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onOpenSpinModal: (tab?: SpinTab) => void;
  onOpenVipModal?: () => void;
  onSelectActiveOffer: (offerId: string | null) => void;
  onCompleteOrder: (payload: CheckoutPayload) => Promise<CheckoutResult>;
  uddoktapayEnabled?: boolean;
  autoOrderBot?: AutoOrderBotPublicStatus;
  uddoktaReturnResult?: UddoktaReturnResult | null;
  onDismissUddoktaReturn?: () => void;
  onCreateUddoktaCharge?: (req: UddoktaChargeRequest) => Promise<{ ok: boolean; error?: string }>;
}

export interface UddoktaChargeRequest {
  kind: 'wallet' | 'order';
  amountBdt?: number;
  gameId?: string;
  gameName?: string;
  packageId?: string;
  packageLabel?: string;
  playerUid?: string;
  originalPrice?: number;
  promoCode?: string;
  appliedOfferId?: string;
  saveProfile?: { nickname?: string };
  returnHash?: string;
}

export interface UddoktaReturnResult {
  status: 'success' | 'pending' | 'cancelled' | 'failed';
  kind?: string;
  txRef?: string;
  refId?: string;
  order?: OrderRecord;
  deposit?: WalletDepositRequest;
}

function normalizeThemeHex(raw: string | undefined, fallback: string): string {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [
    parseInt(c.slice(0, 2), 16),
    parseInt(c.slice(2, 4), 16),
    parseInt(c.slice(4, 6), 16),
  ];
}

function mixHexColors(hex1: string, hex2: string, weight2: number): string {
  const a = hexToRgbTuple(hex1);
  const b = hexToRgbTuple(hex2);
  const w = Math.max(0, Math.min(1, weight2));
  const toH = (n: number) => {
    const h = Math.max(0, Math.min(255, Math.round(n))).toString(16);
    return h.length === 1 ? `0${h}` : h;
  };
  return `#${toH(a[0] * (1 - w) + b[0] * w)}${toH(a[1] * (1 - w) + b[1] * w)}${toH(
    a[2] * (1 - w) + b[2] * w
  )}`;
}

function getDynamicAdminPalette(primaryRaw?: string, accentRaw?: string) {
  const primary = normalizeThemeHex(primaryRaw, '#d97706');
  const accent = normalizeThemeHex(accentRaw, '#f59e0b');
  const light = mixHexColors(accent, '#ffffff', 0.35);
  const deep = mixHexColors(primary, '#000000', 0.38);
  const darkTint = mixHexColors(primary, '#0b1017', 0.85);
  const rgb = hexToRgbTuple(primary);
  const lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  const onPrimary = lum > 0.62 ? '#0f172a' : '#ffffff';
  return {
    primary,
    accent,
    light,
    deep,
    darkTint,
    rgbStr: rgb.join(', '),
    onPrimary,
  };
}

const THEME_CONFIG: Record<
  StoreTheme,
  {
    label: string;
    dot: string;
    pageBg: string;
    glow: string;
    headerBg: string;
    heroBg: string;
    accentText: string;
    ctaGrad: string;
    primaryBtn: string;
    selectedCard: string;
    signInBtn: string;
  }
> = {
  violet: {
    label: 'Neon Violet',
    dot: 'bg-violet-500',
    pageBg: 'bg-[#0b0716]',
    glow: 'radial-gradient(ellipse at 50% 0%, rgba(168, 85, 247, 0.28) 0%, rgba(11, 7, 22, 0) 62%)',
    headerBg: 'bg-[#0b0716]/90',
    heroBg: 'from-[#1a1033] via-[#241447] to-[#120b24]',
    accentText: 'text-violet-300',
    ctaGrad: 'from-violet-500 to-purple-600 hover:from-violet-400 hover:to-purple-500 text-white',
    primaryBtn: 'bg-violet-500 hover:bg-violet-400 text-white',
    selectedCard: 'border-violet-400 bg-violet-500/15',
    signInBtn: 'border-violet-400/50 text-violet-300',
  },
  gold: {
    label: 'Cyber Gold',
    dot: 'bg-amber-400',
    pageBg: 'bg-[#0c1118]',
    glow: 'radial-gradient(ellipse at 50% 0%, rgba(16, 185, 129, 0.14) 0%, rgba(12, 17, 24, 0) 60%)',
    headerBg: 'bg-[#0c1118]/90',
    heroBg: 'from-[#131c28] via-[#172130] to-[#121923]',
    accentText: 'text-amber-300',
    ctaGrad: 'from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950',
    primaryBtn: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
    selectedCard: 'border-amber-400 bg-amber-400/10',
    signInBtn: 'border-amber-400/50 text-amber-300',
  },
  blue: {
    label: 'Neon Blue',
    dot: 'bg-cyan-400',
    pageBg: 'bg-[#07111e]',
    glow: 'radial-gradient(ellipse at 50% 0%, rgba(56, 189, 248, 0.22) 0%, rgba(7, 17, 30, 0) 60%)',
    headerBg: 'bg-[#07111e]/90',
    heroBg: 'from-[#0c1c30] via-[#102640] to-[#0a1524]',
    accentText: 'text-cyan-300',
    ctaGrad: 'from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-slate-950',
    primaryBtn: 'bg-cyan-400 hover:bg-cyan-300 text-slate-950',
    selectedCard: 'border-cyan-400 bg-cyan-400/10',
    signInBtn: 'border-cyan-400/50 text-cyan-300',
  },
  crimson: {
    label: 'Crimson Fire',
    dot: 'bg-rose-500',
    pageBg: 'bg-[#140b0e]',
    glow: 'radial-gradient(ellipse at 50% 0%, rgba(244, 63, 94, 0.22) 0%, rgba(20, 11, 14, 0) 60%)',
    headerBg: 'bg-[#140b0e]/90',
    heroBg: 'from-[#221017] via-[#2c141d] to-[#170c10]',
    accentText: 'text-rose-400',
    ctaGrad: 'from-rose-500 to-orange-500 hover:from-rose-400 hover:to-orange-400 text-white',
    primaryBtn: 'bg-rose-500 hover:bg-rose-400 text-white',
    selectedCard: 'border-rose-400 bg-rose-500/15',
    signInBtn: 'border-rose-400/50 text-rose-300',
  },
};

const PAYMENT_METHODS = [
  { id: 'uddoktapay', name: 'UddoktaPay', detail: '⚡ 1-Sec Auto Verify · bKash/Nagad/Rocket' },
  { id: 'bkash', name: 'bKash', detail: 'Send Money · TrxID' },
  { id: 'nagad', name: 'Nagad', detail: 'Send Money · TrxID' },
  { id: 'rocket', name: 'Rocket', detail: 'DBBL · TrxID' },
  { id: 'wallet', name: 'Wallet Pay', detail: 'Instant + Cashback' },
  { id: 'instant', name: 'Instant Pay', detail: 'Nagad · Rocket · Upay · EPS' },
];

interface ValidatedPromo {
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrderBdt: number;
  maxDiscountBdt: number;
}

function getStatusColorClass(status?: OrderStatus): string {
  switch (status) {
    case 'Completed':
      return 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10';
    case 'Processing':
      return 'text-sky-300 border-sky-500/40 bg-sky-500/10';
    case 'Rejected':
      return 'text-red-400 border-red-500/40 bg-red-500/10';
    default:
      return 'text-amber-300 border-amber-500/40 bg-amber-500/10';
  }
}

export const TopUpStorefront: React.FC<TopUpStorefrontProps> = ({
  currentUser,
  onOpenSignIn,
  onSignOut,
  totalSpinsAvailable,
  offers,
  activeOfferId,
  recentOfferIds = [],
  discountCelebrateKey = 0,
  orders,
  recentWinners = [],
  recentOrders = [],
  onRefreshRecentOrders,
  streak,
  referral,
  walletBalanceBdt,
  walletRequests,
  walletCashbackPercent,
  vipStatus,
  paymentNumbers,
  supportConfig,
  flashSale,
  catalog,
  savedProfiles,
  leaderboard,
  announcement,
  banners = [],
  siteSettings,
  stockWatchlist,
  onToggleWatchlist,
  onSendOrderSupport,
  onSaveProfile,
  onDeleteProfile,
  onSubmitWalletDeposit,
  onOpenSpinModal,
  onOpenVipModal,
  onSelectActiveOffer,
  onCompleteOrder,
  uddoktapayEnabled = false,
  autoOrderBot = { enabled: false, autoPackageIds: [] },
  uddoktaReturnResult = null,
  onDismissUddoktaReturn,
  onCreateUddoktaCharge,
}) => {
  const gamesList = catalog.games.length > 0 ? catalog.games : TOPUP_GAMES;
  const packagesList = catalog.packages.length > 0 ? catalog.packages : TOPUP_PACKAGES;

  const [storeTheme, setStoreTheme] = useState<StoreTheme>(() => {
    try {
      const saved = localStorage.getItem('store_theme_v1') as StoreTheme | null;
      return saved === 'gold' || saved === 'blue' || saved === 'crimson' || saved === 'violet'
        ? saved
        : 'gold';
    } catch {
      return 'gold';
    }
  });
  const [useAdminTheme, setUseAdminTheme] = useState<boolean>(true);
  const adminPalette = useMemo(
    () => getDynamicAdminPalette(siteSettings?.themeColor, siteSettings?.themeAccent),
    [siteSettings?.themeColor, siteSettings?.themeAccent]
  );
  const themeTokens = THEME_CONFIG[storeTheme];

  const [selectedGameId, setSelectedGameId] = useState<string>(gamesList[0].id);
  const [playerUid, setPlayerUid] = useState<string>('318-492-014-8');
  const [selectedPkgId, setSelectedPkgId] = useState<string>('8bp-2');
  const [paymentMethod, setPaymentMethod] = useState<string>('bKash');
  const [senderNumber, setSenderNumber] = useState<string>('');
  const [trxId, setTrxId] = useState<string>('');
  const [orderScreenshotUrl, setOrderScreenshotUrl] = useState<string>('');
  const [uploadingProof, setUploadingProof] = useState<boolean>(false);
  const [previewProofUrl, setPreviewProofUrl] = useState<string>('');
  const [copiedPayNum, setCopiedPayNum] = useState<boolean>(false);

  const [showSaveNickInput, setShowSaveNickInput] = useState<boolean>(false);
  const [profileNick, setProfileNick] = useState<string>('');
  const [profileMsg, setProfileMsg] = useState<string>('');
  const [savingProfile, setSavingProfile] = useState<boolean>(false);
  const [autoSaveOnOrder, setAutoSaveOnOrder] = useState<boolean>(true);

  const [promoInput, setPromoInput] = useState<string>('');
  const [appliedPromo, setAppliedPromo] = useState<ValidatedPromo | null>(null);
  const [promoMsg, setPromoMsg] = useState<string>('');
  const [promoChecking, setPromoChecking] = useState<boolean>(false);

  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);
  const [summaryModalOrder, setSummaryModalOrder] = useState<OrderRecord | null>(null);
  const [supportOrderId, setSupportOrderId] = useState<string | null>(null);
  const [uidError, setUidError] = useState<string>('');
  const [uidCheckState, setUidCheckState] = useState<'idle' | 'checking' | 'ok'>('idle');
  const [uidCheckedValue, setUidCheckedValue] = useState<string>('');
  const [uidPlayerInfo, setUidPlayerInfo] = useState<{
    name: string;
    level?: string;
    region?: string;
  } | null>(null);
  const uidCheckTimerRef = React.useRef<number | null>(null);
  const [checkoutError, setCheckoutError] = useState<string>('');
  const [submittingOrder, setSubmittingOrder] = useState<boolean>(false);
  const [checkoutTransition, setCheckoutTransition] = useState<{
    title: string;
    subtitle: string;
  } | null>(null);
  const checkoutTransTimerRef = React.useRef<number | null>(null);

  const [isCelebratingDiscount, setIsCelebratingDiscount] = useState<boolean>(false);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [isWalletModalOpen, setIsWalletModalOpen] = useState<boolean>(false);
  const [walletInitialStep, setWalletInitialStep] = useState<1 | 2>(1);
  const [walletInitialAmountBdt, setWalletInitialAmountBdt] = useState<number | null>(null);
  const [pendingWalletCheckout, setPendingWalletCheckout] = useState<
    (PendingWalletCheckoutInfo & { payload: CheckoutPayload }) | null
  >(null);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState<boolean>(false);
  const [isBrandShowcaseOpen, setIsBrandShowcaseOpen] = useState<boolean>(false);
  const [activeBannerIdx, setActiveBannerIdx] = useState<number>(0);
  const [bannerPaused, setBannerPaused] = useState<boolean>(false);
  const [heroImgSlideIdx, setHeroImgSlideIdx] = useState<number>(0);
  const [failedHeroImgs, setFailedHeroImgs] = useState<Record<string, boolean>>({});
  const [welcomePopupOpen, setWelcomePopupOpen] = useState<boolean>(false);
  const welcomeShownRef = React.useRef<boolean>(false);

  // Restock alert detection
  const [dismissedRestockIds, setDismissedRestockIds] = useState<string[]>([]);
  const restockSoundPlayedRef = React.useRef<Set<string>>(new Set());

  const activeBanners = useMemo(
    () => (banners || []).filter((b) => b.active !== false),
    [banners]
  );

  const visibleHeroBanners = useMemo(
    () =>
      (siteSettings?.heroBanners || []).filter(
        (b) =>
          b &&
          b.active !== false &&
          Boolean(String(b.imageUrl || '').trim()) &&
          !failedHeroImgs[b.imageUrl]
      ),
    [siteSettings?.heroBanners, failedHeroImgs]
  );

  useEffect(() => {
    if (visibleHeroBanners.length <= 1) return;
    const t = window.setInterval(() => {
      setHeroImgSlideIdx((prev) => (prev + 1) % visibleHeroBanners.length);
    }, 4000);
    return () => window.clearInterval(t);
  }, [visibleHeroBanners.length]);

  useEffect(() => {
    if (siteSettings?.popupActive && !welcomeShownRef.current) {
      welcomeShownRef.current = true;
      setWelcomePopupOpen(true);
    } else if (siteSettings && siteSettings.popupActive === false) {
      setWelcomePopupOpen(false);
    }
  }, [siteSettings?.popupActive]);

  useEffect(() => {
    if (activeBannerIdx >= activeBanners.length && activeBanners.length > 0) {
      setActiveBannerIdx(0);
    }
  }, [activeBannerIdx, activeBanners.length]);

  useEffect(() => {
    if (bannerPaused || activeBanners.length <= 1) return;
    const t = window.setInterval(() => {
      setActiveBannerIdx((prev) => (prev + 1) % activeBanners.length);
    }, 5000);
    return () => window.clearInterval(t);
  }, [bannerPaused, activeBanners.length]);

  useEffect(() => {
    try {
      localStorage.setItem('store_theme_v1', storeTheme);
    } catch {
      // Ignore
    }
  }, [storeTheme]);

  useEffect(() => {
    setUseAdminTheme(true);
    try {
      const rootStyle = document.documentElement?.style;
      if (rootStyle) {
        rootStyle.setProperty('--site-primary', adminPalette.primary);
        rootStyle.setProperty('--site-accent', adminPalette.accent);
        rootStyle.setProperty('--site-primary-rgb', adminPalette.rgbStr);
      }
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', adminPalette.primary);
    } catch {
      // Ignore
    }
  }, [adminPalette]);

  const restockedWatchPkgs = useMemo(
    () =>
      packagesList.filter(
        (p) =>
          stockWatchlist.includes(p.id) &&
          p.inStock !== false &&
          !dismissedRestockIds.includes(p.id)
      ),
    [packagesList, stockWatchlist, dismissedRestockIds]
  );

  useEffect(() => {
    const unnotified = restockedWatchPkgs.filter(
      (p) => !restockSoundPlayedRef.current.has(p.id)
    );
    if (unnotified.length > 0) {
      unnotified.forEach((p) => restockSoundPlayedRef.current.add(p.id));
      soundEngine.playWinFanfare(false);
    }
  }, [restockedWatchPkgs]);

  const activeSupportOrder = useMemo(
    () => (supportOrderId ? orders.find((o) => o.id === supportOrderId) ?? null : null),
    [orders, supportOrderId]
  );

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const handledUddoktaTxRef = React.useRef<string>('');
  useEffect(() => {
    if (
      uddoktaReturnResult?.status === 'success' &&
      uddoktaReturnResult.order &&
      uddoktaReturnResult.txRef &&
      handledUddoktaTxRef.current !== uddoktaReturnResult.txRef
    ) {
      handledUddoktaTxRef.current = uddoktaReturnResult.txRef;
      setLastOrder(uddoktaReturnResult.order);
      setSummaryModalOrder(uddoktaReturnResult.order);
      soundEngine.playWinFanfare(false);
    }
  }, [uddoktaReturnResult]);

  useEffect(() => {
    if (!discountCelebrateKey || !activeOfferId) return;
    setIsCelebratingDiscount(true);
    if (
      typeof window !== 'undefined' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      confetti({
        particleCount: 65,
        spread: 85,
        startVelocity: 38,
        origin: { x: 0.5, y: 0.22 },
        colors: ['#34d399', '#facc15', '#38bdf8', '#ffffff'],
        disableForReducedMotion: true,
      });
    }
    const timer = window.setTimeout(() => {
      setIsCelebratingDiscount(false);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [discountCelebrateKey, activeOfferId]);

  const selectedGame = useMemo(
    () => gamesList.find((g) => g.id === selectedGameId) ?? gamesList[0],
    [gamesList, selectedGameId]
  );

  const gamePackages = useMemo(
    () => packagesList.filter((p) => p.gameId === selectedGame.id),
    [packagesList, selectedGame.id]
  );

  const selectedPkg: TopUpPackage = useMemo(() => {
    const found = gamePackages.find((p) => p.id === selectedPkgId);
    if (found && found.inStock !== false) return found;
    return gamePackages.find((p) => p.inStock !== false) ?? gamePackages[0] ?? packagesList[0];
  }, [gamePackages, selectedPkgId, packagesList]);

  const gameSavedProfiles = useMemo(
    () => savedProfiles.filter((p) => p.gameId === selectedGame.id),
    [savedProfiles, selectedGame.id]
  );

  const unusedOffers = useMemo(
    () => offers.filter((o) => !o.used && !isOfferExpired(o.expiresAt, nowTick)),
    [offers, nowTick]
  );
  const activeOffer = useMemo(
    () => unusedOffers.find((o) => o.id === activeOfferId) ?? null,
    [unusedOffers, activeOfferId]
  );

  const flashSaleLive = Boolean(
    flashSale &&
      flashSale.active &&
      flashSale.extraPercent > 0 &&
      (!flashSale.endsAt || nowTick < flashSale.endsAt)
  );

  const computeStackedPricing = (basePrice: number) => {
    const offerRes = evaluateOfferPricing(basePrice, activeOffer, nowTick);
    const flashDisc =
      flashSaleLive && flashSale
        ? Math.round((basePrice * flashSale.extraPercent) / 100)
        : 0;
    const vipDisc =
      vipStatus.discountPercent > 0
        ? Math.round((basePrice * vipStatus.discountPercent) / 100)
        : 0;

    let promoDisc = 0;
    let promoEligible = true;
    let promoError = '';
    if (appliedPromo) {
      if (appliedPromo.minOrderBdt > 0 && basePrice < appliedPromo.minOrderBdt) {
        promoEligible = false;
        promoError = `Promo ${appliedPromo.code}: Minimum order ৳${appliedPromo.minOrderBdt} required.`;
      } else {
        promoDisc =
          appliedPromo.discountType === 'percent'
            ? Math.round((basePrice * appliedPromo.value) / 100)
            : appliedPromo.value;
        if (appliedPromo.maxDiscountBdt > 0) {
          promoDisc = Math.min(promoDisc, appliedPromo.maxDiscountBdt);
        }
      }
    }

    const rawTotalDisc = offerRes.discount + flashDisc + vipDisc + promoDisc;
    const totalDisc = Math.min(Math.max(0, basePrice - 10), rawTotalDisc);
    const finalPrice = Math.max(10, basePrice - totalDisc);
    const estCashback =
      paymentMethod === 'Wallet Pay' && walletCashbackPercent > 0
        ? Math.round((finalPrice * walletCashbackPercent) / 100)
        : 0;

    return {
      original: basePrice,
      offerDiscount: offerRes.discount,
      flashDiscount: flashDisc,
      vipDiscount: vipDisc,
      promoDiscount: promoDisc,
      discount: totalDisc,
      final: finalPrice,
      bonusExtra: offerRes.bonusExtra,
      eligible: offerRes.eligible,
      reason: offerRes.reason,
      promoEligible,
      promoError,
      estCashback,
    };
  };

  const selectedPricing = computeStackedPricing(selectedPkg.priceBdt);

  const activePayNumber =
    paymentMethod === 'bKash'
      ? paymentNumbers.bkash
      : paymentMethod === 'Nagad'
      ? paymentNumbers.nagad
      : paymentMethod === 'Rocket'
      ? paymentNumbers.rocket
      : '';

  const handleGameSwitch = (gameId: string) => {
    setSelectedGameId(gameId);
    const firstPkg =
      packagesList.find((p) => p.gameId === gameId && p.inStock !== false) ??
      packagesList.find((p) => p.gameId === gameId);
    if (firstPkg) setSelectedPkgId(firstPkg.id);
    const savedForGame = savedProfiles.find((p) => p.gameId === gameId);
    const game = gamesList.find((g) => g.id === gameId);
    if (savedForGame) {
      setPlayerUid(savedForGame.playerUid);
    } else if (game) {
      setPlayerUid(game.uidPlaceholder.replace('e.g. ', ''));
    }
    setUidError('');
    setCheckoutError('');
    setProfileMsg('');
    setShowSaveNickInput(false);
  };

  const handleSaveUidProfile = async () => {
    setProfileMsg('');
    const check = validatePlayerUid(selectedGame, playerUid);
    if (!check.valid) {
      setUidError(check.error);
      return;
    }
    setUidError('');
    setSavingProfile(true);
    const res = await onSaveProfile({
      gameId: selectedGame.id,
      playerUid: check.cleaned,
      nickname: profileNick.trim() || 'Main ID',
    });
    setSavingProfile(false);
    if (!res.ok) {
      setProfileMsg(`❌ ${res.error || 'Could not save UID.'}`);
    } else {
      setProfileMsg('✅ UID profile saved!');
      setShowSaveNickInput(false);
      setProfileNick('');
      soundEngine.playClick();
      window.setTimeout(() => setProfileMsg(''), 2500);
    }
  };

  const handleBannerCta = (slide: PromoBannerSlide) => {
    soundEngine.playClick();
    if (slide.actionType === 'spin') {
      onOpenSpinModal('spin');
      return;
    }
    if (slide.actionType === 'wallet') {
      if (!currentUser) {
        onOpenSignIn();
      } else {
        setWalletInitialStep(1);
        setWalletInitialAmountBdt(null);
        setPendingWalletCheckout(null);
        setIsWalletModalOpen(true);
      }
      return;
    }
    if (slide.actionType === 'game') {
      const targetGame =
        gamesList.find((g) => g.id === slide.actionTarget) ?? gamesList[0];
      if (targetGame) handleGameSwitch(targetGame.id);
      document.getElementById('storefront-packages')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (slide.actionType === 'promo' && slide.actionTarget) {
      const code = slide.actionTarget.trim().toUpperCase();
      setPromoInput(code);
      document.getElementById('checkout-promo-input')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, basePrice: selectedPkg.priceBdt }),
      })
        .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
        .then(({ ok, d }) => {
          if (ok && d.ok) {
            setAppliedPromo({
              code: d.code,
              discountType: d.discountType,
              value: d.value,
              minOrderBdt: d.minOrderBdt,
              maxDiscountBdt: d.maxDiscountBdt,
            });
            setPromoMsg(`✅ ${d.code} applied (-৳${d.discountSaved})!`);
          }
        })
        .catch(() => {});
    }
  };

  const handleApplyPromoCode = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoMsg('Enter a promo code (e.g. CRAZY10).');
      return;
    }
    setPromoChecking(true);
    setPromoMsg('');
    try {
      const resp = await fetch('/api/promo/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, basePrice: selectedPkg.priceBdt }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setAppliedPromo(null);
        setPromoMsg(`❌ ${data.error || 'Invalid promo code'}`);
      } else {
        setAppliedPromo({
          code: data.code,
          discountType: data.discountType,
          value: data.value,
          minOrderBdt: data.minOrderBdt,
          maxDiscountBdt: data.maxDiscountBdt,
        });
        setPromoMsg(`✅ ${data.code} applied (-৳${data.discountSaved})!`);
        soundEngine.playClick();
      }
    } catch {
      setPromoMsg('Network error — please try again.');
    } finally {
      setPromoChecking(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    if (selectedGame.active === false) {
      setCheckoutError(`${selectedGame.name} top-up is temporarily paused (Maintenance).`);
      return;
    }
    if (!selectedPkg || selectedPkg.inStock === false) {
      setCheckoutError('This package is currently Out of Stock! Please choose another package.');
      return;
    }
    const uidCheck = validatePlayerUid(selectedGame, playerUid);
    if (!uidCheck.valid) {
      setUidError(uidCheck.error);
      return;
    }
    setUidError('');

    const isWallet = paymentMethod === 'Wallet Pay';
    const isInstant = paymentMethod === 'Instant Pay';
    const isUddokta = paymentMethod === 'UddoktaPay';
    const alreadySaved = gameSavedProfiles.some((p) => p.playerUid === uidCheck.cleaned);
    const pendingPayload: CheckoutPayload = {
      pkg: selectedPkg,
      gameName: selectedGame.name,
      playerUid: uidCheck.cleaned,
      paymentMethod: isInstant ? 'Wallet Pay' : paymentMethod,
      senderNumber: isWallet || isInstant || isUddokta ? undefined : senderNumber.trim(),
      trxId: isWallet || isInstant || isUddokta ? undefined : trxId.trim().toUpperCase(),
      screenshotUrl: isWallet || isInstant || isUddokta ? undefined : orderScreenshotUrl || undefined,
      promoCode: appliedPromo && selectedPricing.promoEligible ? appliedPromo.code : undefined,
      originalPrice: selectedPricing.original,
      discountSaved: selectedPricing.discount,
      finalPrice: selectedPricing.final,
      appliedOffer: activeOffer ?? undefined,
      saveProfile:
        autoSaveOnOrder && !alreadySaved
          ? { nickname: profileNick.trim() || 'Main ID' }
          : undefined,
    };

    if (isUddokta) {
      if (!currentUser) {
        onOpenSignIn();
        return;
      }
      if (!onCreateUddoktaCharge) {
        setCheckoutError('UddoktaPay বর্তমানে উপলব্ধ নয়।');
        return;
      }
      soundEngine.playClick();
      setSubmittingOrder(true);
      const udpRes = await onCreateUddoktaCharge({
        kind: 'order',
        gameId: selectedGame.id,
        gameName: selectedGame.name,
        packageId: selectedPkg.id,
        packageLabel: selectedPkg.amountLabel,
        playerUid: uidCheck.cleaned,
        originalPrice: selectedPricing.original,
        promoCode: pendingPayload.promoCode,
        appliedOfferId: pendingPayload.appliedOffer?.id,
        saveProfile: pendingPayload.saveProfile,
        returnHash: '',
      });
      if (!udpRes.ok) {
        setSubmittingOrder(false);
        setCheckoutError(udpRes.error || 'UddoktaPay পেমেন্ট শুরু করা যায়নি।');
      }
      return;
    }

    if (isInstant) {
      if (!currentUser) {
        onOpenSignIn();
        return;
      }
      soundEngine.playClick();
      if (checkoutTransTimerRef.current) {
        window.clearTimeout(checkoutTransTimerRef.current);
      }
      setCheckoutTransition({
        title: 'নিরাপদ ইনস্ট্যান্ট পেমেন্ট চালু হচ্ছে...',
        subtitle: `${selectedGame.name} · ${selectedPkg.amountLabel} (৳${selectedPricing.final})`,
      });
      checkoutTransTimerRef.current = window.setTimeout(() => {
        checkoutTransTimerRef.current = null;
        setCheckoutTransition(null);
        setWalletInitialStep(2);
        setWalletInitialAmountBdt(Math.max(20, selectedPricing.final));
        setPendingWalletCheckout({
          gameName: selectedGame.name,
          packageLabel: selectedPkg.amountLabel,
          playerUid: uidCheck.cleaned,
          totalPayable: selectedPricing.final,
          mode: 'instant',
          payload: pendingPayload,
        });
        setIsWalletModalOpen(true);
      }, 680);
      return;
    }

    if (!isWallet) {
      if (senderNumber.trim().length < 6 || trxId.trim().length < 4) {
        setCheckoutError(
          `Please enter your Sender Number & TrxID to verify ${paymentMethod} payment.`
        );
        return;
      }
    } else {
      if (!currentUser) {
        onOpenSignIn();
        return;
      }
      if (walletBalanceBdt < selectedPricing.final) {
        soundEngine.playClick();
        const neededAmt = Math.max(20, selectedPricing.final - walletBalanceBdt);
        if (checkoutTransTimerRef.current) {
          window.clearTimeout(checkoutTransTimerRef.current);
        }
        setCheckoutTransition({
          title: 'নিরাপদ অ্যাড মানি ওয়ালেট খুলছে...',
          subtitle: `অর্ডারের জন্য আরও ৳${neededAmt} যোগ করতে হবে`,
        });
        checkoutTransTimerRef.current = window.setTimeout(() => {
          checkoutTransTimerRef.current = null;
          setCheckoutTransition(null);
          setWalletInitialStep(1);
          setWalletInitialAmountBdt(null);
          setPendingWalletCheckout({
            gameName: selectedGame.name,
            packageLabel: selectedPkg.amountLabel,
            playerUid: uidCheck.cleaned,
            totalPayable: selectedPricing.final,
            mode: 'wallet',
            payload: pendingPayload,
          });
          setIsWalletModalOpen(true);
        }, 680);
        return;
      }
    }

    setSubmittingOrder(true);
    const result = await onCompleteOrder(pendingPayload);
    setSubmittingOrder(false);

    if (!result.ok || !result.order) {
      setCheckoutError(result.error || 'Could not complete order.');
      return;
    }

    soundEngine.playWinFanfare(false);
    setLastOrder(result.order);
    setSummaryModalOrder(result.order);
    if (!isWallet) {
      setTrxId('');
      setOrderScreenshotUrl('');
    }
    if (appliedPromo) {
      setAppliedPromo(null);
      setPromoInput('');
      setPromoMsg('');
    }
  };

  const waClean = (supportConfig.whatsapp || '8801700000024').replace(/[^0-9]/g, '');
  const buildOrderWaHref = (ord: OrderRecord) => {
    const txt = encodeURIComponent(
      `হ্যালো Crazy_top_up (24) সাপোর্ট,\nআমার অর্ডার আইডি: ${ord.id} (${ord.status || 'Pending'})\nগেম: ${ord.gameName} (${ord.packageLabel})\nUID: ${ord.playerUid}\nটাকা: ৳${ord.finalPrice} (${ord.paymentMethod}${ord.trxId ? `, TrxID: ${ord.trxId}` : ''})`
    );
    return `https://wa.me/${waClean}?text=${txt}`;
  };

  const normExtUrl = (raw?: string, isTg?: boolean) => {
    const u = String(raw || '').trim();
    if (!u || u === '#') return '';
    if (isTg && u.startsWith('@')) return `https://t.me/${u.slice(1)}`;
    if (!/^https?:\/\//i.test(u) && !u.startsWith('/')) return `https://${u}`;
    return u;
  };
  const brandName = siteSettings?.siteName || 'Crazy_top_up (24)';
  const brandLogo = siteSettings?.logoUrl || '/Main logo.jpg';
  const tgChannelHref = normExtUrl(siteSettings?.telegramChannel || supportConfig.telegram, true) || 'https://t.me/crazy_top_up_24';
  const tgGroupHref = normExtUrl(siteSettings?.telegramGroup, true) || tgChannelHref;
  const ytChannelHref = normExtUrl(siteSettings?.youtubeChannel, false);

  const flashRemaining =
    flashSaleLive && flashSale?.endsAt ? formatOfferExpiry(flashSale.endsAt, nowTick) : '';

  return (
    <div id="top" className={`min-h-screen max-w-full overflow-x-clip overscroll-x-none ${themeTokens.pageBg} text-slate-100 flex flex-col transition-colors duration-300`}>
      <OfflineIndicator />

      {/* Subtle Atmospheric Table/Arena Background */}
      <div
        className="fixed inset-0 pointer-events-none opacity-45"
        style={{
          background: useAdminTheme
            ? `radial-gradient(ellipse at 50% 0%, rgba(${adminPalette.rgbStr}, 0.24) 0%, rgba(12, 17, 24, 0) 62%)`
            : themeTokens.glow,
        }}
      />

      {/* 3-ZONE TOP BAR */}
      <header className={`sticky top-0 z-30 border-b border-slate-800/90 ${themeTokens.headerBg} backdrop-blur-md`}>
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <a
            href="#top"
            className="inline-flex items-center gap-2 font-display-game text-base sm:text-2xl font-extrabold tracking-wide text-white whitespace-nowrap shrink-0"
          >
            <img
              src={brandLogo}
              alt={brandName}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/Main logo.jpg';
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover border shrink-0"
              style={{ borderColor: useAdminTheme ? `rgba(${adminPalette.rgbStr}, 0.65)` : undefined }}
            />
            <span>{brandName}</span>
          </a>

          <nav className="hidden lg:flex items-center gap-4 text-sm font-medium text-slate-300">
            {gamesList.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => handleGameSwitch(g.id)}
                style={
                  selectedGameId === g.id && useAdminTheme
                    ? { color: adminPalette.light }
                    : undefined
                }
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  selectedGameId === g.id
                    ? `${useAdminTheme ? '' : themeTokens.accentText} font-semibold`
                    : 'hover:text-white'
                } ${g.active === false ? 'opacity-60' : ''}`}
              >
                <span>{g.name}</span>
                {g.active === false && (
                  <span className="text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                    Paused
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Theme Color Swatches */}
            <div
              className="hidden md:inline-flex items-center gap-1 px-1.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 shrink-0"
              title="Color Theme"
            >
              <Palette className="w-3.5 h-3.5 text-slate-400 mr-0.5" />
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setUseAdminTheme(true);
                }}
                aria-label="Site Theme Color"
                title={`Site Theme (${adminPalette.primary})`}
                style={{ backgroundColor: adminPalette.primary }}
                className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform ${
                  useAdminTheme ? 'ring-2 ring-white scale-110' : 'opacity-60 hover:opacity-100'
                }`}
              />
              {(['violet', 'gold', 'blue', 'crimson'] as StoreTheme[]).map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setUseAdminTheme(false);
                    setStoreTheme(th);
                  }}
                  aria-label={THEME_CONFIG[th].label}
                  title={THEME_CONFIG[th].label}
                  className={`w-3.5 h-3.5 rounded-full cursor-pointer transition-transform ${THEME_CONFIG[th].dot} ${
                    !useAdminTheme && storeTheme === th
                      ? 'ring-2 ring-white scale-110'
                      : 'opacity-60 hover:opacity-100'
                  }`}
                />
              ))}
            </div>

            {currentUser ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setWalletInitialStep(1);
                    setWalletInitialAmountBdt(null);
                    setPendingWalletCheckout(null);
                    setIsWalletModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                  title="Open Wallet & Add Money"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span className="font-mono-num">৳{walletBalanceBdt}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setIsAccountModalOpen(true);
                  }}
                  style={useAdminTheme ? { color: adminPalette.light } : undefined}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold ${
                    useAdminTheme ? '' : themeTokens.accentText
                  } whitespace-nowrap shrink-0 cursor-pointer`}
                  title="Open My Account & Rank Journey"
                >
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.name}
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover"
                    />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden md:inline max-w-[110px] truncate">{currentUser.name}</span>
                  <span className="md:hidden">Account</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onSignOut();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenSignIn();
                }}
                style={
                  useAdminTheme
                    ? {
                        borderColor: `rgba(${adminPalette.rgbStr}, 0.55)`,
                        color: adminPalette.light,
                      }
                    : undefined
                }
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border ${
                  useAdminTheme ? '' : themeTokens.signInBtn
                } text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenSpinModal('spin');
              }}
              style={
                useAdminTheme
                  ? {
                      background: `linear-gradient(90deg, ${adminPalette.accent}, ${adminPalette.primary})`,
                      color: adminPalette.onPrimary,
                    }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg ${
                useAdminTheme ? 'hover:brightness-110' : `bg-gradient-to-r ${themeTokens.ctaGrad}`
              } text-xs sm:text-sm font-extrabold shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer`}
            >
              <Disc3 className="w-4 h-4" />
              <span className="hidden sm:inline">Spin &amp; Win</span>
              <span className="sm:hidden">Spin</span>
              <span className="font-mono-num">{totalSpinsAvailable}</span>
            </button>

            <PWAInstallButton
              appDownloadMode={siteSettings?.appDownloadMode}
              appDownloadUrl={siteSettings?.appDownloadUrl}
              logoUrl={brandLogo}
              siteName={brandName}
            />

            <a
              href="/admin.html"
              title="Admin Control Panel"
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Shield
                className={`w-3.5 h-3.5 ${useAdminTheme ? '' : themeTokens.accentText}`}
                style={useAdminTheme ? { color: adminPalette.light } : undefined}
              />
              <span className="hidden sm:inline">Admin</span>
            </a>
          </div>
        </div>
      </header>

      {uddoktaReturnResult && (
        <div className="max-w-6xl mx-auto px-4 pt-3">
          <div
            className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-bold ${
              uddoktaReturnResult.status === 'success'
                ? 'border-emerald-500/45 bg-emerald-950/50 text-emerald-200'
                : uddoktaReturnResult.status === 'pending'
                ? 'border-amber-500/45 bg-amber-950/50 text-amber-200'
                : 'border-red-500/45 bg-red-950/50 text-red-200'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Zap className="w-4 h-4 shrink-0" />
              <span>
                {uddoktaReturnResult.status === 'success'
                  ? uddoktaReturnResult.kind === 'wallet'
                    ? `✅ UddoktaPay পেমেন্ট অটো-ভেরিফাই সফল! আপনার ওয়ালেটে টাকা যোগ হয়েছে${uddoktaReturnResult.refId ? ` (${uddoktaReturnResult.refId})` : ''}।`
                    : `✅ UddoktaPay পেমেন্ট ১ সেকেন্ডে অটো-ভেরিফাই সফল! আপনার অর্ডার${uddoktaReturnResult.refId ? ` (${uddoktaReturnResult.refId})` : ''} প্রসেসিং হচ্ছে।`
                  : uddoktaReturnResult.status === 'pending'
                  ? '⏳ আপনার UddoktaPay পেমেন্টটি পেন্ডিং আছে — অল্প সময়ের মধ্যেই অটো আপডেট হবে।'
                  : uddoktaReturnResult.status === 'cancelled'
                  ? '⚠️ UddoktaPay পেমেন্ট বাতিল করা হয়েছে।'
                  : '❌ UddoktaPay পেমেন্ট ভেরিফাই করা যায়নি। আবার চেষ্টা করুন।'}
              </span>
            </div>
            {onDismissUddoktaReturn && (
              <button
                type="button"
                onClick={onDismissUddoktaReturn}
                aria-label="Dismiss payment status"
                className="p-1 rounded-lg hover:bg-white/10 shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* LIVE WINNERS NOTIFICATION BAR */}
      {recentWinners.length > 0 && (
        <div className="relative z-20 border-b border-slate-800/80 bg-[#0f1621]/95 py-2 overflow-hidden winner-ticker-mask">
          <MarqueeTrack
            speedPxPerSec={48}
            className="text-xs font-semibold text-slate-300"
            groupClassName="gap-8 pr-8"
            renderGroup={(dupIdx) =>
              recentWinners.map((w) => (
                <span
                  key={`${dupIdx}-${w.id}`}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span>🎉</span>
                  <span className="text-amber-300 font-bold">{w.userName}</span>
                  <span>just won</span>
                  <span className="text-emerald-300 font-bold">{w.rewardTitle}</span>
                  <span className="text-slate-600 mx-1">·</span>
                </span>
              ))
            }
          />
        </div>
      )}

      {/* LIVE ANNOUNCEMENT / NOTICE BAR */}
      {announcement?.active && announcement.text.trim() && (
        <div className="relative z-20 border-b border-sky-500/30 bg-gradient-to-r from-sky-950/85 via-[#0f1b2d] to-sky-950/85 px-4 py-2">
          <div className="max-w-6xl mx-auto flex items-center gap-2.5 text-xs">
            <span className="relative z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/45 text-sky-300 text-[10px] font-extrabold uppercase tracking-wider shrink-0">
              <Megaphone className="w-3 h-3" />
              {announcement.tagLabel || 'NOTICE'}
            </span>
            <div className="min-w-0 flex-1 overflow-hidden winner-ticker-mask">
              <MarqueeTrack
                speedPxPerSec={42}
                className="items-center"
                groupClassName="gap-10 pr-10 min-w-[280px] sm:min-w-[420px]"
                renderGroup={() => (
                  <span className="inline-flex items-center gap-2 text-sky-100 font-semibold whitespace-nowrap leading-snug">
                    <span>{announcement.text}</span>
                    <span className="text-sky-400/60 font-bold" aria-hidden="true">•</span>
                  </span>
                )}
              />
            </div>
          </div>
        </div>
      )}

      {/* HAPPY HOUR / FLASH SALE BAR */}
      {flashSaleLive && flashSale && (
        <div className="relative z-20 border-b border-amber-500/30 bg-gradient-to-r from-amber-950/70 via-orange-950/60 to-amber-950/70 px-4 py-2">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-amber-200">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{flashSale.title}</span>
              <span className="text-emerald-300 font-mono-num">
                (Auto +{flashSale.extraPercent}% OFF at Checkout)
              </span>
            </div>
            {flashRemaining && (
              <div className="font-mono-num font-bold text-amber-300">
                Ends in: {flashRemaining}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MAIN STOREFRONT CONTAINER */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* LIVE BACK-IN-STOCK RESTOCK ALERT BANNER */}
        {restockedWatchPkgs.length > 0 && (
          <div className="mb-6 rounded-2xl border border-emerald-400/60 bg-gradient-to-r from-emerald-950/80 via-emerald-900/45 to-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-applied-celebrate">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-400/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                <BellRing className="w-5 h-5 animate-bounce" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-emerald-200">
                  🔔 Your watched package is back in stock!
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {restockedWatchPkgs.map((p) => p.amountLabel).join(', ')} — Ready to order now.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const target = restockedWatchPkgs[0];
                  soundEngine.playClick();
                  setSelectedGameId(target.gameId);
                  setSelectedPkgId(target.id);
                  setDismissedRestockIds((prev) => [...prev, target.id]);
                  onToggleWatchlist(target.id);
                }}
                className="px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Order Now →
              </button>
              <button
                type="button"
                onClick={() =>
                  setDismissedRestockIds((prev) => [
                    ...prev,
                    ...restockedWatchPkgs.map((p) => p.id),
                  ])
                }
                aria-label="Dismiss alert"
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Mobile Quick Theme Bar */}
        <div className="flex md:hidden items-center justify-between gap-2 mb-4 px-3 py-2 rounded-xl bg-slate-900/70 border border-slate-800 text-xs">
          <span className="text-slate-400 font-semibold flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5" />
            Theme:{' '}
            <b
              className={useAdminTheme ? '' : themeTokens.accentText}
              style={useAdminTheme ? { color: adminPalette.light } : undefined}
            >
              {useAdminTheme ? 'Site Theme' : themeTokens.label}
            </b>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUseAdminTheme(true)}
              style={{ backgroundColor: adminPalette.primary }}
              className={`w-4 h-4 rounded-full ${useAdminTheme ? 'ring-2 ring-white' : 'opacity-50'}`}
              aria-label="Site Theme Color"
            />
            {(['violet', 'gold', 'blue', 'crimson'] as StoreTheme[]).map((th) => (
              <button
                key={th}
                type="button"
                onClick={() => {
                  setUseAdminTheme(false);
                  setStoreTheme(th);
                }}
                className={`w-4 h-4 rounded-full ${THEME_CONFIG[th].dot} ${
                  !useAdminTheme && storeTheme === th ? 'ring-2 ring-white' : 'opacity-50'
                }`}
                aria-label={THEME_CONFIG[th].label}
              />
            ))}
          </div>
        </div>

        {/* Promotional Hero / Spin Banner */}
        <section
          style={
            useAdminTheme
              ? {
                  background: `linear-gradient(110deg, ${adminPalette.darkTint} 0%, rgba(${adminPalette.rgbStr}, 0.16) 55%, #121923 100%)`,
                  borderColor: `rgba(${adminPalette.rgbStr}, 0.32)`,
                }
              : undefined
          }
          className={`rounded-2xl border border-slate-800 ${
            useAdminTheme ? '' : `bg-gradient-to-r ${themeTokens.heroBg}`
          } p-5 sm:p-7 mb-7 flex flex-col md:flex-row md:items-center justify-between gap-6`}
        >
          <div className="max-w-xl">
            <div
              style={useAdminTheme ? { color: adminPalette.light } : undefined}
              className={`text-xs font-semibold ${
                useAdminTheme ? '' : themeTokens.accentText
              } uppercase tracking-wider`}
            >
              Instant Discounts · {walletCashbackPercent}% Wallet Cashback · VIP Perks
            </div>
            <h1 className="font-display-game text-3xl sm:text-4xl font-black text-white mt-1 tracking-tight text-balance">
              Game Top-Up Store &amp; Spin Discount Wheel
            </h1>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              Spin daily for instant discounts, stack VIP Rank &amp; Promo Codes at checkout, and pay via bKash/Nagad/Rocket or instant Crazy Wallet cashback.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenSpinModal('spin');
              }}
              style={
                useAdminTheme
                  ? {
                      background: `linear-gradient(90deg, ${adminPalette.accent}, ${adminPalette.primary})`,
                      color: adminPalette.onPrimary,
                    }
                  : undefined
              }
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl ${
                useAdminTheme ? 'hover:brightness-110' : themeTokens.primaryBtn
              } text-sm font-extrabold shadow-lg transition-colors whitespace-nowrap cursor-pointer`}
            >
              <Sparkles className="w-4 h-4" />
              Open Spin Wheel ({totalSpinsAvailable})
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenSpinModal('boxes');
              }}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                recentOfferIds.length > 0 ? 'animate-offer-pulse' : ''
              }`}
            >
              <Tag className="w-4 h-4 text-sky-400" />
              My Offers ({unusedOffers.length})
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setWalletInitialStep(1);
                  setWalletInitialAmountBdt(null);
                  setPendingWalletCheckout(null);
                  setIsWalletModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                Add Money (৳{walletBalanceBdt})
              </button>
            )}
            <a
              href="#spend-leaderboard"
              onClick={() => soundEngine.playClick()}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              Top 100 Leaderboard
            </a>
          </div>
        </section>

        {/* IMAGE HERO BANNER SLIDER (Managed via Admin Panel) */}
        {visibleHeroBanners.length > 0 && (() => {
          const curSlide = visibleHeroBanners[heroImgSlideIdx % visibleHeroBanners.length] || visibleHeroBanners[0];
          const slideHref = normExtUrl(curSlide.linkUrl, false);
          return (
            <div className="mb-5 relative rounded-2xl overflow-hidden border border-slate-700/80 bg-slate-900 shadow-lg">
              {slideHref ? (
                <a href={slideHref} target="_blank" rel="noopener noreferrer" className="block">
                  <img
                    src={curSlide.imageUrl}
                    alt={curSlide.alt || 'Store Banner'}
                    onError={() =>
                      setFailedHeroImgs((prev) => ({ ...prev, [curSlide.imageUrl]: true }))
                    }
                    className="w-full h-44 sm:h-64 object-cover"
                  />
                </a>
              ) : (
                <img
                  src={curSlide.imageUrl}
                  alt={curSlide.alt || 'Store Banner'}
                  onError={() =>
                    setFailedHeroImgs((prev) => ({ ...prev, [curSlide.imageUrl]: true }))
                  }
                  className="w-full h-44 sm:h-64 object-cover"
                />
              )}
              {visibleHeroBanners.length > 1 && (
                <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/45 px-2.5 py-1 rounded-full">
                  {visibleHeroBanners.map((b, i) => (
                    <button
                      key={b.id || i}
                      type="button"
                      aria-label={`Banner ${i + 1}`}
                      onClick={() => setHeroImgSlideIdx(i)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        i === heroImgSlideIdx % visibleHeroBanners.length
                          ? 'w-5 bg-white'
                          : 'w-1.5 bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Quick Social Links Strip (Telegram / Join Group / YouTube) */}
        <div className="mb-5 grid grid-cols-3 gap-2">
          <a
            href={tgChannelHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-sky-500/30 bg-sky-950/30 hover:bg-sky-900/40 px-3 py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-sky-300 transition-colors"
          >
            <span className="w-4 h-4 rounded-full bg-[#2AABEE] text-white flex items-center justify-center shrink-0">
              <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M21.5 3.2 2.7 10.6c-1 .4-1 1.2-.2 1.4l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.2-.5-1.8-1.2-1.5zM8.4 13l9.2-5.8c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2z"
                />
              </svg>
            </span>
            <span className="truncate">Telegram</span>
          </a>
          <a
            href={tgGroupHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-indigo-500/30 bg-indigo-950/30 hover:bg-indigo-900/40 px-3 py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-indigo-300 transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Join Group</span>
          </a>
          <a
            href={ytChannelHref || tgChannelHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-rose-500/30 bg-rose-950/30 hover:bg-rose-900/40 px-3 py-2 flex items-center justify-center gap-1.5 text-xs font-bold text-rose-300 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">YouTube</span>
          </a>
        </div>

        {/* AUTO-SLIDER PROMO BANNER CAROUSEL */}
        {activeBanners.length > 0 && (() => {
          const slide = activeBanners[activeBannerIdx % activeBanners.length] || activeBanners[0];
          const slideTheme =
            slide.accent === 'emerald'
              ? {
                  wrap: 'border-emerald-500/35 from-emerald-950/60 via-[#0f1d24] to-[#121923]',
                  badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40',
                  btn: 'bg-emerald-400 hover:bg-emerald-300 text-slate-950',
                }
              : slide.accent === 'blue'
              ? {
                  wrap: 'border-sky-500/35 from-sky-950/60 via-[#0e1a2b] to-[#121923]',
                  badge: 'bg-sky-500/20 text-sky-300 border-sky-400/40',
                  btn: 'bg-sky-400 hover:bg-sky-300 text-slate-950',
                }
              : slide.accent === 'rose'
              ? {
                  wrap: 'border-rose-500/35 from-rose-950/60 via-[#22121a] to-[#121923]',
                  badge: 'bg-rose-500/20 text-rose-300 border-rose-400/40',
                  btn: 'bg-rose-500 hover:bg-rose-400 text-white',
                }
              : {
                  wrap: 'border-amber-500/35 from-amber-950/55 via-[#1a1812] to-[#121923]',
                  badge: 'bg-amber-400/20 text-amber-300 border-amber-400/40',
                  btn: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
                };
          return (
            <div
              onMouseEnter={() => setBannerPaused(true)}
              onMouseLeave={() => setBannerPaused(false)}
              className={`mb-6 rounded-2xl border bg-gradient-to-r ${slideTheme.wrap} p-4 sm:px-6 sm:py-4 transition-all`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-extrabold uppercase tracking-wider ${slideTheme.badge}`}
                  >
                    {slide.badge}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-white mt-1.5 leading-snug">
                    {slide.title}
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    {slide.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleBannerCta(slide)}
                    className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer shadow-md transition-colors ${slideTheme.btn}`}
                  >
                    {slide.ctaLabel}
                  </button>
                  {activeBanners.length > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous banner"
                        onClick={() =>
                          setActiveBannerIdx(
                            (prev) => (prev - 1 + activeBanners.length) % activeBanners.length
                          )
                        }
                        className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next banner"
                        onClick={() =>
                          setActiveBannerIdx((prev) => (prev + 1) % activeBanners.length)
                        }
                        className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {activeBanners.length > 1 && (
                <div className="mt-3 flex items-center gap-1.5">
                  {activeBanners.map((b, idx) => (
                    <button
                      key={b.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setActiveBannerIdx(idx)}
                      className={`h-1.5 rounded-full transition-all cursor-pointer ${
                        idx === activeBannerIdx % activeBanners.length
                          ? 'w-6 bg-white'
                          : 'w-2 bg-slate-600 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* Active Applied Offer Bar */}
        {activeOffer && (
          <div
            key={`bar-${activeOffer.id}-${discountCelebrateKey}`}
            className={`mb-6 rounded-xl border px-3.5 py-3 flex items-center justify-between gap-2.5 transition-all ${
              isCelebratingDiscount
                ? 'border-emerald-400 bg-gradient-to-r from-emerald-950/75 via-emerald-900/45 to-amber-950/40 animate-applied-celebrate win-shine-overlay'
                : 'border-emerald-500/40 bg-emerald-950/30'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <CheckCircle2
                className={`w-5 h-5 text-emerald-400 shrink-0 ${
                  isCelebratingDiscount ? 'animate-bounce' : ''
                }`}
              />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm text-emerald-100 truncate">
                  <span className="font-bold">
                    {isCelebratingDiscount ? '🎉 Discount Applied:' : 'Offer Applied:'}
                  </span>{' '}
                  {activeOffer.title}{' '}
                  <span className="font-mono-num text-amber-300 ml-1">({activeOffer.code})</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-emerald-200/80 mt-0.5">
                  {activeOffer.expiresAt && (
                    <span className="inline-flex items-center gap-1 font-mono-num text-sky-300">
                      <Clock className="w-3 h-3" />
                      Expires in: {formatOfferExpiry(activeOffer.expiresAt, nowTick)}
                    </span>
                  )}
                  {(activeOffer.minOrderBdt ?? 0) > 0 && (
                    <span>· Min order ৳{activeOffer.minOrderBdt}</span>
                  )}
                  {(activeOffer.maxDiscountBdt ?? 0) > 0 && (
                    <span>· Max discount ৳{activeOffer.maxDiscountBdt}</span>
                  )}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectActiveOffer(null)}
              className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          </div>
        )}

        {/* VIP TIER + STREAK + REFERRAL INVITE STRIP */}
        {currentUser && (
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* VIP Spend Rank Card */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenVipModal?.();
              }}
              className="rounded-xl border border-purple-500/35 hover:border-purple-400/70 bg-[#121923] px-4 py-3 flex flex-col justify-between text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-purple-300 w-full">
                <span className="inline-flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span>{vipStatus.rank} VIP</span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-amber-300 font-mono-num text-[10px]">
                    x{vipStatus.multiplier}
                  </span>
                </span>
                <span className="font-mono-num text-emerald-300">
                  {vipStatus.discountPercent > 0
                    ? `${vipStatus.discountPercent}% Auto OFF`
                    : '0% (৳1,000 → 2%)'}
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-purple-400"
                  style={{ width: `${vipStatus.progressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mt-1.5 w-full">
                <span className="truncate">
                  {vipStatus.nextRank
                    ? `৳${vipStatus.lifetimeSpendBdt} / ৳${vipStatus.nextThresholdBdt} → ${vipStatus.nextRank}`
                    : `Max Diamond VIP Active (৳${vipStatus.lifetimeSpendBdt})`}
                </span>
                <span className="text-[10px] font-bold text-purple-300 shrink-0">
                  Details →
                </span>
              </div>
            </button>

            {streak && (
              <div className="rounded-xl border border-amber-500/30 bg-[#121923] px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                    <Flame className="w-4 h-4 text-orange-400 shrink-0" />
                    <span>7-Day Streak ({streak.streakCount}/7)</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Day 7 unlocks <strong className="text-amber-300">Golden Spin + Legend Box</strong>!
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                    <span
                      key={d}
                      className={`w-5 h-5 rounded text-[10px] font-extrabold flex items-center justify-center border ${
                        streak.streakCount >= d
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : d === 7
                          ? 'bg-purple-500/20 text-purple-300 border-purple-400/50'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {d === 7 ? '🎁' : d}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {referral && (
              <div className="rounded-xl border border-sky-500/30 bg-[#121923] px-4 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-sky-300">
                    <Share2 className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      Ref:{' '}
                      <span className="font-mono-num text-amber-300">{referral.referralCode}</span>
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    Friend&apos;s order = +1 Scratch &amp; Golden ({referral.referredCount} joined)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/?ref=${encodeURIComponent(
                      referral.referralCode
                    )}`;
                    if (navigator.clipboard?.writeText) {
                      navigator.clipboard.writeText(url).catch(() => {});
                    }
                    soundEngine.playClick();
                    setCopiedRef(true);
                    window.setTimeout(() => setCopiedRef(false), 2000);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedRef ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* SPECIAL PRODUCT SHOWCASE */}
        {(() => {
          const gbCard = siteSettings?.productCards?.find((c) => c.id === 'guild-glory-bot');
          const gbGame = gamesList.find((g) => g.id === 'guild-glory-bot');
          if (!gbGame) return null;
          const gbImg = gbCard?.imageUrl
            ? (gbCard.imageUrl.startsWith('/') || gbCard.imageUrl.startsWith('http')
                ? gbCard.imageUrl
                : `/${gbCard.imageUrl}`)
            : '/guild-glory-bot.png';
          const gbTitle = gbCard?.title || gbGame.name;
          const isGbActive = selectedGameId === 'guild-glory-bot';
          return (
            <section className="mb-6">
              <div className="flex items-center gap-2.5 mb-3">
                <span
                  className="w-1 h-5 rounded-full shrink-0"
                  style={{ backgroundColor: useAdminTheme ? adminPalette.primary : '#8b5cf6' }}
                />
                <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-white uppercase flex items-center gap-1.5 shrink-0">
                  <span>SPECIAL</span>
                  <span style={{ color: useAdminTheme ? adminPalette.light : '#a78bfa' }}>
                    PRODUCT
                  </span>
                </h2>
                <div className="h-px flex-1 bg-slate-800" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    handleGameSwitch('guild-glory-bot');
                    const el = document.getElementById('storefront-account');
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  style={
                    useAdminTheme
                      ? {
                          borderColor: isGbActive
                            ? adminPalette.primary
                            : `rgba(${adminPalette.rgbStr}, 0.4)`,
                          boxShadow: isGbActive
                            ? `0 0 0 2px rgba(${adminPalette.rgbStr}, 0.28)`
                            : undefined,
                        }
                      : undefined
                  }
                  className={`group text-left rounded-2xl overflow-hidden border transition-all cursor-pointer bg-[#121923] ${
                    useAdminTheme
                      ? ''
                      : isGbActive
                      ? 'border-violet-400 ring-2 ring-violet-500/35 shadow-lg shadow-violet-950/50'
                      : 'border-violet-500/35 hover:border-violet-400/80'
                  }`}
                >
                  <div className="aspect-square w-full overflow-hidden bg-[#1a0b38]">
                    <img
                      src={gbImg}
                      alt={gbTitle}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="px-3 py-2.5 bg-[#121923] text-center">
                    <div className="text-xs sm:text-sm font-extrabold text-white truncate">
                      {gbTitle}
                    </div>
                    <div
                      className="text-[10px] font-semibold mt-0.5"
                      style={{ color: useAdminTheme ? adminPalette.light : '#c4b5fd' }}
                    >
                      ⚡ ২ সেকেন্ডে টপআপ
                    </div>
                  </div>
                </button>
              </div>
            </section>
          );
        })()}

        {/* Mobile Game Selector */}
        <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-3 mb-5">
          {gamesList.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => handleGameSwitch(g.id)}
              style={
                selectedGameId === g.id && useAdminTheme
                  ? {
                      backgroundColor: adminPalette.primary,
                      color: adminPalette.onPrimary,
                    }
                  : undefined
              }
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                selectedGameId === g.id
                  ? `${useAdminTheme ? '' : themeTokens.primaryBtn} border-transparent`
                  : 'bg-slate-900 text-slate-300 border-slate-800'
              }`}
            >
              <span>{g.name}</span>
              {g.active === false && (
                <span className="text-[9px] font-extrabold px-1 rounded bg-red-500/20 text-red-400">
                  Off
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 2-COLUMN STOREFRONT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: UID + PACKAGES + LEADERBOARD */}
          <div id="storefront-account" className="lg:col-span-7 flex flex-col gap-6 min-w-0">
            {selectedGame.id === 'guild-glory-bot' && (
              <div
                style={
                  useAdminTheme
                    ? {
                        borderColor: `rgba(${adminPalette.rgbStr}, 0.45)`,
                        background: `linear-gradient(90deg, ${adminPalette.darkTint}, #121923)`,
                      }
                    : undefined
                }
                className={`rounded-2xl border ${
                  useAdminTheme
                    ? ''
                    : 'border-violet-500/40 bg-gradient-to-r from-[#1a1033] via-[#171229] to-[#121923]'
                } p-4 flex items-center gap-4 shadow-lg`}
              >
                <img
                  src="/guild-glory-bot.png"
                  alt={selectedGame.name}
                  style={
                    useAdminTheme
                      ? { borderColor: `rgba(${adminPalette.rgbStr}, 0.55)` }
                      : undefined
                  }
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl object-cover border border-violet-400/45 shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="text-lg sm:text-xl font-black text-white truncate">
                    {selectedGame.name}
                  </h2>
                  <span
                    style={
                      useAdminTheme
                        ? {
                            backgroundColor: `rgba(${adminPalette.rgbStr}, 0.16)`,
                            borderColor: `rgba(${adminPalette.rgbStr}, 0.45)`,
                            color: adminPalette.light,
                          }
                        : undefined
                    }
                    className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-400/35 text-xs font-bold text-violet-200"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    <span>২ সেকেন্ডে টপআপ</span>
                  </span>
                </div>
              </div>
            )}

            {/* Step 1: Game & UID + Saved Player Profiles */}
            <div className="rounded-2xl border border-slate-800 bg-[#121923] p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <span>1. Enter {selectedGame.name} Account</span>
                  {selectedGame.active === false && (
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40">
                      Maintenance
                    </span>
                  )}
                </h2>
                <span className="text-xs text-slate-400">
                  {selectedGame.publisher} · Instant UID Top-Up
                </span>
              </div>

              {selectedGame.active === false && (
                <div className="mb-3 rounded-xl border border-red-500/40 bg-red-950/35 px-3.5 py-2.5 text-xs font-semibold text-red-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{selectedGame.name} top-up is temporarily paused. Please select another game.</span>
                </div>
              )}

              {/* Saved Profiles Chips */}
              {currentUser && gameSavedProfiles.length > 0 && (
                <div className="mb-3">
                  <div className="text-[11px] font-bold text-sky-300 mb-1.5 flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Saved {selectedGame.name} UIDs (1-Click Select)</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {gameSavedProfiles.map((prof) => {
                      const isActive = playerUid.trim() === prof.playerUid;
                      return (
                        <div
                          key={prof.id}
                          className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                            isActive
                              ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                              : 'border-slate-700 bg-[#0b1017] text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setPlayerUid(prof.playerUid);
                              setUidError('');
                            }}
                            className="px-2.5 py-1.5 flex items-center gap-1.5 cursor-pointer"
                          >
                            <span className="font-bold text-amber-300">{prof.nickname}:</span>
                            <span className="font-mono-num">{prof.playerUid}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProfile(prof.id)}
                            aria-label="Delete saved UID"
                            className="pr-2 pl-1 py-1.5 text-slate-500 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="player-uid-input"
                  className="block text-xs font-semibold text-slate-400"
                >
                  {selectedGame.uidLabel}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (!currentUser) {
                      onOpenSignIn();
                      return;
                    }
                    setShowSaveNickInput((v) => !v);
                    setProfileMsg('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  <Bookmark className="w-3 h-3" />
                  <span>{showSaveNickInput ? 'Close' : '+ Save UID'}</span>
                </button>
              </div>

              <input
                id="player-uid-input"
                type="text"
                value={playerUid}
                onChange={(e) => {
                  setPlayerUid(e.target.value);
                  setUidError('');
                  setUidPlayerInfo(null);
                  if (uidCheckTimerRef.current) {
                    window.clearTimeout(uidCheckTimerRef.current);
                    uidCheckTimerRef.current = null;
                  }
                  setUidCheckState('idle');
                }}
                placeholder={selectedGame.uidPlaceholder}
                className={`w-full rounded-xl bg-[#0b1017] border focus:outline-none px-4 py-3 text-sm font-mono-num text-white placeholder:text-slate-500 ${
                  uidError
                    ? 'border-red-500 focus:border-red-400'
                    : 'border-slate-700 focus:border-sky-400'
                }`}
              />

              {selectedGame.id !== 'guild-glory-bot' && (
                <button
                  type="button"
                  disabled={uidCheckState === 'checking'}
                  onClick={async () => {
                    soundEngine.playClick();
                    const check = validatePlayerUid(selectedGame, playerUid);
                    if (!check.valid) {
                      setUidError(check.error);
                      setUidCheckState('idle');
                      setUidPlayerInfo(null);
                      return;
                    }
                    setUidError('');
                    setUidPlayerInfo(null);
                    setUidCheckState('checking');
                    setUidCheckedValue(check.cleaned);
                    if (uidCheckTimerRef.current) {
                      window.clearTimeout(uidCheckTimerRef.current);
                      uidCheckTimerRef.current = null;
                    }
                    const isFreeFire = ['uid-bd', 'wm', 'wl', 'lu', 'likes', 'indo'].includes(
                      selectedGame.id
                    );
                    const startedAt = Date.now();
                    let fetchedInfo: { name: string; level?: string; region?: string } | null = null;
                    if (isFreeFire) {
                      try {
                        const resp = await fetch(
                          `/api/ff-player?uid=${encodeURIComponent(check.cleaned)}`
                        );
                        if (resp.ok) {
                          const data = await resp.json();
                          const pName = data?.name || data?.nickname;
                          if (pName) {
                            fetchedInfo = {
                              name: String(pName),
                              level: data?.level != null ? String(data.level) : undefined,
                              region: data?.region ? String(data.region) : undefined,
                            };
                          }
                        }
                      } catch {
                        // Fall back to format verification badge
                      }
                    }
                    const elapsed = Date.now() - startedAt;
                    const waitMs = Math.max(0, 620 - elapsed);
                    uidCheckTimerRef.current = window.setTimeout(() => {
                      uidCheckTimerRef.current = null;
                      setUidPlayerInfo(fetchedInfo);
                      setUidCheckState('ok');
                    }, waitMs);
                  }}
                  style={
                    uidCheckState !== 'checking' && useAdminTheme
                      ? {
                          backgroundColor: adminPalette.primary,
                          color: adminPalette.onPrimary,
                        }
                      : undefined
                  }
                  className={`mt-2.5 w-full rounded-xl py-2.5 px-4 text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    uidCheckState === 'checking'
                      ? 'bg-sky-500/90 text-slate-950 cursor-wait shadow-md shadow-sky-500/25'
                      : `${useAdminTheme ? '' : themeTokens.primaryBtn} hover:brightness-110 active:scale-[0.98]`
                  }`}
                >
                  {uidCheckState === 'checking' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>প্লেয়ার আইডি যাচাই করা হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>প্লেয়ার আইডি যাচাই করুন</span>
                    </>
                  )}
                </button>
              )}

              {uidCheckState === 'checking' && (
                <div className="mt-2.5 rounded-xl border border-sky-500/40 bg-sky-500/12 px-3.5 py-2.5 flex items-center gap-2.5 text-xs font-semibold text-sky-200 animate-step-in">
                  <Loader2 className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div>সার্ভার থেকে প্লেয়ার আইডি যাচাই চলছে...</div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div className="h-full w-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-blue-400 animate-progress-fill-fast" />
                    </div>
                  </div>
                </div>
              )}

              {uidCheckState === 'ok' && (
                <div className="mt-2.5 rounded-xl border border-emerald-500/45 bg-emerald-500/12 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-emerald-300 animate-step-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 animate-chk-pop" />
                  <div className="min-w-0">
                    <div>
                      {uidPlayerInfo
                        ? `${uidPlayerInfo.name} · UID: ${uidCheckedValue}`
                        : `যাচাই সম্পন্ন! আইডি: ${uidCheckedValue}`}
                    </div>
                    {uidPlayerInfo && (uidPlayerInfo.level || uidPlayerInfo.region) && (
                      <div className="text-[11px] font-medium text-emerald-200/80">
                        {uidPlayerInfo.level ? `Lv.${uidPlayerInfo.level}` : ''}
                        {uidPlayerInfo.level && uidPlayerInfo.region ? ' · ' : ''}
                        {uidPlayerInfo.region ? `Region: ${uidPlayerInfo.region}` : ''}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {showSaveNickInput && (
                <div className="mt-2.5 flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl border border-sky-500/30 bg-[#0b1017] p-2.5">
                  <input
                    type="text"
                    value={profileNick}
                    onChange={(e) => setProfileNick(e.target.value)}
                    placeholder="Nickname (e.g. Main ID, Bro ID)"
                    className="flex-1 min-w-[140px] rounded-lg bg-[#121923] border border-slate-700 focus:border-sky-400 focus:outline-none px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    type="button"
                    disabled={savingProfile}
                    onClick={handleSaveUidProfile}
                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </div>
              )}

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <label className="inline-flex items-center gap-1.5 text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoSaveOnOrder}
                    onChange={(e) => setAutoSaveOnOrder(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-900 text-sky-500"
                  />
                  <span>Auto-save this UID when placing an order</span>
                </label>
                {selectedGame.requiresZone && (
                  <span className="text-amber-300/90 font-semibold">Format: UserID (ZoneID)</span>
                )}
              </div>

              {profileMsg && (
                <p
                  className={`text-xs font-semibold mt-1.5 ${
                    profileMsg.startsWith('✅') ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {profileMsg}
                </p>
              )}
              {uidError && (
                <p className="text-xs font-semibold text-red-400 mt-1.5 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{uidError}</span>
                </p>
              )}
            </div>

            {/* Step 2: Select Package */}
            <div id="storefront-packages" className="rounded-2xl border border-slate-800 bg-[#121923] p-5">
              <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-bold text-white">
                    2. Select {selectedGame.currencyName} Package
                  </h2>
                  {autoOrderBot?.enabled && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-[10.5px] font-extrabold text-emerald-300">
                      <span>🤖 FF Auto Order Bot Active</span>
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-400">{gamePackages.length} Packages</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {gamePackages.map((pkg) => {
                  const isSelected = selectedPkg?.id === pkg.id;
                  const outOfStock = pkg.inStock === false;
                  const isWatched = stockWatchlist.includes(pkg.id);
                  const isAutoBotPkg =
                    Boolean(autoOrderBot?.enabled) &&
                    Array.isArray(autoOrderBot?.autoPackageIds) &&
                    autoOrderBot.autoPackageIds.includes(pkg.id);
                  const pkgPricing = computeStackedPricing(pkg.priceBdt);
                  const hasDisc = pkgPricing.discount > 0;
                  return (
                    <div
                      key={pkg.id}
                      style={
                        !outOfStock && isSelected && useAdminTheme
                          ? {
                              borderColor: adminPalette.primary,
                              backgroundColor: `rgba(${adminPalette.rgbStr}, 0.14)`,
                            }
                          : undefined
                      }
                      className={`relative rounded-xl border p-4 transition-all ${
                        outOfStock
                          ? 'border-slate-800 bg-[#0b1017]/80'
                          : isSelected
                          ? useAdminTheme
                            ? ''
                            : themeTokens.selectedCard
                          : 'border-slate-800 bg-[#0b1017] hover:border-slate-700'
                      }`}
                    >
                      {pkg.popular && !outOfStock && (
                        <span
                          style={
                            useAdminTheme
                              ? {
                                  backgroundColor: adminPalette.primary,
                                  color: adminPalette.onPrimary,
                                }
                              : undefined
                          }
                          className={`absolute -top-2.5 right-3 px-2 py-0.5 rounded ${
                            useAdminTheme ? '' : themeTokens.primaryBtn
                          } text-[10px] font-black uppercase`}
                        >
                          Best Value
                        </span>
                      )}
                      {isAutoBotPkg && !outOfStock && (
                        <span className="absolute -top-2.5 left-3 px-2 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wide shadow">
                          ⚡ Auto
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => {
                          soundEngine.playClick();
                          setSelectedPkgId(pkg.id);
                          setCheckoutError('');
                        }}
                        className={`w-full text-left flex items-start justify-between gap-3 ${
                          outOfStock ? 'opacity-55 cursor-not-allowed' : 'cursor-pointer'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-bold text-white">{pkg.amountLabel}</div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {outOfStock
                              ? 'Out of Stock'
                              : isAutoBotPkg
                              ? '⚡ Instant Auto-Bot Delivery'
                              : pkg.bonusLabel || 'Instant Delivery'}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          {hasDisc && (
                            <div className="font-mono-num text-[11px] text-slate-500 line-through">
                              ৳{pkg.priceBdt}
                            </div>
                          )}
                          <div
                            style={useAdminTheme ? { color: adminPalette.light } : undefined}
                            className={`font-mono-num text-base font-extrabold ${
                              useAdminTheme ? '' : themeTokens.accentText
                            }`}
                          >
                            ৳{pkgPricing.final}
                          </div>
                        </div>
                      </button>

                      {outOfStock && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            onToggleWatchlist(pkg.id);
                          }}
                          className={`mt-2.5 w-full py-1.5 px-2.5 rounded-lg border text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            isWatched
                              ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                              : 'border-amber-400/50 bg-amber-400/10 hover:bg-amber-400/20 text-amber-300'
                          }`}
                        >
                          <Bell className="w-3.5 h-3.5" />
                          <span>
                            {isWatched ? '✓ Alert Active' : '🔔 Notify When Back'}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedGame.id === 'guild-glory-bot' && (
              <div
                style={
                  useAdminTheme
                    ? { borderColor: `rgba(${adminPalette.rgbStr}, 0.4)` }
                    : undefined
                }
                className="rounded-2xl border border-violet-500/35 bg-[#121923] overflow-hidden"
              >
                <div
                  style={
                    useAdminTheme
                      ? { backgroundColor: `rgba(${adminPalette.rgbStr}, 0.14)` }
                      : undefined
                  }
                  className="px-5 py-3.5 border-b border-slate-800 bg-violet-950/30 flex items-center gap-2"
                >
                  <ShieldCheck
                    className="w-4 h-4 text-violet-300 shrink-0"
                    style={useAdminTheme ? { color: adminPalette.light } : undefined}
                  />
                  <h2 className="text-sm sm:text-base font-extrabold text-white">
                    Rules &amp; Conditions
                  </h2>
                </div>
                <div className="p-5 space-y-3 text-xs sm:text-[13px] leading-relaxed text-slate-300">
                  <p className="font-semibold text-slate-200">
                    অবশ্যই আপনার গিল্ডের Approval Method হতে হবে নিম্নরূপ :
                  </p>
                  <div
                    style={
                      useAdminTheme
                        ? {
                            borderColor: `rgba(${adminPalette.rgbStr}, 0.35)`,
                            color: adminPalette.light,
                          }
                        : undefined
                    }
                    className="rounded-xl border border-violet-500/30 bg-[#0b1017] p-3.5 space-y-1 font-mono-num text-xs font-bold text-violet-200"
                  >
                    <div>Auto Approval : OFF</div>
                    <div>Lv.: Default</div>
                    <div>BR-RANKED: Default</div>
                    <div>CS-RANKED: Default</div>
                    <div>Guild Invitation List: No Join Request</div>
                  </div>
                  <p>
                    যদি আপনার গিল্ডে ইতিমধ্যেই কিছু সংখ্যক প্লেয়ার জয়েন রিকোয়েস্ট দিয়ে থাকে তাহলে সেগুলো বাতিল বা কেটে দিতে হবে অথবা চাইলে একসেপ্ট করতে পারেন কিন্তু গিল্ড এ্যাপ্লিকেশনে কোনো প্লেয়ারকে ঝুলিয়ে রাখা যাবে না!
                  </p>
                  <p>
                    আমাদের গিল্ড বট আপনার গিল্ডে জয়েন হওয়ার ৩০ মিনিটের মধ্যে কাজ শুরু করে দেবে, ৩০ মিনিটের মধ্যে যদি কোন গ্লোরি না আসে তাহলে আমাদের টেলিগ্রাম (Telegram) বা WhatsApp সাপোর্টে এ যোগাযোগ করবেন।
                  </p>
                  <p>
                    আমাদের Squad 1 এর চারটি বট দিয়ে ১ গ্লোরি থেকে ২ লক্ষ + গ্লোরি এড হতে পারে, এটা আপনার ভাগ্যের উপর নির্ভর করবে। (নতুন আপডেটের পর গ্লোরি অনেক কম দিচ্ছে আগের তুলনায়)
                  </p>
                  <p>
                    Guild Glory Bot যদি শূন্য গ্লোরি (Glory) দেয় সেই ক্ষেত্রে আপনাকে পুনরায় আরেকটি স্কোয়াড (1 Squad Bot) প্রদান করা হবে কিন্তু যদি ১ গ্লোরিও প্রদান করে সেই ক্ষেত্রে পুনরায় কোন স্কোয়াড (1 Squad Bot) দেওয়া হবে না বা কোন ধরনের রিফান্ড পাওয়া যাবে না।
                  </p>
                  <p>
                    যদি কখনো গিল্ড গ্লোরি বট, গ্লোরি দিতে ব্যর্থ হয় অথবা শূন্য গ্লোরি দেয়, সেই ক্ষেত্রে অবশ্যই ২ ঘন্টার মধ্যে যোগাযোগ করতে হবে অন্যথায় এর দায়ভার{' '}
                    <strong className="text-white">{brandName}</strong> কর্তৃপক্ষের নয়। যদি কেউ যোগাযোগ না করে সেই ক্ষেত্রে কোন ধরনের রিফান্ড বা টাকা ফিরিয়ে দেওয়ার রাস্তা থাকবে না।
                  </p>
                  <p>
                    আমাদের গ্লোরি বট চার ঘন্টা থেকে ৬ ঘন্টা এরমধ্যে সব গ্লোরি দেওয়া সম্পূর্ণ করে দেবে। আপনি চাইলে সোমবারে গিল্ড গ্লোরি কাউন্ট (যোগ) হওয়ার পর, বট আইডি গুলোকে কিক বা গিল্ড থেকে বের করে দিতে পারেন!
                  </p>
                  <p>
                    যদি ভুলক্রমে গিল্ড গ্লোরি যুক্ত হওয়ার আগেই গিল্ড বট গুলোকে কিক বা গিল্ড থেকে বের করে দেন তাহলে কর্তৃপক্ষ দায়ী থাকবে না।
                  </p>
                  <p className="pt-1 font-semibold text-amber-200">
                    Order cancel হলে কারণ Order History-তে দেখুন এবং সঠিক তথ্য দিয়ে আবার অর্ডার করুন।
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: CHECKOUT & ORDER SUMMARY */}
          <div className="lg:col-span-5 flex flex-col gap-6 min-w-0">
            <form
              onSubmit={handleCheckout}
              className="rounded-2xl border border-slate-800 bg-[#121923] p-5 space-y-5"
            >
              <div>
                <h2 className="text-base font-bold text-white">3. Promo, Payment &amp; Checkout</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Spin Offer + VIP Rank + Flash Sale + Promo Code stack automatically
                </p>
              </div>

              {/* Quick Apply Won Spin Offer */}
              <div className="rounded-xl border border-slate-800 bg-[#0b1017] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                    <span>🎟️</span>
                    <span>Apply Won Spin Offer ({unusedOffers.length} available)</span>
                  </span>
                  {activeOffer && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onSelectActiveOffer(null);
                      }}
                      className="text-[11px] font-bold text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {unusedOffers.length > 0 ? (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                    {unusedOffers.map((offer) => {
                      const isApplied = activeOffer?.id === offer.id;
                      const expText = offer.expiresAt
                        ? (() => {
                            const rem = Math.max(0, offer.expiresAt - nowTick);
                            const hrs = Math.floor(rem / 3600000);
                            const mins = Math.floor((rem % 3600000) / 60000);
                            return rem === 0 ? 'Expired' : hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
                          })()
                        : null;
                      return (
                        <div
                          key={offer.id}
                          className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                            isApplied
                              ? 'border-emerald-500/60 bg-emerald-950/35'
                              : 'border-slate-800 bg-[#121923] hover:border-slate-700'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{offer.title}</div>
                            <div className="text-[10.5px] text-slate-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <span className="font-mono-num text-amber-300 font-semibold">
                                {offer.code}
                              </span>
                              {offer.minOrderBdt ? (
                                <span>· Min ৳{offer.minOrderBdt}</span>
                              ) : null}
                              {expText && <span className="text-sky-300">· ⏳ {expText}</span>}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              onSelectActiveOffer(isApplied ? null : offer.id);
                            }}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold shrink-0 cursor-pointer transition-colors ${
                              isApplied
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            }`}
                          >
                            {isApplied ? 'Applied ✓' : 'Apply'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 pt-0.5">
                    <span>No Spin Offers available yet</span>
                    <button
                      type="button"
                      onClick={() => onOpenSpinModal('spin')}
                      className="text-amber-300 hover:text-amber-200 font-bold cursor-pointer shrink-0"
                    >
                      Open Spin Wheel →
                    </button>
                  </div>
                )}
              </div>

              {/* Promo Code Input */}
              <div className="rounded-xl border border-slate-800 bg-[#0b1017] p-3.5">
                <label className="block text-xs font-semibold text-slate-300 mb-2 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-amber-300" />
                  <span>Promo Code (Try: CRAZY10 or VIP50)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="checkout-promo-input"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="CRAZY10"
                    className="flex-1 rounded-lg bg-[#121923] border border-slate-700 focus:border-amber-400 focus:outline-none px-3 py-2 text-xs font-mono-num text-white uppercase"
                  />
                  <button
                    type="button"
                    disabled={promoChecking}
                    onClick={handleApplyPromoCode}
                    className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
                  >
                    {promoChecking ? 'Checking...' : 'Apply'}
                  </button>
                </div>
                {promoMsg && (
                  <p
                    className={`text-[11px] font-semibold mt-1.5 ${
                      promoMsg.startsWith('✅') ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {promoMsg}
                  </p>
                )}
                {appliedPromo && !selectedPricing.promoEligible && (
                  <p className="text-[11px] font-semibold text-amber-300 mt-1">
                    {selectedPricing.promoError}
                  </p>
                )}
              </div>

              {/* Payment Methods */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">Select Payment Method</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {PAYMENT_METHODS.filter(
                    (pm) => pm.id !== 'uddoktapay' || uddoktapayEnabled
                  ).map((pm) => {
                    const active = paymentMethod === pm.name;
                    const isWalletMethod = pm.id === 'wallet';
                    const isInstantMethod = pm.id === 'instant';
                    const isUddoktaMethod = pm.id === 'uddoktapay';
                    const subtitle = isWalletMethod
                      ? `Instant + ${walletCashbackPercent}% Cashback`
                      : pm.detail;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setPaymentMethod(pm.name);
                          setCheckoutError('');
                        }}
                        className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                          isInstantMethod || isUddoktaMethod ? 'col-span-2' : ''
                        } ${
                          active
                            ? isUddoktaMethod
                              ? 'border-emerald-400 bg-emerald-500/15'
                              : 'border-sky-400 bg-sky-500/10'
                            : isUddoktaMethod
                            ? 'border-emerald-500/40 bg-[#0b1017] hover:border-emerald-400'
                            : 'border-slate-800 bg-[#0b1017] hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white flex items-center gap-1.5">
                            {isUddoktaMethod && <Zap className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />}
                            {pm.name}
                          </span>
                          {isWalletMethod && (
                            <span className="font-mono-num text-xs font-bold text-emerald-400">
                              ৳{walletBalanceBdt}
                            </span>
                          )}
                          {isInstantMethod && (
                            <span className="font-mono-num text-[10.5px] font-bold text-sky-300">
                              Direct Gateway
                            </span>
                          )}
                          {isUddoktaMethod && (
                            <span className="font-mono-num text-[10.5px] font-bold text-emerald-300">
                              1-Sec Auto Verify
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{subtitle}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Payment Number or Wallet / Instant Pay / UddoktaPay Info */}
              {paymentMethod === 'UddoktaPay' ? (
                <div className="rounded-xl border border-emerald-500/45 bg-[#0b1017] p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                      UddoktaPay Auto Gateway · ১ সেকেন্ডে অটো ভেরিফাই
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                      Complete Purchase চাপলে UddoktaPay নিরাপদ পেমেন্ট পেজে নিয়ে যাবে (bKash, নগদ, রকেট, উপায় ও কার্ড)। পেমেন্ট সম্পন্ন হলেই TrxID ছাড়াই ১ সেকেন্ডে অর্ডার অটো ভেরিফাই হবে।
                    </div>
                  </div>
                  <span className="font-mono-num text-lg font-black text-amber-300 shrink-0">
                    ৳{selectedPricing.final}
                  </span>
                </div>
              ) : paymentMethod === 'Instant Pay' ? (
                <div className="rounded-xl border border-sky-500/40 bg-[#0b1017] p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-sky-300">
                      Instant Pay Gateway · Crazy_Top_Up (24)
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Complete Purchase চাপলে সরাসরি Payment Method পেজে নিয়ে যাবে (নগদ, রকেট, উপায়, EPS, bKash)।
                    </div>
                  </div>
                  <span className="font-mono-num text-lg font-black text-amber-300 shrink-0">
                    ৳{selectedPricing.final}
                  </span>
                </div>
              ) : paymentMethod !== 'Wallet Pay' ? (
                <div className="rounded-xl border border-slate-800 bg-[#0b1017] p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div>
                      <div className="text-slate-300 leading-relaxed">
                        নিচের <span className="font-bold text-white">{paymentMethod} (Personal)</span> নম্বরে{' '}
                        <span className="font-mono-num font-bold text-amber-300">
                          ৳{selectedPricing.final}
                        </span>{' '}
                        Send Money করুন:
                      </div>
                      <div className="font-mono-num text-base font-extrabold text-amber-300 mt-1">
                        {activePayNumber}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activePayNumber).catch(() => {});
                        soundEngine.playClick();
                        setCopiedPayNum(true);
                        window.setTimeout(() => setCopiedPayNum(false), 1800);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer shrink-0"
                    >
                      {copiedPayNum ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedPayNum ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1.5">
                        Sender Number
                      </label>
                      <input
                        type="text"
                        placeholder="017XXXXXXXX"
                        value={senderNumber}
                        onChange={(e) => setSenderNumber(e.target.value)}
                        className="w-full rounded-xl bg-[#121923] border border-slate-700 focus:border-sky-400 focus:outline-none px-3.5 py-2.5 text-sm font-mono-num text-white placeholder:text-slate-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-400 mb-1.5">
                        Transaction ID (TrxID)
                      </label>
                      <input
                        type="text"
                        placeholder="E.G. BL78K291M"
                        value={trxId}
                        onChange={(e) => setTrxId(e.target.value.toUpperCase())}
                        className="w-full rounded-xl bg-[#121923] border border-slate-700 focus:border-sky-400 focus:outline-none px-3.5 py-2.5 text-sm font-mono-num text-white uppercase placeholder:text-slate-500"
                      />
                    </div>
                  </div>

                  {/* Payment Screenshot Proof Upload */}
                  <div className="rounded-xl border border-slate-800 bg-[#121923] p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {orderScreenshotUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreviewProofUrl(orderScreenshotUrl)}
                          className="shrink-0 cursor-pointer"
                          title="Click to enlarge screenshot"
                        >
                          <img
                            src={orderScreenshotUrl}
                            alt="Payment screenshot preview"
                            className="w-10 h-10 rounded-lg object-cover border border-emerald-400/50"
                          />
                        </button>
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-slate-800/80 flex items-center justify-center text-sky-400 shrink-0">
                          <Camera className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-200 truncate">
                          {orderScreenshotUrl
                            ? '✓ Payment Screenshot Attached'
                            : 'Payment Screenshot (Optional)'}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {uploadingProof
                            ? 'Processing image...'
                            : orderScreenshotUrl
                            ? 'Tap thumbnail to preview proof'
                            : 'Upload bKash/Nagad/Rocket payment screenshot'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {orderScreenshotUrl && (
                        <button
                          type="button"
                          onClick={() => setOrderScreenshotUrl('')}
                          aria-label="Remove screenshot"
                          title="Remove Screenshot"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <label className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-300 cursor-pointer whitespace-nowrap">
                        {uploadingProof ? '...' : orderScreenshotUrl ? 'Change' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            setUploadingProof(true);
                            setCheckoutError('');
                            try {
                              const compressed = await compressScreenshotFile(f);
                              setOrderScreenshotUrl(compressed);
                            } catch {
                              setCheckoutError('Could not read screenshot. Please choose another image.');
                            } finally {
                              setUploadingProof(false);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/35 bg-[#0b1017] p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">Your Wallet Balance</div>
                    <div className="font-mono-num text-xl font-extrabold text-emerald-400">
                      ৳{walletBalanceBdt}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Instant Pay · {walletCashbackPercent}% Cashback
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentUser) {
                        onOpenSignIn();
                        return;
                      }
                      setWalletInitialStep(1);
                      setWalletInitialAmountBdt(null);
                      setPendingWalletCheckout(null);
                      setIsWalletModalOpen(true);
                    }}
                    className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    + Add Money
                  </button>
                </div>
              )}

              {/* Stacked Price Breakdown */}
              <div className="rounded-xl border border-slate-800 bg-[#0b1017] p-4 space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between text-slate-400">
                  <span>Package</span>
                  <span className="font-bold text-white">{selectedPkg.amountLabel}</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Base Price</span>
                  <span className="font-mono-num text-slate-200">৳{selectedPricing.original}</span>
                </div>

                {activeOffer && !selectedPricing.eligible && (
                  <div className="text-[11px] text-amber-300 font-semibold">
                    ⚠️ {selectedPricing.reason}
                  </div>
                )}

                {selectedPricing.offerDiscount > 0 && (
                  <div className="flex items-center justify-between text-emerald-400 text-xs font-semibold">
                    <span>Spin Offer ({activeOffer?.code})</span>
                    <span className="font-mono-num">-৳{selectedPricing.offerDiscount}</span>
                  </div>
                )}
                {selectedPricing.bonusExtra && (
                  <div className="flex items-center justify-between text-sky-300 text-xs font-semibold">
                    <span>Bonus Reward</span>
                    <span>{selectedPricing.bonusExtra}</span>
                  </div>
                )}
                {selectedPricing.flashDiscount > 0 && (
                  <div className="flex items-center justify-between text-amber-300 text-xs font-semibold">
                    <span>Flash Sale (+{flashSale?.extraPercent}%)</span>
                    <span className="font-mono-num">-৳{selectedPricing.flashDiscount}</span>
                  </div>
                )}
                {selectedPricing.vipDiscount > 0 && (
                  <div className="flex items-center justify-between text-purple-300 text-xs font-semibold">
                    <span>{vipStatus.rank} VIP Discount</span>
                    <span className="font-mono-num">-৳{selectedPricing.vipDiscount}</span>
                  </div>
                )}
                {selectedPricing.promoDiscount > 0 && (
                  <div className="flex items-center justify-between text-emerald-400 text-xs font-semibold">
                    <span>Promo ({appliedPromo?.code})</span>
                    <span className="font-mono-num">-৳{selectedPricing.promoDiscount}</span>
                  </div>
                )}

                <div className="pt-2.5 border-t border-slate-800 flex items-baseline justify-between">
                  <span className="font-bold text-white text-sm sm:text-base">Total Payable</span>
                  <span className="font-mono-num text-2xl font-black text-amber-300">
                    ৳{selectedPricing.final}
                  </span>
                </div>
                {selectedPricing.estCashback > 0 && (
                  <div className="text-xs font-semibold text-emerald-300 text-right">
                    Earn +৳{selectedPricing.estCashback} Wallet Cashback
                  </div>
                )}
              </div>

              {checkoutError && (
                <div className="rounded-xl border border-red-500/40 bg-red-950/30 px-3.5 py-2.5 text-xs font-semibold text-red-300">
                  {checkoutError}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingOrder || Boolean(checkoutTransition) || selectedGame.active === false}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-sky-400 via-blue-500 to-blue-600 hover:from-sky-300 hover:via-blue-400 hover:to-blue-500 text-white text-sm font-extrabold shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 active:scale-[0.98]"
              >
                {submittingOrder || checkoutTransition ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wallet className="w-4 h-4" />
                )}
                <span>
                  {submittingOrder
                    ? 'অর্ডার প্রসেস হচ্ছে...'
                    : checkoutTransition
                    ? 'গেটওয়ে চালু হচ্ছে...'
                    : currentUser
                    ? `Complete Purchase · ৳${selectedPricing.final}`
                    : 'Sign In to Checkout'}
                </span>
              </button>

              <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  {paymentMethod === 'Wallet Pay'
                    ? 'Instant Wallet · Earns +1 Spin & +1 Golden Spin'
                    : 'TrxID Verified · Earns +1 Spin & +1 Golden Spin'}
                </span>
              </div>
            </form>

            {/* Order Submitted Confirmation Card */}
            {lastOrder && (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/25 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-emerald-300 min-w-0">
                    <Receipt className="w-4 h-4 shrink-0" />
                    <span className="truncate font-mono-num">Order Submitted · {lastOrder.id}</span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold shrink-0 ${getStatusColorClass(
                      lastOrder.status
                    )}`}
                  >
                    {lastOrder.status || 'Pending'}
                  </span>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  Order for <strong className="text-white">{lastOrder.packageLabel}</strong> (UID{' '}
                  <span className="font-mono-num font-bold text-amber-300">
                    {lastOrder.playerUid}
                  </span>
                  ) via {lastOrder.paymentMethod}. You earned{' '}
                  <span className="font-bold text-amber-300">+1 Spin &amp; +1 Golden Spin!</span>
                </p>

                <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                  {lastOrder.screenshotUrl ? (
                    <button
                      type="button"
                      onClick={() => setPreviewProofUrl(lastOrder.screenshotUrl || '')}
                      className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 font-semibold cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Payment Screenshot Attached</span>
                    </button>
                  ) : (
                    <span className="text-slate-400">{lastOrder.createdAt}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSummaryModalOrder(lastOrder);
                    }}
                    className="font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    Transaction Summary →
                  </button>
                </div>
              </div>
            )}

            {/* Recent Purchases & Live Status Card */}
            <div className="rounded-2xl border border-slate-800 bg-[#121923] p-5">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h2 className="text-base font-bold text-white">Recent Purchases &amp; Live Status</h2>
                {orders.length > 0 && (
                  <span className="text-[11px] font-mono-num text-slate-400">
                    {orders.length} total
                  </span>
                )}
              </div>

              {orders.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  No orders yet. Place a top-up order to view live status here.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
                  {orders.slice(0, 6).map((ord) => {
                    const msgCount = ord.supportMessages?.length ?? 0;
                    return (
                      <div
                        key={ord.id}
                        className="rounded-xl border border-slate-800 bg-[#0b1017] p-3.5 text-xs space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setSummaryModalOrder(ord);
                            }}
                            className="font-bold text-white hover:text-sky-300 text-left truncate cursor-pointer transition-colors"
                          >
                            {ord.gameName} · {ord.packageLabel}
                          </button>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${getStatusColorClass(
                                ord.status
                              )}`}
                            >
                              {ord.status}
                            </span>
                            <span className="font-mono-num font-extrabold text-amber-300">
                              ৳{ord.finalPrice}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setSummaryModalOrder(ord);
                            }}
                            className="font-mono-num text-slate-400 hover:text-slate-300 truncate text-left cursor-pointer"
                          >
                            {ord.id} · UID {ord.playerUid}
                            {ord.trxId ? ` · TrxID: ${ord.trxId}` : ''}
                            {ord.screenshotUrl ? ' · 📸' : ''}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setSupportOrderId(ord.id);
                            }}
                            className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-bold shrink-0 cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Need Help?{msgCount > 0 ? ` (${msgCount})` : ''}</span>
                          </button>
                        </div>
                        {(ord.autoDeliveryStatus || ord.deliveredNickname) && (
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80 text-[10.5px]">
                            <span
                              className={`font-bold ${
                                ord.autoDeliveryStatus === 'Delivered'
                                  ? 'text-emerald-300'
                                  : ord.autoDeliveryStatus === 'InProgress'
                                  ? 'text-sky-300'
                                  : ord.autoDeliveryStatus === 'Failed'
                                  ? 'text-amber-300'
                                  : 'text-slate-400'
                              }`}
                            >
                              {ord.autoDeliveryStatus === 'Delivered'
                                ? '⚡ Bot Delivered'
                                : ord.autoDeliveryStatus === 'InProgress'
                                ? '🤖 Bot Delivering...'
                                : ord.autoDeliveryStatus === 'Failed'
                                ? '⏳ Queued for Admin'
                                : '🤖 Auto-Bot Queued'}
                            </span>
                            {ord.deliveredNickname && (
                              <span className="font-semibold text-emerald-300 truncate">
                                🎮 {ord.deliveredNickname}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Top 100 Spend Leaderboard */}
        <SpendLeaderboard
          leaderboard={leaderboard}
          currentUserName={currentUser?.name || null}
        />

        {/* Live Recent Orders + App & Telegram Promo Strip */}
        <RecentOrdersLiveCard
          recentOrders={recentOrders}
          supportConfig={supportConfig}
          siteSettings={siteSettings}
          onRefresh={() => onRefreshRecentOrders?.()}
        />

        {/* Support Footer */}
        <footer className="mt-10 border-t border-slate-800/80 pt-7 pb-4 text-center space-y-4">
          {(siteSettings?.footerNoticeText || siteSettings?.footerAlertText) && (
            <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
              {siteSettings?.footerNoticeText && (
                <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-3 text-xs text-slate-300">
                  <div className="font-extrabold text-sky-300 mb-0.5">
                    {siteSettings.footerNoticeTitle || 'নোটিশ:'}
                  </div>
                  <p className="leading-relaxed">{siteSettings.footerNoticeText}</p>
                </div>
              )}
              {siteSettings?.footerAlertText && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-950/25 p-3 text-xs text-amber-200/90">
                  <div className="font-extrabold text-amber-300 mb-0.5">
                    {siteSettings.footerAlertTitle || 'বিশেষ সতর্কতা:'}
                  </div>
                  <p className="leading-relaxed">{siteSettings.footerAlertText}</p>
                </div>
              )}
            </div>
          )}

          <div className="text-xs sm:text-sm text-slate-400">
            All Rights Reserved |{' '}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setIsBrandShowcaseOpen(true);
              }}
              className="font-bold text-sky-400 hover:text-sky-300 hover:underline transition-colors cursor-pointer"
            >
              {brandName}
            </button>{' '}
            · Instant Game Top-Up &amp; Spin Store
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={`https://wa.me/${waClean}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-300 text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp Support</span>
            </a>
            <a
              href={tgChannelHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-900 text-xs font-bold shadow-sm transition-colors"
            >
              <span className="w-7 h-7 rounded-full bg-[#2AABEE] text-white flex items-center justify-center shrink-0">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M21.5 3.2 2.7 10.6c-1 .4-1 1.2-.2 1.4l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.2-.5-1.8-1.2-1.5zM8.4 13l9.2-5.8c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2z"
                  />
                </svg>
              </span>
              <span className="inline-flex items-center gap-1 font-extrabold text-slate-900">
                <span>{siteSettings?.helplineTitle || 'Telegram HelpLine'}</span>
                <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#0088cc"
                    d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.67-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.34 2.19c-1.39-.46-2.9-.2-3.91.81s-1.27 2.52-.81 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.27 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
                  />
                  <polygon
                    fill="#ffffff"
                    points="9.65 16.4 5.8 12.55 7.2 11.15 9.65 13.6 16.8 6.45 18.2 7.85"
                  />
                </svg>
                {siteSettings?.helplineHours ? (
                  <span className="text-slate-500 font-semibold ml-1">
                    ({siteSettings.helplineHours})
                  </span>
                ) : null}
              </span>
            </a>
          </div>
        </footer>
      </main>

      <WalletModal
        isOpen={isWalletModalOpen}
        onClose={() => {
          setIsWalletModalOpen(false);
        }}
        walletBalanceBdt={walletBalanceBdt}
        cashbackPercent={walletCashbackPercent}
        paymentNumbers={paymentNumbers}
        walletRequests={walletRequests}
        initialAmountBdt={walletInitialAmountBdt}
        initialStep={walletInitialStep}
        pendingCheckout={
          pendingWalletCheckout
            ? {
                gameName: pendingWalletCheckout.gameName,
                packageLabel: pendingWalletCheckout.packageLabel,
                playerUid: pendingWalletCheckout.playerUid,
                totalPayable: pendingWalletCheckout.totalPayable,
                mode: pendingWalletCheckout.mode,
              }
            : null
        }
        onCompleteInstantOrder={async ({ paymentMethod: gwMethod, senderNumber: gwSender, trxId: gwTrx }) => {
          if (!pendingWalletCheckout) {
            return { ok: false, error: 'কোনো পেন্ডিং অর্ডার পাওয়া যায়নি।' };
          }
          const res = await onCompleteOrder({
            ...pendingWalletCheckout.payload,
            paymentMethod: gwMethod,
            senderNumber: gwSender,
            trxId: gwTrx,
          });
          if (res.ok && res.order) {
            soundEngine.playWinFanfare(false);
            setLastOrder(res.order);
            setSummaryModalOrder(res.order);
            setPendingWalletCheckout(null);
            setWalletInitialAmountBdt(null);
            setTrxId('');
            if (appliedPromo) {
              setAppliedPromo(null);
              setPromoInput('');
              setPromoMsg('');
            }
            setIsWalletModalOpen(false);
            return { ok: true };
          }
          return { ok: false, error: res.error || 'Could not complete order.' };
        }}
        onCompletePendingOrder={async () => {
          if (!pendingWalletCheckout) return;
          const res = await onCompleteOrder(pendingWalletCheckout.payload);
          if (res.ok && res.order) {
            soundEngine.playWinFanfare(false);
            setLastOrder(res.order);
            setSummaryModalOrder(res.order);
            setPendingWalletCheckout(null);
            setWalletInitialAmountBdt(null);
            setIsWalletModalOpen(false);
          } else {
            setCheckoutError(res.error || 'Could not complete order.');
            setIsWalletModalOpen(false);
          }
        }}
        userName={currentUser?.name}
        userPhotoUrl={currentUser?.photoURL}
        onOpenAccount={() => setIsAccountModalOpen(true)}
        supportTelegramUrl={tgChannelHref}
        logoUrl={brandLogo}
        siteName={brandName}
        uddoktapayEnabled={uddoktapayEnabled}
        onStartUddoktaPay={async (amt) => {
          if (!onCreateUddoktaCharge) {
            return { ok: false, error: 'UddoktaPay বর্তমানে উপলব্ধ নয়।' };
          }
          if (pendingWalletCheckout?.mode === 'instant') {
            const p = pendingWalletCheckout.payload;
            return onCreateUddoktaCharge({
              kind: 'order',
              gameId: selectedGame.id,
              gameName: p.gameName,
              packageId: p.pkg.id,
              packageLabel: p.pkg.amountLabel,
              playerUid: p.playerUid,
              originalPrice: p.originalPrice,
              promoCode: p.promoCode,
              appliedOfferId: p.appliedOffer?.id,
              saveProfile: p.saveProfile,
              returnHash: '',
            });
          }
          return onCreateUddoktaCharge({
            kind: 'wallet',
            amountBdt: amt,
            returnHash: '',
          });
        }}
        onSubmitDeposit={onSubmitWalletDeposit}
      />

      <MyAccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        currentUser={currentUser}
        walletBalanceBdt={walletBalanceBdt}
        lifetimeSpendBdt={vipStatus.lifetimeSpendBdt}
        orders={orders}
        supportConfig={supportConfig}
        siteSettings={siteSettings}
        onOpenAddMoney={() => {
          setWalletInitialStep(1);
          setWalletInitialAmountBdt(null);
          setPendingWalletCheckout(null);
          setIsWalletModalOpen(true);
        }}
        onOpenSignIn={onOpenSignIn}
        onSignOut={onSignOut}
        onOpenBrandShowcase={() => setIsBrandShowcaseOpen(true)}
      />

      <BrandShowcaseModal
        isOpen={isBrandShowcaseOpen}
        onClose={() => setIsBrandShowcaseOpen(false)}
        siteSettings={siteSettings}
        supportConfig={supportConfig}
      />

      <OrderSummaryModal
        order={summaryModalOrder}
        supportConfig={supportConfig}
        onClose={() => setSummaryModalOrder(null)}
        onOpenSpinModal={() => onOpenSpinModal('spin')}
      />

      <OrderSupportModal
        order={activeSupportOrder}
        onClose={() => setSupportOrderId(null)}
        onSendMessage={onSendOrderSupport}
      />

      {previewProofUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setPreviewProofUrl('')}
        >
          <div
            className="relative max-w-lg w-full rounded-2xl border border-slate-700 bg-[#121923] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-emerald-400" />
                Payment Screenshot Proof
              </span>
              <button
                type="button"
                onClick={() => setPreviewProofUrl('')}
                aria-label="Close screenshot preview"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewProofUrl}
              alt="Payment screenshot proof"
              className="w-full max-h-[75vh] object-contain rounded-xl border border-slate-800 bg-black/40"
            />
          </div>
        </div>
      )}

      {welcomePopupOpen && siteSettings?.popupActive && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setWelcomePopupOpen(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl border border-slate-700 bg-[#121923] overflow-hidden shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            {siteSettings.popupImageUrl && (
              <img
                src={siteSettings.popupImageUrl}
                alt="Notification"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
                className="w-full max-h-56 object-cover bg-slate-900"
              />
            )}
            <div className="p-4 text-center space-y-3">
              <p className="text-sm font-bold text-slate-100 whitespace-pre-line leading-relaxed">
                {siteSettings.popupText}
              </p>
              <button
                type="button"
                onClick={() => setWelcomePopupOpen(false)}
                style={
                  useAdminTheme
                    ? {
                        backgroundColor: adminPalette.primary,
                        color: adminPalette.onPrimary,
                      }
                    : undefined
                }
                className="w-full py-2.5 rounded-xl bg-amber-400 hover:brightness-110 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}

      {checkoutTransition && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/70 backdrop-blur-sm animate-modal-in">
          <div className="w-full max-w-[325px] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-center text-slate-900">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#1565d8] via-cyan-500 to-emerald-500" />
            <div className="px-6 py-7 space-y-4">
              <div className="relative mx-auto w-[74px] h-[74px] flex items-center justify-center">
                <span className="absolute inset-0 rounded-full border-[3px] border-blue-100 border-t-[#1565d8] border-r-cyan-500 animate-spin" />
                <div className="w-[54px] h-[54px] rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center shadow-sm">
                  <ShieldCheck className="w-7 h-7 text-[#1565d8]" />
                </div>
              </div>
              <div className="flex items-center justify-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#1565d8] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#1565d8] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#1565d8] animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <div>
                <h4 className="text-[16.5px] font-extrabold text-slate-900 leading-snug">
                  {checkoutTransition.title}
                </h4>
                <p className="text-[12px] text-slate-500 mt-1.5 leading-relaxed">
                  {checkoutTransition.subtitle}
                </p>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full w-full rounded-full bg-gradient-to-r from-[#1565d8] via-cyan-500 to-emerald-500 animate-progress-fill-fast" />
              </div>
              <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-600">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>256-Bit SSL Encrypted</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
