import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  BellRing,
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Disc3,
  Flame,
  Gift,
  Headphones,
  Home,
  Info,
  Loader2,
  Lock,
  LogIn,
  MessageCircle,
  Package,
  Plus,
  Receipt,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  Ticket,
  Trash2,
  Trophy,
  User,
  Users,
  Wallet,
  X,
  Youtube,
  Zap,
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
  STORE_ASSET_IMAGES,
  resolveCardImageUrl,
  resolveHeroBannerList,
  resolvePopupImageUrl,
} from '../data/storeImages';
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

type StoreView = 'home' | 'product' | 'orders' | 'codes' | 'uid-checker';

interface ValidatedPromo {
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrderBdt: number;
  maxDiscountBdt: number;
}

const PRIMARY_FF_CARD_IDS = [
  'ff-likes',
  'uid-topup',
  'weekly-monthly',
  'weekly-lite',
  'level-up-pass',
  'indonesia-server',
];

const SECONDARY_GAME_IDS = ['8ball', 'pubg', 'mlbb'];

const FREE_FIRE_GAME_IDS = new Set([
  'ff-likes',
  'uid-topup',
  'weekly-monthly',
  'weekly-lite',
  'level-up-pass',
  'indonesia-server',
  'freefire',
]);

function normalizeThemeHex(raw: string | undefined, fallback: string): string {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
}

function getStatusBadgeClass(status?: OrderStatus): string {
  switch (status) {
    case 'Completed':
      return 'text-emerald-700 border-emerald-200 bg-emerald-50';
    case 'Processing':
      return 'text-blue-700 border-blue-200 bg-blue-50';
    case 'Rejected':
      return 'text-red-700 border-red-200 bg-red-50';
    default:
      return 'text-amber-700 border-amber-200 bg-amber-50';
  }
}

