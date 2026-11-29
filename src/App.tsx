import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, signOutGoogleAccount, syncFirebaseUserProfile } from './firebase';
import { OfferToastContainer, OfferToastItem } from './components/OfferToastContainer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallBanner } from './components/PWAInstallButton';
import { AuthUser, SignInModal } from './components/SignInModal';
import { SpinAndWinModal } from './components/SpinAndWinModal';
import { TopUpStorefront, UddoktaChargeRequest, UddoktaReturnResult } from './components/TopUpStorefront';
import {
  DEFAULT_OFFER_RULES,
  DEFAULT_PAYMENT_NUMBERS,
  DEFAULT_SUPPORT_CONFIG,
  SCRATCH_REWARDS,
  TOPUP_GAMES,
  TOPUP_PACKAGES,
  generateOfferCode,
  getVipSpendStatus,
} from './data/spinData';
import { buildSeededTop100 } from './data/leaderboardData';
import {
  AnnouncementConfig,
  AutoOrderBotPublicStatus,
  DynamicCatalogData,
  FlashSaleConfig,
  LeaderboardData,
  LiveWinnerItem,
  MysteryBoxItem,
  OrderRecord,
  PaymentNumbersConfig,
  PromoBannerSlide,
  PublicRecentOrder,
  ReferralInfo,
  SavedPlayerProfile,
  SiteSettingsConfig,
  SpinHistoryEntry,
  SpinTab,
  StoreSupportConfig,
  StreakInfo,
  TopUpPackage,
  VipSpendStatus,
  WalletDepositRequest,
  WheelWedge,
  WonOffer,
} from './types/spin';
import { soundEngine } from './utils/sound';

const STORAGE_KEY = 'spin_win_offers_v1';
const AUTH_STORAGE_KEY = 'spin_auth_user_v1';
const PENDING_REF_KEY = 'spin_pending_ref_v1';
const WATCHLIST_STORAGE_KEY = 'spin_stock_watchlist_v1';

function getTodayDateKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
  } catch {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }
}

interface PersistedSpinState {
  spins: number;
  goldenSpins: number;
  scratchers: number;
  vipMultiplier: number;
  totalSpinsPerformed: number;
  walletBalanceBdt: number;
  lifetimeSpendBdt: number;
  boxes: MysteryBoxItem[];
  offers: WonOffer[];
  activeOfferId: string | null;
  orders: OrderRecord[];
  walletRequests: WalletDepositRequest[];
  savedProfiles: SavedPlayerProfile[];
  spinHistory: SpinHistoryEntry[];
  lastSpinDate: string | null;
  lastDailyResetDate: string | null;
  dailySpinByUser: Record<string, string>;
  stockWatchlist: string[];
}

const DEFAULT_STATE: PersistedSpinState = {
  spins: 1,
  goldenSpins: 0,
  scratchers: 0,
  vipMultiplier: 1,
  totalSpinsPerformed: 0,
  walletBalanceBdt: 0,
  lifetimeSpendBdt: 0,
  boxes: [],
  offers: [],
  activeOfferId: null,
  orders: [],
  walletRequests: [],
  savedProfiles: [],
  spinHistory: [],
  lastSpinDate: null,
  lastDailyResetDate: getTodayDateKey(),
  dailySpinByUser: {},
  stockWatchlist: [],
};

const SEED_WINNERS: LiveWinnerItem[] = [
  { id: 'seed-1', userName: 'Sakib', rewardTitle: '৳50 Voucher', timeLabel: '2m ago' },
  { id: 'seed-2', userName: 'Nabil', rewardTitle: '25% OFF', timeLabel: '5m ago' },
  { id: 'seed-3', userName: 'Tanvir', rewardTitle: '+35% Bonus', timeLabel: '9m ago' },
  { id: 'seed-4', userName: 'Rafi', rewardTitle: '৳100 Voucher', timeLabel: '14m ago' },
];

const SEED_RECENT_ORDERS: PublicRecentOrder[] = [
  { id: 'ro-1', customerName: 'Shsbj', packageLabel: '115 Diamond', finalPrice: 79, status: 'Done' },
  { id: 'ro-2', customerName: 'asadul islam', packageLabel: 'Weekly', finalPrice: 158, status: 'Done' },
  { id: 'ro-3', customerName: 'MR RADUWAN FF RX', packageLabel: '25 Diamond', finalPrice: 22, status: 'Done' },
  { id: 'ro-4', customerName: 'Sp Ff', packageLabel: '505 Diamond', finalPrice: 336, status: 'Done' },
  { id: 'ro-5', customerName: 'Md Sohel Rana', packageLabel: '50 Diamond', finalPrice: 37, status: 'Done' },
  { id: 'ro-6', customerName: 'nayeem Ahmed', packageLabel: 'Level Up Package - Level 6', finalPrice: 40, status: 'In Progress' },
  { id: 'ro-7', customerName: 'Shamim Khan', packageLabel: '850 Diamond', finalPrice: 558, status: 'Done' },
  { id: 'ro-8', customerName: 'Bdudu Hdudud', packageLabel: '115 Diamond', finalPrice: 79, status: 'Done' },
  { id: 'ro-9', customerName: 'Borno Hasan', packageLabel: 'Level Up Package - Level 25', finalPrice: 75, status: 'In Progress' },
  { id: 'ro-10', customerName: 'Sajjad Vai', packageLabel: '240 Diamond', finalPrice: 158, status: 'Done' },
];

const SEED_LEADERBOARD: LeaderboardData = {
  topBuyers: [
    { name: 'Sakib', vipRank: 'Gold', metricValue: 6450 },
    { name: 'Nabil', vipRank: 'Gold', metricValue: 3820 },
    { name: 'Tanvir', vipRank: 'Silver', metricValue: 1940 },
    { name: 'Rafi', vipRank: 'Silver', metricValue: 1250 },
  ],
  topReferrers: [
    { name: 'Rafi', vipRank: 'Gold', metricValue: 9 },
    { name: 'Arif', vipRank: 'Silver', metricValue: 6 },
    { name: 'Fahim', vipRank: 'Silver', metricValue: 4 },
    { name: 'Siam', vipRank: 'Bronze', metricValue: 3 },
  ],
  weeklyTop100: buildSeededTop100('weekly'),
  monthlyTop100: buildSeededTop100('monthly'),
  lifetimeTop100: buildSeededTop100('lifetime'),
};

