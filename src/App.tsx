import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, signOutGoogleAccount, syncFirebaseUserProfile } from './firebase';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallBanner } from './components/PWAInstallButton';
import { AuthUser, SignInModal } from './components/SignInModal';
import { TopUpStorefront, UddoktaChargeRequest, UddoktaReturnResult } from './components/TopUpStorefront';
import {
  DEFAULT_PAYMENT_NUMBERS,
  DEFAULT_SUPPORT_CONFIG,
  TOPUP_GAMES,
  TOPUP_PACKAGES,
  getVipSpendStatus,
} from './data/spinData';
import {
  AnnouncementConfig,
  AutoOrderBotPublicStatus,
  DynamicCatalogData,
  FlashSaleConfig,
  OrderRecord,
  PaymentNumbersConfig,
  PublicRecentOrder,
  SavedPlayerProfile,
  SiteSettingsConfig,
  StoreSupportConfig,
  TopUpPackage,
  VipSpendStatus,
  WalletDepositRequest,
  WonOffer,
} from './types/spin';

const STORAGE_KEY = 'spin_win_offers_v1';
const AUTH_STORAGE_KEY = 'spin_auth_user_v1';
const PENDING_REF_KEY = 'spin_pending_ref_v1';
const WATCHLIST_STORAGE_KEY = 'spin_stock_watchlist_v1';

interface PersistedSpinState {
  walletBalanceBdt: number;
  lifetimeSpendBdt: number;
  offers: WonOffer[];
  activeOfferId: string | null;
  orders: OrderRecord[];
  walletRequests: WalletDepositRequest[];
  savedProfiles: SavedPlayerProfile[];
  stockWatchlist: string[];
}

const DEFAULT_STATE: PersistedSpinState = {
  walletBalanceBdt: 0,
  lifetimeSpendBdt: 0,
  offers: [],
  activeOfferId: null,
  orders: [],
  walletRequests: [],
  savedProfiles: [],
  stockWatchlist: [],
};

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

const DEFAULT_SITE_SETTINGS: SiteSettingsConfig = {
  siteName: 'Crazy_Top_Up (24)',
  logoUrl: '/Main logo.jpg',
  themeColor: '#2563eb',
  themeAccent: '#3b82f6',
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
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedSpinState>;
    return {
      walletBalanceBdt:
        typeof parsed.walletBalanceBdt === 'number' ? parsed.walletBalanceBdt : 0,
      lifetimeSpendBdt:
        typeof parsed.lifetimeSpendBdt === 'number' ? parsed.lifetimeSpendBdt : 0,
      offers: Array.isArray(parsed.offers) ? parsed.offers : [],
      activeOfferId:
        typeof parsed.activeOfferId === 'string' ? parsed.activeOfferId : null,
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      walletRequests: Array.isArray(parsed.walletRequests) ? parsed.walletRequests : [],
      savedProfiles: Array.isArray(parsed.savedProfiles) ? parsed.savedProfiles : [],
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

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(loadInitialUser);
  const [isSignInModalOpen, setIsSignInModalOpen] = useState<boolean>(false);
  const [state, setState] = useState<PersistedSpinState>(loadInitialState);
  const [discountCelebrateKey, setDiscountCelebrateKey] = useState<number>(0);
  const [recentOrders, setRecentOrders] = useState<PublicRecentOrder[]>(SEED_RECENT_ORDERS);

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
  const [announcement, setAnnouncement] = useState<AnnouncementConfig | null>(null);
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
      document.title = `${siteSettings.siteName} — Instant Free Fire Top-Up`;
    }
  }, [siteSettings.siteName]);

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

  const applyServerPayload = useCallback(
    (data: {
      state?: Partial<PersistedSpinState>;
      recentOrders?: PublicRecentOrder[];
      vipStatus?: VipSpendStatus;
      paymentNumbers?: PaymentNumbersConfig;
      support?: StoreSupportConfig;
      walletCashbackPercent?: number;
      flashSale?: FlashSaleConfig;
      catalog?: DynamicCatalogData;
      announcement?: AnnouncementConfig;
      siteSettings?: Partial<SiteSettingsConfig>;
      uddoktapayEnabled?: boolean;
      autoOrderBot?: AutoOrderBotPublicStatus;
      config?: { siteSettings?: Partial<SiteSettingsConfig> };
    }) => {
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
      if (Array.isArray(data.recentOrders) && data.recentOrders.length > 0) {
        setRecentOrders(data.recentOrders);
      }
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
      if (data.announcement) setAnnouncement(data.announcement);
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
        setState((prev) => {
          const nextOffers = Array.isArray(s.offers) ? s.offers : prev.offers;
          const keepActive =
            prev.activeOfferId && nextOffers.some((o) => o.id === prev.activeOfferId && !o.used)
              ? prev.activeOfferId
              : nextOffers.find((o) => !o.used)?.id ?? null;

          return {
            ...prev,
            walletBalanceBdt:
              typeof s.walletBalanceBdt === 'number'
                ? s.walletBalanceBdt
                : prev.walletBalanceBdt,
            lifetimeSpendBdt:
              typeof s.lifetimeSpendBdt === 'number'
                ? s.lifetimeSpendBdt
                : prev.lifetimeSpendBdt,
            offers: nextOffers,
            activeOfferId: keepActive,
            orders: Array.isArray(s.orders) ? s.orders : prev.orders,
            walletRequests: Array.isArray(s.walletRequests)
              ? s.walletRequests
              : prev.walletRequests,
            savedProfiles: Array.isArray(s.savedProfiles)
              ? s.savedProfiles
              : prev.savedProfiles,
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
      setVipStatusOverride(null);
    }
  }, [currentUser, hasActiveOrders, syncUserSessionWithServer, applyServerPayload]);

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

  const vipStatus: VipSpendStatus = currentUser
    ? vipStatusOverride ?? getVipSpendStatus(state.lifetimeSpendBdt || 0)
    : getVipSpendStatus(0);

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
        offers={state.offers}
        activeOfferId={state.activeOfferId}
        discountCelebrateKey={discountCelebrateKey}
        orders={state.orders}
        recentOrders={recentOrders}
        onRefreshRecentOrders={refreshPublicFeed}
        walletBalanceBdt={state.walletBalanceBdt}
        walletRequests={state.walletRequests}
        walletCashbackPercent={walletCashbackPercent}
        vipStatus={vipStatus}
        paymentNumbers={paymentNumbers}
        supportConfig={supportConfig}
        flashSale={flashSale}
        catalog={catalog}
        savedProfiles={state.savedProfiles}
        announcement={announcement}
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
        onSelectActiveOffer={(id) => {
          setState((prev) => ({ ...prev, activeOfferId: id }));
          if (id) setDiscountCelebrateKey((k) => k + 1);
        }}
        onCompleteOrder={handleCompleteOrder}
      />

      <SignInModal
        isOpen={isSignInModalOpen}
        onClose={() => setIsSignInModalOpen(false)}
        onSignIn={(user) => {
          setCurrentUser(user);
          setIsSignInModalOpen(false);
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