function VerifiedBadgeSvg({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} inline-block shrink-0`} aria-hidden="true">
      <path
        fill="#0088cc"
        d="M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.67-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.34 2.19c-1.39-.46-2.9-.2-3.91.81s-1.27 2.52-.81 3.91C2.63 9.33 1.75 10.57 1.75 12s.88 2.67 2.19 3.34c-.46 1.39-.2 2.9.81 3.91s2.52 1.27 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.67-.88 3.34-2.19c1.39.46 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34z"
      />
      <polygon
        fill="#ffffff"
        points="9.65 16.4 5.8 12.55 7.2 11.15 9.65 13.6 16.8 6.45 18.2 7.85"
      />
    </svg>
  );
}

interface FfCheckerResult {
  uid: string;
  name: string;
  level?: string;
  likes?: string;
  region?: string;
  bio?: string;
  guild?: string;
  accountCreated?: string;
}

export const TopUpStorefront: React.FC<TopUpStorefrontProps> = ({
  currentUser,
  onOpenSignIn,
  onSignOut,
  totalSpinsAvailable,
  offers,
  activeOfferId,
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

  const primaryColor = normalizeThemeHex(siteSettings?.themeColor, '#2563eb');
  const accentColor = normalizeThemeHex(siteSettings?.themeAccent, '#3b82f6');
  const ctaGradientStyle = useMemo(
    () => ({
      background: `linear-gradient(135deg, ${accentColor}, ${primaryColor})`,
    }),
    [accentColor, primaryColor]
  );

  const [view, setView] = useState<StoreView>('home');
  const [selectedGameId, setSelectedGameId] = useState<string>(
    () => gamesList.find((g) => g.id === 'uid-topup')?.id || gamesList[0]?.id || 'uid-topup'
  );
  const [playerUid, setPlayerUid] = useState<string>('');
  const [selectedPkgId, setSelectedPkgId] = useState<string>('ut-115');
  const [paymentMethod, setPaymentMethod] = useState<string>('Wallet Pay');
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
  const [uidCheckState, setUidCheckState] = useState<'idle' | 'checking' | 'ok' | 'err'>('idle');
  const [uidCheckMsg, setUidCheckMsg] = useState<string>('');
  const [uidPlayerInfo, setUidPlayerInfo] = useState<FfCheckerResult | null>(null);
  const uidCheckTimerRef = useRef<number | null>(null);

  // Dedicated UID Checker view state
  const [checkerUidInput, setCheckerUidInput] = useState<string>('');
  const [checkerLoading, setCheckerLoading] = useState<boolean>(false);
  const [checkerError, setCheckerError] = useState<string>('');
  const [checkerResult, setCheckerResult] = useState<FfCheckerResult | null>(null);

  const [checkoutError, setCheckoutError] = useState<string>('');
  const [submittingOrder, setSubmittingOrder] = useState<boolean>(false);
  const [checkoutTransition, setCheckoutTransition] = useState<{
    title: string;
    subtitle: string;
  } | null>(null);
  const checkoutTransTimerRef = useRef<number | null>(null);

  const [isCelebratingDiscount, setIsCelebratingDiscount] = useState<boolean>(false);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);
  const [copiedOfferCode, setCopiedOfferCode] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [isWalletModalOpen, setIsWalletModalOpen] = useState<boolean>(false);
  const [walletInitialStep, setWalletInitialStep] = useState<1 | 2>(1);
  const [walletInitialAmountBdt, setWalletInitialAmountBdt] = useState<number | null>(null);
  const [pendingWalletCheckout, setPendingWalletCheckout] = useState<
    (PendingWalletCheckoutInfo & { payload: CheckoutPayload }) | null
  >(null);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState<boolean>(false);
  const [isBrandShowcaseOpen, setIsBrandShowcaseOpen] = useState<boolean>(false);

  const [heroImgSlideIdx, setHeroImgSlideIdx] = useState<number>(0);
  const [welcomePopupOpen, setWelcomePopupOpen] = useState<boolean>(false);
  const [fabOpen, setFabOpen] = useState<boolean>(false);
  const [dismissedRestockIds, setDismissedRestockIds] = useState<string[]>([]);
  const restockSoundPlayedRef = useRef<Set<string>>(new Set());

  const visibleHeroBanners = useMemo(
    () => resolveHeroBannerList(siteSettings?.heroBanners),
    [siteSettings?.heroBanners]
  );

  useEffect(() => {
    if (heroImgSlideIdx >= visibleHeroBanners.length && visibleHeroBanners.length > 0) {
      setHeroImgSlideIdx(0);
    }
  }, [heroImgSlideIdx, visibleHeroBanners.length]);

  useEffect(() => {
    if (visibleHeroBanners.length <= 1) return;
    const t = window.setInterval(() => {
      setHeroImgSlideIdx((prev) => (prev + 1) % visibleHeroBanners.length);
    }, 4200);
    return () => window.clearInterval(t);
  }, [visibleHeroBanners.length]);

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

  const handledUddoktaTxRef = useRef<string>('');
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
        particleCount: 55,
        spread: 80,
        startVelocity: 36,
        origin: { x: 0.5, y: 0.22 },
        colors: ['#3b82f6', '#facc15', '#10b981', '#ffffff'],
        disableForReducedMotion: true,
      });
    }
    const timer = window.setTimeout(() => {
      setIsCelebratingDiscount(false);
    }, 2400);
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

  const selectedPricing = computeStackedPricing(selectedPkg?.priceBdt || 0);

  const activePayNumber =
    paymentMethod === 'bKash'
      ? paymentNumbers.bkash
      : paymentMethod === 'Nagad'
      ? paymentNumbers.nagad
      : paymentMethod === 'Rocket'
      ? paymentNumbers.rocket
      : '';

  const openProductPage = (gameId: string) => {
    soundEngine.playClick();
    setSelectedGameId(gameId);
    const firstPkg =
      packagesList.find((p) => p.gameId === gameId && p.inStock !== false) ??
      packagesList.find((p) => p.gameId === gameId);
    if (firstPkg) setSelectedPkgId(firstPkg.id);
    const savedForGame = savedProfiles.find((p) => p.gameId === gameId);
    if (savedForGame) {
      setPlayerUid(savedForGame.playerUid);
    } else {
      setPlayerUid('');
    }
    setUidError('');
    setUidCheckState('idle');
    setUidCheckMsg('');
    setUidPlayerInfo(null);
    setCheckoutError('');
    setProfileMsg('');
    setShowSaveNickInput(false);
    setView('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      nickname: profileNick.trim() || uidPlayerInfo?.name || 'Main ID',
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

  const handleVerifyProductUid = async () => {
    soundEngine.playClick();
    const check = validatePlayerUid(selectedGame, playerUid);
    if (!check.valid) {
      setUidError(check.error);
      setUidCheckState('err');
      setUidCheckMsg(check.error);
      setUidPlayerInfo(null);
      return;
    }
    setUidError('');
    setUidPlayerInfo(null);
    setUidCheckState('checking');
    setUidCheckMsg('');
    if (uidCheckTimerRef.current) {
      window.clearTimeout(uidCheckTimerRef.current);
      uidCheckTimerRef.current = null;
    }

    const isFreeFire = FREE_FIRE_GAME_IDS.has(selectedGame.id);
    const startedAt = Date.now();
    let fetchedInfo: FfCheckerResult | null = null;
    if (isFreeFire) {
      try {
        const resp = await fetch(`/api/ff-player?uid=${encodeURIComponent(check.cleaned)}`);
        if (resp.ok) {
          const data = await resp.json();
          const pName = data?.name || data?.nickname || data?.playerName;
          if (pName) {
            fetchedInfo = {
              uid: check.cleaned,
              name: String(pName),
              level: data?.level != null ? String(data.level) : undefined,
              likes: data?.likes != null ? String(data.likes) : undefined,
              region: data?.region ? String(data.region) : undefined,
              bio: data?.bio ? String(data.bio) : undefined,
              guild: data?.guild?.name ? String(data.guild.name) : data?.guildName ? String(data.guildName) : undefined,
            };
          }
        }
      } catch {
        // Fallback to UID format verification badge
      }
    }

    const elapsed = Date.now() - startedAt;
    const waitMs = Math.max(0, 520 - elapsed);
    uidCheckTimerRef.current = window.setTimeout(() => {
      uidCheckTimerRef.current = null;
      setUidPlayerInfo(fetchedInfo);
      setUidCheckState('ok');
      setUidCheckMsg(
        fetchedInfo
          ? `Player Found: ${fetchedInfo.name} (UID: ${check.cleaned})`
          : `যাচাই সম্পন্ন! আইডি: ${check.cleaned}`
      );
    }, waitMs);
  };

  const handleDedicatedUidCheck = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    soundEngine.playClick();
    const cleaned = checkerUidInput.trim();
    if (!/^\d{5,15}$/.test(cleaned)) {
      setCheckerError('সঠিক Free Fire Player UID দিন (৫ থেকে ১৫ ডিজিট)।');
      setCheckerResult(null);
      return;
    }
    setCheckerError('');
    setCheckerLoading(true);
    setCheckerResult(null);
    try {
      const resp = await fetch(`/api/ff-player?uid=${encodeURIComponent(cleaned)}`);
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setCheckerError(data?.error || 'এই UID-এর তথ্য পাওয়া যায়নি। আবার যাচাই করুন।');
      } else {
        const pName = data?.name || data?.nickname || data?.playerName || `Player #${cleaned}`;
        setCheckerResult({
          uid: cleaned,
          name: String(pName),
          level: data?.level != null ? String(data.level) : undefined,
          likes: data?.likes != null ? String(data.likes) : undefined,
          region: data?.region ? String(data.region) : 'BD',
          bio: data?.bio || data?.signature ? String(data?.bio || data?.signature) : undefined,
          guild: data?.guild?.name
            ? String(data.guild.name)
            : data?.guildName
            ? String(data.guildName)
            : undefined,
          accountCreated: data?.createdAt || data?.accountCreated ? String(data?.createdAt || data?.accountCreated) : undefined,
        });
      }
    } catch {
      setCheckerError('সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে। একটু পর আবার চেষ্টা করুন।');
    } finally {
      setCheckerLoading(false);
    }
  };

  const handleApplyPromoCode = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoMsg('একটি প্রোমো কোড লিখুন (যেমন: CRAZY10)।');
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
        setPromoMsg(`❌ ${data.error || 'অকার্যকর প্রোমো কোড'}`);
      } else {
        setAppliedPromo({
          code: data.code,
          discountType: data.discountType,
          value: data.value,
          minOrderBdt: data.minOrderBdt,
          maxDiscountBdt: data.maxDiscountBdt,
        });
        setPromoMsg(`✅ ${data.code} অ্যাপ্লাই হয়েছে (-৳${data.discountSaved})!`);
        soundEngine.playClick();
      }
    } catch {
      setPromoMsg('নেটওয়ার্ক সমস্যা — আবার চেষ্টা করুন।');
    } finally {
      setPromoChecking(false);
    }
  };

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const compressed = await compressScreenshotFile(file);
      setOrderScreenshotUrl(compressed);
      soundEngine.playClick();
    } catch {
      setCheckoutError('স্ক্রিনশট আপলোড করা যায়নি।');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');
    if (selectedGame.active === false) {
      setCheckoutError(`${selectedGame.name} বর্তমানে সাময়িকভাবে বন্ধ আছে।`);
      return;
    }
    if (!selectedPkg || selectedPkg.inStock === false) {
      setCheckoutError('এই প্যাকেজটি বর্তমানে Stock Out! অনুগ্রহ করে অন্য প্যাকেজ বেছে নিন।');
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
          ? { nickname: profileNick.trim() || uidPlayerInfo?.name || 'Main ID' }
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
      }, 620);
      return;
    }

    if (!isWallet) {
      if (senderNumber.trim().length < 6 || trxId.trim().length < 4) {
        setCheckoutError(`${paymentMethod} পেমেন্ট যাচাই করতে Sender Number ও TrxID দিন।`);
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
        }, 620);
        return;
      }
    }

    setSubmittingOrder(true);
    const result = await onCompleteOrder(pendingPayload);
    setSubmittingOrder(false);

    if (!result.ok || !result.order) {
      setCheckoutError(result.error || 'অর্ডার সম্পন্ন করা যায়নি।');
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

  const normExtUrl = (raw?: string, isTg?: boolean) => {
    const u = String(raw || '').trim();
    if (!u || u === '#') return '';
    if (isTg && u.startsWith('@')) return `https://t.me/${u.slice(1)}`;
    if (!/^https?:\/\//i.test(u) && !u.startsWith('/')) return `https://${u}`;
    return u;
  };

  const brandName = siteSettings?.siteName || 'Crazy_Top_Up (24)';
  const brandLogo = siteSettings?.logoUrl
    ? siteSettings.logoUrl.startsWith('/') || /^https?:\/\//i.test(siteSettings.logoUrl)
      ? siteSettings.logoUrl
      : `/${siteSettings.logoUrl}`
    : STORE_ASSET_IMAGES.mainLogo;
  const tgChannelHref =
    normExtUrl(siteSettings?.telegramChannel || supportConfig.telegram, true) ||
    'https://t.me/crazy_top_up_24';
  const tgGroupHref = normExtUrl(siteSettings?.telegramGroup, true) || tgChannelHref;
  const ytChannelHref = normExtUrl(siteSettings?.youtubeChannel, false);
  const waClean = (supportConfig.whatsapp || '8801700000024').replace(/[^0-9]/g, '');

  const buildOrderWaHref = (ord: OrderRecord) => {
    const txt = encodeURIComponent(
      `হ্যালো ${brandName} সাপোর্ট,\nআমার অর্ডার আইডি: ${ord.id} (${ord.status || 'Pending'})\nগেম: ${ord.gameName} (${ord.packageLabel})\nUID: ${ord.playerUid}\nটাকা: ৳${ord.finalPrice} (${ord.paymentMethod}${ord.trxId ? `, TrxID: ${ord.trxId}` : ''})`
    );
    return `https://wa.me/${waClean}?text=${txt}`;
  };

  const primaryFfCards = useMemo(() => {
    const configuredCards = siteSettings?.productCards || [];
    return PRIMARY_FF_CARD_IDS.map((id) => {
      const game = gamesList.find((g) => g.id === id);
      const custom = configuredCards.find((c) => c.id === id);
      const fallbackTitle =
        id === 'ff-likes'
          ? 'FF Likes'
          : id === 'uid-topup'
          ? 'UID Topup (BD)'
          : id === 'weekly-monthly'
          ? 'Weekly/Monthly'
          : id === 'weekly-lite'
          ? 'Weekly Lite'
          : id === 'level-up-pass'
          ? 'Level Up Pass'
          : 'Indonesia Server';
      return {
        id,
        title: custom?.title || game?.name || fallbackTitle,
        imageUrl: resolveCardImageUrl(id, custom?.imageUrl),
        active: game?.active !== false,
      };
    });
  }, [gamesList, siteSettings?.productCards]);

  const guildCard = useMemo(() => {
    const configured = siteSettings?.productCards?.find((c) => c.id === 'guild-glory-bot');
    const game = gamesList.find((g) => g.id === 'guild-glory-bot');
    return {
      id: 'guild-glory-bot',
      title: configured?.title || game?.name || 'Guild Glory Bot',
      imageUrl: resolveCardImageUrl('guild-glory-bot', configured?.imageUrl),
      active: game?.active !== false,
    };
  }, [gamesList, siteSettings?.productCards]);

  const uidCheckerCardImg = useMemo(() => {
    const configured = siteSettings?.productCards?.find((c) => c.id === 'uid-checker');
    return resolveCardImageUrl('uid-checker', configured?.imageUrl);
  }, [siteSettings?.productCards]);

  const secondaryGames = useMemo(
    () => gamesList.filter((g) => SECONDARY_GAME_IDS.includes(g.id)),
    [gamesList]
  );

  const paymentOptions = useMemo(() => {
    const list = [
      { id: 'Wallet Pay', label: 'Wallet Pay', sub: `Balance ৳${walletBalanceBdt}` },
      { id: 'Instant Pay', label: 'Instant Pay', sub: 'Nagad · Rocket · Upay' },
    ];
    if (uddoktapayEnabled) {
      list.push({ id: 'UddoktaPay', label: 'UddoktaPay', sub: '⚡ 1-Sec Auto Verify' });
    }
    list.push(
      { id: 'bKash', label: 'bKash', sub: 'Send Money · TrxID' },
      { id: 'Nagad', label: 'Nagad', sub: 'Send Money · TrxID' },
      { id: 'Rocket', label: 'Rocket', sub: 'DBBL · TrxID' }
    );
    return list;
  }, [uddoktapayEnabled, walletBalanceBdt]);

  const activeCategoryImg = useMemo(() => {
    const configured = siteSettings?.productCards?.find((c) => c.id === selectedGame.id);
    return resolveCardImageUrl(selectedGame.id, configured?.imageUrl);
  }, [selectedGame.id, siteSettings?.productCards]);

  const flashRemaining =
    flashSaleLive && flashSale?.endsAt ? formatOfferExpiry(flashSale.endsAt, nowTick) : '';

  const openAddMoney = (initialAmt: number | null = null) => {
    soundEngine.playClick();
    if (!currentUser) {
      onOpenSignIn();
      return;
    }
    setWalletInitialStep(1);
    setWalletInitialAmountBdt(initialAmt);
    setPendingWalletCheckout(null);
    setIsWalletModalOpen(true);
  };

  return (
    <div
      id="top"
      className="min-h-screen bg-[#f5f8ff] text-[#0f172a] flex flex-col relative overflow-x-clip"
    >
      <OfflineIndicator />

      {/* Subtle ambient background gradients matching FFX */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          backgroundImage:
            'radial-gradient(600px 400px at 90% -5%, rgba(37, 99, 235, 0.12), transparent 70%), radial-gradient(500px 500px at -10% 45%, rgba(96, 165, 250, 0.13), transparent 70%)',
        }}
      />

      {/* STICKY LIGHT TOP HEADER */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#e1e8f5]">
        <div className="max-w-[1000px] mx-auto px-3 sm:px-4 h-[68px] flex items-center justify-between gap-2">
          {/* Left: Brand Logo + Name */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 shrink-0 cursor-pointer"
            >
              <img
                src={brandLogo}
                alt={brandName}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = STORE_ASSET_IMAGES.mainLogo;
                }}
                className="h-10 w-10 rounded-xl object-cover border border-[#e1e8f5] shadow-xs"
              />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setIsBrandShowcaseOpen(true);
              }}
              className="text-left min-w-0 cursor-pointer group"
            >
              <div className="font-extrabold text-[15px] sm:text-[17px] tracking-tight text-[#0f172a] group-hover:text-blue-600 transition-colors truncate">
                {brandName}
              </div>
              <div className="text-[10.5px] font-semibold text-blue-600 hidden sm:block">
                2 Sec Instant Free Fire Top-Up
              </div>
            </button>
          </div>

          {/* Center: Desktop Nav Pills */}
          <nav className="hidden md:flex items-center gap-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`px-3 py-2 rounded-full transition-colors cursor-pointer ${
                view === 'home'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => openProductPage('uid-topup')}
              className={`px-3 py-2 rounded-full transition-colors cursor-pointer ${
                view === 'product'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Top-Up
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenSpinModal('spin');
              }}
              className="px-3 py-2 rounded-full text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Disc3 className="w-3.5 h-3.5 text-amber-600" />
              <span>Spin &amp; Win</span>
              {totalSpinsAvailable > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-white text-[10px] font-black">
                  {totalSpinsAvailable}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setView('orders');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`px-3 py-2 rounded-full transition-colors cursor-pointer inline-flex items-center gap-1 ${
                view === 'orders'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>My Orders</span>
              {orders.length > 0 && (
                <span className="px-1.5 rounded-full bg-blue-600 text-white text-[10px]">
                  {orders.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setView('codes');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`px-3 py-2 rounded-full transition-colors cursor-pointer inline-flex items-center gap-1 ${
                view === 'codes'
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>My Codes</span>
              {unusedOffers.length > 0 && (
                <span className="px-1.5 rounded-full bg-emerald-600 text-white text-[10px]">
                  {unusedOffers.length}
                </span>
              )}
            </button>
          </nav>

          {/* Right Controls: Spin mobile icon, Wallet Pill, Notice Bell, Admin, Avatar/Login */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Spin Trigger visible on mobile too */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenSpinModal('spin');
              }}
              title="Spin & Win"
              className="md:hidden relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-amber-50 border border-amber-300 text-amber-600 cursor-pointer"
            >
              <Disc3 className="w-5 h-5" />
              {totalSpinsAvailable > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-white">
                  {totalSpinsAvailable}
                </span>
              )}
            </button>

            {/* Wallet Pill matching FFX */}
            <button
              type="button"
              onClick={() => openAddMoney(null)}
              style={ctaGradientStyle}
              className="inline-flex items-center gap-1.5 h-[40px] px-3.5 rounded-full text-white font-bold text-sm shadow-[0_8px_18px_-6px_rgba(37,99,235,0.6)] hover:brightness-105 active:scale-95 transition-all cursor-pointer"
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span className="font-mono-num">{walletBalanceBdt}৳</span>
            </button>

            {/* Notice Bell */}
            {siteSettings?.popupText && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setWelcomePopupOpen(true);
                }}
                aria-label="Store Notice"
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#eff6ff] border border-[#dbeafe] text-blue-600 hover:bg-blue-100 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
              </button>
            )}

            {/* Admin Portal */}
            <a
              href="/admin.html"
              title="Admin Panel"
              aria-label="Admin Panel"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-600 transition-colors"
            >
              <Shield className="w-4 h-4" />
            </a>

            {/* User Avatar or Sign In */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                if (currentUser) {
                  setIsAccountModalOpen(true);
                } else {
                  onOpenSignIn();
                }
              }}
              aria-label={currentUser ? 'My Account' : 'Sign In'}
              style={ctaGradientStyle}
              className="w-[40px] h-[40px] rounded-full p-[2px] shadow-[0_6px_14px_-4px_rgba(37,99,235,0.5)] hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              <span className="w-full h-full rounded-full bg-[#eff6ff] flex items-center justify-center overflow-hidden text-blue-600">
                {currentUser?.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : currentUser ? (
                  <span className="font-extrabold text-sm text-blue-700">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <User className="w-5 h-5" />
                )}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <div className="relative z-10 flex-1 w-full max-w-[1000px] mx-auto px-4">
        {/* Announcement Strip */}
        {announcement?.active && announcement.text && (
          <div className="mt-3 rounded-2xl bg-white border border-[#dbeafe] px-3.5 py-2 flex items-center gap-2.5 shadow-xs">
            <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-extrabold uppercase tracking-wide shrink-0">
              {announcement.tagLabel || 'NOTICE'}
            </span>
            <p className="text-xs font-semibold text-slate-700 truncate flex-1">
              {announcement.text}
            </p>
            {flashSaleLive && flashSale && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-extrabold shrink-0">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                +{flashSale.extraPercent}% OFF ({flashRemaining})
              </span>
            )}
          </div>
        )}

        {/* UddoktaPay Return Notification Banner */}
        {uddoktaReturnResult && (
          <div
            className={`mt-3 rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${
              uddoktaReturnResult.status === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : uddoktaReturnResult.status === 'pending'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <div className="text-xs font-bold">
              {uddoktaReturnResult.status === 'success'
                ? uddoktaReturnResult.kind === 'wallet'
                  ? `✅ ওয়ালেটে ৳${uddoktaReturnResult.deposit?.amountBdt || 0} যোগ হয়েছে!`
                  : `✅ অর্ডার সম্পন্ন! (${uddoktaReturnResult.order?.packageLabel || ''})`
                : uddoktaReturnResult.status === 'pending'
                ? '⏳ পেমেন্ট যাচাই চলছে — অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন।'
                : '❌ পেমেন্ট বাতিল বা ব্যর্থ হয়েছে।'}
            </div>
            {onDismissUddoktaReturn && (
              <button
                type="button"
                onClick={onDismissUddoktaReturn}
                className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {/* Restocked Watchlist Alert */}
        {restockedWatchPkgs.length > 0 && (
          <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <BellRing className="w-4 h-4 text-emerald-600 animate-bounce shrink-0" />
              <span>
                Back in Stock: {restockedWatchPkgs.map((p) => p.amountLabel).join(', ')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const first = restockedWatchPkgs[0];
                  openProductPage(first.gameId);
                  setSelectedPkgId(first.id);
                }}
                className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
              >
                Order Now
              </button>
              <button
                type="button"
                onClick={() =>
                  setDismissedRestockIds((prev) => [
                    ...prev,
                    ...restockedWatchPkgs.map((p) => p.id),
                  ])
                }
                className="p-1 text-emerald-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ============================================================
            VIEW 1: HOME STOREFRONT (Restored FFX Layout + Spin Inside)
           ============================================================ */}
        {view === 'home' && (
          <main className="pb-10">
            {/* 1. HERO BANNER SLIDER */}
            <section
              className="mt-4 relative rounded-[24px] overflow-hidden border-[1.5px] border-[#1e293b] shadow-[0_4px_0_#1e293b,0_16px_36px_-12px_rgba(17,24,39,0.28)] bg-[#050d24] select-none"
              aria-label="Promotional Hero Banners"
            >
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${heroImgSlideIdx * 100}%)` }}
              >
                {visibleHeroBanners.map((slide, idx) => (
                  <div
                    key={slide.id || idx}
                    className="w-full shrink-0 aspect-[2/1] sm:aspect-[2.1/1] relative cursor-pointer"
                    onClick={() => {
                      const lk = String(slide.linkUrl || '').trim();
                      if (lk === '#weekly-monthly') {
                        openProductPage('weekly-monthly');
                      } else if (lk === '#spin') {
                        onOpenSpinModal('spin');
                      } else if (lk.startsWith('http')) {
                        window.open(lk, '_blank', 'noopener,noreferrer');
                      } else {
                        openProductPage('uid-topup');
                      }
                    }}
                  >
                    <img
                      src={slide.imageUrl}
                      alt={slide.alt || `Banner ${idx + 1}`}
                      className="w-full h-full object-cover block"
                      draggable={false}
                    />
                  </div>
                ))}
              </div>

              {visibleHeroBanners.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous banner"
                    onClick={(e) => {
                      e.stopPropagation();
                      setHeroImgSlideIdx(
                        (prev) =>
                          (prev - 1 + visibleHeroBanners.length) % visibleHeroBanners.length
                      );
                    }}
                    className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white items-center justify-center backdrop-blur-xs cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next banner"
                    onClick={(e) => {
                      e.stopPropagation();
                      setHeroImgSlideIdx((prev) => (prev + 1) % visibleHeroBanners.length);
                    }}
                    className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/70 text-white items-center justify-center backdrop-blur-xs cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <div className="absolute left-0 right-0 bottom-3 flex justify-center gap-1.5 z-10">
                    {visibleHeroBanners.map((s, i) => (
                      <button
                        key={s.id || i}
                        type="button"
                        aria-label={`Slide ${i + 1}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setHeroImgSlideIdx(i);
                        }}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          heroImgSlideIdx === i
                            ? 'w-8 bg-white shadow-[0_2px_8px_rgba(37,99,235,0.85)]'
                            : 'w-4 bg-white/45 hover:bg-white/75'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </section>

            {/* 2. QUICK LINKS STRIP (Single crisp 3-col row matching FFX) */}
            <div className="grid grid-cols-3 gap-2 sm:gap-2.5 mt-3.5">
              <a
                href={tgChannelHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-2xl bg-white border border-[#e1e8f5] shadow-[0_2px_8px_rgba(20,40,90,0.05)] hover:border-blue-300 hover:shadow-md transition-all min-w-0"
              >
                <span
                  style={ctaGradientStyle}
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full text-white flex items-center justify-center shrink-0"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </span>
                <span className="text-[11.5px] sm:text-[12.5px] font-bold text-[#0f172a] truncate">
                  Telegram
                </span>
              </a>

              <a
                href={tgGroupHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-2xl bg-white border border-[#e1e8f5] shadow-[0_2px_8px_rgba(20,40,90,0.05)] hover:border-blue-300 hover:shadow-md transition-all min-w-0"
              >
                <span
                  style={ctaGradientStyle}
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full text-white flex items-center justify-center shrink-0"
                >
                  <Users className="w-3.5 h-3.5" />
                </span>
                <span className="text-[11.5px] sm:text-[12.5px] font-bold text-[#0f172a] truncate">
                  Join Group
                </span>
              </a>

              {ytChannelHref ? (
                <a
                  href={ytChannelHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-2xl bg-white border border-[#e1e8f5] shadow-[0_2px_8px_rgba(20,40,90,0.05)] hover:border-red-300 hover:shadow-md transition-all min-w-0"
                >
                  <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-red-600 text-white flex items-center justify-center shrink-0">
                    <Youtube className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[11.5px] sm:text-[12.5px] font-bold text-[#0f172a] truncate">
                    YouTube
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenSpinModal('spin');
                  }}
                  className="flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 px-2 sm:px-3 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-[0_4px_12px_-4px_rgba(245,158,11,0.55)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer min-w-0"
                >
                  <Disc3 className="w-4 h-4 shrink-0" />
                  <span className="text-[11.5px] sm:text-[12.5px] font-extrabold truncate">
                    Spin {totalSpinsAvailable > 0 ? `(${totalSpinsAvailable})` : '& Win'}
                  </span>
                </button>
              )}
            </div>

            {/* 3. FREE FIRE TOPUP — 6-CARD COMIC GRID (Exact FFX Design) */}
            <div className="flex items-center gap-3 mt-7 mb-4">
              <span
                style={{
                  background: `linear-gradient(#93c5fd, ${primaryColor})`,
                }}
                className="w-[5px] h-7 rounded-full shrink-0"
              />
              <h2 className="text-[20px] sm:text-[22px] font-black tracking-tight text-[#0f172a]">
                <span
                  style={{
                    background: `linear-gradient(90deg, ${accentColor}, ${primaryColor})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  FREE FIRE TOPUP
                </span>
              </h2>
              <div className="flex-1 h-px bg-gradient-to-r from-[#e1e8f5] to-transparent" />
            </div>

            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {primaryFfCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => openProductPage(card.id)}
                  className="group relative text-left rounded-[20px] overflow-hidden bg-white border-[1.8px] border-[#111827] shadow-[0_5px_0_#111827,0_10px_20px_-3px_rgba(17,24,39,0.22)] hover:-translate-y-1 hover:shadow-[0_8px_0_#111827,0_18px_28px_-4px_rgba(17,24,39,0.3)] active:translate-y-[3px] active:shadow-[0_2px_0_#111827] transition-all cursor-pointer flex flex-col"
                >
                  <div className="aspect-square w-full bg-[#e8f0fe] overflow-hidden relative">
                    <img
                      src={card.imageUrl}
                      alt={card.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    {card.active === false && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-red-600 text-white text-[9px] font-black uppercase">
                        Paused
                      </span>
                    )}
                  </div>
                  <div className="min-h-[46px] px-1.5 py-2 flex items-center justify-center gap-1 text-center">
                    <span className="text-[11px] sm:text-[11.5px] font-extrabold text-[#111827] uppercase tracking-tight leading-tight">
                      {card.title}
                    </span>
                    <VerifiedBadgeSvg className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>

            {/* 4A. UID CHECKER SECTION (Exact FFX Heading) */}
            <div className="flex items-center gap-3 mt-8 mb-4">
              <span
                style={{
                  background: `linear-gradient(#93c5fd, ${primaryColor})`,
                }}
                className="w-[5px] h-7 rounded-full shrink-0"
              />
              <h2 className="text-[20px] sm:text-[22px] font-black tracking-tight text-[#0f172a]">
                <span
                  style={{
                    background: `linear-gradient(90deg, ${accentColor}, ${primaryColor})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  UID CHECKER
                </span>
              </h2>
              <div className="flex-1 h-px bg-gradient-to-r from-[#e1e8f5] to-transparent" />
            </div>

            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {/* UID Checker Card */}
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setView('uid-checker');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group relative text-left rounded-[20px] overflow-hidden bg-white border-[1.8px] border-[#111827] shadow-[0_5px_0_#111827,0_10px_20px_-3px_rgba(17,24,39,0.22)] hover:-translate-y-1 hover:shadow-[0_8px_0_#111827] active:translate-y-[3px] transition-all cursor-pointer flex flex-col"
              >
                <div className="aspect-square w-full bg-[#e8f0fe] overflow-hidden relative">
                  <img
                    src={uidCheckerCardImg}
                    alt="UID Checker"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase">
                    Free
                  </span>
                </div>
                <div className="min-h-[46px] px-1.5 py-2 flex items-center justify-center gap-1 text-center">
                  <span className="text-[11px] sm:text-[11.5px] font-extrabold text-[#111827] uppercase tracking-tight leading-tight">
                    UID Checker
                  </span>
                  <VerifiedBadgeSvg className="w-3.5 h-3.5" />
                </div>
              </button>
            </div>

            {/* 4B. SPECIAL PRODUCT & OTHER GAMES */}
            <div className="flex items-center gap-3 mt-8 mb-4">
              <span
                style={{
                  background: `linear-gradient(#c4b5fd, #7c3aed)`,
                }}
                className="w-[5px] h-7 rounded-full shrink-0"
              />
              <h2 className="text-[19px] sm:text-[21px] font-black tracking-tight text-[#0f172a]">
                <span className="bg-gradient-to-r from-violet-600 to-blue-600 bg-clip-text text-transparent">
                  SPECIAL PRODUCT &amp; MORE GAMES
                </span>
              </h2>
              <div className="flex-1 h-px bg-gradient-to-r from-[#e1e8f5] to-transparent" />
            </div>

            <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
              {/* Guild Glory Bot Card */}
              <button
                type="button"
                onClick={() => openProductPage('guild-glory-bot')}
                className="group relative text-left rounded-[20px] overflow-hidden bg-white border-[1.8px] border-[#111827] shadow-[0_5px_0_#111827,0_10px_20px_-3px_rgba(17,24,39,0.22)] hover:-translate-y-1 hover:shadow-[0_8px_0_#111827] active:translate-y-[3px] transition-all cursor-pointer flex flex-col"
              >
                <div className="aspect-square w-full bg-violet-50 overflow-hidden relative">
                  <img
                    src={guildCard.imageUrl}
                    alt={guildCard.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-violet-600 text-white text-[9px] font-black uppercase">
                    Special
                  </span>
                </div>
                <div className="min-h-[46px] px-1.5 py-2 flex items-center justify-center gap-1 text-center">
                  <span className="text-[11px] sm:text-[11.5px] font-extrabold text-[#111827] uppercase tracking-tight leading-tight">
                    {guildCard.title}
                  </span>
                  <VerifiedBadgeSvg className="w-3.5 h-3.5" />
                </div>
              </button>

              {/* Secondary Games (8 Ball Pool, PUBG, MLBB) */}
              {secondaryGames.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => openProductPage(g.id)}
                  className="group relative text-left rounded-[20px] overflow-hidden bg-white border-[1.8px] border-[#111827] shadow-[0_5px_0_#111827,0_10px_20px_-3px_rgba(17,24,39,0.22)] hover:-translate-y-1 hover:shadow-[0_8px_0_#111827] active:translate-y-[3px] transition-all cursor-pointer flex flex-col"
                >
                  <div className="aspect-square w-full bg-slate-900 overflow-hidden relative">
                    <img
                      src={resolveCardImageUrl(g.id)}
                      alt={g.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>
                  <div className="min-h-[46px] px-1.5 py-2 flex items-center justify-center gap-1 text-center">
                    <span className="text-[11px] sm:text-[11.5px] font-extrabold text-[#111827] uppercase tracking-tight leading-tight">
                      {g.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* 5. INTEGRATED SPIN & WIN REWARDS CLUB (Inside the Top-Up Storefront!) */}
            <section className="mt-8 rounded-[24px] overflow-hidden bg-gradient-to-br from-[#0f172a] via-[#172554] to-[#1d4ed8] text-white border border-blue-400/30 shadow-xl p-5 sm:p-6 relative">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-extrabold text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>SPIN &amp; WIN REWARDS CLUB</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                    স্পিন করে জিতুন ৯০% পর্যন্ত ডিসকাউন্ট ও বোনাস ডায়মন্ড!
                  </h3>
                  <p className="text-xs sm:text-sm text-blue-100/85 max-w-xl">
                    প্রতিটি টপ-আপ অর্ডারে পাবেন +১ রেগুলার ও +১ গোল্ডেন স্পিন। জেতা অফার সরাসরি টপ-আপ চেকআউটে ব্যবহার করুন।
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onOpenSpinModal('spin');
                    }}
                    className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 text-sm font-black shadow-lg inline-flex items-center gap-2 cursor-pointer active:scale-95 transition-transform"
                  >
                    <Disc3 className="w-4 h-4" />
                    <span>
                      Spin Now {totalSpinsAvailable > 0 ? `(${totalSpinsAvailable})` : ''}
                    </span>
                  </button>
                </div>
              </div>

              {/* Compact Spin Feature Pills & Status Bar */}
              <div className="mt-4 pt-4 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenSpinModal('spin');
                  }}
                  className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 p-3 text-left transition-colors cursor-pointer"
                >
                  <div className="text-[11px] text-blue-200 font-semibold">Available Spins</div>
                  <div className="text-base font-black text-amber-300 font-mono-num">
                    {totalSpinsAvailable} Spins
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenSpinModal('boxes');
                  }}
                  className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 p-3 text-left transition-colors cursor-pointer"
                >
                  <div className="text-[11px] text-blue-200 font-semibold">Mystery Boxes</div>
                  <div className="text-base font-black text-white flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-emerald-300" />
                    <span>Open Vault</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenSpinModal('scratch');
                  }}
                  className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 p-3 text-left transition-colors cursor-pointer"
                >
                  <div className="text-[11px] text-blue-200 font-semibold">Scratch Cards</div>
                  <div className="text-base font-black text-white flex items-center gap-1.5">
                    <Ticket className="w-4 h-4 text-sky-300" />
                    <span>Scratch &amp; Win</span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    if (onOpenVipModal) {
                      onOpenVipModal();
                    } else {
                      onOpenSpinModal('spin');
                    }
                  }}
                  className="rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 p-3 text-left transition-colors cursor-pointer"
                >
                  <div className="text-[11px] text-blue-200 font-semibold">
                    VIP Rank · {streak?.streakCount || 0}d Streak
                  </div>
                  <div className="text-base font-black text-amber-200">
                    {vipStatus.rank} ({vipStatus.discountPercent}% OFF)
                  </div>
                </button>
              </div>

              {/* Active Won Offer + Referral + Live Winner Ticker */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  {activeOffer ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold">
                      <Tag className="w-3.5 h-3.5" />
                      Active Offer: {activeOffer.code} ({activeOffer.title})
                    </span>
                  ) : unusedOffers.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setView('codes')}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 font-bold cursor-pointer"
                    >
                      <Tag className="w-3.5 h-3.5" />
                      You have {unusedOffers.length} unused offer(s) — Tap to view
                    </button>
                  ) : (
                    recentWinners.length > 0 && (
                      <span className="text-blue-100/80">
                        🔥 Latest Winner: <strong>{recentWinners[0].userName}</strong> won{' '}
                        <strong className="text-amber-300">{recentWinners[0].rewardTitle}</strong>
                      </span>
                    )
                  )}
                </div>

                {referral?.referralCode && (
                  <button
                    type="button"
                    onClick={() => {
                      const url = `${window.location.origin}/?ref=${referral.referralCode}`;
                      navigator.clipboard?.writeText(url);
                      setCopiedRef(true);
                      window.setTimeout(() => setCopiedRef(false), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{copiedRef ? 'Copied Invite Link!' : `Invite Code: ${referral.referralCode}`}</span>
                  </button>
                )}
              </div>
            </section>

            {/* 6. TOP 100 SPEND LEADERBOARD */}
            <SpendLeaderboard
              leaderboard={leaderboard}
              currentUserName={currentUser?.name || null}
            />

            {/* 7. LIVE RECENT ORDERS + DOWNLOAD APP STRIP */}
            <RecentOrdersLiveCard
              recentOrders={recentOrders}
              supportConfig={supportConfig}
              siteSettings={siteSettings}
              onRefresh={() => onRefreshRecentOrders?.()}
            />
          </main>
        )}

        {/* ============================================================
            VIEW 2: PRODUCT CHECKOUT VIEW (FFX 3-Step Light Card Flow)
           ============================================================ */}
        {view === 'product' && (
          <main className="py-4 pb-16 space-y-4">
            {/* Top Bar: Back + Category Quick Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setView('home');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#e1e8f5] text-xs font-bold text-[#666b85] hover:text-blue-600 hover:border-blue-300 shadow-xs cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Store</span>
              </button>

              <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-1">
                {primaryFfCards.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => openProductPage(c.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                      selectedGame.id === c.id
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-[#e1e8f5] hover:border-blue-300'
                    }`}
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Hero Card (pv-hero) */}
            <section className="rounded-[24px] bg-gradient-to-br from-white to-[#e8f0ff] border border-[#e1e8f5] shadow-[0_10px_26px_-14px_rgba(37,99,235,0.45)] p-3.5 sm:p-4 flex items-center gap-4 relative overflow-hidden">
              <div className="w-[86px] h-[86px] sm:w-[96px] sm:h-[96px] rounded-[20px] border border-[#e1e8f5] bg-white p-1.5 shrink-0">
                <img
                  src={activeCategoryImg}
                  alt={selectedGame.name}
                  className="w-full h-full object-cover rounded-[14px]"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-[#0f172a] uppercase truncate">
                  {selectedGame.name}
                </h1>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e8f0ff] border border-[#c9daff] text-blue-600 text-xs font-extrabold">
                    <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span>২ সেকেন্ডে টপআপ</span>
                  </span>
                  {autoOrderBot?.enabled && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold">
                      🤖 Auto Bot Active
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Step 1: Select Recharge */}
            <section
              id="storefront-packages"
              className="rounded-[22px] bg-white border border-[#e1e8f5] shadow-[0_6px_20px_-14px_rgba(20,40,90,0.35)] overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[#e1e8f5]">
                <div className="flex items-center gap-3">
                  <span
                    style={ctaGradientStyle}
                    className="w-8 h-8 rounded-full text-white font-black text-sm flex items-center justify-center shadow-[0_6px_14px_-4px_rgba(37,99,235,0.6)]"
                  >
                    1
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0f172a]">
                    Select Recharge
                  </h2>
                </div>
                <span className="text-xs font-bold text-[#666b85]">
                  {gamePackages.length} Packages
                </span>
              </div>

              <div className="p-3.5 sm:p-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                        className={`relative rounded-[16px] border-[1.5px] transition-all flex flex-col justify-between ${
                          outOfStock
                            ? 'border-slate-200 bg-slate-50 opacity-75'
                            : isSelected
                            ? 'border-blue-600 bg-gradient-to-br from-[#eff5ff] to-white shadow-[0_0_0_3px_rgba(37,99,235,0.14)]'
                            : 'border-[#e1e8f5] bg-white hover:border-blue-300'
                        }`}
                      >
                        {isSelected && !outOfStock && (
                          <span
                            style={ctaGradientStyle}
                            className="absolute -top-2 -right-2 w-5 h-5 rounded-full text-white text-[11px] font-black flex items-center justify-center border-2 border-white shadow"
                          >
                            ✓
                          </span>
                        )}
                        {pkg.popular && !outOfStock && (
                          <span className="absolute -top-2 left-2.5 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black uppercase shadow-xs">
                            Best Value
                          </span>
                        )}
                        {isAutoBotPkg && !pkg.popular && !outOfStock && (
                          <span className="absolute -top-2 left-2.5 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black uppercase shadow-xs">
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
                          className={`w-full p-3 text-center flex flex-col items-center justify-between gap-1.5 min-h-[104px] ${
                            outOfStock ? 'cursor-not-allowed' : 'cursor-pointer'
                          }`}
                        >
                          <div className="pt-1">
                            <div className="text-[13.5px] font-extrabold text-[#0f172a] leading-snug">
                              {pkg.amountLabel}
                            </div>
                            {pkg.bonusLabel && (
                              <div className="text-[11px] font-medium text-[#666b85] mt-0.5">
                                {pkg.bonusLabel}
                              </div>
                            )}
                          </div>

                          <div className="flex items-baseline justify-center gap-1.5">
                            {hasDisc && (
                              <span className="text-[11px] line-through text-slate-400 font-semibold">
                                ৳{pkg.priceBdt}
                              </span>
                            )}
                            <span className="text-[15px] font-black text-blue-600 font-mono-num">
                              BDT {pkgPricing.final}
                            </span>
                          </div>
                        </button>

                        {outOfStock && (
                          <button
                            type="button"
                            onClick={() => onToggleWatchlist(pkg.id)}
                            className="mx-2 mb-2 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-[10px] font-bold text-slate-700 cursor-pointer"
                          >
                            {isWatched ? '🔔 Alert On' : 'Stock Out · Notify Me'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Step 2: Account Info */}
            <section className="rounded-[22px] bg-white border border-[#e1e8f5] shadow-[0_6px_20px_-14px_rgba(20,40,90,0.35)] overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[#e1e8f5]">
                <div className="flex items-center gap-3">
                  <span
                    style={ctaGradientStyle}
                    className="w-8 h-8 rounded-full text-white font-black text-sm flex items-center justify-center shadow-[0_6px_14px_-4px_rgba(37,99,235,0.6)]"
                  >
                    2
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0f172a]">
                    Account Info
                  </h2>
                </div>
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
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>{showSaveNickInput ? 'Close' : '+ Save UID'}</span>
                </button>
              </div>

              <div className="p-4 space-y-3">
                {/* Saved UIDs Chips */}
                {currentUser && gameSavedProfiles.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {gameSavedProfiles.map((prof) => {
                      const active = playerUid.trim() === prof.playerUid;
                      return (
                        <div
                          key={prof.id}
                          className={`inline-flex items-center rounded-xl border text-xs ${
                            active
                              ? 'border-blue-500 bg-blue-50 text-blue-700'
                              : 'border-[#e1e8f5] bg-slate-50 text-slate-700'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setPlayerUid(prof.playerUid);
                              setUidError('');
                            }}
                            className="px-2.5 py-1.5 flex items-center gap-1.5 cursor-pointer font-bold"
                          >
                            <span>{prof.nickname}:</span>
                            <span className="font-mono-num">{prof.playerUid}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProfile(prof.id)}
                            aria-label="Delete saved UID"
                            className="pr-2 pl-1 py-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="player-uid-input"
                    className="block text-sm font-bold text-[#0f172a] mb-2"
                  >
                    {selectedGame.uidLabel}
                  </label>
                  <input
                    id="player-uid-input"
                    type="text"
                    inputMode={FREE_FIRE_GAME_IDS.has(selectedGame.id) ? 'numeric' : 'text'}
                    value={playerUid}
                    onChange={(e) => {
                      setPlayerUid(e.target.value);
                      setUidError('');
                      setUidCheckState('idle');
                      setUidCheckMsg('');
                      setUidPlayerInfo(null);
                    }}
                    placeholder={selectedGame.uidPlaceholder}
                    className={`w-full h-[52px] px-4 rounded-[14px] border-[1.5px] bg-white text-base font-mono-num text-[#0f172a] placeholder:text-slate-400 outline-none transition-all ${
                      uidError
                        ? 'border-red-500 focus:ring-4 focus:ring-red-500/15'
                        : 'border-[#bcd0fb] focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15'
                    }`}
                  />
                </div>

                {selectedGame.id !== 'guild-glory-bot' && (
                  <button
                    type="button"
                    disabled={uidCheckState === 'checking'}
                    onClick={handleVerifyProductUid}
                    style={ctaGradientStyle}
                    className="w-full h-[48px] rounded-[14px] text-white text-sm font-bold shadow-[0_10px_22px_-10px_rgba(37,99,235,0.85)] hover:brightness-105 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65"
                  >
                    {uidCheckState === 'checking' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>আইডি চেক করা হচ্ছে...</span>
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        <span>আপনার গেম আইডির নাম চেক করুন</span>
                      </>
                    )}
                  </button>
                )}

                {uidCheckState === 'ok' && uidCheckMsg && (
                  <div className="rounded-xl border border-[#abefc6] bg-[#ecfdf3] text-[#067647] px-3.5 py-2.5 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <div>
                      <div>{uidCheckMsg}</div>
                      {uidPlayerInfo && (uidPlayerInfo.level || uidPlayerInfo.region) && (
                        <div className="text-[11px] font-semibold opacity-85 mt-0.5">
                          {uidPlayerInfo.level ? `Lv.${uidPlayerInfo.level}` : ''}
                          {uidPlayerInfo.level && uidPlayerInfo.region ? ' · ' : ''}
                          {uidPlayerInfo.region ? `Region: ${uidPlayerInfo.region}` : ''}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {showSaveNickInput && (
                  <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 p-2.5">
                    <input
                      type="text"
                      value={profileNick}
                      onChange={(e) => setProfileNick(e.target.value)}
                      placeholder="Nickname (e.g. Main ID)"
                      className="flex-1 rounded-lg bg-white border border-blue-200 px-3 py-2 text-xs text-slate-900 outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingProfile}
                      onClick={handleSaveUidProfile}
                      className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      {savingProfile ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <label className="inline-flex items-center gap-2 text-[#666b85] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoSaveOnOrder}
                      onChange={(e) => setAutoSaveOnOrder(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>অর্ডার করলে এই UID অটো সেভ রাখুন</span>
                  </label>
                </div>

                {profileMsg && (
                  <p
                    className={`text-xs font-bold ${
                      profileMsg.startsWith('✅') ? 'text-emerald-600' : 'text-red-600'
                    }`}
                  >
                    {profileMsg}
                  </p>
                )}
                {uidError && (
                  <p className="rounded-xl border border-[#fecdca] bg-[#fef3f2] text-[#b42318] px-3.5 py-2.5 text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{uidError}</span>
                  </p>
                )}
              </div>
            </section>

            {/* Step 3: Payment & Checkout */}
            <form
              onSubmit={handleCheckout}
              className="rounded-[22px] bg-white border border-[#e1e8f5] shadow-[0_6px_20px_-14px_rgba(20,40,90,0.35)] overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-[#e1e8f5]">
                <div className="flex items-center gap-3">
                  <span
                    style={ctaGradientStyle}
                    className="w-8 h-8 rounded-full text-white font-black text-sm flex items-center justify-center shadow-[0_6px_14px_-4px_rgba(37,99,235,0.6)]"
                  >
                    3
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-[#0f172a]">
                    Select one option
                  </h2>
                </div>
                {isCelebratingDiscount && (
                  <span className="text-xs font-extrabold text-emerald-600">
                    🎉 Offer Applied!
                  </span>
                )}
              </div>

              <div className="p-4 space-y-4">
                {/* Payment Method Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {paymentOptions.map((pm) => {
                    const active = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setPaymentMethod(pm.id);
                          setCheckoutError('');
                        }}
                        className={`relative rounded-[16px] border-[1.5px] p-3 text-left transition-all cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-gradient-to-br from-[#eff5ff] to-white shadow-[0_0_0_3px_rgba(37,99,235,0.14)]'
                            : 'border-[#e1e8f5] bg-white hover:border-blue-300'
                        }`}
                      >
                        {active && (
                          <span
                            style={ctaGradientStyle}
                            className="absolute -top-2 -right-2 w-5 h-5 rounded-full text-white text-[11px] font-black flex items-center justify-center border-2 border-white"
                          >
                            ✓
                          </span>
                        )}
                        <div className="text-sm font-extrabold text-[#0f172a]">{pm.label}</div>
                        <div className="text-[11px] font-semibold text-[#666b85] mt-0.5">
                          {pm.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Manual Send Money Fields when bKash/Nagad/Rocket chosen */}
                {['bKash', 'Nagad', 'Rocket'].includes(paymentMethod) && (
                  <div className="rounded-2xl border border-blue-200 bg-[#f8fbff] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div>
                        <div className="text-[11px] font-bold text-[#666b85]">
                          {paymentMethod} Send Money Number:
                        </div>
                        <div className="text-base font-black text-blue-700 font-mono-num">
                          {activePayNumber}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(activePayNumber);
                          setCopiedPayNum(true);
                          window.setTimeout(() => setCopiedPayNum(false), 1800);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedPayNum ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedPayNum ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-[#0f172a] mb-1">
                          Sender Number
                        </label>
                        <input
                          type="text"
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          placeholder="017XXXXXXXX"
                          className="w-full h-10 px-3 rounded-xl border border-[#bcd0fb] bg-white text-sm font-mono-num text-[#0f172a] outline-none focus:border-blue-600"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#0f172a] mb-1">
                          Transaction ID (TrxID)
                        </label>
                        <input
                          type="text"
                          value={trxId}
                          onChange={(e) => setTrxId(e.target.value)}
                          placeholder="e.g. BL93K281X"
                          className="w-full h-10 px-3 rounded-xl border border-[#bcd0fb] bg-white text-sm font-mono-num uppercase text-[#0f172a] outline-none focus:border-blue-600"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-[#e1e8f5] text-xs font-bold text-[#0f172a] cursor-pointer hover:border-blue-300">
                        <Camera className="w-4 h-4 text-blue-600" />
                        <span>
                          {uploadingProof
                            ? 'Uploading...'
                            : orderScreenshotUrl
                            ? 'Screenshot Attached ✓'
                            : 'Payment Screenshot (Optional)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleScreenshotUpload}
                        />
                      </label>
                      {orderScreenshotUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewProofUrl(orderScreenshotUrl)}
                          className="text-xs font-bold text-blue-600 underline cursor-pointer"
                        >
                          Preview Screenshot
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Spin & Win Offer + Promo Code Box */}
                <div className="rounded-2xl border border-[#e1e8f5] bg-[#f8faff] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-extrabold text-[#0f172a] flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-blue-600" />
                      <span>Spin Offer &amp; Promo Code</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenSpinModal('spin')}
                      className="text-[11px] font-extrabold text-amber-700 hover:underline cursor-pointer"
                    >
                      🎡 Spin for more discounts →
                    </button>
                  </div>

                  {unusedOffers.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {unusedOffers.map((off) => {
                        const isChosen = activeOffer?.id === off.id;
                        return (
                          <button
                            key={off.id}
                            type="button"
                            onClick={() =>
                              onSelectActiveOffer(isChosen ? null : off.id)
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${
                              isChosen
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-emerald-700 border-emerald-200 hover:border-emerald-400'
                            }`}
                          >
                            {isChosen ? '✓ ' : ''}
                            {off.code} · {off.title}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      id="checkout-promo-input"
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (e.g. CRAZY10)"
                      className="flex-1 h-10 px-3 rounded-xl border border-[#bcd0fb] bg-white text-xs font-bold uppercase text-[#0f172a] outline-none focus:border-blue-600"
                    />
                    <button
                      type="button"
                      disabled={promoChecking}
                      onClick={handleApplyPromoCode}
                      className="px-4 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      {promoChecking ? '...' : 'Apply'}
                    </button>
                  </div>

                  {promoMsg && <p className="text-[11px] font-bold text-blue-700">{promoMsg}</p>}
                  {!selectedPricing.eligible && selectedPricing.reason && (
                    <p className="text-[11px] font-bold text-amber-700">
                      ⚠️ {selectedPricing.reason}
                    </p>
                  )}
                  {appliedPromo && !selectedPricing.promoEligible && selectedPricing.promoError && (
                    <p className="text-[11px] font-bold text-amber-700">
                      ⚠️ {selectedPricing.promoError}
                    </p>
                  )}
                </div>

                {/* Hint & Price Summary */}
                <div className="rounded-2xl border border-[#e1e8f5] bg-slate-50/80 p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center gap-2 text-[#0f172a] font-bold">
                    <Info className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>
                      প্রোডাক্ট কিনতে আপনার প্রয়োজন{' '}
                      <b className="text-blue-600 font-mono-num text-sm">
                        ৳{selectedPricing.final}
                      </b>{' '}
                      টাকা।
                    </span>
                  </div>

                  {selectedPricing.discount > 0 && (
                    <div className="pt-1 border-t border-slate-200 flex items-center justify-between text-emerald-700 font-bold">
                      <span>Total Discount Saved</span>
                      <span className="font-mono-num">-৳{selectedPricing.discount}</span>
                    </div>
                  )}
                  {selectedPricing.estCashback > 0 && (
                    <div className="flex items-center justify-between text-blue-700 font-bold">
                      <span>Wallet Cashback</span>
                      <span className="font-mono-num">+৳{selectedPricing.estCashback}</span>
                    </div>
                  )}
                </div>

                {!currentUser && (
                  <p className="flex items-center gap-2 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                    <LogIn className="w-4 h-4 shrink-0" />
                    <span>অর্ডার করতে অনুগ্রহ করে আগে Login করুন।</span>
                  </p>
                )}

                {checkoutError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-700">
                    {checkoutError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingOrder || Boolean(checkoutTransition) || selectedGame.active === false}
                  style={ctaGradientStyle}
                  className="w-full h-[52px] rounded-[14px] text-white text-sm sm:text-base font-extrabold shadow-[0_10px_22px_-10px_rgba(37,99,235,0.85)] hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                >
                  {submittingOrder || checkoutTransition ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Wallet className="w-4 h-4" />
                  )}
                  <span>
                    {submittingOrder
                      ? 'অর্ডার প্রসেস হচ্ছে...'
                      : currentUser
                      ? `Order Now · ৳${selectedPricing.final}`
                      : 'Login to Purchase'}
                  </span>
                </button>

                <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#666b85]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>প্রতিটি অর্ডারে পাবেন +১ স্পিন ও +১ গোল্ডেন স্পিন বোনাস</span>
                </div>
              </div>
            </form>

            {/* Latest Order Confirmation Card */}
            {lastOrder && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-emerald-800">
                    <Receipt className="w-4 h-4" />
                    <span className="font-mono-num">Order Submitted · {lastOrder.id}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${getStatusBadgeClass(
                      lastOrder.status
                    )}`}
                  >
                    {lastOrder.status || 'Pending'}
                  </span>
                </div>
                <p className="text-xs text-emerald-900">
                  <strong>{lastOrder.packageLabel}</strong> (UID:{' '}
                  <strong className="font-mono-num">{lastOrder.playerUid}</strong>) · ৳
                  {lastOrder.finalPrice} ({lastOrder.paymentMethod})
                </p>
                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => setSummaryModalOrder(lastOrder)}
                    className="font-extrabold text-blue-700 hover:underline cursor-pointer"
                  >
                    View Receipt →
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('orders')}
                    className="font-extrabold text-emerald-700 hover:underline cursor-pointer"
                  >
                    All My Orders →
                  </button>
                </div>
              </div>
            )}

            {/* Rules & Conditions */}
            <section className="rounded-[22px] bg-white border border-[#e1e8f5] overflow-hidden">
              <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-[#e1e8f5] bg-[#f8fbff]">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <h2 className="text-base font-extrabold text-[#0f172a]">
                  Rules &amp; Conditions
                </h2>
              </div>
              <div className="p-4 text-xs sm:text-[13px] leading-relaxed text-[#475569] space-y-2.5">
                {selectedGame.id === 'guild-glory-bot' ? (
                  <>
                    <p className="font-bold text-[#0f172a]">
                      অবশ্যই আপনার গিল্ডের Approval Method হতে হবে নিম্নরূপ :
                    </p>
                    <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 font-mono-num text-xs font-bold text-violet-900 space-y-0.5">
                      <div>Auto Approval : OFF</div>
                      <div>Lv.: Default</div>
                      <div>BR-RANKED: Default</div>
                      <div>CS-RANKED: Default</div>
                      <div>Guild Invitation List: No Join Request</div>
                    </div>
                    <p>
                      যদি আপনার গিল্ডে ইতিমধ্যেই কিছু সংখ্যক প্লেয়ার জয়েন রিকোয়েস্ট দিয়ে থাকে তাহলে সেগুলো বাতিল বা কেটে দিতে হবে অথবা একসেপ্ট করতে পারেন, কিন্তু গিল্ড এ্যাপ্লিকেশনে কোনো প্লেয়ারকে ঝুলিয়ে রাখা যাবে না!
                    </p>
                    <p>
                      আমাদের গিল্ড বট আপনার গিল্ডে জয়েন হওয়ার ৩০ মিনিটের মধ্যে কাজ শুরু করে দেবে। আমাদের গ্লোরি বট ৪ থেকে ৬ ঘণ্টার মধ্যে সব গ্লোরি দেওয়া সম্পূর্ণ করে দেবে। গ্লোরি যুক্ত হওয়ার আগে বটকে কিক দিলে কর্তৃপক্ষ দায়ী থাকবে না।
                    </p>
                  </>
                ) : (
                  <ul className="list-disc pl-5 space-y-1.5">
                    <li>
                      সঠিক প্লেয়ার আইডি দিয়ে অর্ডার করুন। ভুল আইডিতে টপআপ হয়ে গেলে কর্তৃপক্ষ দায়ী থাকবে না।
                    </li>
                    <li>অর্ডার করার আগে আইডির নাম চেক করে নিন।</li>
                    <li>টপআপ সম্পন্ন হতে সাধারণত ২ সেকেন্ড থেকে কয়েক মিনিট সময় লাগতে পারে।</li>
                    <li>একবার অর্ডার সাবমিট করার পর বাতিল বা রিফান্ড করা হয় না।</li>
                    <li>যেকোনো সমস্যায় অর্ডারের স্ক্রিনশট সহ টেলিগ্রামে যোগাযোগ করুন।</li>
                  </ul>
                )}
              </div>
            </section>
          </main>
        )}

        {/* ============================================================
            VIEW 3: UID CHECKER VIEW
           ============================================================ */}
        {view === 'uid-checker' && (
          <main className="py-4 pb-16 space-y-4">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setView('home');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white border border-[#e1e8f5] text-xs font-bold text-[#666b85] hover:text-blue-600 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <section className="rounded-[24px] bg-gradient-to-br from-white to-[#e8f0ff] border border-[#e1e8f5] p-4 flex items-center gap-4">
              <div className="w-[86px] h-[86px] rounded-[20px] border border-[#e1e8f5] bg-white p-1.5 shrink-0">
                <img
                  src={uidCheckerCardImg}
                  alt="UID Checker"
                  className="w-full h-full object-cover rounded-[14px]"
                />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-[#0f172a]">UID CHECKER</h1>
                <span className="inline-flex items-center gap-1.5 mt-1.5 px-3 py-1 rounded-full bg-[#e8f0ff] border border-[#c9daff] text-blue-600 text-xs font-extrabold">
                  <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>ফ্রি ও ইনস্ট্যান্ট চেক</span>
                </span>
              </div>
            </section>

            <form
              onSubmit={handleDedicatedUidCheck}
              className="rounded-[22px] bg-white border border-[#e1e8f5] shadow-sm overflow-hidden"
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#e1e8f5]">
                <span
                  style={ctaGradientStyle}
                  className="w-8 h-8 rounded-full text-white font-black text-sm flex items-center justify-center"
                >
                  1
                </span>
                <h2 className="text-base font-extrabold text-[#0f172a]">Account Info</h2>
              </div>
              <div className="p-4 space-y-3">
                <label htmlFor="uc-inp" className="block text-sm font-bold text-[#0f172a]">
                  প্লেয়ার আইডি বসান
                </label>
                <input
                  id="uc-inp"
                  type="text"
                  inputMode="numeric"
                  value={checkerUidInput}
                  onChange={(e) => {
                    setCheckerUidInput(e.target.value);
                    setCheckerError('');
                  }}
                  placeholder="যেমন: 2149083712"
                  className="w-full h-[52px] px-4 rounded-[14px] border-[1.5px] border-[#bcd0fb] bg-white text-base font-mono-num text-[#0f172a] outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={checkerLoading}
                  style={ctaGradientStyle}
                  className="w-full h-[50px] rounded-[14px] text-white text-sm font-bold shadow-[0_10px_22px_-10px_rgba(37,99,235,0.85)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65"
                >
                  {checkerLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>তথ্য সংগ্রহ চলছে...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>আপনার গেম আইডির ইনফো চেক করুন</span>
                    </>
                  )}
                </button>

                {checkerError && (
                  <p className="rounded-xl border border-red-200 bg-red-50 text-red-700 px-3.5 py-2.5 text-xs font-bold">
                    {checkerError}
                  </p>
                )}

                {checkerResult && (
                  <div className="mt-3 rounded-[22px] bg-gradient-to-br from-[#0a3a95] via-[#1565d8] to-[#0a2f7a] text-white p-5 shadow-xl space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-[11px] uppercase tracking-wider text-blue-200 font-bold">
                          Free Fire Player Verified
                        </div>
                        <h3 className="text-xl font-black">{checkerResult.name}</h3>
                        <div className="text-xs font-mono-num text-blue-100 mt-0.5">
                          UID: {checkerResult.uid}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPlayerUid(checkerResult.uid);
                          openProductPage('uid-topup');
                          setPlayerUid(checkerResult.uid);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shrink-0"
                      >
                        Top-Up This ID →
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-white/15 text-xs">
                      <div className="rounded-xl bg-white/10 px-3 py-2">
                        <div className="text-[10px] text-blue-200">Region</div>
                        <div className="font-extrabold">{checkerResult.region || 'BD'}</div>
                      </div>
                      {checkerResult.level && (
                        <div className="rounded-xl bg-white/10 px-3 py-2">
                          <div className="text-[10px] text-blue-200">Level</div>
                          <div className="font-extrabold font-mono-num">{checkerResult.level}</div>
                        </div>
                      )}
                      {checkerResult.likes && (
                        <div className="rounded-xl bg-white/10 px-3 py-2">
                          <div className="text-[10px] text-blue-200">Likes</div>
                          <div className="font-extrabold font-mono-num">{checkerResult.likes}</div>
                        </div>
                      )}
                      {checkerResult.guild && (
                        <div className="rounded-xl bg-white/10 px-3 py-2">
                          <div className="text-[10px] text-blue-200">Guild</div>
                          <div className="font-extrabold truncate">{checkerResult.guild}</div>
                        </div>
                      )}
                    </div>
                    {checkerResult.bio && (
                      <div className="rounded-xl bg-black/20 px-3 py-2 text-xs text-blue-100">
                        Bio: {checkerResult.bio}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </form>
          </main>
        )}

        {/* ============================================================
            VIEW 4: MY ORDERS VIEW
           ============================================================ */}
        {view === 'orders' && (
          <main className="py-4 pb-16 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setView('home')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#e1e8f5] text-xs font-bold text-[#666b85] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Home</span>
                </button>
                <h1 className="text-xl font-black text-[#0f172a]">My Orders</h1>
              </div>
              <button
                type="button"
                onClick={() => openProductPage('uid-topup')}
                style={ctaGradientStyle}
                className="px-3.5 py-2 rounded-full text-white text-xs font-extrabold cursor-pointer"
              >
                + New Top-Up
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-[24px] bg-white border border-[#e1e8f5] p-10 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <h3 className="text-base font-extrabold text-[#0f172a]">কোনো অর্ডার নেই</h3>
                <p className="text-xs text-[#666b85]">
                  আপনার করা অর্ডারগুলো এখানে লাইভ স্ট্যাটাস সহ দেখা যাবে।
                </p>
                <button
                  type="button"
                  onClick={() => openProductPage('uid-topup')}
                  style={ctaGradientStyle}
                  className="px-5 py-2.5 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                >
                  Order Diamond Now
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => {
                  const msgCount = ord.supportMessages?.length ?? 0;
                  return (
                    <div
                      key={ord.id}
                      className="rounded-2xl bg-white border border-[#e1e8f5] p-4 shadow-xs space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setSummaryModalOrder(ord)}
                          className="text-sm font-extrabold text-[#0f172a] hover:text-blue-600 text-left cursor-pointer"
                        >
                          {ord.gameName} · {ord.packageLabel}
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${getStatusBadgeClass(
                              ord.status
                            )}`}
                          >
                            {ord.status || 'Pending'}
                          </span>
                          <span className="font-mono-num font-black text-blue-600 text-sm">
                            ৳{ord.finalPrice}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#666b85]">
                        <span className="font-mono-num">
                          {ord.id} · UID: {ord.playerUid}
                          {ord.trxId ? ` · TrxID: ${ord.trxId}` : ''}
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setSupportOrderId(ord.id)}
                            className="font-bold text-blue-600 hover:underline cursor-pointer"
                          >
                            Need Help?{msgCount > 0 ? ` (${msgCount})` : ''}
                          </button>
                          <a
                            href={buildOrderWaHref(ord)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-emerald-600 hover:underline"
                          >
                            WhatsApp
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        )}

        {/* ============================================================
            VIEW 5: MY CODES & WON OFFERS VIEW
           ============================================================ */}
        {view === 'codes' && (
          <main className="py-4 pb-16 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setView('home')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#e1e8f5] text-xs font-bold text-[#666b85] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Home</span>
                </button>
                <h1 className="text-xl font-black text-[#0f172a]">My Codes &amp; Offers</h1>
              </div>
              <button
                type="button"
                onClick={() => onOpenSpinModal('spin')}
                className="px-3.5 py-2 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Disc3 className="w-3.5 h-3.5" />
                <span>Win Codes</span>
              </button>
            </div>

            {offers.length === 0 ? (
              <div className="rounded-[24px] bg-white border border-[#e1e8f5] p-10 text-center space-y-3">
                <h3 className="text-base font-extrabold text-[#0f172a]">No code data found!</h3>
                <p className="text-xs text-[#666b85]">
                  স্পিন হুইল ঘুরিয়ে অথবা অর্ডার করে এক্সক্লুসিভ ডিসকাউন্ট কোড জিতে নিন।
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenSpinModal('spin')}
                    style={ctaGradientStyle}
                    className="px-5 py-2.5 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                  >
                    OPEN SPIN WHEEL
                  </button>
                  <button
                    type="button"
                    onClick={() => openProductPage('uid-topup')}
                    className="px-5 py-2.5 rounded-xl bg-slate-100 text-[#0f172a] text-xs font-extrabold cursor-pointer"
                  >
                    ORDER NOW
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {offers.map((off) => {
                  const expired = isOfferExpired(off.expiresAt, nowTick);
                  const isActive = activeOffer?.id === off.id;
                  return (
                    <div
                      key={off.id}
                      className={`rounded-2xl bg-white border p-4 space-y-2.5 ${
                        isActive
                          ? 'border-blue-600 ring-2 ring-blue-600/15'
                          : 'border-[#e1e8f5]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-extrabold text-[#0f172a]">{off.title}</div>
                          <div className="text-xs text-[#666b85] mt-0.5">{off.description}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase shrink-0 ${
                            off.used
                              ? 'bg-slate-100 text-slate-500'
                              : expired
                              ? 'bg-red-50 text-red-600'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {off.used ? 'Used' : expired ? 'Expired' : 'Active'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-2">
                          <code className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-black font-mono-num">
                            {off.code}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(off.code);
                              setCopiedOfferCode(off.code);
                              window.setTimeout(() => setCopiedOfferCode(null), 1600);
                            }}
                            className="text-[11px] font-bold text-[#666b85] hover:text-blue-600 cursor-pointer"
                          >
                            {copiedOfferCode === off.code ? 'Copied!' : 'Copy'}
                          </button>
                        </div>

                        {!off.used && !expired && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectActiveOffer(off.id);
                              openProductPage('uid-topup');
                            }}
                            style={ctaGradientStyle}
                            className="px-3 py-1.5 rounded-xl text-white text-xs font-extrabold cursor-pointer"
                          >
                            Apply &amp; Order
                          </button>
                        )}
                      </div>
                      {!off.used && !expired && off.expiresAt && (
                        <div className="text-[11px] font-semibold text-amber-700 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Expires in {formatOfferExpiry(off.expiresAt, nowTick)}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        )}

        {/* ============================================================
            AUTHENTIC LIGHT FOOTER (FFX Style)
           ============================================================ */}
        <footer className="mt-8 pt-6 pb-28 md:pb-12 border-t border-[#e1e8f5] space-y-5">
          {/* Trust Chips */}
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#e1e8f5] text-xs font-bold text-[#0f172a]">
              <Zap className="w-3.5 h-3.5 text-blue-600" />
              <span>দ্রুত</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#e1e8f5] text-xs font-bold text-[#0f172a]">
              <Shield className="w-3.5 h-3.5 text-blue-600" />
              <span>নিরাপদ</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-[#e1e8f5] text-xs font-bold text-[#0f172a]">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
              <span>নির্ভরযোগ্য</span>
            </span>
          </div>

          {/* Notice & Warning Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex gap-3 p-3.5 rounded-[18px] bg-white border border-[#e1e8f5]">
              <span className="w-9 h-9 rounded-xl bg-[#e8f0ff] text-blue-600 flex items-center justify-center shrink-0">
                <Info className="w-4 h-4" />
              </span>
              <div className="text-xs leading-relaxed text-[#666b85]">
                <b className="text-[#0f172a] text-[13px] block mb-0.5">
                  {siteSettings?.footerNoticeTitle || 'নোটিশ:'}
                </b>
                <p>
                  {siteSettings?.footerNoticeText ||
                    'যেকোনো অর্ডার-সংক্রান্ত সমস্যার জন্য Telegram-এ অর্ডারের স্ক্রিনশট এবং পেমেন্টের ট্রানজেকশন আইডি লিখে মেসেজ দিন।'}
                </p>
              </div>
            </div>

            <div className="flex gap-3 p-3.5 rounded-[18px] bg-[#fff8eb] border border-[#fde7b8]">
              <span className="w-9 h-9 rounded-xl bg-[#fde9bd] text-[#b45309] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <div className="text-xs leading-relaxed text-[#92400e]">
                <b className="text-[13px] block mb-0.5">
                  {siteSettings?.footerAlertTitle || 'বিশেষ সতর্কতা:'}
                </b>
                <p>
                  {siteSettings?.footerAlertText ||
                    '১৮ বছরের নিচে অভিভাবকের অনুমতি ছাড়া অর্ডার করা সম্পূর্ণ নিষিদ্ধ।'}
                </p>
              </div>
            </div>
          </div>

          {/* Contact Us Cards */}
          <div className="space-y-3">
            <h2 className="text-xl font-black text-[#0f172a]">Contact Us</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                href={tgChannelHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3.5 p-4 rounded-[20px] bg-white border border-[#e1e8f5] hover:border-blue-300 transition-colors"
              >
                <span className="w-11 h-11 rounded-full bg-[#0a8fd6] text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-[#0f172a] flex items-center gap-1.5">
                    <span>{siteSettings?.helplineTitle || 'Telegram HelpLine'}</span>
                    <VerifiedBadgeSvg className="w-4 h-4" />
                  </div>
                  <div className="text-xs text-[#666b85] flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{siteSettings?.helplineHours || 'সকাল ৮টা থেকে রাত ১২টা'}</span>
                  </div>
                </div>
                <span className="w-8 h-8 rounded-full bg-[#e8f0ff] text-blue-600 flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </a>

              <a
                href={`https://wa.me/${waClean}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3.5 p-4 rounded-[20px] bg-white border border-[#e1e8f5] hover:border-emerald-300 transition-colors"
              >
                <span className="w-11 h-11 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-[#0f172a] flex items-center gap-1.5">
                    <span>WhatsApp Support</span>
                    <VerifiedBadgeSvg className="w-4 h-4" />
                  </div>
                  <div className="text-xs text-[#666b85] mt-0.5">Instant Order Help</div>
                </div>
                <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </a>
            </div>
          </div>

          {/* Mobile App Download Banner matching FFX .dl */}
          <section
            style={{
              background: `linear-gradient(135deg, ${accentColor}, ${primaryColor} 58%, #1e3a8a)`,
            }}
            className="rounded-[26px] p-6 text-center text-white shadow-[0_22px_44px_-22px_rgba(29,78,216,0.8)] relative overflow-hidden"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center mx-auto mb-3">
              <Smartphone className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black tracking-wide mb-4">
              DOWNLOAD OUR MOBILE APP
            </h3>
            <div className="flex justify-center">
              <PWAInstallButton
                appDownloadMode={siteSettings?.appDownloadMode}
                appDownloadUrl={siteSettings?.appDownloadUrl}
                logoUrl={brandLogo}
                siteName={brandName}
              />
            </div>
          </section>

          {/* Copyright */}
          <div className="text-center text-xs text-[#666b85] pt-2">
            ©{' '}
            <button
              type="button"
              onClick={() => setIsBrandShowcaseOpen(true)}
              className="font-extrabold text-blue-600 hover:underline cursor-pointer"
            >
              {brandName}
            </button>
            . All rights reserved.
          </div>
        </footer>
      </div>

      {/* FLOATING SUPPORT BUTTON (FAB) */}
      <div className="fixed right-4 bottom-[86px] md:bottom-6 z-40 flex flex-col items-end gap-2">
        {fabOpen && (
          <div className="flex flex-col items-end gap-2 animate-step-in">
            <button
              type="button"
              onClick={() => {
                setFabOpen(false);
                onOpenSpinModal('spin');
              }}
              className="flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full bg-white border border-[#e1e8f5] shadow-lg text-xs font-bold text-[#0f172a] cursor-pointer"
            >
              <span>Spin &amp; Win</span>
              <span className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center">
                <Disc3 className="w-4 h-4" />
              </span>
            </button>
            <a
              href={tgChannelHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full bg-white border border-[#e1e8f5] shadow-lg text-xs font-bold text-[#0f172a]"
            >
              <span>Telegram</span>
              <span className="w-8 h-8 rounded-full bg-[#1e88e5] text-white flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </span>
            </a>
            <a
              href={`https://wa.me/${waClean}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full bg-white border border-[#e1e8f5] shadow-lg text-xs font-bold text-[#0f172a]"
            >
              <span>WhatsApp</span>
              <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </span>
            </a>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setFabOpen((o) => !o);
          }}
          style={ctaGradientStyle}
          aria-label="Quick Support"
          className="w-13 h-13 rounded-full text-white flex items-center justify-center shadow-[0_0_0_5px_rgba(37,99,235,0.16),0_12px_24px_-8px_rgba(37,99,235,0.85)] cursor-pointer active:scale-95 transition-transform"
        >
          {fabOpen ? <X className="w-5 h-5" /> : <Headphones className="w-5 h-5" />}
        </button>
      </div>

      {/* MOBILE BOTTOM NAVIGATION DOCK (Exact FFX 5-Slot Bar) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed left-1/2 -translate-x-1/2 bottom-2 z-40 w-[min(calc(100%-20px),520px)] h-[66px] grid grid-cols-5 rounded-[24px] bg-white/95 backdrop-blur-xl border border-[#e1e8f5] shadow-[0_10px_28px_rgba(20,40,100,0.16)]"
      >
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setView('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[10.5px] font-bold cursor-pointer relative ${
            view === 'home' ? 'text-blue-600' : 'text-[#666b85]'
          }`}
        >
          {view === 'home' && (
            <span className="absolute top-1 w-4 h-[3px] rounded-full bg-blue-600" />
          )}
          <Home className="w-5 h-5" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setView('orders');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[10.5px] font-bold cursor-pointer relative ${
            view === 'orders' ? 'text-blue-600' : 'text-[#666b85]'
          }`}
        >
          {view === 'orders' && (
            <span className="absolute top-1 w-4 h-[3px] rounded-full bg-blue-600" />
          )}
          <Package className="w-5 h-5" />
          <span>My Orders</span>
        </button>

        <button
          type="button"
          onClick={() => openAddMoney(null)}
          className="flex flex-col items-center justify-end pb-2 text-[10.5px] font-bold text-[#666b85] relative cursor-pointer"
        >
          <span
            style={ctaGradientStyle}
            className="absolute -top-5 w-14 h-14 rounded-full text-white flex items-center justify-center border-4 border-white shadow-[0_10px_22px_-4px_rgba(37,99,235,0.8)]"
          >
            <Plus className="w-6 h-6" />
          </span>
          <span>Add Money</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setView('codes');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center justify-center gap-1 text-[10.5px] font-bold cursor-pointer relative ${
            view === 'codes' ? 'text-blue-600' : 'text-[#666b85]'
          }`}
        >
          {view === 'codes' && (
            <span className="absolute top-1 w-4 h-[3px] rounded-full bg-blue-600" />
          )}
          <Ticket className="w-5 h-5" />
          <span>My Codes</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            if (currentUser) {
              setIsAccountModalOpen(true);
            } else {
              onOpenSignIn();
            }
          }}
          className="flex flex-col items-center justify-center gap-1 text-[10.5px] font-bold text-[#666b85] cursor-pointer"
        >
          <User className="w-5 h-5" />
          <span>My Account</span>
        </button>
      </nav>

      {/* ============================================================
          MODALS (Wallet, Account, Brand Showcase, Summary, Support)
         ============================================================ */}
      <WalletModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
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
        onCompleteInstantOrder={async ({
          paymentMethod: gwMethod,
          senderNumber: gwSender,
          trxId: gwTrx,
        }) => {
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
        onOpenAddMoney={() => openAddMoney(null)}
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setPreviewProofUrl('')}
        >
          <div
            className="relative max-w-lg w-full rounded-2xl bg-white p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-extrabold text-[#0f172a] flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-blue-600" />
                <span>Payment Screenshot Proof</span>
              </span>
              <button
                type="button"
                onClick={() => setPreviewProofUrl('')}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewProofUrl}
              alt="Payment screenshot proof"
              className="w-full max-h-[75vh] object-contain rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
        </div>
      )}

      {/* Optional Notice Modal (only opens when Notice bell is clicked) */}
      {welcomePopupOpen && siteSettings?.popupText && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setWelcomePopupOpen(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-[26px] bg-white overflow-hidden shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={resolvePopupImageUrl(siteSettings.popupImageUrl)}
              alt="Store Notice"
              className="w-full max-h-48 object-cover bg-blue-50"
            />
            <div className="p-5 text-center space-y-4">
              <p className="text-sm font-bold text-[#0f172a] whitespace-pre-line leading-relaxed">
                {siteSettings.popupText}
              </p>
              <button
                type="button"
                onClick={() => setWelcomePopupOpen(false)}
                style={ctaGradientStyle}
                className="w-full py-3 rounded-full text-white text-xs font-black tracking-wide cursor-pointer"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}

      {checkoutTransition && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-950/65 backdrop-blur-sm animate-modal-in">
          <div className="w-full max-w-[325px] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden text-center text-slate-900">
            <div className="h-1.5 w-full bg-gradient-to-r from-[#1565d8] via-cyan-500 to-emerald-500" />
            <div className="px-6 py-7 space-y-4">
              <div className="relative mx-auto w-[72px] h-[72px] flex items-center justify-center">
                <span className="absolute inset-0 rounded-full border-[3px] border-blue-100 border-t-[#1565d8] border-r-cyan-500 animate-spin" />
                <div className="w-[52px] h-[52px] rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center">
                  <ShieldCheck className="w-7 h-7 text-[#1565d8]" />
                </div>
              </div>
              <div>
                <h4 className="text-base font-extrabold text-slate-900">
                  {checkoutTransition.title}
                </h4>
                <p className="text-xs text-slate-500 mt-1">{checkoutTransition.subtitle}</p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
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