const DEFAULT_SITE_SETTINGS: SiteSettingsConfig = {
  siteName: 'Crazy_Top_Up (24)',
  logoUrl: '/Main logo.jpg',
  themeColor: '#d97706',
  themeAccent: '#f59e0b',
  fontStyle: 'default',
  svgTitleStyle: 'none',
  heroBanners: [],
  popupActive: false,
  popupImageUrl: '/Main logo.jpg',
  popupText:
    'সবথেকে কম দামে টপ করার জন্য সেরা ওয়েবসাইট\n১০০% বিশ্বস্ত ও দ্রুত ডেলিভারিতে\nঅর্ডার করুন নিশ্চিন্তে 🥰',
  telegramChannel: 'https://t.me/crazy_top_up_24',
  telegramGroup: 'https://t.me/crazy_top_up_24',
  youtubeChannel: '',
  helplineTitle: 'Telegram HelpLine',
  helplineHours: 'সকাল ৮টা থেকে রাত ১২টা',
  appDownloadMode: 'auto',
  appDownloadUrl: '',
  appStoreLabel: 'Google Play',
  footerNoticeTitle: 'নোটিশ:',
  footerNoticeText:
    'যেকোনো অর্ডার-সংক্রান্ত সমস্যার জন্য Telegram-এ অর্ডারের স্ক্রিনশট এবং পেমেন্টের ট্রানজেকশন আইডি লিখে মেসেজ দিন।',
  footerAlertTitle: 'বিশেষ সতর্কতা:',
  footerAlertText: '১৮ বছরের নিচে অভিভাবকের অনুমতি ছাড়া অর্ডার করা সম্পূর্ণ নিষিদ্ধ।',
  productCards: [],
};

function loadInitialState(): PersistedSpinState {
  const today = getTodayDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedSpinState>;
    const lastReset =
      typeof parsed.lastDailyResetDate === 'string' ? parsed.lastDailyResetDate : null;
    const baseSpins = typeof parsed.spins === 'number' ? parsed.spins : DEFAULT_STATE.spins;
    return {
      spins: lastReset !== today ? Math.max(1, baseSpins) : baseSpins,
      goldenSpins:
        typeof parsed.goldenSpins === 'number'
          ? parsed.goldenSpins
          : DEFAULT_STATE.goldenSpins,
      scratchers:
        typeof parsed.scratchers === 'number'
          ? parsed.scratchers
          : DEFAULT_STATE.scratchers,
      vipMultiplier:
        typeof parsed.vipMultiplier === 'number'
          ? parsed.vipMultiplier
          : DEFAULT_STATE.vipMultiplier,
      totalSpinsPerformed:
        typeof parsed.totalSpinsPerformed === 'number'
          ? parsed.totalSpinsPerformed
          : DEFAULT_STATE.totalSpinsPerformed,
      walletBalanceBdt:
        typeof parsed.walletBalanceBdt === 'number' ? parsed.walletBalanceBdt : 0,
      lifetimeSpendBdt:
        typeof parsed.lifetimeSpendBdt === 'number' ? parsed.lifetimeSpendBdt : 0,
      boxes: Array.isArray(parsed.boxes) ? parsed.boxes : [],
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      activeOfferId:
        typeof parsed.activeOfferId === 'string' ? parsed.activeOfferId : null,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      walletRequests: Array.isArray(parsed.walletRequests) ? parsed.walletRequests : [],
      savedProfiles: Array.isArray(parsed.savedProfiles) ? parsed.savedProfiles : [],
      spinHistory: Array.isArray(parsed.spinHistory) ? parsed.spinHistory.slice(0, 5) : [],
      lastSpinDate: typeof parsed.lastSpinDate === 'string' ? parsed.lastSpinDate : null,
      lastDailyResetDate: today,
      dailySpinByUser:
        parsed.dailySpinByUser && typeof parsed.dailySpinByUser === 'object'
          ? parsed.dailySpinByUser
          : {},
      stockWatchlist: Array.isArray(parsed.stockWatchlist)
        ? parsed.stockWatchlist
        : (() => {
            try {
              const rawW = localStorage.getItem(WATCHLIST_STORAGE_KEY);
              const parsedW = rawW ? JSON.parse(rawW) : [];
              return Array.isArray(parsedW) ? parsedW : [];
            } catch {
              return [];
            }
          })(),
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function loadInitialUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (
      typeof parsed.name === 'string' &&
      typeof parsed.identifier === 'string' &&
      parsed.name.trim()
    ) {
      return {
        name: parsed.name.trim(),
        identifier: parsed.identifier.trim(),
        photoURL: typeof parsed.photoURL === 'string' ? parsed.photoURL : undefined,
        provider: parsed.provider === 'google' ? 'google' : 'manual',
      };
    }
    return null;
  } catch {
    return null;
  }
}

interface PendingSpinPayload {
  offer: WonOffer | null;
  box: MysteryBoxItem | null;
  scratcherGranted: boolean;
  nextState: PersistedSpinState;
  nextStreak: StreakInfo;
  nextWinners: LiveWinnerItem[];
}

export interface CheckoutPayload {
  pkg: TopUpPackage;
  gameName: string;
  playerUid: string;
  paymentMethod: string;
  senderNumber?: string;
  trxId?: string;
  screenshotUrl?: string;
  promoCode?: string;
  originalPrice: number;
  discountSaved: number;
  finalPrice: number;
  appliedOffer?: WonOffer;
  saveProfile?: { nickname?: string };
}

export interface CheckoutResult {
  ok: boolean;
  order?: OrderRecord;
  error?: string;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(loadInitialUser);
  const [isSignInModalOpen, setIsSignInModalOpen] = useState<boolean>(false);
  const [state, setState] = useState<PersistedSpinState>(loadInitialState);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<SpinTab>('spin');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [recentOfferIds, setRecentOfferIds] = useState<string[]>([]);
  const [discountCelebrateKey, setDiscountCelebrateKey] = useState<number>(0);
  const [offerToasts, setOfferToasts] = useState<OfferToastItem[]>([]);
  const [recentWinners, setRecentWinners] = useState<LiveWinnerItem[]>(SEED_WINNERS);
  const [recentOrders, setRecentOrders] = useState<PublicRecentOrder[]>(SEED_RECENT_ORDERS);
  const [streak, setStreak] = useState<StreakInfo>({
    streakCount: 0,
    streakLastDate: null,
    streakUnlockedToday: false,
  });
  const [referral, setReferral] = useState<ReferralInfo | null>(null);
  const [serverHasSpunToday, setServerHasSpunToday] = useState<boolean | null>(null);
  const [vipModalOpenTrigger, setVipModalOpenTrigger] = useState<number>(0);

  const [paymentNumbers, setPaymentNumbers] =
    useState<PaymentNumbersConfig>(DEFAULT_PAYMENT_NUMBERS);
  const [supportConfig, setSupportConfig] =
    useState<StoreSupportConfig>(DEFAULT_SUPPORT_CONFIG);
  const [walletCashbackPercent, setWalletCashbackPercent] = useState<number>(3);
  const [flashSale, setFlashSale] = useState<FlashSaleConfig | null>(null);
  const [catalog, setCatalog] = useState<DynamicCatalogData>({
    games: TOPUP_GAMES,
    packages: TOPUP_PACKAGES,
  });
  const [leaderboard, setLeaderboard] = useState<LeaderboardData>(SEED_LEADERBOARD);
  const [announcement, setAnnouncement] = useState<AnnouncementConfig | null>({
    active: true,
    tagLabel: 'NOTICE',
    text: '24/7 Instant Top-Up active via bKash, Nagad & Rocket · Upload Payment Screenshot for faster verification!',
  });
  const [banners, setBanners] = useState<PromoBannerSlide[]>([
    {
      id: 'bn-1',
      badge: 'DAILY REWARD',
      title: 'Spin & Win up to 75% OFF + Mystery Boxes',
      subtitle: 'Every order grants +1 Spin & +1 Golden Spin. Stack VIP discounts at checkout!',
      ctaLabel: 'Open Spin Wheel',
      actionType: 'spin',
      accent: 'gold',
      active: true,
    },
    {
      id: 'bn-2',
      badge: 'INSTANT CASHBACK',
      title: 'Pay with Crazy Wallet & Earn Instant Cashback',
      subtitle: 'Add money via bKash/Nagad/Rocket and enjoy 1-click checkout with zero delay.',
      ctaLabel: 'Add Money Now',
      actionType: 'wallet',
      accent: 'emerald',
      active: true,
    },
    {
      id: 'bn-3',
      badge: 'HOT PROMO',
      title: 'Use Code CRAZY10 for Extra 10% OFF',
      subtitle: 'Valid on orders ৳100+ across 8 Ball Pool, Free Fire, PUBG & Mobile Legends!',
      ctaLabel: 'Apply CRAZY10',
      actionType: 'promo',
      actionTarget: 'CRAZY10',
      accent: 'blue',
      active: true,
    },
  ]);
  const [vipStatusOverride, setVipStatusOverride] = useState<VipSpendStatus | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsConfig>(DEFAULT_SITE_SETTINGS);
  const [uddoktapayEnabled, setUddoktapayEnabled] = useState<boolean>(false);
  const [uddoktaReturnResult, setUddoktaReturnResult] = useState<UddoktaReturnResult | null>(null);
  const [autoOrderBot, setAutoOrderBot] = useState<AutoOrderBotPublicStatus>({
    enabled: false,
    autoPackageIds: [],
  });

  useEffect(() => {
    if (siteSettings.siteName) {
      document.title = `${siteSettings.siteName} · Game Top-Up & Spin`;
    }
  }, [siteSettings.siteName]);

  const toastTimersRef = useRef<Map<string, number>>(new Map());
  const pendingSpinOutcomeRef = useRef<PendingSpinPayload | null>(null);

  // Capture ?ref=CODE and ?uddokta=status from URL on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refCode = params.get('ref');
      if (refCode && refCode.trim()) {
        localStorage.setItem(PENDING_REF_KEY, refCode.trim().toUpperCase());
      }
      const udpStatus = params.get('uddokta');
      if (
        udpStatus === 'success' ||
        udpStatus === 'pending' ||
        udpStatus === 'cancelled' ||
        udpStatus === 'failed'
      ) {
        const kind = params.get('kind') || undefined;
        const txRef = params.get('txRef') || undefined;
        const refId = params.get('refId') || undefined;
        window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
        setUddoktaReturnResult({ status: udpStatus, kind, txRef, refId });
        if (udpStatus === 'success' && txRef) {
          fetch(`/api/uddoktapay/status/${encodeURIComponent(txRef)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((info) => {
              if (info) {
                setUddoktaReturnResult({
                  status: 'success',
                  kind: info.kind || kind,
                  txRef,
                  refId: info.fulfilledRefId || refId,
                  order: info.order || undefined,
                  deposit: info.deposit || undefined,
                });
              }
            })
            .catch(() => {});
        }
      }
    } catch {
      // Ignore storage or URL parse errors
    }
  }, []);

  const dismissOfferToast = (toastId: string) => {
    const timer = toastTimersRef.current.get(toastId);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(toastId);
    }
    setOfferToasts((prev) => prev.filter((t) => t.id !== toastId));
  };

  const notifyOfferAdded = useCallback((offer: WonOffer) => {
    setRecentOfferIds((prev) => (prev.includes(offer.id) ? prev : [...prev, offer.id]));
    window.setTimeout(() => {
      setRecentOfferIds((prev) => prev.filter((id) => id !== offer.id));
    }, 12000);

    const toastId = `toast-${offer.id}`;
    setOfferToasts((prev) => [...prev.slice(-2), { id: toastId, offer }]);
    const timer = window.setTimeout(() => {
      dismissOfferToast(toastId);
    }, 4200);
    toastTimersRef.current.set(toastId, timer);
  }, []);

  const applyServerPayload = useCallback(
    (data: {
      hasSpunToday?: boolean;
      state?: Partial<PersistedSpinState>;
      streak?: StreakInfo;
      referral?: ReferralInfo;
      recentWinners?: LiveWinnerItem[];
      recentOrders?: PublicRecentOrder[];
      vipStatus?: VipSpendStatus;
      paymentNumbers?: PaymentNumbersConfig;
      support?: StoreSupportConfig;
      walletCashbackPercent?: number;
      flashSale?: FlashSaleConfig;
      catalog?: DynamicCatalogData;
      leaderboard?: LeaderboardData;
      announcement?: AnnouncementConfig;
      banners?: PromoBannerSlide[];
      siteSettings?: Partial<SiteSettingsConfig>;
      uddoktapayEnabled?: boolean;
      autoOrderBot?: AutoOrderBotPublicStatus;
      config?: { siteSettings?: Partial<SiteSettingsConfig> };
      user?: { identifier?: string };
    }) => {
      if (typeof data.hasSpunToday === 'boolean') {
        setServerHasSpunToday(data.hasSpunToday);
      }
      if (typeof data.uddoktapayEnabled === 'boolean') {
        setUddoktapayEnabled(data.uddoktapayEnabled);
      }
      if (data.autoOrderBot && typeof data.autoOrderBot.enabled === 'boolean') {
        setAutoOrderBot({
          enabled: data.autoOrderBot.enabled,
          autoPackageIds: Array.isArray(data.autoOrderBot.autoPackageIds)
            ? data.autoOrderBot.autoPackageIds
            : [],
        });
      }
      if (Array.isArray(data.recentWinners) && data.recentWinners.length > 0) {
        setRecentWinners(
          data.recentWinners.map((w) => ({
            ...w,
            rewardTitle: w.rewardTitle.replace('ভাউচার', 'Voucher'),
          }))
        );
      }
      if (Array.isArray(data.recentOrders) && data.recentOrders.length > 0) {
        setRecentOrders(data.recentOrders);
      }
      if (data.streak) setStreak(data.streak);
      if (data.referral) setReferral(data.referral);
      if (data.vipStatus) setVipStatusOverride(data.vipStatus);
      if (data.paymentNumbers) setPaymentNumbers(data.paymentNumbers);
      if (data.support) setSupportConfig(data.support);
      if (typeof data.walletCashbackPercent === 'number') {
        setWalletCashbackPercent(data.walletCashbackPercent);
      }
      if (data.flashSale) setFlashSale(data.flashSale);
      if (data.catalog && Array.isArray(data.catalog.games) && data.catalog.games.length > 0) {
        setCatalog(data.catalog);
      }
      if (data.leaderboard) setLeaderboard(data.leaderboard);
      if (data.announcement) setAnnouncement(data.announcement);
      if (Array.isArray(data.banners)) setBanners(data.banners);
      const ssRaw = data.siteSettings || data.config?.siteSettings;
      if (ssRaw) {
        setSiteSettings((prev) => ({
          ...prev,
          ...ssRaw,
          logoUrl: ssRaw.logoUrl || prev.logoUrl,
        }));
      }

      if (data.state) {
        const s = data.state;
        const identKey = (data.user?.identifier || '').toLowerCase();
        setState((prev) => {
          const nextOffers = Array.isArray(s.offers) ? s.offers : prev.offers;
          const keepActive =
            prev.activeOfferId && nextOffers.some((o) => o.id === prev.activeOfferId && !o.used)
              ? prev.activeOfferId
              : nextOffers.find((o) => !o.used)?.id ?? null;

          const nextDailyByUser = { ...prev.dailySpinByUser };
          if (identKey && s.lastSpinDate) {
            nextDailyByUser[identKey] = s.lastSpinDate;
          }
          return {
            ...prev,
            spins: typeof s.spins === 'number' ? s.spins : prev.spins,
            goldenSpins:
              typeof s.goldenSpins === 'number' ? s.goldenSpins : prev.goldenSpins,
            scratchers: typeof s.scratchers === 'number' ? s.scratchers : prev.scratchers,
            vipMultiplier:
              typeof s.vipMultiplier === 'number' ? s.vipMultiplier : prev.vipMultiplier,
            totalSpinsPerformed:
              typeof s.totalSpinsPerformed === 'number'
                ? s.totalSpinsPerformed
                : prev.totalSpinsPerformed,
            walletBalanceBdt:
              typeof s.walletBalanceBdt === 'number'
                ? s.walletBalanceBdt
                : prev.walletBalanceBdt,
            lifetimeSpendBdt:
              typeof s.lifetimeSpendBdt === 'number'
                ? s.lifetimeSpendBdt
                : prev.lifetimeSpendBdt,
            boxes: Array.isArray(s.boxes) ? s.boxes : prev.boxes,
            offers: nextOffers,
            activeOfferId: keepActive,
            orders: Array.isArray(s.orders) ? s.orders : prev.orders,
            walletRequests: Array.isArray(s.walletRequests)
              ? s.walletRequests
              : prev.walletRequests,
            savedProfiles: Array.isArray(s.savedProfiles)
              ? s.savedProfiles
              : prev.savedProfiles,
            spinHistory: Array.isArray(s.spinHistory) ? s.spinHistory : prev.spinHistory,
            lastSpinDate: s.lastSpinDate ?? prev.lastSpinDate,
            lastDailyResetDate: s.lastDailyResetDate ?? prev.lastDailyResetDate,
            dailySpinByUser: nextDailyByUser,
            stockWatchlist: Array.isArray(s.stockWatchlist)
              ? s.stockWatchlist
              : prev.stockWatchlist,
          };
        });
      }
    },
    []
  );

  // Sync public feed on mount
  const refreshPublicFeed = useCallback(async () => {
    try {
      const r = await fetch('/api/public/feed');
      if (!r.ok) return;
      const data = await r.json();
      if (data) applyServerPayload(data);
    } catch {
      // Ignore offline feed errors
    }
  }, [applyServerPayload]);

  useEffect(() => {
    void refreshPublicFeed();
  }, [refreshPublicFeed]);

  // Sync authenticated session with server
  const syncUserSessionWithServer = useCallback(
    async (user: AuthUser) => {
      try {
        let referredBy: string | undefined;
        try {
          referredBy = localStorage.getItem(PENDING_REF_KEY) || undefined;
        } catch {
          referredBy = undefined;
        }
        const resp = await fetch('/api/auth/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: user.name,
            identifier: user.identifier,
            referredBy,
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          applyServerPayload(data);
        }
      } catch {
        // Offline fallback preserves local state
      }
    },
    [applyServerPayload]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser && fbUser.email) {
        const email = fbUser.email.trim();
        const displayName = (fbUser.displayName || email.split('@')[0] || 'Player').trim();
        setCurrentUser({
          name: displayName,
          identifier: email,
          photoURL: fbUser.photoURL || undefined,
          provider: 'google',
        });
        void syncFirebaseUserProfile(fbUser);
      }
    });
    return () => unsub();
  }, []);

  const hasActiveOrders = state.orders.some(
    (o) => o.status === 'Pending' || o.status === 'Processing'
  );

  useEffect(() => {
    if (currentUser) {
      syncUserSessionWithServer(currentUser);
      const pollMs = hasActiveOrders ? 6000 : 25000;
      const pollId = window.setInterval(() => {
        fetch(`/api/user/state?identifier=${encodeURIComponent(currentUser.identifier)}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data) applyServerPayload(data);
          })
          .catch(() => {});
      }, pollMs);
      return () => window.clearInterval(pollId);
    } else {
      setServerHasSpunToday(null);
      setReferral(null);
      setVipStatusOverride(null);
    }
  }, [currentUser, hasActiveOrders, syncUserSessionWithServer, applyServerPayload]);

  useEffect(() => {
    return () => {
      toastTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      toastTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentUser]);

  const todayKey = getTodayDateKey();
  const userKey = currentUser ? currentUser.identifier.trim().toLowerCase() : '';
  const hasSpunToday =
    Boolean(currentUser) &&
    (Boolean(serverHasSpunToday) ||
      state.lastSpinDate === todayKey ||
      state.dailySpinByUser[userKey] === todayKey);

  const vipStatus: VipSpendStatus = currentUser
    ? vipStatusOverride ?? getVipSpendStatus(state.lifetimeSpendBdt || 0)
    : getVipSpendStatus(0);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    soundEngine.enabled = next;
    setSoundEnabled(next);
  };

  const handleRegularSpinStart = () => {
    if (!currentUser) {
      setIsSignInModalOpen(true);
      return;
    }
    const today = getTodayDateKey();
    const key = currentUser.identifier.trim().toLowerCase();
    if (state.lastSpinDate === today || state.dailySpinByUser[key] === today) return;
    setState((prev) => ({
      ...prev,
      spins: Math.max(0, prev.spins - 1),
      totalSpinsPerformed: prev.totalSpinsPerformed + 1,
      lastSpinDate: today,
      lastDailyResetDate: today,
      dailySpinByUser: { ...prev.dailySpinByUser, [key]: today },
    }));
  };

  const handleGoldenSpinStart = () => {
    if (!currentUser) {
      setIsSignInModalOpen(true);
      return;
    }
    const today = getTodayDateKey();
    const key = currentUser.identifier.trim().toLowerCase();
    if (state.lastSpinDate === today || state.dailySpinByUser[key] === today) return;
    setState((prev) => ({
      ...prev,
      goldenSpins: Math.max(0, prev.goldenSpins - 1),
      totalSpinsPerformed: prev.totalSpinsPerformed + 1,
      lastSpinDate: today,
      lastDailyResetDate: today,
      dailySpinByUser: { ...prev.dailySpinByUser, [key]: today },
    }));
  };

  // Server-authoritative Spin request
  const handleRequestServerSpin = async (isGolden: boolean): Promise<number | null> => {
    if (!currentUser) {
      setIsSignInModalOpen(true);
      return null;
    }
    try {
      const resp = await fetch('/api/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: currentUser.identifier,
          isGolden,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        if (data?.error === 'DAILY_LIMIT_REACHED') {
          applyServerPayload(data);
        }
        return null;
      }
      pendingSpinOutcomeRef.current = {
        offer: data.offer ?? null,
        box: data.box ?? null,
        scratcherGranted: Boolean(data.scratcherGranted),
        nextState: data.state,
        nextStreak: data.streak,
        nextWinners: data.recentWinners ?? [],
      };
      return typeof data.winningIndex === 'number' ? data.winningIndex : 0;
    } catch {
      return null;
    }
  };

  const handleWheelWin = (
    wedge: WheelWedge,
    isGolden: boolean
  ): WonOffer | MysteryBoxItem | 'scratcher' => {
    const serverPending = pendingSpinOutcomeRef.current;
    pendingSpinOutcomeRef.current = null;

    if (serverPending) {
      setServerHasSpunToday(true);
      if (serverPending.nextStreak) setStreak(serverPending.nextStreak);
      if (serverPending.nextWinners?.length) setRecentWinners(serverPending.nextWinners);
      applyServerPayload({
        hasSpunToday: true,
        state: serverPending.nextState,
        user: { identifier: currentUser?.identifier },
      });
      if (serverPending.offer) {
        setState((prev) => ({ ...prev, activeOfferId: serverPending.offer!.id }));
        notifyOfferAdded(serverPending.offer);
        return serverPending.offer;
      }
      if (serverPending.box) {
        return serverPending.box;
      }
      return 'scratcher';
    }

    // Fallback if offline
    const source: 'Spin Wheel' | 'Golden Spin' = isGolden ? 'Golden Spin' : 'Spin Wheel';
    const timestamp = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const historyEntry: SpinHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp,
      rewardTitle: wedge.title,
      rewardType: wedge.rewardType,
      source,
    };

    if (wedge.rewardType === 'scratcher') {
      setState((prev) => ({
        ...prev,
        scratchers: prev.scratchers + wedge.value,
        spinHistory: [historyEntry, ...prev.spinHistory].slice(0, 5),
      }));
      return 'scratcher';
    }

    if (wedge.rewardType === 'mystery_box') {
      const tier: MysteryBoxItem['tier'] =
        wedge.value >= 3 ? 'Legendary Box' : wedge.value === 2 ? 'Epic Box' : 'Rare Box';
      const newBox: MysteryBoxItem = {
        id: `box-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tier,
        wonAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        opened: false,
      };
      setState((prev) => ({
        ...prev,
        boxes: [newBox, ...prev.boxes],
        spinHistory: [historyEntry, ...prev.spinHistory].slice(0, 5),
      }));
      return newBox;
    }

    const isBig =
      (wedge.rewardType === 'percent_discount' &&
        wedge.value >= DEFAULT_OFFER_RULES.bigPercentThreshold) ||
      (wedge.rewardType === 'flat_discount' &&
        wedge.value >= DEFAULT_OFFER_RULES.bigFlatThreshold);
    const offer: WonOffer = {
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: generateOfferCode(isGolden ? 'GOLD' : 'SPIN'),
      title: wedge.title,
      description: wedge.description,
      rewardType: wedge.rewardType,
      value: wedge.value,
      wonAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source,
      used: false,
      minOrderBdt: isBig ? DEFAULT_OFFER_RULES.minOrderBdt : 0,
      maxDiscountBdt:
        isBig && wedge.rewardType !== 'bonus_percent'
          ? DEFAULT_OFFER_RULES.maxDiscountBdt
          : 0,
      expiresAt: Date.now() + DEFAULT_OFFER_RULES.expiryHours * 3600000,
    };

    setState((prev) => ({
      ...prev,
      offers: [offer, ...prev.offers],
      activeOfferId: offer.id,
      spinHistory: [historyEntry, ...prev.spinHistory].slice(0, 5),
    }));
    notifyOfferAdded(offer);
    return offer;
  };

  const handleScratchWin = async (
    reward: (typeof SCRATCH_REWARDS)[number]
  ): Promise<WonOffer | null> => {
    if (currentUser) {
      try {
        const resp = await fetch('/api/scratch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: currentUser.identifier, reward }),
        });
        if (resp.ok) {
          const data = await resp.json();
          applyServerPayload(data);
          if (data.offer) {
            setState((prev) => ({ ...prev, activeOfferId: data.offer.id }));
            notifyOfferAdded(data.offer);
            return data.offer;
          }
        }
      } catch {
        // Fallback below
      }
    }

    const isBig =
      (reward.rewardType === 'percent_discount' &&
        reward.value >= DEFAULT_OFFER_RULES.bigPercentThreshold) ||
      (reward.rewardType === 'flat_discount' &&
        reward.value >= DEFAULT_OFFER_RULES.bigFlatThreshold);
    const offer: WonOffer = {
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: generateOfferCode('SCRATCH'),
      title: reward.title,
      description: reward.description,
      rewardType: reward.rewardType,
      value: reward.value,
      wonAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source: 'Scratch Card',
      used: false,
      minOrderBdt: isBig ? DEFAULT_OFFER_RULES.minOrderBdt : 0,
      maxDiscountBdt:
        isBig && reward.rewardType !== 'bonus_percent'
          ? DEFAULT_OFFER_RULES.maxDiscountBdt
          : 0,
      expiresAt: Date.now() + DEFAULT_OFFER_RULES.expiryHours * 3600000,
    };

    setState((prev) => ({
      ...prev,
      scratchers: Math.max(0, prev.scratchers - 1),
      offers: [offer, ...prev.offers],
      activeOfferId: offer.id,
    }));
    notifyOfferAdded(offer);
    return offer;
  };

  const handleOpenBox = async (boxId: string): Promise<WonOffer | null> => {
    if (!currentUser) {
      setIsSignInModalOpen(true);
      return null;
    }

    try {
      const resp = await fetch('/api/box/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: currentUser.identifier, boxId }),
      });
      if (resp.ok) {
        const data = await resp.json();
        applyServerPayload(data);
        if (data.offer) {
          setState((prev) => ({ ...prev, activeOfferId: data.offer.id }));
          notifyOfferAdded(data.offer);
          return data.offer;
        }
      }
    } catch {
      // Offline fallback
    }

    const target = state.boxes.find((b) => b.id === boxId && !b.opened);
    if (!target) return null;

    const pool: Array<Omit<WonOffer, 'id' | 'code' | 'wonAt' | 'source' | 'used'>> =
      target.tier === 'Legendary Box'
        ? [
            {
              title: '75% Legendary Box Discount',
              description: 'Unlocked from Legendary Mystery Box!',
              rewardType: 'percent_discount',
              value: 75,
            },
            {
              title: '৳400 Mega Cash Voucher',
              description: 'Flat ৳400 off any Top-Up package!',
              rewardType: 'flat_discount',
              value: 400,
            },
          ]
        : target.tier === 'Epic Box'
        ? [
            {
              title: '45% Epic Box Discount',
              description: 'Unlocked from Epic Mystery Box!',
              rewardType: 'percent_discount',
              value: 45,
            },
            {
              title: '৳250 Epic Cash Voucher',
              description: 'Flat ৳250 off your next Top-Up!',
              rewardType: 'flat_discount',
              value: 250,
            },
          ]
        : [
            {
              title: '25% Rare Box Discount',
              description: 'Unlocked from Rare Mystery Box!',
              rewardType: 'percent_discount',
              value: 25,
            },
            {
              title: '+30% Bonus Top-Up',
              description: '30% extra currency unlocked from Rare Box!',
              rewardType: 'bonus_percent',
              value: 30,
            },
          ];

    const picked = pool[Math.floor(Math.random() * pool.length)];
    const isBig =
      (picked.rewardType === 'percent_discount' &&
        picked.value >= DEFAULT_OFFER_RULES.bigPercentThreshold) ||
      (picked.rewardType === 'flat_discount' &&
        picked.value >= DEFAULT_OFFER_RULES.bigFlatThreshold);
    const offer: WonOffer = {
      id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      code: generateOfferCode('BOX'),
      title: picked.title,
      description: picked.description,
      rewardType: picked.rewardType,
      value: picked.value,
      wonAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      source: 'Mystery Box',
      used: false,
      minOrderBdt: isBig ? DEFAULT_OFFER_RULES.minOrderBdt : 0,
      maxDiscountBdt:
        isBig && picked.rewardType !== 'bonus_percent'
          ? DEFAULT_OFFER_RULES.maxDiscountBdt
          : 0,
      expiresAt: Date.now() + DEFAULT_OFFER_RULES.expiryHours * 3600000,
    };

    setState((prev) => ({
      ...prev,
      boxes: prev.boxes.map((b) =>
        b.id === boxId ? { ...b, opened: true, rewardTitle: offer.title } : b
      ),
      offers: [offer, ...prev.offers],
      activeOfferId: offer.id,
    }));
    notifyOfferAdded(offer);
    return offer;
  };

  const handleApplyOffer = (offerId: string) => {
    setState((prev) => ({
      ...prev,
      activeOfferId: offerId,
    }));
    setDiscountCelebrateKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitWalletDeposit = async (payload: {
    method: string;
    amountBdt: number;
    senderNumber: string;
    trxId: string;
    screenshotUrl?: string;
  }): Promise<{ ok: boolean; error?: string; autoApproved?: boolean }> => {
    if (!currentUser) {
      setIsSignInModalOpen(true);
      return { ok: false, error: 'Please Sign In first.' };
    }
    try {
      const resp = await fetch('/api/wallet/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: currentUser.identifier,
          ...payload,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        return { ok: false, error: data.error || 'Failed to submit request. Please try again.' };
      }
      applyServerPayload(data);
      return { ok: true, autoApproved: Boolean(data.autoApproved) };
    } catch {
      return { ok: false, error: 'Network error — please try again.' };
    }
  };

  const handleToggleWatchlist = async (packageId: string): Promise<void> => {
    const exists = state.stockWatchlist.includes(packageId);
    const nextList = exists
      ? state.stockWatchlist.filter((id) => id !== packageId)
      : [...state.stockWatchlist, packageId];
    setState((prev) => ({ ...prev, stockWatchlist: nextList }));
    try {
      localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(nextList));
    } catch {
      // Ignore
    }
    if (!currentUser) return;
    try {
      const resp = await fetch('/api/watchlist/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: currentUser.identifier, packageId }),
      });
      if (resp.ok) {
        const data = await resp.json();
        applyServerPayload(data);
      }
    } catch {
      // Optimistic state kept
    }
  };

  const handleSendOrderSupport = async (
    orderId: string,
    message: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) {
      setIsSignInModalOpen(true);
      return { ok: false, error: 'Please Sign In before sending a message.' };
    }
    try {
      const resp = await fetch('/api/orders/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: currentUser.identifier,
          orderId,
          message,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) return { ok: false, error: data.error || 'Could not send message.' };
      applyServerPayload(data);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error.' };
    }
  };

  const handleSaveProfile = async (payload: {
    gameId: string;
    playerUid: string;
    nickname: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) {
      setIsSignInModalOpen(true);
      return { ok: false, error: 'Please Sign In before saving a UID.' };
    }
    try {
      const resp = await fetch('/api/user/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: currentUser.identifier,
          ...payload,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: data.error || 'Could not save UID.' };
      }
      applyServerPayload(data);
      return { ok: true };
    } catch {
      const localProf: SavedPlayerProfile = {
        id: `prof-${Date.now()}`,
        gameId: payload.gameId,
        playerUid: payload.playerUid.trim(),
        nickname: payload.nickname.trim() || 'Main ID',
        savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setState((prev) => ({
        ...prev,
        savedProfiles: [
          localProf,
          ...prev.savedProfiles.filter(
            (p) => !(p.gameId === localProf.gameId && p.playerUid === localProf.playerUid)
          ),
        ].slice(0, 15),
      }));
      return { ok: true };
    }
  };

  const handleDeleteProfile = async (profileId: string): Promise<void> => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      savedProfiles: prev.savedProfiles.filter((p) => p.id !== profileId),
    }));
    try {
      const resp = await fetch('/api/user/profiles/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: currentUser.identifier,
          profileId,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        applyServerPayload(data);
      }
    } catch {
      // Offline optimistic update kept
    }
  };

  const handleCompleteOrder = async (payload: CheckoutPayload): Promise<CheckoutResult> => {
    if (!currentUser) {
      setIsSignInModalOpen(true);
      return { ok: false, error: 'Please Sign In before placing an order.' };
    }

    try {
      const resp = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: currentUser.identifier,
          gameName: payload.gameName,
          packageId: payload.pkg.id,
          packageLabel: payload.pkg.amountLabel,
          playerUid: payload.playerUid,
          originalPrice: payload.originalPrice,
          paymentMethod: payload.paymentMethod,
          senderNumber: payload.senderNumber,
          trxId: payload.trxId,
          screenshotUrl: payload.screenshotUrl,
          promoCode: payload.promoCode,
          appliedOfferId: payload.appliedOffer?.id,
          saveProfile: payload.saveProfile,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        return { ok: false, error: data.error || 'Could not submit order.' };
      }
      applyServerPayload(data);
      return { ok: true, order: data.order };
    } catch {
      const newOrder: OrderRecord = {
        id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
        gameName: payload.gameName,
        packageLabel: payload.pkg.amountLabel,
        playerUid: payload.playerUid,
        originalPrice: payload.originalPrice,
        discountSaved: payload.discountSaved,
        finalPrice: payload.finalPrice,
        appliedOfferCode: payload.appliedOffer?.code,
        promoCodeUsed: payload.promoCode,
        paymentMethod: payload.paymentMethod,
        senderNumber: payload.senderNumber,
        trxId: payload.trxId,
        screenshotUrl: payload.screenshotUrl,
        supportMessages: [],
        status: 'Pending',
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setState((prev) => ({
        ...prev,
        offers: payload.appliedOffer
          ? prev.offers.map((o) =>
              o.id === payload.appliedOffer!.id ? { ...o, used: true } : o
            )
          : prev.offers,
        activeOfferId:
          payload.appliedOffer && prev.activeOfferId === payload.appliedOffer.id
            ? null
            : prev.activeOfferId,
        orders: [newOrder, ...prev.orders],
      }));
      return { ok: true, order: newOrder };
    }
  };

  const handleCreateUddoktaCharge = async (
    req: UddoktaChargeRequest
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!currentUser) {
      setIsSignInModalOpen(true);
      return { ok: false, error: 'অনুগ্রহ করে আগে Sign In করুন।' };
    }
    try {
      const resp = await fetch('/api/uddoktapay/create-charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: currentUser.identifier,
          ...req,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.paymentUrl) {
        return {
          ok: false,
          error: data.error || 'UddoktaPay পেমেন্ট লিংক তৈরি করা যায়নি।',
        };
      }
      window.location.href = data.paymentUrl;
      return { ok: true };
    } catch {
      return { ok: false, error: 'নেটওয়ার্ক সমস্যা — আবার চেষ্টা করুন।' };
    }
  };

  return (
    <div className="min-h-screen">
      <TopUpStorefront
        currentUser={currentUser}
        onOpenSignIn={() => setIsSignInModalOpen(true)}
        onSignOut={() => {
          void signOutGoogleAccount().catch(() => {});
          setCurrentUser(null);
        }}
        totalSpinsAvailable={state.spins + state.goldenSpins}
        offers={state.offers}
        activeOfferId={state.activeOfferId}
        recentOfferIds={recentOfferIds}
        discountCelebrateKey={discountCelebrateKey}
        orders={state.orders}
        recentWinners={recentWinners}
        recentOrders={recentOrders}
        onRefreshRecentOrders={refreshPublicFeed}
        streak={streak}
        referral={referral}
        walletBalanceBdt={state.walletBalanceBdt}
        walletRequests={state.walletRequests}
        walletCashbackPercent={walletCashbackPercent}
        vipStatus={vipStatus}
        paymentNumbers={paymentNumbers}
        supportConfig={supportConfig}
        flashSale={flashSale}
        catalog={catalog}
        savedProfiles={state.savedProfiles}
        leaderboard={leaderboard}
        announcement={announcement}
        banners={banners}
        siteSettings={siteSettings}
        uddoktapayEnabled={uddoktapayEnabled}
        autoOrderBot={autoOrderBot}
        uddoktaReturnResult={uddoktaReturnResult}
        onDismissUddoktaReturn={() => setUddoktaReturnResult(null)}
        onCreateUddoktaCharge={handleCreateUddoktaCharge}
        stockWatchlist={state.stockWatchlist}
        onToggleWatchlist={handleToggleWatchlist}
        onSendOrderSupport={handleSendOrderSupport}
        onSaveProfile={handleSaveProfile}
        onDeleteProfile={handleDeleteProfile}
        onSubmitWalletDeposit={handleSubmitWalletDeposit}
        onOpenSpinModal={(tab) => {
          if (tab) setActiveTab(tab);
          setIsModalOpen(true);
        }}
        onOpenVipModal={() => {
          setActiveTab('spin');
          setIsModalOpen(true);
          setVipModalOpenTrigger((c) => c + 1);
        }}
        onSelectActiveOffer={(id) => {
          setState((prev) => ({ ...prev, activeOfferId: id }));
          if (id) setDiscountCelebrateKey((k) => k + 1);
        }}
        onCompleteOrder={handleCompleteOrder}
      />

      <SpinAndWinModal
        isOpen={isModalOpen}
        isSignedIn={Boolean(currentUser)}
        hasSpunToday={hasSpunToday}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onClose={() => setIsModalOpen(false)}
        onRequireSignIn={() => setIsSignInModalOpen(true)}
        spins={state.spins}
        goldenSpins={state.goldenSpins}
        scratchers={state.scratchers}
        vipMultiplier={vipStatus.multiplier}
        vipStatus={vipStatus}
        vipModalOpenTrigger={vipModalOpenTrigger}
        totalSpinsPerformed={state.totalSpinsPerformed}
        boxes={state.boxes}
        offers={state.offers}
        spinHistory={state.spinHistory}
        activeOfferId={state.activeOfferId}
        recentOfferIds={recentOfferIds}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onRegularSpinStart={handleRegularSpinStart}
        onGoldenSpinStart={handleGoldenSpinStart}
        onRequestServerSpin={handleRequestServerSpin}
        onWheelWin={handleWheelWin}
        onScratchWin={handleScratchWin}
        onOpenBox={handleOpenBox}
        onApplyOffer={handleApplyOffer}
        onGoToStoreForSpins={() => setIsModalOpen(false)}
        streak={streak}
        recentWinners={recentWinners}
      />

      <SignInModal
        isOpen={isSignInModalOpen}
        onClose={() => setIsSignInModalOpen(false)}
        onSignIn={(user) => {
          setCurrentUser(user);
          setIsSignInModalOpen(false);
        }}
      />

      <OfferToastContainer
        toasts={offerToasts}
        onDismiss={dismissOfferToast}
        onViewOffers={() => {
          setActiveTab('boxes');
          setIsModalOpen(true);
        }}
      />

      <OfflineIndicator />
      <PWAInstallBanner
        appDownloadMode={siteSettings.appDownloadMode}
        appDownloadUrl={siteSettings.appDownloadUrl}
        logoUrl={siteSettings.logoUrl}
        siteName={siteSettings.siteName}
      />
    </div>
  );
}
