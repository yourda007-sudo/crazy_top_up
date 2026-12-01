try {
  await import('dotenv/config');
} catch {
  // dotenv is optional in minimal environments
}
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import {
  DEFAULT_OFFER_RULES,
  DEFAULT_PAYMENT_NUMBERS,
  DEFAULT_SUPPORT_CONFIG,
  GOLDEN_WHEEL_WEDGES,
  REGULAR_WHEEL_WEDGES,
  TOPUP_GAMES,
  TOPUP_PACKAGES,
  VIP_RANKS,
  getVipRankMultiplier,
  getVipSpendStatus,
  validatePlayerUid,
} from './src/data/spinData.ts';
import { mergeRealUsersIntoTop100 } from './src/data/leaderboardData.ts';
import type {
  AdminActivityEntry,
  AnnouncementConfig,
  DynamicCatalogData,
  FlashSaleConfig,
  LeaderboardData,
  LiveWinnerItem,
  MysteryBoxItem,
  OrderRecord,
  OrderStatus,
  PaymentNumbersConfig,
  PromoBannerSlide,
  PromoCodeConfig,
  SavedPlayerProfile,
  SiteSettingsConfig,
  SmsPaymentRecord,
  SpinHistoryEntry,
  StoreSupportConfig,
  SupportMessage,
  TopUpGame,
  TopUpPackage,
  WalletDepositRequest,
  WonOffer,
} from './src/types/spin.ts';

interface ServerOrder extends OrderRecord {
  userIdentifier: string;
  userName: string;
}

interface SpinLogEntry {
  id: string;
  userName: string;
  userIdentifier: string;
  rewardTitle: string;
  code: string;
  source: string;
  createdAt: string;
}

interface UserRecord {
  identifier: string;
  name: string;
  spins: number;
  goldenSpins: number;
  scratchers: number;
  vipMultiplier: number;
  totalSpinsPerformed: number;
  walletBalanceBdt: number;
  lifetimeSpendBdt: number;
  lastSpinDate: string | null;
  lastDailyResetDate: string;
  streakCount: number;
  streakLastDate: string | null;
  streakUnlockedDate: string | null;
  referralCode: string;
  referredBy: string | null;
  referredCount: number;
  referralBonusEarned: number;
  firstOrderCompleted: boolean;
  boxes: MysteryBoxItem[];
  offers: WonOffer[];
  orders: ServerOrder[];
  walletRequests: WalletDepositRequest[];
  savedProfiles: SavedPlayerProfile[];
  spinHistory: SpinHistoryEntry[];
  stockWatchlist?: string[];
  createdAt: number;
}

interface UddoktaPayConfig {
  enabled: boolean;
  explicitlyDisabled?: boolean;
  baseUrl: string;
  apiKey: string;
}

interface UcbotPackageRule {
  mode: 'manual' | 'unipin' | 'shell';
  unipinCount?: number;
  shellPackage?: string;
}

interface UcbotConfig {
  enabled: boolean;
  explicitlyDisabled?: boolean;
  apiToken: string;
  shellCode: 'shell' | 'sgshell';
  shellUsername: string;
  shellPassword: string;
  shellAutocode: string;
  discordWebhookUrl?: string;
  packageRules: Record<string, UcbotPackageRule>;
}

interface UnipinVaultItem {
  id: string;
  packageId: string;
  code: string;
  status: 'Unused' | 'InProgress' | 'Used' | 'Failed';
  addedAt: string;
  usedByOrderId?: string;
  detail?: string;
}

interface UddoktaPaymentIntent {
  txRef: string;
  kind: 'wallet' | 'order';
  userIdentifier: string;
  userName: string;
  amountBdt: number;
  status: 'Pending' | 'Completed' | 'Cancelled' | 'Failed';
  returnHash?: string;
  invoiceId?: string;
  paymentMethod?: string;
  senderNumber?: string;
  transactionId?: string;
  fulfilledRefId?: string;
  createdAtMs: number;
  completedAt?: string;
  orderDraft?: {
    gameId?: string;
    gameName: string;
    packageId?: string;
    packageLabel: string;
    playerUid: string;
    originalPrice: number;
    discountSaved: number;
    finalPrice: number;
    bonusExtra?: string;
    appliedOfferId?: string;
    appliedOfferCode?: string;
    promoCodeUsed?: string;
    saveProfile?: { nickname?: string };
  };
}

interface SpinStoreDatabase {
  config: {
    regularWeights: Record<string, number>;
    goldenWeights: Record<string, number>;
    rules: {
      expiryHours: number;
      bigPercentThreshold: number;
      bigFlatThreshold: number;
      minOrderBdt: number;
      maxDiscountBdt: number;
    };
    paymentNumbers: PaymentNumbersConfig;
    support: StoreSupportConfig;
    walletCashbackPercent: number;
    flashSale: FlashSaleConfig;
    promoCodes: PromoCodeConfig[];
    catalog: DynamicCatalogData;
    announcement: AnnouncementConfig;
    banners: PromoBannerSlide[];
    siteSettings: SiteSettingsConfig;
    telegramBotToken: string;
    telegramChatId: string;
    telegramWebhookSecret: string;
    smsWebhookSecret: string;
    uddoktapay: UddoktaPayConfig;
    ucbot: UcbotConfig;
  };
  users: Record<string, UserRecord>;
  recentWinners: LiveWinnerItem[];
  spinsLog: SpinLogEntry[];
  ordersLog: ServerOrder[];
  walletDeposits: WalletDepositRequest[];
  smsPayments: SmsPaymentRecord[];
  uddoktaPayments: UddoktaPaymentIntent[];
  unipinVault: UnipinVaultItem[];
  activityLog: AdminActivityEntry[];
}

const DEFAULT_SITE_SETTINGS: SiteSettingsConfig = {
  siteName: 'Crazy_Top_Up (24)',
  logoUrl: 'Main logo.jpg',
  themeColor: '#2563eb',
  themeAccent: '#3b82f6',
  fontStyle: 'default',
  svgTitleStyle: 'none',
  heroBanners: [
    { id: 'hb-1', imageUrl: 'Banner 1.jpg', linkUrl: '', alt: 'Banner 1', active: true },
    { id: 'hb-2', imageUrl: 'Banner 2.jpg', linkUrl: '', alt: 'Banner 2', active: true },
    { id: 'hb-3', imageUrl: 'Banner 3.jpg', linkUrl: '', alt: 'Banner 3', active: true },
  ],
  popupActive: false,
  popupImageUrl: 'Notification.jpg',
  popupText:
    'সবথেকে কম দামে টপ করার জন্য সেরা ওয়েবসাইট\n১০০% বিশ্বস্ত ও দ্রুত ডেলিভারিতে\nঅর্ডার করুন নিশ্চিন্তে 🥰',
  telegramChannel: 'https://t.me/crazy_top_up_24',
  telegramGroup: '',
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
  productCards: [
    { id: 'ff-likes', title: 'FF Likes', imageUrl: 'FF LIKES.jpg' },
    { id: 'uid-topup', title: 'UID Topup (BD)', imageUrl: 'UID TOPUP (BD).jpg' },
    { id: 'weekly-monthly', title: 'Weekly/Monthly', imageUrl: 'WEEKLYMONTHLY.jpg' },
    { id: 'weekly-lite', title: 'Weekly Lite', imageUrl: 'WEEKLY LITE.jpg' },
    { id: 'level-up-pass', title: 'Level Up Pass', imageUrl: 'LEVEL UP PASS.jpg' },
    { id: 'indonesia-server', title: 'Indonesia Server', imageUrl: 'INDONESIA SERVER.jpg' },
    { id: 'guild-glory-bot', title: 'Guild Glory Bot', imageUrl: 'guild-glory-bot.png' },
    { id: 'uid-checker', title: 'UID Checker', imageUrl: 'uid checker.jpg' },
  ],
};

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'spin-store.json');

function getTodayBD(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
}

function getYesterdayBD(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(
    new Date(Date.now() - 86400000)
  );
}

function formatTimeBD(): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Dhaka',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date());
}

function buildDefaultDb(): SpinStoreDatabase {
  const regularWeights: Record<string, number> = {};
  REGULAR_WHEEL_WEDGES.forEach((w) => {
    regularWeights[w.id] = w.weight;
  });
  const goldenWeights: Record<string, number> = {};
  GOLDEN_WHEEL_WEDGES.forEach((w) => {
    goldenWeights[w.id] = w.weight;
  });

  return {
    config: {
      regularWeights,
      goldenWeights,
      rules: { ...DEFAULT_OFFER_RULES },
      paymentNumbers: { ...DEFAULT_PAYMENT_NUMBERS },
      support: { ...DEFAULT_SUPPORT_CONFIG },
      walletCashbackPercent: 3,
      flashSale: {
        active: false,
        title: '',
        extraPercent: 0,
        endsAt: null,
      },
      promoCodes: [],
      catalog: {
        games: TOPUP_GAMES.map((g) => ({ ...g })),
        packages: TOPUP_PACKAGES.map((p) => ({ ...p })),
      },
      announcement: {
        active: false,
        tagLabel: 'NOTICE',
        text: '',
      },
      banners: [],
      siteSettings: JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)) as SiteSettingsConfig,
      telegramBotToken: '',
      telegramChatId: '',
      telegramWebhookSecret: crypto.randomBytes(16).toString('hex'),
      smsWebhookSecret: crypto.randomBytes(16).toString('hex'),
      uddoktapay: {
        enabled: false,
        explicitlyDisabled: false,
        baseUrl: '',
        apiKey: '',
      },
      ucbot: {
        enabled: false,
        explicitlyDisabled: false,
        apiToken: '',
        shellCode: 'shell',
        shellUsername: '',
        shellPassword: '',
        shellAutocode: '',
        discordWebhookUrl: '',
        packageRules: {},
      },
    },
    users: {},
    recentWinners: [
      { id: 'seed-1', userName: 'Sakib', rewardTitle: '৳50 Voucher', timeLabel: '2m ago' },
      { id: 'seed-2', userName: 'Nabil', rewardTitle: '25% OFF', timeLabel: '5m ago' },
      { id: 'seed-3', userName: 'Tanvir', rewardTitle: '+35% Bonus', timeLabel: '9m ago' },
      { id: 'seed-4', userName: 'Rafi', rewardTitle: '৳100 Voucher', timeLabel: '14m ago' },
    ],
    spinsLog: [],
    ordersLog: [],
    walletDeposits: [],
    smsPayments: [],
    uddoktaPayments: [],
    unipinVault: [],
    activityLog: [],
  };
}

function loadDb(): SpinStoreDatabase {
  const defaults = buildDefaultDb();
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DB_PATH)) {
      fs.writeFileSync(DB_PATH, JSON.stringify(defaults, null, 2), 'utf8');
      return defaults;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SpinStoreDatabase>;
    const cfg = parsed.config ?? defaults.config;
    return {
      config: {
        regularWeights: { ...defaults.config.regularWeights, ...(cfg.regularWeights || {}) },
        goldenWeights: { ...defaults.config.goldenWeights, ...(cfg.goldenWeights || {}) },
        rules: { ...defaults.config.rules, ...(cfg.rules || {}) },
        paymentNumbers: { ...defaults.config.paymentNumbers, ...(cfg.paymentNumbers || {}) },
        support: { ...defaults.config.support, ...(cfg.support || {}) },
        walletCashbackPercent:
          typeof cfg.walletCashbackPercent === 'number'
            ? cfg.walletCashbackPercent
            : defaults.config.walletCashbackPercent,
        flashSale: cfg.flashSale ? { ...defaults.config.flashSale, ...cfg.flashSale } : defaults.config.flashSale,
        promoCodes: Array.isArray(cfg.promoCodes) ? cfg.promoCodes : defaults.config.promoCodes,
        catalog: (() => {
          const legacyIds = new Set(['8ball', 'freefire', 'pubg', 'mlbb']);
          const cat =
            cfg.catalog && Array.isArray(cfg.catalog.games) && Array.isArray(cfg.catalog.packages)
              ? {
                  games: cfg.catalog.games.filter((g) => g && !legacyIds.has(g.id)),
                  packages: cfg.catalog.packages.filter((p) => p && !legacyIds.has(p.gameId)),
                }
              : defaults.config.catalog;
          TOPUP_GAMES.forEach((g) => {
            if (!cat.games.some((eg) => eg && eg.id === g.id)) {
              cat.games.push({ ...g });
            }
          });
          TOPUP_PACKAGES.forEach((pk) => {
            if (!cat.packages.some((ep) => ep && ep.id === pk.id)) {
              cat.packages.push({ ...pk });
            }
          });
          return cat;
        })(),
        announcement:
          cfg.announcement && typeof cfg.announcement.text === 'string'
            ? { ...defaults.config.announcement, ...cfg.announcement }
            : defaults.config.announcement,
        banners:
          Array.isArray(cfg.banners) && cfg.banners.length > 0
            ? cfg.banners
            : defaults.config.banners,
        siteSettings:
          cfg.siteSettings && typeof cfg.siteSettings === 'object'
            ? (() => {
                const mergedCards =
                  Array.isArray(cfg.siteSettings.productCards) && cfg.siteSettings.productCards.length > 0
                    ? [...cfg.siteSettings.productCards]
                    : [...DEFAULT_SITE_SETTINGS.productCards];
                DEFAULT_SITE_SETTINGS.productCards.forEach((defCard) => {
                  if (!mergedCards.some((pc) => pc && pc.id === defCard.id)) {
                    mergedCards.push({ ...defCard });
                  }
                });
                return {
                  ...DEFAULT_SITE_SETTINGS,
                  ...cfg.siteSettings,
                  heroBanners:
                    Array.isArray(cfg.siteSettings.heroBanners) && cfg.siteSettings.heroBanners.length > 0
                      ? cfg.siteSettings.heroBanners
                      : DEFAULT_SITE_SETTINGS.heroBanners,
                  productCards: mergedCards,
                };
              })()
            : (JSON.parse(JSON.stringify(DEFAULT_SITE_SETTINGS)) as SiteSettingsConfig),
        telegramBotToken: typeof cfg.telegramBotToken === 'string' ? cfg.telegramBotToken : '',
        telegramChatId: typeof cfg.telegramChatId === 'string' ? cfg.telegramChatId : '',
        telegramWebhookSecret:
          typeof cfg.telegramWebhookSecret === 'string' && cfg.telegramWebhookSecret.trim().length >= 16
            ? cfg.telegramWebhookSecret.trim()
            : defaults.config.telegramWebhookSecret,
        smsWebhookSecret:
          typeof cfg.smsWebhookSecret === 'string' && cfg.smsWebhookSecret.trim().length >= 8
            ? cfg.smsWebhookSecret.trim()
            : defaults.config.smsWebhookSecret,
        uddoktapay:
          cfg.uddoktapay && typeof cfg.uddoktapay === 'object'
            ? {
                enabled: Boolean(cfg.uddoktapay.enabled),
                explicitlyDisabled: Boolean(cfg.uddoktapay.explicitlyDisabled),
                baseUrl:
                  typeof cfg.uddoktapay.baseUrl === 'string' ? cfg.uddoktapay.baseUrl.trim() : '',
                apiKey:
                  typeof cfg.uddoktapay.apiKey === 'string' ? cfg.uddoktapay.apiKey.trim() : '',
              }
            : defaults.config.uddoktapay,
        ucbot:
          cfg.ucbot && typeof cfg.ucbot === 'object'
            ? {
                enabled: Boolean(cfg.ucbot.enabled),
                explicitlyDisabled: Boolean(cfg.ucbot.explicitlyDisabled),
                apiToken: typeof cfg.ucbot.apiToken === 'string' ? cfg.ucbot.apiToken.trim() : '',
                shellCode: cfg.ucbot.shellCode === 'sgshell' ? 'sgshell' : 'shell',
                shellUsername:
                  typeof cfg.ucbot.shellUsername === 'string' ? cfg.ucbot.shellUsername.trim() : '',
                shellPassword:
                  typeof cfg.ucbot.shellPassword === 'string' ? cfg.ucbot.shellPassword : '',
                shellAutocode:
                  typeof cfg.ucbot.shellAutocode === 'string' ? cfg.ucbot.shellAutocode.trim() : '',
                discordWebhookUrl:
                  typeof cfg.ucbot.discordWebhookUrl === 'string'
                    ? cfg.ucbot.discordWebhookUrl.trim()
                    : '',
                packageRules:
                  cfg.ucbot.packageRules && typeof cfg.ucbot.packageRules === 'object'
                    ? cfg.ucbot.packageRules
                    : {},
              }
            : defaults.config.ucbot,
      },
      users: parsed.users && typeof parsed.users === 'object' ? parsed.users : {},
      recentWinners: Array.isArray(parsed.recentWinners)
        ? parsed.recentWinners.map((w) => ({
            ...w,
            rewardTitle: String(w.rewardTitle || '').replace(/ভাউচার/g, 'Voucher'),
          }))
        : defaults.recentWinners,
      spinsLog: Array.isArray(parsed.spinsLog) ? parsed.spinsLog : [],
      ordersLog: Array.isArray(parsed.ordersLog) ? parsed.ordersLog : [],
      walletDeposits: Array.isArray(parsed.walletDeposits) ? parsed.walletDeposits : [],
      smsPayments: Array.isArray(parsed.smsPayments) ? parsed.smsPayments : [],
      uddoktaPayments: Array.isArray(parsed.uddoktaPayments) ? parsed.uddoktaPayments : [],
      unipinVault: Array.isArray(parsed.unipinVault) ? parsed.unipinVault : [],
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
    };
  } catch {
    return defaults;
  }
}

function saveDb(db: SpinStoreDatabase): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed saving spin-store.json:', err);
  }
}

function normalizeTrxId(raw?: string): string {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

function findDuplicateTrxId(
  db: SpinStoreDatabase,
  trxRaw?: string
): { type: 'order' | 'deposit'; refId: string } | null {
  const trxClean = normalizeTrxId(trxRaw);
  if (!trxClean) return null;
  const dupOrder = db.ordersLog.find(
    (o) => o.status !== 'Rejected' && normalizeTrxId(o.trxId) === trxClean
  );
  if (dupOrder) return { type: 'order', refId: dupOrder.id };
  const dupDep = db.walletDeposits.find(
    (d) => d.status !== 'Rejected' && normalizeTrxId(d.trxId) === trxClean
  );
  if (dupDep) return { type: 'deposit', refId: dupDep.id };
  return null;
}

function getSmsWebhookSecret(db: SpinStoreDatabase): string {
  const envSec = (process.env.SMS_WEBHOOK_SECRET || '').trim();
  if (envSec.length >= 8) return envSec;
  return (db.config.smsWebhookSecret || '').trim();
}

function timingSafeEqualsStr(a: string, b: string): boolean {
  if (!a || !b) return false;
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function verifySmsWebhookSecret(req: Request, db: SpinStoreDatabase): boolean {
  const expected = getSmsWebhookSecret(db);
  if (!expected) return false;
  const authHdr = String(req.header('authorization') || '');
  const bearer = authHdr.toLowerCase().startsWith('bearer ') ? authHdr.slice(7).trim() : '';
  const bodySecret =
    req.body && typeof (req.body as { secret?: unknown }).secret === 'string'
      ? String((req.body as { secret?: string }).secret).trim()
      : '';
  const candidate = (req.header('x-webhook-key') || bearer || bodySecret || '').trim();
  return timingSafeEqualsStr(candidate, expected);
}

function isDisallowedPrivateHost(hostnameRaw: string): boolean {
  const host = hostnameRaw.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  if (/^(fc|fd|fe80):/i.test(host)) return true;
  return false;
}

function validateUddoktaBaseUrl(rawUrl?: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    if (parsed.username || parsed.password) return '';
    if (isDisallowedPrivateHost(parsed.hostname)) return '';
    const cleanPath = parsed.pathname
      .replace(/\/+$/, '')
      .replace(/\/api(?:\/checkout-v2|\/verify-payment)?$/i, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return '';
  }
}

function getUddoktaCredentials(db: SpinStoreDatabase): {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  envManaged: boolean;
} {
  const envKey = (process.env.UDDOKTAPAY_API_KEY || '').trim();
  const envBase = (process.env.UDDOKTAPAY_BASE_URL || '').trim();
  const dbCfg = db.config.uddoktapay || {
    enabled: false,
    explicitlyDisabled: false,
    baseUrl: '',
    apiKey: '',
  };
  const apiKey = envKey || String(dbCfg.apiKey || '').trim();
  const baseUrl = validateUddoktaBaseUrl(envBase || dbCfg.baseUrl || '');
  const envManaged = Boolean(envKey || envBase);
  const configured = Boolean(apiKey && baseUrl);
  const enabled =
    configured &&
    (envManaged ? dbCfg.explicitlyDisabled !== true : Boolean(dbCfg.enabled));
  return { enabled, baseUrl, apiKey, envManaged };
}

function isUddoktaReady(db: SpinStoreDatabase): boolean {
  return getUddoktaCredentials(db).enabled;
}

function sanitizeReturnHash(raw?: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  return /^#[a-zA-Z0-9_-]{1,40}$/.test(s) ? s : '';
}

function getSafeRequestOrigin(req: Request): string {
  const envUrl = String(process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (envUrl && /^https?:\/\/[^/]+$/i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
    return envUrl;
  }
  const proto = String(req.header('x-forwarded-proto') || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const host = String(req.header('x-forwarded-host') || req.get('host') || 'localhost:3000')
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

function parseMobileBankingSms(payload: {
  sender?: unknown;
  from?: unknown;
  phone?: unknown;
  address?: unknown;
  text?: unknown;
  message?: unknown;
  body?: unknown;
  msg?: unknown;
  sms?: unknown;
  content?: unknown;
  provider?: unknown;
  amount?: unknown;
  trxId?: unknown;
}): {
  ok: boolean;
  error?: string;
  provider: SmsPaymentRecord['provider'];
  amountBdt: number;
  trxId: string;
  sender: string;
  rawText: string;
} {
  const rawSender = String(
    payload.sender ?? payload.from ?? payload.phone ?? payload.address ?? ''
  )
    .trim()
    .slice(0, 64);
  const rawText = String(
    payload.text ?? payload.msg ?? payload.message ?? payload.body ?? payload.sms ?? payload.content ?? ''
  )
    .trim()
    .slice(0, 1000);
  const combined = `${rawSender} ${rawText}`.toLowerCase();

  const explicitProv = String(payload.provider || '').trim().toLowerCase();
  let provider: SmsPaymentRecord['provider'] = 'Unknown';
  if (explicitProv.includes('bkash') || combined.includes('bkash') || combined.includes('b-kash') || combined.includes('বিকাশ')) {
    provider = 'bKash';
  } else if (explicitProv.includes('nagad') || combined.includes('nagad') || combined.includes('নগদ')) {
    provider = 'Nagad';
  } else if (explicitProv.includes('rocket') || combined.includes('rocket') || combined.includes('16216') || combined.includes('dbbl') || combined.includes('রকেট')) {
    provider = 'Rocket';
  } else if (explicitProv.includes('upay') || combined.includes('upay') || combined.includes('উপায়') || combined.includes('উপায়')) {
    provider = 'Upay';
  }

  let trxId = normalizeTrxId(typeof payload.trxId === 'string' ? payload.trxId : '');
  if (!trxId && rawText) {
    const trxMatch = rawText.match(/(?:TrxID|TxnID|TxnId|Transaction\s*ID|Trans\s*ID|Ref)\s*[:#\-]?\s*([A-Z0-9]{5,20})/i);
    if (trxMatch && trxMatch[1]) {
      trxId = normalizeTrxId(trxMatch[1]);
    }
  }

  let amountNum = Number(payload.amount);
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    const primaryAmt =
      rawText.match(/(?:received|cash\s*in|payment(?:\s*of)?|send\s*money|amount\s*[:\-]?)\s*(?:tk\.?|bdt|৳)?\s*([\d,]{1,10}(?:\.\d{1,2})?)/i) ||
      rawText.match(/(?:tk\.?|bdt|৳)\s*([\d,]{1,10}(?:\.\d{1,2})?)/i) ||
      rawText.match(/([\d,]{1,10}(?:\.\d{1,2})?)\s*(?:tk|bdt|টাকা)/i);
    if (primaryAmt && primaryAmt[1]) {
      amountNum = Number(primaryAmt[1].replace(/,/g, ''));
    }
  }
  const amountBdt = Number.isFinite(amountNum) && amountNum > 0 ? Math.round(amountNum) : 0;

  let senderPhone = rawSender;
  const phoneMatch = rawText.match(/(?:from|sender|a\/c)\s*[:\-]?\s*(01\d{9}|\+?8801\d{9})/i);
  if (phoneMatch && phoneMatch[1]) {
    senderPhone = phoneMatch[1];
  }

  if (!trxId || trxId.length < 4) {
    return { ok: false, error: 'Could not extract a valid TrxID from SMS payload.', provider, amountBdt, trxId: '', sender: senderPhone || 'SMS', rawText };
  }
  if (amountBdt < 10) {
    return { ok: false, error: 'Could not extract a valid payment amount (>= ৳10) from SMS.', provider, amountBdt: 0, trxId, sender: senderPhone || 'SMS', rawText };
  }

  return {
    ok: true,
    provider,
    amountBdt,
    trxId,
    sender: senderPhone || provider,
    rawText: rawText || `${provider} Tk ${amountBdt} TrxID ${trxId}`,
  };
}

function tryAutoMatchSmsWithPending(
  db: SpinStoreDatabase,
  sms: SmsPaymentRecord
): {
  matchedType: 'deposit' | 'order';
  refId: string;
  userName: string;
  amountBdt: number;
  matchedOrder?: ServerOrder;
} | null {
  if (sms.status !== 'Unused') return null;

  const pendingDep = db.walletDeposits.find(
    (d) =>
      d.status === 'Pending' &&
      normalizeTrxId(d.trxId) === sms.trxId &&
      Math.round(Number(d.amountBdt)) === Math.round(sms.amountBdt)
  );
  if (pendingDep) {
    pendingDep.status = 'Approved';
    pendingDep.autoMatched = true;
    const owner = db.users[pendingDep.userIdentifier.toLowerCase()];
    if (owner) {
      owner.walletBalanceBdt = (owner.walletBalanceBdt || 0) + pendingDep.amountBdt;
      const rItem = (owner.walletRequests || []).find((r) => r.id === pendingDep.id);
      if (rItem) {
        rItem.status = 'Approved';
        rItem.autoMatched = true;
      }
    }
    sms.status = 'Matched';
    sms.matchedRefId = pendingDep.id;
    logActivity(
      db,
      'Auto-Approved via SMS',
      `${pendingDep.id} · ৳${pendingDep.amountBdt} (${sms.provider}, TrxID: ${sms.trxId}) credited automatically to ${pendingDep.userName}`,
      'success',
      'SMS Auto-Matcher'
    );
    return { matchedType: 'deposit', refId: pendingDep.id, userName: pendingDep.userName, amountBdt: pendingDep.amountBdt };
  }

  const pendingOrd = db.ordersLog.find(
    (o) =>
      o.status === 'Pending' &&
      o.trxId &&
      normalizeTrxId(o.trxId) === sms.trxId &&
      Math.round(Number(o.finalPrice)) === Math.round(sms.amountBdt)
  );
  if (pendingOrd) {
    pendingOrd.status = 'Processing';
    pendingOrd.autoMatched = true;
    const owner = db.users[pendingOrd.userIdentifier.toLowerCase()];
    if (owner) {
      const uOrd = owner.orders.find((o) => o.id === pendingOrd.id);
      if (uOrd) {
        uOrd.status = 'Processing';
        uOrd.autoMatched = true;
      }
    }
    sms.status = 'Matched';
    sms.matchedRefId = pendingOrd.id;
    logActivity(
      db,
      'Order Verified via SMS',
      `${pendingOrd.id} · ৳${pendingOrd.finalPrice} (${sms.provider}, TrxID: ${sms.trxId}) moved to Processing automatically`,
      'success',
      'SMS Auto-Matcher'
    );
    return {
      matchedType: 'order',
      refId: pendingOrd.id,
      userName: pendingOrd.userName,
      amountBdt: pendingOrd.finalPrice,
      matchedOrder: pendingOrd,
    };
  }

  return null;
}

const UCBOT_API_BASE = 'https://ffapi.ucbot.net';

function maskVoucherCode(code: string): string {
  const clean = String(code || '').trim();
  if (clean.length <= 8) return '••••' + clean.slice(-3);
  return clean.slice(0, 5) + '••••' + clean.slice(-4);
}

function validateDiscordWebhookUrl(raw: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:') return '';
    const host = u.hostname.toLowerCase();
    if (host !== 'discord.com' && host !== 'discordapp.com') return '';
    if (!/^\/api\/webhooks\/\d{10,25}\/[A-Za-z0-9._-]{20,140}$/.test(u.pathname)) return '';
    return u.toString();
  } catch {
    return '';
  }
}

function getUcbotCredentials(db: SpinStoreDatabase): {
  enabled: boolean;
  apiToken: string;
  envManaged: boolean;
  shellCode: 'shell' | 'sgshell';
  shellUsername: string;
  shellPassword: string;
  shellAutocode: string;
  discordWebhookUrl: string;
  packageRules: Record<string, UcbotPackageRule>;
} {
  const envToken = (process.env.UCBOT_API_TOKEN || '').trim();
  const cfg = db.config.ucbot || {
    enabled: false,
    explicitlyDisabled: false,
    apiToken: '',
    shellCode: 'shell' as const,
    shellUsername: '',
    shellPassword: '',
    shellAutocode: '',
    discordWebhookUrl: '',
    packageRules: {},
  };
  const apiToken = envToken || String(cfg.apiToken || '').trim();
  const envManaged = Boolean(envToken);
  const configured = Boolean(apiToken);
  const enabled = configured && (envManaged ? cfg.explicitlyDisabled !== true : Boolean(cfg.enabled));
  return {
    enabled,
    apiToken,
    envManaged,
    shellCode: cfg.shellCode === 'sgshell' ? 'sgshell' : 'shell',
    shellUsername: String(cfg.shellUsername || '').trim(),
    shellPassword: String(cfg.shellPassword || ''),
    shellAutocode: String(cfg.shellAutocode || '').trim(),
    discordWebhookUrl: validateDiscordWebhookUrl(String(cfg.discordWebhookUrl || '')),
    packageRules: cfg.packageRules && typeof cfg.packageRules === 'object' ? cfg.packageRules : {},
  };
}

function getPublicAutoOrderBotMeta(db: SpinStoreDatabase): {
  enabled: boolean;
  autoPackageIds: string[];
} {
  const c = getUcbotCredentials(db);
  if (!c.enabled) return { enabled: false, autoPackageIds: [] };
  const autoPackageIds = Object.entries(c.packageRules)
    .filter(([, rule]) => rule && rule.mode !== 'manual')
    .map(([id]) => id);
  return {
    enabled: true,
    autoPackageIds,
  };
}

function sanitizeUcbotForAdmin(db: SpinStoreDatabase) {
  const c = getUcbotCredentials(db);
  return {
    enabled: c.enabled,
    hasApiToken: Boolean(c.apiToken),
    envManaged: c.envManaged,
    shellCode: c.shellCode,
    shellUsername: c.shellUsername,
    hasShellPassword: Boolean(c.shellPassword),
    hasShellAutocode: Boolean(c.shellAutocode),
    hasDiscordWebhook: Boolean(c.discordWebhookUrl),
    packageRules: c.packageRules,
  };
}

async function sendDiscordAlert(
  db: SpinStoreDatabase,
  opts: { title: string; description: string; color?: number }
): Promise<{ ok: boolean; error?: string }> {
  const creds = getUcbotCredentials(db);
  if (!creds.discordWebhookUrl) {
    return { ok: false, error: 'Discord Webhook URL is not configured.' };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const resp = await fetch(creds.discordWebhookUrl, {
      method: 'POST',
      signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'FF Auto Order Bot',
        embeds: [
          {
            title: opts.title.slice(0, 200),
            description: opts.description.slice(0, 1800),
            color: opts.color ?? 0x14b8a6,
            timestamp: new Date().toISOString(),
          },
        ],
      }),
    });
    if (!resp.ok) return { ok: false, error: `Discord HTTP ${resp.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Discord webhook error' };
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeVaultForAdmin(db: SpinStoreDatabase) {
  const vault = Array.isArray(db.unipinVault) ? db.unipinVault : [];
  const stockByPackage: Record<string, number> = {};
  for (const item of vault) {
    if (item && item.status === 'Unused' && item.packageId) {
      stockByPackage[item.packageId] = (stockByPackage[item.packageId] || 0) + 1;
    }
  }
  return {
    stockByPackage,
    items: vault.slice(0, 120).map((item) => ({
      id: item.id,
      packageId: item.packageId,
      maskedCode: maskVoucherCode(item.code),
      status: item.status,
      addedAt: item.addedAt,
      usedByOrderId: item.usedByOrderId,
      detail: item.detail,
    })),
  };
}

function resolveOrderPackageRule(
  db: SpinStoreDatabase,
  ord: ServerOrder
): { packageId: string; rule: UcbotPackageRule } | null {
  const c = getUcbotCredentials(db);
  let pkgId = String(ord.packageId || '').trim();
  if (!pkgId) {
    const cleanLbl = String(ord.packageLabel || '').trim();
    const matchedPkg = (db.config.catalog?.packages || []).find(
      (pk) => pk && pk.amountLabel && cleanLbl.indexOf(pk.amountLabel) === 0
    );
    if (matchedPkg) pkgId = matchedPkg.id;
  }
  if (!pkgId) return null;
  const rule = c.packageRules[pkgId];
  if (!rule || rule.mode === 'manual') return null;
  return { packageId: pkgId, rule };
}

function syncOrderFieldsToOwner(db: SpinStoreDatabase, ord: ServerOrder): void {
  const owner = db.users[String(ord.userIdentifier || '').toLowerCase()];
  if (!owner) return;
  const uOrd = (owner.orders || []).find((o) => o.id === ord.id);
  if (uOrd) {
    uOrd.status = ord.status;
    uOrd.autoMatched = ord.autoMatched;
    uOrd.autoDeliveryStatus = ord.autoDeliveryStatus;
    uOrd.autoDeliveryNote = ord.autoDeliveryNote;
    uOrd.deliveredNickname = ord.deliveredNickname;
    if (ord.packageId) uOrd.packageId = ord.packageId;
  }
}

async function tryAutoDeliverOrder(
  db: SpinStoreDatabase,
  ord: ServerOrder,
  actor = 'UcBot Auto-Delivery'
): Promise<{ attempted: boolean; delivered: boolean; error?: string }> {
  const creds = getUcbotCredentials(db);
  if (!creds.enabled || !creds.apiToken) {
    return { attempted: false, delivered: false, error: 'UCBOT_DISABLED' };
  }
  if (ord.autoDeliveryStatus === 'InProgress' || ord.autoDeliveryStatus === 'Delivered') {
    return { attempted: false, delivered: ord.autoDeliveryStatus === 'Delivered', error: 'ALREADY_HANDLED' };
  }
  const resolved = resolveOrderPackageRule(db, ord);
  if (!resolved) {
    return { attempted: false, delivered: false, error: 'NO_AUTO_RULE' };
  }
  const cleanUid = String(ord.playerUid || '').trim();
  if (!/^\d{5,15}$/.test(cleanUid)) {
    ord.autoDeliveryStatus = 'Failed';
    ord.autoDeliveryNote = 'Invalid FF UID format for auto-delivery';
    syncOrderFieldsToOwner(db, ord);
    saveDb(db);
    return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
  }

  const { packageId, rule } = resolved;
  ord.packageId = packageId;

  if (rule.mode === 'unipin') {
    if (!Array.isArray(db.unipinVault)) db.unipinVault = [];
    const needed = Math.max(1, Math.min(5, Math.round(Number(rule.unipinCount) || 1)));
    const unused = db.unipinVault.filter((v) => v.packageId === packageId && v.status === 'Unused');
    if (unused.length < needed) {
      ord.autoDeliveryStatus = 'Failed';
      ord.autoDeliveryNote = `UniPin Stock Low (Need ${needed}, Available ${unused.length})`;
      syncOrderFieldsToOwner(db, ord);
      logActivity(
        db,
        'Auto-Delivery Stock Empty',
        `${ord.id} (${ord.packageLabel}) paused — ${ord.autoDeliveryNote}`,
        'warning',
        actor
      );
      saveDb(db);
      return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
    }

    const claimed = unused.slice(0, needed);
    for (const item of claimed) {
      item.status = 'InProgress';
      item.usedByOrderId = ord.id;
    }
    ord.autoDeliveryStatus = 'InProgress';
    ord.autoDeliveryNote = `Redeeming ${needed} UniPin code(s)...`;
    syncOrderFieldsToOwner(db, ord);
    saveDb(db);

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20000);
    let data: Record<string, unknown> = {};
    let httpOk = false;
    let httpStatus = 0;
    try {
      const resp = await fetch(`${UCBOT_API_BASE}/topup-sync`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: creds.apiToken,
        },
        body: JSON.stringify({
          orderid: ord.id,
          playerid: cleanUid,
          code: claimed.map((c) => c.code).join(','),
        }),
      });
      httpOk = resp.ok;
      httpStatus = resp.status;
      data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
    } catch (err) {
      for (const item of claimed) {
        item.status = 'Unused';
        delete item.usedByOrderId;
      }
      ord.autoDeliveryStatus = 'Failed';
      ord.autoDeliveryNote = err instanceof Error ? `Network Error: ${err.message}` : 'Network Error';
      syncOrderFieldsToOwner(db, ord);
      logActivity(db, 'Auto-Delivery Failed', `${ord.id}: ${ord.autoDeliveryNote}`, 'danger', actor);
      saveDb(db);
      return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
    } finally {
      clearTimeout(timer);
    }

    const errText = String(data.error || data.message || '').trim();
    const batch = Array.isArray(data.batch)
      ? (data.batch as Array<{ uc?: string; ok?: boolean; detail?: string }>)
      : [];

    if (!httpOk || data.status === 'error' || (errText && batch.length === 0)) {
      for (const item of claimed) {
        item.status = 'Unused';
        delete item.usedByOrderId;
      }
      ord.autoDeliveryStatus = 'Failed';
      ord.autoDeliveryNote = errText || `UcBot HTTP ${httpStatus}`;
      syncOrderFieldsToOwner(db, ord);
      logActivity(db, 'Auto-Delivery Rejected', `${ord.id}: ${ord.autoDeliveryNote}`, 'warning', actor);
      saveDb(db);
      return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
    }

    let okCount = 0;
    let failDetails: string[] = [];
    if (batch.length > 0) {
      claimed.forEach((item, idx) => {
        const bItem = batch[idx];
        if (bItem && bItem.ok) {
          item.status = 'Used';
          item.detail = String(bItem.detail || 'Success');
          okCount += 1;
        } else {
          const det = String((bItem && bItem.detail) || 'Failed');
          if (/invalid player|bd region/i.test(det)) {
            item.status = 'Unused';
            delete item.usedByOrderId;
          } else {
            item.status = 'Failed';
            item.detail = det;
          }
          failDetails.push(det);
        }
      });
    } else if (data.status === 'success') {
      claimed.forEach((item) => {
        item.status = 'Used';
        item.detail = 'Success';
        okCount += 1;
      });
    }

    const nick = String(data.username || '').trim().slice(0, 48);
    if (okCount === claimed.length && failDetails.length === 0) {
      ord.status = 'Completed';
      ord.autoDeliveryStatus = 'Delivered';
      if (nick) ord.deliveredNickname = nick;
      ord.autoDeliveryNote = `Auto-Delivered via UniPin${nick ? ` (${nick})` : ''}`;
      syncOrderFieldsToOwner(db, ord);
      logActivity(
        db,
        'Auto-Delivered Diamonds',
        `${ord.id} · ${ord.packageLabel} → UID ${ord.playerUid}${nick ? ` (${nick})` : ''}`,
        'success',
        actor
      );
      saveDb(db);
      await sendTelegram(
        db,
        `🚀 <b>Auto-Delivered Complete!</b>\n🆔 Order: <code>${ord.id}</code>\n🎮 Player: <b>${nick || ord.playerUid}</b> (<code>${ord.playerUid}</code>)\n📦 Package: ${ord.packageLabel}\n💰 Paid: <b>৳${ord.finalPrice}</b> (${ord.paymentMethod})`
      );
      await sendDiscordAlert(db, {
        title: `🚀 Auto-Delivered · ${ord.id}`,
        description: `**Player:** ${nick || ord.playerUid} (\`${ord.playerUid}\`)\n**Package:** ${ord.packageLabel}\n**Paid:** ৳${ord.finalPrice} (${ord.paymentMethod})`,
        color: 0x10b981,
      });
      return { attempted: true, delivered: true };
    }

    ord.autoDeliveryStatus = 'Failed';
    ord.autoDeliveryNote = `Partial/Failed (${okCount}/${claimed.length} OK): ${failDetails.join(', ') || 'Check batch'}`;
    syncOrderFieldsToOwner(db, ord);
    logActivity(db, 'Auto-Delivery Partial', `${ord.id}: ${ord.autoDeliveryNote}`, 'danger', actor);
    saveDb(db);
    await sendDiscordAlert(db, {
      title: `⚠️ Auto-Delivery Paused · ${ord.id}`,
      description: `**Package:** ${ord.packageLabel}\n**UID:** \`${ord.playerUid}\`\n**Note:** ${ord.autoDeliveryNote}`,
      color: 0xf59e0b,
    });
    return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
  }

  // Mode: MY / SG Shell
  const shellPkg = String(rule.shellPackage || '').trim();
  if (!shellPkg || !creds.shellUsername || !creds.shellPassword || !creds.shellAutocode) {
    ord.autoDeliveryStatus = 'Failed';
    ord.autoDeliveryNote = 'Shell credentials or shell package code missing in Admin Panel';
    syncOrderFieldsToOwner(db, ord);
    saveDb(db);
    return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
  }

  ord.autoDeliveryStatus = 'InProgress';
  ord.autoDeliveryNote = `Sending ${creds.shellCode === 'sgshell' ? 'SG' : 'MY'} Shell (${shellPkg})...`;
  syncOrderFieldsToOwner(db, ord);
  saveDb(db);

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  let data: Record<string, unknown> = {};
  let httpOk = false;
  let httpStatus = 0;
  try {
    const resp = await fetch(`${UCBOT_API_BASE}/topup-sync`, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: creds.apiToken,
      },
      body: JSON.stringify({
        orderid: ord.id,
        playerid: cleanUid,
        code: creds.shellCode,
        package: shellPkg,
        username: creds.shellUsername,
        password: creds.shellPassword,
        autocode: creds.shellAutocode,
      }),
    });
    httpOk = resp.ok;
    httpStatus = resp.status;
    data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  } catch (err) {
    ord.autoDeliveryStatus = 'Failed';
    ord.autoDeliveryNote = err instanceof Error ? `Network Error: ${err.message}` : 'Network Error';
    syncOrderFieldsToOwner(db, ord);
    logActivity(db, 'Shell Auto-Delivery Failed', `${ord.id}: ${ord.autoDeliveryNote}`, 'danger', actor);
    saveDb(db);
    return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
  } finally {
    clearTimeout(timer);
  }

  if (httpOk && data.status === 'success' && !data.error) {
    const nick = String(data.username || '').trim().slice(0, 48);
    ord.status = 'Completed';
    ord.autoDeliveryStatus = 'Delivered';
    if (nick) ord.deliveredNickname = nick;
    ord.autoDeliveryNote = `Auto-Delivered via ${creds.shellCode === 'sgshell' ? 'SG' : 'MY'} Shell (${shellPkg})${nick ? ` · ${nick}` : ''}`;
    syncOrderFieldsToOwner(db, ord);
    logActivity(
      db,
      'Auto-Delivered Diamonds',
      `${ord.id} · ${ord.packageLabel} (${shellPkg}) → UID ${ord.playerUid}`,
      'success',
      actor
    );
    saveDb(db);
    await sendTelegram(
      db,
      `🚀 <b>Shell Auto-Delivered Complete!</b>\n🆔 Order: <code>${ord.id}</code>\n🎮 Player: <b>${nick || ord.playerUid}</b> (<code>${ord.playerUid}</code>)\n📦 Package: ${ord.packageLabel} (${shellPkg})\n💰 Paid: <b>৳${ord.finalPrice}</b> (${ord.paymentMethod})`
    );
    await sendDiscordAlert(db, {
      title: `🚀 Shell Auto-Delivered · ${ord.id}`,
      description: `**Player:** ${nick || ord.playerUid} (\`${ord.playerUid}\`)\n**Package:** ${ord.packageLabel} (${shellPkg})\n**Paid:** ৳${ord.finalPrice} (${ord.paymentMethod})`,
      color: 0x10b981,
    });
    return { attempted: true, delivered: true };
  }

  ord.autoDeliveryStatus = 'Failed';
  ord.autoDeliveryNote = String(data.error || data.message || `Shell HTTP ${httpStatus}`);
  syncOrderFieldsToOwner(db, ord);
  logActivity(db, 'Shell Auto-Delivery Failed', `${ord.id}: ${ord.autoDeliveryNote}`, 'warning', actor);
  saveDb(db);
  await sendDiscordAlert(db, {
    title: `⚠️ Shell Auto-Delivery Failed · ${ord.id}`,
    description: `**Package:** ${ord.packageLabel}\n**UID:** \`${ord.playerUid}\`\n**Error:** ${ord.autoDeliveryNote}`,
    color: 0xef4444,
  });
  return { attempted: true, delivered: false, error: ord.autoDeliveryNote };
}

let autoOrderQueueBusy = false;
async function processAutoOrderQueue(
  db: SpinStoreDatabase,
  includeFailed = false
): Promise<{ checked: number; delivered: number; failed: number }> {
  if (autoOrderQueueBusy) return { checked: 0, delivered: 0, failed: 0 };
  const creds = getUcbotCredentials(db);
  if (!creds.enabled || !creds.apiToken) return { checked: 0, delivered: 0, failed: 0 };
  autoOrderQueueBusy = true;
  let checked = 0;
  let delivered = 0;
  let failed = 0;
  try {
    const candidates = db.ordersLog
      .filter((o) => {
        if (!o || o.status !== 'Processing') return false;
        if (o.autoDeliveryStatus === 'Delivered' || o.autoDeliveryStatus === 'InProgress') return false;
        if (!includeFailed && o.autoDeliveryStatus === 'Failed') return false;
        return Boolean(resolveOrderPackageRule(db, o));
      })
      .slice(0, 6);
    for (const ord of candidates) {
      checked += 1;
      if (ord.autoDeliveryStatus === 'Failed') ord.autoDeliveryStatus = 'Pending';
      const resAuto = await tryAutoDeliverOrder(db, ord, includeFailed ? 'Admin Queue Run' : '24/7 Queue Worker');
      if (resAuto.delivered) delivered += 1;
      else if (resAuto.attempted) failed += 1;
    }
  } finally {
    autoOrderQueueBusy = false;
  }
  return { checked, delivered, failed };
}

async function ingestSmsPayment(
  db: SpinStoreDatabase,
  parsed: ReturnType<typeof parseMobileBankingSms>,
  actor = 'Android SMS Forwarder'
) {
  if (!Array.isArray(db.smsPayments)) db.smsPayments = [];
  const existing = db.smsPayments.find((s) => s.trxId === parsed.trxId);
  if (existing) {
    return { duplicate: true, sms: existing, matched: null };
  }

  const smsRecord: SmsPaymentRecord = {
    id: `SMS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
    provider: parsed.provider,
    amountBdt: parsed.amountBdt,
    trxId: parsed.trxId,
    sender: parsed.sender,
    rawText: parsed.rawText,
    status: 'Unused',
    receivedAt: `${getTodayBD()} ${formatTimeBD()}`,
    createdAtMs: Date.now(),
  };

  db.smsPayments.unshift(smsRecord);
  db.smsPayments = db.smsPayments.slice(0, 200);

  const matched = tryAutoMatchSmsWithPending(db, smsRecord);
  if (!matched) {
    logActivity(
      db,
      'SMS Received',
      `${smsRecord.provider} ৳${smsRecord.amountBdt} · TrxID ${smsRecord.trxId} stored (waiting for user checkout)`,
      'info',
      actor
    );
  }
  saveDb(db);

  if (matched) {
    if (matched.matchedType === 'order' && matched.matchedOrder) {
      const autoRes = await tryAutoDeliverOrder(db, matched.matchedOrder, 'SMS + Auto-Delivery');
      if (!autoRes.delivered) {
        await sendTelegram(
          db,
          `🤖 <b>Order Payment Verified via SMS!</b>\n🆔 Order: <code>${matched.refId}</code> → ${matched.matchedOrder.status}\n👤 User: ${matched.userName}\n📦 Package: ${matched.matchedOrder.packageLabel}\n🎯 UID: <code>${matched.matchedOrder.playerUid}</code>\n💰 Amount: <b>৳${matched.amountBdt}</b> (${smsRecord.provider})\n🧾 TrxID: <code>${smsRecord.trxId}</code>${
            autoRes.error && matched.matchedOrder.autoDeliveryStatus === 'Failed'
              ? `\n⚠️ Auto-Delivery: ${autoRes.error}`
              : ''
          }`,
          orderInlineMarkup(matched.refId)
        );
      }
    } else {
      await sendTelegram(
        db,
        `🤖 <b>Auto-Approved Wallet Deposit via SMS!</b>\n🆔 ID: <code>${matched.refId}</code>\n👤 User: ${matched.userName}\n💰 Amount: <b>৳${matched.amountBdt}</b> (${smsRecord.provider})\n🧾 TrxID: <code>${smsRecord.trxId}</code>`
      );
    }
  }

  return { duplicate: false, sms: smsRecord, matched };
}

function logActivity(
  db: SpinStoreDatabase,
  action: string,
  detail: string,
  level: AdminActivityEntry['level'] = 'info',
  actor = 'Admin'
): void {
  if (!Array.isArray(db.activityLog)) db.activityLog = [];
  db.activityLog.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    action,
    detail,
    level,
    actor,
    createdAt: `${getTodayBD()} ${formatTimeBD()}`,
  });
  db.activityLog = db.activityLog.slice(0, 120);
}

function genCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${out}`;
}

function genReferralCode(name: string): string {
  const clean = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'CRZY';
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${clean}${digits}`;
}

function getOrCreateUser(
  db: SpinStoreDatabase,
  identifierRaw: string,
  nameRaw?: string,
  referredByCode?: string
): UserRecord {
  const key = identifierRaw.trim().toLowerCase();
  const today = getTodayBD();
  let u = db.users[key];
  if (!u) {
    const cleanName = (nameRaw || identifierRaw.split('@')[0] || 'Player').trim();
    let referrerKey: string | null = null;
    if (referredByCode && referredByCode.trim()) {
      const codeUpper = referredByCode.trim().toUpperCase();
      const foundKey = Object.keys(db.users).find(
        (k) => db.users[k].referralCode?.toUpperCase() === codeUpper
      );
      if (foundKey && foundKey !== key) {
        referrerKey = foundKey;
      }
    }
    u = {
      identifier: identifierRaw.trim(),
      name: cleanName,
      spins: 1,
      goldenSpins: 0,
      scratchers: 0,
      vipMultiplier: 1,
      totalSpinsPerformed: 0,
      walletBalanceBdt: 0,
      lifetimeSpendBdt: 0,
      lastSpinDate: null,
      lastDailyResetDate: today,
      streakCount: 0,
      streakLastDate: null,
      streakUnlockedDate: null,
      referralCode: genReferralCode(cleanName),
      referredBy: referrerKey,
      referredCount: 0,
      referralBonusEarned: 0,
      firstOrderCompleted: false,
      boxes: [],
      offers: [],
      orders: [],
      walletRequests: [],
      savedProfiles: [],
      spinHistory: [],
      stockWatchlist: [],
      createdAt: Date.now(),
    };
    db.users[key] = u;
  } else {
    if (nameRaw && nameRaw.trim()) {
      u.name = nameRaw.trim();
    }
    if (u.lastDailyResetDate !== today) {
      u.spins = Math.max(1, u.spins);
      u.lastDailyResetDate = today;
    }
    if (!Array.isArray(u.savedProfiles)) u.savedProfiles = [];
    if (!Array.isArray(u.walletRequests)) u.walletRequests = [];
    if (!Array.isArray(u.spinHistory)) u.spinHistory = [];
    if (!Array.isArray(u.boxes)) u.boxes = [];
    if (!Array.isArray(u.offers)) u.offers = [];
    if (!Array.isArray(u.orders)) u.orders = [];
    if (!Array.isArray(u.stockWatchlist)) u.stockWatchlist = [];
  }
  return u;
}

function buildOffer(
  db: SpinStoreDatabase,
  opts: {
    code: string;
    title: string;
    description: string;
    rewardType: WonOffer['rewardType'];
    value: number;
    source: WonOffer['source'];
  }
): WonOffer {
  const r = db.config.rules;
  const isBig =
    (opts.rewardType === 'percent_discount' && opts.value >= r.bigPercentThreshold) ||
    (opts.rewardType === 'flat_discount' && opts.value >= r.bigFlatThreshold);
  return {
    id: `offer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    code: opts.code,
    title: opts.title,
    description: opts.description,
    rewardType: opts.rewardType,
    value: opts.value,
    wonAt: formatTimeBD(),
    source: opts.source,
    used: false,
    minOrderBdt: isBig ? r.minOrderBdt : 0,
    maxDiscountBdt: isBig && opts.rewardType !== 'bonus_percent' ? r.maxDiscountBdt : 0,
    expiresAt: Date.now() + r.expiryHours * 3600000,
  };
}

function buildLeaderboard(db: SpinStoreDatabase): LeaderboardData {
  const users = Object.values(db.users);
  const nowMs = Date.now();
  const weekCutoff = nowMs - 7 * 24 * 60 * 60 * 1000;
  const monthCutoff = nowMs - 30 * 24 * 60 * 60 * 1000;

  const weeklyReal: Array<{ name: string; metricValue: number }> = [];
  const monthlyReal: Array<{ name: string; metricValue: number }> = [];
  const lifetimeReal: Array<{ name: string; metricValue: number }> = [];

  for (const u of users) {
    const cleanName = (u.name || '').trim();
    if (!cleanName) continue;
    let weekSum = 0;
    let monthSum = 0;
    let orderSum = 0;

    for (const o of u.orders || []) {
      if (!o || o.status === 'Rejected') continue;
      const price = Math.max(0, Number(o.finalPrice || 0));
      orderSum += price;
      const ordTs = Date.parse(o.createdAt || '');
      if (!Number.isNaN(ordTs)) {
        if (ordTs >= weekCutoff) weekSum += price;
        if (ordTs >= monthCutoff) monthSum += price;
      } else {
        weekSum += price;
        monthSum += price;
      }
    }

    const totalLifetime = Math.max(Number(u.lifetimeSpendBdt || 0), orderSum);
    if (totalLifetime > 0) {
      lifetimeReal.push({ name: cleanName, metricValue: totalLifetime });
    }
    if (monthSum > 0) {
      monthlyReal.push({ name: cleanName, metricValue: monthSum });
    } else if (totalLifetime > 0) {
      monthlyReal.push({ name: cleanName, metricValue: totalLifetime });
    }
    if (weekSum > 0) {
      weeklyReal.push({ name: cleanName, metricValue: weekSum });
    }
  }

  const realBuyers = users
    .filter((u) => (u.lifetimeSpendBdt || 0) > 0)
    .sort((a, b) => (b.lifetimeSpendBdt || 0) - (a.lifetimeSpendBdt || 0))
    .slice(0, 5)
    .map((u) => ({
      name: u.name.split(' ')[0] || u.name,
      vipRank: getVipSpendStatus(u.lifetimeSpendBdt || 0).rank,
      metricValue: u.lifetimeSpendBdt || 0,
    }));

  const realReferrers = users
    .filter((u) => (u.referredCount || 0) > 0)
    .sort((a, b) => (b.referredCount || 0) - (a.referredCount || 0))
    .slice(0, 5)
    .map((u) => ({
      name: u.name.split(' ')[0] || u.name,
      vipRank: getVipSpendStatus(u.lifetimeSpendBdt || 0).rank,
      metricValue: u.referredCount || 0,
    }));

  const fallbackBuyers = [
    { name: 'Sakib', vipRank: 'Gold', metricValue: 6450 },
    { name: 'Nabil', vipRank: 'Gold', metricValue: 3820 },
    { name: 'Tanvir', vipRank: 'Silver', metricValue: 1940 },
    { name: 'Rafi', vipRank: 'Silver', metricValue: 1250 },
  ];
  const fallbackReferrers = [
    { name: 'Rafi', vipRank: 'Gold', metricValue: 9 },
    { name: 'Arif', vipRank: 'Silver', metricValue: 6 },
    { name: 'Fahim', vipRank: 'Silver', metricValue: 4 },
    { name: 'Siam', vipRank: 'Bronze', metricValue: 3 },
  ];

  return {
    topBuyers: realBuyers.length >= 3 ? realBuyers : [...realBuyers, ...fallbackBuyers].slice(0, 5),
    topReferrers:
      realReferrers.length >= 3 ? realReferrers : [...realReferrers, ...fallbackReferrers].slice(0, 5),
    weeklyTop100: mergeRealUsersIntoTop100(weeklyReal, 'weekly'),
    monthlyTop100: mergeRealUsersIntoTop100(monthlyReal, 'monthly'),
    lifetimeTop100: mergeRealUsersIntoTop100(lifetimeReal, 'lifetime'),
  };
}

const SEED_PUBLIC_ORDERS = [
  { id: 'ro-seed-1', customerName: 'Shsbj', packageLabel: '115 Diamond', finalPrice: 79, status: 'Done' as const },
  { id: 'ro-seed-2', customerName: 'asadul islam', packageLabel: 'Weekly', finalPrice: 158, status: 'Done' as const },
  { id: 'ro-seed-3', customerName: 'MR RADUWAN FF RX', packageLabel: '25 Diamond', finalPrice: 22, status: 'Done' as const },
  { id: 'ro-seed-4', customerName: 'Sp Ff', packageLabel: '505 Diamond', finalPrice: 336, status: 'Done' as const },
  { id: 'ro-seed-5', customerName: 'Md Sohel Rana', packageLabel: '50 Diamond', finalPrice: 37, status: 'Done' as const },
  { id: 'ro-seed-6', customerName: 'nayeem Ahmed', packageLabel: 'Level Up Package - Level 6', finalPrice: 40, status: 'In Progress' as const },
  { id: 'ro-seed-7', customerName: 'Shamim Khan', packageLabel: '850 Diamond', finalPrice: 558, status: 'Done' as const },
  { id: 'ro-seed-8', customerName: 'Bdudu Hdudud', packageLabel: '115 Diamond', finalPrice: 79, status: 'Done' as const },
  { id: 'ro-seed-9', customerName: 'Borno Hasan', packageLabel: 'Level Up Package - Level 25', finalPrice: 75, status: 'In Progress' as const },
  { id: 'ro-seed-10', customerName: 'Sajjad Vai', packageLabel: '240 Diamond', finalPrice: 158, status: 'Done' as const },
];

function buildRecentPublicOrders(db: SpinStoreDatabase) {
  const realOrders: Array<{
    id: string;
    customerName: string;
    packageLabel: string;
    finalPrice: number;
    status: 'Done' | 'In Progress';
    createdAt: string;
  }> = [];

  for (const u of Object.values(db.users)) {
    for (const o of u.orders || []) {
      if (!o || o.status === 'Rejected') continue;
      realOrders.push({
        id: o.id,
        customerName: u.name || 'Player',
        packageLabel: o.packageLabel,
        finalPrice: o.finalPrice,
        status: o.status === 'Completed' ? 'Done' : 'In Progress',
        createdAt: o.createdAt,
      });
    }
  }

  realOrders.sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );

  return [...realOrders, ...SEED_PUBLIC_ORDERS].slice(0, 10);
}

function evaluatePromoCode(
  db: SpinStoreDatabase,
  codeRaw: string,
  basePrice: number
): { ok: boolean; error?: string; discount: number; promo?: PromoCodeConfig } {
  const code = codeRaw.trim().toUpperCase();
  if (!code) return { ok: false, error: 'Please enter a promo code.', discount: 0 };
  const promo = db.config.promoCodes.find((p) => p.code.toUpperCase() === code);
  if (!promo || !promo.active) {
    return { ok: false, error: 'Invalid or inactive promo code.', discount: 0 };
  }
  if (promo.maxUses > 0 && (promo.usedCount || 0) >= promo.maxUses) {
    return { ok: false, error: 'This promo code has reached its usage limit.', discount: 0 };
  }
  if (promo.minOrderBdt > 0 && basePrice < promo.minOrderBdt) {
    return {
      ok: false,
      error: `Minimum order of ৳${promo.minOrderBdt} required to use ${promo.code}.`,
      discount: 0,
    };
  }
  let disc =
    promo.discountType === 'percent' ? Math.round((basePrice * promo.value) / 100) : promo.value;
  if (promo.maxDiscountBdt > 0) disc = Math.min(disc, promo.maxDiscountBdt);
  disc = Math.min(disc, Math.max(0, basePrice - 10));
  return { ok: true, discount: disc, promo };
}

function sanitizeScreenshot(raw?: string): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('data:image/')) return undefined;
  if (trimmed.length > 600000) return undefined;
  return trimmed;
}

function serializeUser(db: SpinStoreDatabase, u: UserRecord) {
  const today = getTodayBD();
  const vipStatus = getVipSpendStatus(u.lifetimeSpendBdt || 0);
  const effectiveMultiplier = getVipRankMultiplier(vipStatus.rank);
  u.vipMultiplier = effectiveMultiplier;
  return {
    todayDate: today,
    hasSpunToday: u.lastSpinDate === today,
    user: { name: u.name, identifier: u.identifier },
    state: {
      spins: u.spins,
      goldenSpins: u.goldenSpins,
      scratchers: u.scratchers,
      vipMultiplier: effectiveMultiplier,
      totalSpinsPerformed: u.totalSpinsPerformed,
      walletBalanceBdt: u.walletBalanceBdt || 0,
      lifetimeSpendBdt: u.lifetimeSpendBdt || 0,
      boxes: u.boxes,
      offers: u.offers,
      orders: u.orders,
      walletRequests: (u.walletRequests || []).slice(0, 10),
      savedProfiles: (u.savedProfiles || []).slice(0, 15),
      spinHistory: u.spinHistory,
      lastSpinDate: u.lastSpinDate,
      lastDailyResetDate: u.lastDailyResetDate,
      stockWatchlist: u.stockWatchlist || [],
    },
    vipStatus,
    streak: {
      streakCount: u.streakCount,
      streakLastDate: u.streakLastDate,
      streakUnlockedToday: u.streakUnlockedDate === today,
    },
    referral: {
      referralCode: u.referralCode,
      referredCount: u.referredCount,
      referralBonusEarned: u.referralBonusEarned,
    },
    recentWinners: db.recentWinners.slice(0, 12),
    recentOrders: buildRecentPublicOrders(db),
    paymentNumbers: db.config.paymentNumbers,
    support: db.config.support,
    walletCashbackPercent: db.config.walletCashbackPercent,
    flashSale: db.config.flashSale,
    catalog: db.config.catalog,
    announcement: db.config.announcement,
    banners: db.config.banners,
    siteSettings: db.config.siteSettings || DEFAULT_SITE_SETTINGS,
      leaderboard: buildLeaderboard(db),
      uddoktapayEnabled: isUddoktaReady(db),
      autoOrderBot: getPublicAutoOrderBotMeta(db),
  };
}

interface TelegramInlineKeyboard {
  inline_keyboard: Array<Array<{ text: string; callback_data: string }>>;
}

function escapeTelegramHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function orderInlineMarkup(orderId: string): TelegramInlineKeyboard {
  return {
    inline_keyboard: [
      [
        { text: '⚡ Auto-Deliver', callback_data: `ord:deliver:${orderId}` },
        { text: '✅ Complete', callback_data: `ord:complete:${orderId}` },
        { text: '❌ Reject', callback_data: `ord:reject:${orderId}` },
      ],
    ],
  };
}

function depositInlineMarkup(depositId: string): TelegramInlineKeyboard {
  return {
    inline_keyboard: [
      [
        { text: '✅ Approve', callback_data: `dep:approve:${depositId}` },
        { text: '❌ Reject', callback_data: `dep:reject:${depositId}` },
      ],
    ],
  };
}

function getTelegramCreds(db: SpinStoreDatabase): { token: string; chatId: string } {
  return {
    token: (db.config.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '').trim(),
    chatId: (db.config.telegramChatId || process.env.TELEGRAM_CHAT_ID || '').trim(),
  };
}

async function sendTelegram(
  db: SpinStoreDatabase,
  text: string,
  replyMarkup?: TelegramInlineKeyboard
): Promise<{ ok: boolean; error?: string }> {
  const { token, chatId } = getTelegramCreds(db);
  if (!token || !chatId) {
    return { ok: false, error: 'Telegram Bot Token or Chat ID is not configured.' };
  }
  try {
    const bodyPayload: Record<string, unknown> = {
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
    };
    if (replyMarkup) bodyPayload.reply_markup = replyMarkup;
    const resp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
    });
    const data = (await resp.json()) as { ok?: boolean; description?: string };
    if (!resp.ok || !data.ok) {
      return { ok: false, error: data.description || `HTTP ${resp.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

function applyOrderStatusUpdate(
  db: SpinStoreDatabase,
  orderId: string,
  status: OrderStatus,
  actor = 'Admin'
): { ok: boolean; error?: string; order?: ServerOrder } {
  const logOrd = db.ordersLog.find((o) => o.id === orderId);
  if (!logOrd) return { ok: false, error: 'ORDER_NOT_FOUND' };
  const prevStatus = logOrd.status || 'Pending';
  logOrd.status = status;
  const owner = db.users[String(logOrd.userIdentifier || '').toLowerCase()];
  if (owner) {
    const uOrd = owner.orders.find((o) => o.id === orderId);
    if (uOrd) uOrd.status = status;
  }
  logActivity(
    db,
    'Order Status Updated',
    `${orderId} (${logOrd.userName}) changed from ${prevStatus} → ${status}`,
    status === 'Completed' ? 'success' : status === 'Rejected' ? 'warning' : 'info',
    actor
  );
  saveDb(db);
  return { ok: true, order: logOrd };
}

function applyDepositActionUpdate(
  db: SpinStoreDatabase,
  depositId: string,
  action: 'Approved' | 'Rejected',
  actor = 'Admin'
): { ok: boolean; error?: string; deposit?: WalletDepositRequest } {
  const dep = db.walletDeposits.find((d) => d.id === depositId);
  if (!dep) return { ok: false, error: 'DEPOSIT_NOT_FOUND' };
  if (dep.status !== 'Pending') return { ok: false, error: 'ALREADY_PROCESSED', deposit: dep };
  dep.status = action;
  const owner = db.users[String(dep.userIdentifier || '').toLowerCase()];
  if (owner) {
    if (action === 'Approved') {
      owner.walletBalanceBdt = (owner.walletBalanceBdt || 0) + dep.amountBdt;
    }
    const rItem = (owner.walletRequests || []).find((r) => r.id === depositId);
    if (rItem) rItem.status = action;
  }
  logActivity(
    db,
    `Wallet Deposit ${action}`,
    `${depositId} · ৳${dep.amountBdt} (${dep.method}, TrxID: ${dep.trxId}) for ${dep.userName}`,
    action === 'Approved' ? 'success' : 'warning',
    actor
  );
  saveDb(db);
  return { ok: true, deposit: dep };
}

function getAdminKey(): string {
  return (process.env.ADMIN_PASSKEY || 'crazy24admin').trim();
}

function isAdmin(req: Request): boolean {
  return (req.header('x-admin-key') || '').trim() === getAdminKey();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  const uploadsDir = path.resolve(process.cwd(), 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
  app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));
  const db = loadDb();

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, todayDate: getTodayBD() });
  });

  app.get('/api/public/feed', (_req: Request, res: Response) => {
    res.json({
      recentWinners: db.recentWinners.slice(0, 12),
      recentOrders: buildRecentPublicOrders(db),
      config: {
        regularWeights: db.config.regularWeights,
        goldenWeights: db.config.goldenWeights,
        rules: db.config.rules,
      },
      paymentNumbers: db.config.paymentNumbers,
      support: db.config.support,
      walletCashbackPercent: db.config.walletCashbackPercent,
      flashSale: db.config.flashSale,
      catalog: db.config.catalog,
      announcement: db.config.announcement,
      banners: db.config.banners,
      siteSettings: db.config.siteSettings || DEFAULT_SITE_SETTINGS,
      leaderboard: buildLeaderboard(db),
      uddoktapayEnabled: isUddoktaReady(db),
      autoOrderBot: getPublicAutoOrderBotMeta(db),
    });
  });

  app.post('/api/promo/validate', (req: Request, res: Response) => {
    const { code = '', basePrice = 0 } = (req.body || {}) as {
      code?: string;
      basePrice?: number;
    };
    const result = evaluatePromoCode(db, code, Math.max(10, Number(basePrice) || 0));
    if (!result.ok || !result.promo) {
      res.status(400).json({ ok: false, error: result.error || 'INVALID_PROMO' });
      return;
    }
    res.json({
      ok: true,
      code: result.promo.code,
      discountType: result.promo.discountType,
      value: result.promo.value,
      minOrderBdt: result.promo.minOrderBdt,
      maxDiscountBdt: result.promo.maxDiscountBdt,
      discountSaved: result.discount,
    });
  });

  app.post('/api/auth/session', (req: Request, res: Response) => {
    const { identifier, name, referredBy } = (req.body || {}) as {
      identifier?: string;
      name?: string;
      referredBy?: string;
    };
    if (!identifier || !identifier.trim()) {
      res.status(400).json({ error: 'IDENTIFIER_REQUIRED' });
      return;
    }
    const u = getOrCreateUser(db, identifier, name, referredBy);
    saveDb(db);
    res.json(serializeUser(db, u));
  });

  app.get('/api/user/state', (req: Request, res: Response) => {
    const identifier = String(req.query.identifier || '').trim();
    if (!identifier) {
      res.status(400).json({ error: 'IDENTIFIER_REQUIRED' });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    saveDb(db);
    res.json(serializeUser(db, u));
  });

  app.post('/api/wallet/deposit', async (req: Request, res: Response) => {
    const { identifier, method, amountBdt, senderNumber, trxId, screenshotUrl } = (req.body || {}) as {
      identifier?: string;
      method?: string;
      amountBdt?: number;
      senderNumber?: string;
      trxId?: string;
      screenshotUrl?: string;
    };
    if (!identifier || !senderNumber?.trim() || !trxId?.trim()) {
      res.status(400).json({ error: 'Please provide Sender Number and TrxID.' });
      return;
    }
    const trxClean = normalizeTrxId(trxId);
    const dup = findDuplicateTrxId(db, trxClean);
    if (dup) {
      logActivity(
        db,
        'Duplicate TrxID Blocked',
        `Wallet deposit by ${identifier} rejected — TrxID ${trxClean} already used in ${dup.type === 'order' ? 'Order' : 'Deposit'} ${dup.refId}`,
        'danger',
        'Security Guard'
      );
      saveDb(db);
      res.status(409).json({
        error: `Duplicate TrxID! "${trxClean}" has already been used in ${dup.type === 'order' ? 'Order' : 'Deposit'} ${dup.refId}.`,
      });
      return;
    }
    const amount = Math.max(20, Math.round(Number(amountBdt || 0)));
    const u = getOrCreateUser(db, identifier);
    const cleanProof = sanitizeScreenshot(screenshotUrl);
    if (!Array.isArray(db.smsPayments)) db.smsPayments = [];
    const matchingSms = db.smsPayments.find((s) => s.status === 'Unused' && s.trxId === trxClean);
    const exactSmsMatch =
      Boolean(matchingSms) && Math.round(Number(matchingSms!.amountBdt)) === Math.round(amount);

    const dep: WalletDepositRequest = {
      id: `DEP-${Math.floor(100000 + Math.random() * 900000)}`,
      userIdentifier: u.identifier,
      userName: u.name,
      method: method || 'bKash',
      amountBdt: amount,
      senderNumber: senderNumber.trim(),
      trxId: trxClean,
      screenshotUrl: cleanProof,
      status: exactSmsMatch ? 'Approved' : 'Pending',
      autoMatched: exactSmsMatch ? true : undefined,
      createdAt: `${getTodayBD()} ${formatTimeBD()}`,
    };

    if (exactSmsMatch && matchingSms) {
      u.walletBalanceBdt = (u.walletBalanceBdt || 0) + amount;
      matchingSms.status = 'Matched';
      matchingSms.matchedRefId = dep.id;
      logActivity(
        db,
        'Auto-Approved via SMS',
        `${dep.id} · ৳${dep.amountBdt} (${matchingSms.provider}, TrxID: ${trxClean}) instantly matched & credited to ${u.name}`,
        'success',
        'SMS Auto-Matcher'
      );
    } else if (matchingSms && !exactSmsMatch) {
      logActivity(
        db,
        'SMS Amount Mismatch',
        `${dep.id} claimed ৳${amount} for TrxID ${trxClean}, but SMS recorded ৳${matchingSms.amountBdt}. Held as Pending.`,
        'warning',
        'Security Guard'
      );
    }

    u.walletRequests = [dep, ...(u.walletRequests || [])].slice(0, 15);
    db.walletDeposits.unshift(dep);
    db.walletDeposits = db.walletDeposits.slice(0, 100);
    saveDb(db);

    await sendTelegram(
      db,
      exactSmsMatch
        ? `🤖 <b>Instant Auto-Approved Wallet Deposit!</b>\n🆔 ID: <code>${dep.id}</code>\n👤 User: ${u.name} (${u.identifier})\n💰 Amount: <b>৳${dep.amountBdt}</b> (${dep.method})\n🧾 TrxID: <code>${dep.trxId}</code>`
        : `💳 <b>New Wallet Add-Money Request!</b>\n🆔 ID: <code>${dep.id}</code>\n👤 User: ${u.name} (${u.identifier})\n💰 Amount: <b>৳${dep.amountBdt}</b> (${dep.method})\n📱 Sender: <code>${dep.senderNumber}</code>\n🧾 TrxID: <code>${dep.trxId}</code>${cleanProof ? '\n📸 Screenshot Proof Attached' : ''}`,
      exactSmsMatch ? undefined : depositInlineMarkup(dep.id)
    );
    res.json({ autoApproved: exactSmsMatch, deposit: dep, ...serializeUser(db, u) });
  });

  app.post('/api/watchlist/toggle', (req: Request, res: Response) => {
    const { identifier, packageId } = (req.body || {}) as {
      identifier?: string;
      packageId?: string;
    };
    if (!identifier || !packageId) {
      res.status(400).json({ error: 'INVALID_REQUEST' });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const list = new Set(u.stockWatchlist || []);
    if (list.has(packageId)) list.delete(packageId);
    else list.add(packageId);
    u.stockWatchlist = Array.from(list);
    saveDb(db);
    res.json({ stockWatchlist: u.stockWatchlist, ...serializeUser(db, u) });
  });

  app.post('/api/orders/support', async (req: Request, res: Response) => {
    const { identifier, orderId, message } = (req.body || {}) as {
      identifier?: string;
      orderId?: string;
      message?: string;
    };
    const cleanMsg = (message || '').trim().slice(0, 600);
    if (!identifier || !orderId || !cleanMsg) {
      res.status(400).json({ error: 'Please write a message.' });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const uOrd = u.orders.find((o) => o.id === orderId);
    const logOrd = db.ordersLog.find((o) => o.id === orderId);
    if (!uOrd && !logOrd) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const msgObj: SupportMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender: 'user',
      senderName: u.name,
      text: cleanMsg,
      createdAt: formatTimeBD(),
    };
    if (uOrd) {
      uOrd.supportMessages = [...(uOrd.supportMessages || []), msgObj].slice(-40);
    }
    if (logOrd && logOrd !== uOrd) {
      logOrd.supportMessages = [...(logOrd.supportMessages || []), msgObj].slice(-40);
    }
    saveDb(db);

    await sendTelegram(
      db,
      `💬 <b>Order Support Ticket!</b>\n🆔 Order: <code>${orderId}</code>\n👤 ${u.name} (${u.identifier})\n✉️ "${cleanMsg}"`
    );
    res.json({ ok: true, message: msgObj, ...serializeUser(db, u) });
  });

  app.post('/api/spin', (req: Request, res: Response) => {
    const { identifier, isGolden } = (req.body || {}) as {
      identifier?: string;
      isGolden?: boolean;
    };
    if (!identifier) {
      res.status(401).json({ error: 'SIGN_IN_REQUIRED' });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const today = getTodayBD();
    const yest = getYesterdayBD();

    if (u.lastSpinDate === today) {
      res.status(403).json({ error: 'DAILY_LIMIT_REACHED', ...serializeUser(db, u) });
      return;
    }

    const useGold = Boolean(isGolden);
    if (useGold ? u.goldenSpins <= 0 : u.spins <= 0) {
      res.status(400).json({ error: 'NO_SPINS_AVAILABLE' });
      return;
    }

    const wedges = useGold ? GOLDEN_WHEEL_WEDGES : REGULAR_WHEEL_WEDGES;
    const wMap = useGold ? db.config.goldenWeights : db.config.regularWeights;
    const weights = wedges.map((w) => {
      const val = Number(wMap[w.id]);
      return Number.isFinite(val) && val >= 0 ? val : w.weight;
    });
    const totalW = weights.reduce((a, c) => a + c, 0);
    let winIdx = 0;
    if (totalW > 0) {
      let r = Math.random() * totalW;
      for (let i = 0; i < weights.length; i++) {
        r -= weights[i];
        if (r <= 0) {
          winIdx = i;
          break;
        }
      }
    }

    const wedge = wedges[winIdx];
    if (useGold) u.goldenSpins = Math.max(0, u.goldenSpins - 1);
    else u.spins = Math.max(0, u.spins - 1);
    u.totalSpinsPerformed += 1;
    u.lastSpinDate = today;
    u.lastDailyResetDate = today;

    if (u.streakLastDate === yest) {
      u.streakCount = u.streakCount >= 7 ? 1 : u.streakCount + 1;
    } else if (u.streakLastDate !== today) {
      u.streakCount = 1;
    }
    u.streakLastDate = today;

    let streakUnlocked = false;
    if (u.streakCount === 7 && u.streakUnlockedDate !== today) {
      u.streakUnlockedDate = today;
      u.goldenSpins += 1;
      u.boxes.unshift({
        id: `box-streak-${Date.now()}`,
        tier: 'Legendary Box',
        wonAt: formatTimeBD(),
        opened: false,
      });
      streakUnlocked = true;
    }

    const source: 'Spin Wheel' | 'Golden Spin' = useGold ? 'Golden Spin' : 'Spin Wheel';
    u.spinHistory = [
      {
        id: `h-${Date.now()}`,
        timestamp: formatTimeBD(),
        rewardTitle: wedge.title,
        rewardType: wedge.rewardType,
        source,
      },
      ...u.spinHistory,
    ].slice(0, 5);

    let offer: WonOffer | null = null;
    let box: MysteryBoxItem | null = null;
    let scratcherGranted = false;

    if (wedge.rewardType === 'scratcher') {
      u.scratchers += wedge.value;
      scratcherGranted = true;
    } else if (wedge.rewardType === 'mystery_box') {
      const tier: MysteryBoxItem['tier'] =
        wedge.value >= 3 ? 'Legendary Box' : wedge.value === 2 ? 'Epic Box' : 'Rare Box';
      box = {
        id: `box-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tier,
        wonAt: formatTimeBD(),
        opened: false,
      };
      u.boxes.unshift(box);
    } else {
      const spinVip = getVipSpendStatus(u.lifetimeSpendBdt || 0);
      const vipRankCfg = VIP_RANKS.find((r) => r.rank === spinVip.rank);
      const bonusBoost =
        wedge.rewardType === 'bonus_percent' ? vipRankCfg?.spinBonusExtra || 0 : 0;
      const finalValue = wedge.value + bonusBoost;
      const finalTitle =
        bonusBoost > 0 ? `${wedge.title} (+${bonusBoost}% ${spinVip.rank} VIP)` : wedge.title;
      const finalDesc =
        bonusBoost > 0
          ? `${wedge.description} (${spinVip.rank} x${spinVip.multiplier} VIP: +${bonusBoost}% extra bonus!)`
          : wedge.description;

      offer = buildOffer(db, {
        code: genCode(useGold ? 'GOLD' : 'SPIN'),
        title: finalTitle,
        description: finalDesc,
        rewardType: wedge.rewardType,
        value: finalValue,
        source,
      });
      u.offers.unshift(offer);
    }

    db.recentWinners.unshift({
      id: `win-${Date.now()}`,
      userName: u.name.split(' ')[0] || u.name,
      rewardTitle: wedge.title,
      timeLabel: 'Just now',
    });
    db.recentWinners = db.recentWinners.slice(0, 14);
    db.spinsLog.unshift({
      id: `slog-${Date.now()}`,
      userName: u.name,
      userIdentifier: u.identifier,
      rewardTitle: wedge.title,
      code: offer ? offer.code : '',
      source,
      createdAt: `${today} ${formatTimeBD()}`,
    });
    db.spinsLog = db.spinsLog.slice(0, 100);
    saveDb(db);

    res.json({
      winningIndex: winIdx,
      wedge,
      offer,
      box,
      scratcherGranted,
      streakUnlocked,
      ...serializeUser(db, u),
    });
  });

  app.post('/api/scratch', (req: Request, res: Response) => {
    const { identifier, reward } = (req.body || {}) as {
      identifier?: string;
      reward?: {
        title: string;
        description: string;
        rewardType: WonOffer['rewardType'];
        value: number;
      };
    };
    if (!identifier || !reward) {
      res.status(400).json({ error: 'INVALID_REQUEST' });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    if (u.scratchers <= 0) {
      res.status(400).json({ error: 'NO_SCRATCHERS' });
      return;
    }
    u.scratchers -= 1;
    const offer = buildOffer(db, {
      code: genCode('SCRATCH'),
      title: reward.title,
      description: reward.description,
      rewardType: reward.rewardType,
      value: reward.value,
      source: 'Scratch Card',
    });
    u.offers.unshift(offer);
    db.recentWinners.unshift({
      id: `win-${Date.now()}`,
      userName: u.name.split(' ')[0] || u.name,
      rewardTitle: offer.title,
      timeLabel: 'Just now',
    });
    db.recentWinners = db.recentWinners.slice(0, 14);
    db.spinsLog.unshift({
      id: `slog-${Date.now()}`,
      userName: u.name,
      userIdentifier: u.identifier,
      rewardTitle: offer.title,
      code: offer.code,
      source: 'Scratch Card',
      createdAt: `${getTodayBD()} ${formatTimeBD()}`,
    });
    saveDb(db);
    res.json({ offer, ...serializeUser(db, u) });
  });

  app.post('/api/box/open', (req: Request, res: Response) => {
    const { identifier, boxId } = (req.body || {}) as {
      identifier?: string;
      boxId?: string;
    };
    if (!identifier || !boxId) {
      res.status(400).json({ error: 'INVALID_REQUEST' });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const box = u.boxes.find((x) => x.id === boxId && !x.opened);
    if (!box) {
      res.status(404).json({ error: 'BOX_NOT_FOUND' });
      return;
    }
    const pool: Array<{
      title: string;
      description: string;
      rewardType: WonOffer['rewardType'];
      value: number;
    }> =
      box.tier === 'Legendary Box'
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
        : box.tier === 'Epic Box'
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
    const offer = buildOffer(db, {
      code: genCode('BOX'),
      title: picked.title,
      description: picked.description,
      rewardType: picked.rewardType,
      value: picked.value,
      source: 'Mystery Box',
    });
    box.opened = true;
    box.rewardTitle = offer.title;
    u.offers.unshift(offer);
    db.recentWinners.unshift({
      id: `win-${Date.now()}`,
      userName: u.name.split(' ')[0] || u.name,
      rewardTitle: offer.title,
      timeLabel: 'Just now',
    });
    db.recentWinners = db.recentWinners.slice(0, 14);
    db.spinsLog.unshift({
      id: `slog-${Date.now()}`,
      userName: u.name,
      userIdentifier: u.identifier,
      rewardTitle: offer.title,
      code: offer.code,
      source: box.tier,
      createdAt: `${getTodayBD()} ${formatTimeBD()}`,
    });
    saveDb(db);
    res.json({ offer, ...serializeUser(db, u) });
  });

  app.post('/api/user/profiles', (req: Request, res: Response) => {
    const { identifier, gameId, playerUid, nickname } = (req.body || {}) as {
      identifier?: string;
      gameId?: string;
      playerUid?: string;
      nickname?: string;
    };
    if (!identifier || !gameId || !playerUid) {
      res.status(400).json({ error: 'Incomplete profile information.' });
      return;
    }
    const game = db.config.catalog.games.find((g) => g.id === gameId) ?? {
      id: gameId,
      name: gameId,
      publisher: 'Official',
      currencyName: 'Credits',
      uidLabel: 'Player UID',
      uidPlaceholder: 'UID',
    };
    const chk = validatePlayerUid(game, playerUid);
    if (!chk.valid) {
      res.status(400).json({ error: chk.error });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    const cleanNick = (nickname || '').trim().slice(0, 28) || 'Main ID';
    const existingIdx = u.savedProfiles.findIndex(
      (p) => p.gameId === gameId && p.playerUid === chk.cleaned
    );
    const prof: SavedPlayerProfile = {
      id:
        existingIdx >= 0
          ? u.savedProfiles[existingIdx].id
          : `uid-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      gameId,
      playerUid: chk.cleaned,
      nickname: cleanNick,
      savedAt: formatTimeBD(),
    };
    if (existingIdx >= 0) u.savedProfiles.splice(existingIdx, 1);
    u.savedProfiles.unshift(prof);
    u.savedProfiles = u.savedProfiles.slice(0, 15);
    saveDb(db);
    res.json({ profile: prof, ...serializeUser(db, u) });
  });

  app.post('/api/user/profiles/delete', (req: Request, res: Response) => {
    const { identifier, profileId } = (req.body || {}) as {
      identifier?: string;
      profileId?: string;
    };
    if (!identifier || !profileId) {
      res.status(400).json({ error: 'INVALID_REQUEST' });
      return;
    }
    const u = getOrCreateUser(db, identifier);
    u.savedProfiles = (u.savedProfiles || []).filter((p) => p.id !== profileId);
    saveDb(db);
    res.json(serializeUser(db, u));
  });

  app.post('/api/orders', async (req: Request, res: Response) => {
    const b = (req.body || {}) as {
      identifier?: string;
      gameName?: string;
      packageId?: string;
      packageLabel?: string;
      playerUid?: string;
      originalPrice?: number;
      paymentMethod?: string;
      senderNumber?: string;
      trxId?: string;
      screenshotUrl?: string;
      promoCode?: string;
      appliedOfferId?: string;
      saveProfile?: { nickname?: string };
    };

    if (!b.identifier || !b.playerUid || !b.originalPrice) {
      res.status(400).json({ error: 'INVALID_ORDER' });
      return;
    }

    const method = b.paymentMethod || 'bKash';
    const isWallet = method === 'Wallet Pay';
    if (!isWallet && (!b.senderNumber?.trim() || !b.trxId?.trim())) {
      res.status(400).json({ error: 'Please enter Sender Number and TrxID.' });
      return;
    }
    const trxClean = isWallet ? '' : normalizeTrxId(b.trxId);
    if (!isWallet && trxClean) {
      const dup = findDuplicateTrxId(db, trxClean);
      if (dup) {
        logActivity(
          db,
          'Duplicate TrxID Blocked',
          `Order checkout by ${b.identifier} blocked — TrxID ${trxClean} already used in ${dup.type === 'order' ? 'Order' : 'Deposit'} ${dup.refId}`,
          'danger',
          'Security Guard'
        );
        saveDb(db);
        res.status(409).json({
          error: `Duplicate TrxID! "${trxClean}" has already been used in ${dup.type === 'order' ? 'Order' : 'Deposit'} ${dup.refId}.`,
        });
        return;
      }
    }

    const cat = db.config.catalog;
    const matchedPkg = b.packageId
      ? cat.packages.find((p) => p.id === b.packageId)
      : undefined;
    const matchedGame = matchedPkg
      ? cat.games.find((g) => g.id === matchedPkg.gameId)
      : cat.games.find((g) => g.name === b.gameName);

    if (matchedGame && matchedGame.active === false) {
      res.status(400).json({ error: `${matchedGame.name} is currently under maintenance.` });
      return;
    }
    if (matchedPkg && matchedPkg.inStock === false) {
      res.status(400).json({ error: `${matchedPkg.amountLabel} package is currently Out of Stock!` });
      return;
    }

    if (matchedGame) {
      const uidCheck = validatePlayerUid(matchedGame, b.playerUid);
      if (!uidCheck.valid) {
        res.status(400).json({ error: uidCheck.error });
        return;
      }
    }

    const u = getOrCreateUser(db, b.identifier);
    const basePrice = matchedPkg
      ? Math.max(10, Number(matchedPkg.priceBdt))
      : Math.max(10, Number(b.originalPrice));

    let offerSaved = 0;
    let codeUsed = '';
    let bonusExtra = '';
    if (b.appliedOfferId) {
      const offer = u.offers.find((o) => o.id === b.appliedOfferId && !o.used);
      if (
        offer &&
        (!offer.expiresAt || Date.now() < offer.expiresAt) &&
        (!offer.minOrderBdt || basePrice >= offer.minOrderBdt)
      ) {
        if (offer.rewardType === 'percent_discount') {
          offerSaved = Math.round((basePrice * offer.value) / 100);
          if ((offer.maxDiscountBdt ?? 0) > 0) {
            offerSaved = Math.min(offerSaved, offer.maxDiscountBdt!);
          }
        } else if (offer.rewardType === 'flat_discount') {
          offerSaved = offer.value;
          if ((offer.maxDiscountBdt ?? 0) > 0) {
            offerSaved = Math.min(offerSaved, offer.maxDiscountBdt!);
          }
        } else {
          bonusExtra = ` (+${offer.value}% Spin Bonus)`;
        }
        offer.used = true;
        codeUsed = offer.code;
      }
    }

    let flashSaved = 0;
    const fsCfg = db.config.flashSale;
    if (fsCfg && fsCfg.active && fsCfg.extraPercent > 0 && (!fsCfg.endsAt || Date.now() < fsCfg.endsAt)) {
      flashSaved = Math.round((basePrice * fsCfg.extraPercent) / 100);
    }

    const vipStatus = getVipSpendStatus(u.lifetimeSpendBdt || 0);
    const vipSaved =
      vipStatus.discountPercent > 0 ? Math.round((basePrice * vipStatus.discountPercent) / 100) : 0;

    let promoSaved = 0;
    let promoCodeUsed = '';
    if (b.promoCode && b.promoCode.trim()) {
      const pEval = evaluatePromoCode(db, b.promoCode, basePrice);
      if (pEval.ok && pEval.promo) {
        promoSaved = pEval.discount;
        promoCodeUsed = pEval.promo.code;
        pEval.promo.usedCount = (pEval.promo.usedCount || 0) + 1;
      }
    }

    const totalDiscount = Math.min(
      Math.max(0, basePrice - 10),
      offerSaved + flashSaved + vipSaved + promoSaved
    );
    const finalPrice = Math.max(10, basePrice - totalDiscount);

    if (isWallet && (u.walletBalanceBdt || 0) < finalPrice) {
      res.status(400).json({
        error: `Insufficient wallet balance (Available: ৳${u.walletBalanceBdt || 0}, Required: ৳${finalPrice}).`,
      });
      return;
    }

    let cashbackEarned = 0;
    if (isWallet) {
      u.walletBalanceBdt = Math.max(0, (u.walletBalanceBdt || 0) - finalPrice);
      if (db.config.walletCashbackPercent > 0) {
        cashbackEarned = Math.round((finalPrice * db.config.walletCashbackPercent) / 100);
        u.walletBalanceBdt += cashbackEarned;
      }
    }

    const prevVipRank = getVipSpendStatus(u.lifetimeSpendBdt || 0).rank;
    const prevMultiplier = getVipRankMultiplier(prevVipRank);
    u.lifetimeSpendBdt = (u.lifetimeSpendBdt || 0) + finalPrice;
    const nextVip = getVipSpendStatus(u.lifetimeSpendBdt);
    const nextMultiplier = nextVip.multiplier;
    u.vipMultiplier = nextMultiplier;
    const vipUpgradedTo = nextMultiplier > prevMultiplier ? nextVip.rank : null;
    if (vipUpgradedTo) {
      u.goldenSpins += 1;
    }

    u.spins += 1;
    u.goldenSpins += 1;

    const cleanOrderProof = sanitizeScreenshot(b.screenshotUrl);

    if (!Array.isArray(db.smsPayments)) db.smsPayments = [];
    const matchingOrderSms =
      !isWallet && trxClean
        ? db.smsPayments.find((s) => s.status === 'Unused' && s.trxId === trxClean)
        : undefined;
    const exactOrderSmsMatch =
      Boolean(matchingOrderSms) && Math.round(Number(matchingOrderSms!.amountBdt)) === Math.round(finalPrice);

    const ord: ServerOrder = {
      id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
      packageId: matchedPkg?.id || b.packageId || undefined,
      userIdentifier: u.identifier,
      userName: u.name,
      gameName: (matchedGame?.name || b.gameName || 'Game Top-Up').trim(),
      packageLabel: `${matchedPkg?.amountLabel || b.packageLabel || 'Package'}${bonusExtra}`,
      playerUid: b.playerUid.trim(),
      originalPrice: basePrice,
      discountSaved: totalDiscount,
      finalPrice,
      appliedOfferCode: codeUsed || undefined,
      promoCodeUsed: promoCodeUsed || undefined,
      paymentMethod: method,
      senderNumber: isWallet ? undefined : b.senderNumber?.trim(),
      trxId: isWallet ? undefined : trxClean,
      screenshotUrl: cleanOrderProof,
      supportMessages: [],
      status: isWallet || exactOrderSmsMatch ? 'Processing' : 'Pending',
      autoMatched: exactOrderSmsMatch ? true : undefined,
      cashbackEarned: cashbackEarned > 0 ? cashbackEarned : undefined,
      createdAt: `${getTodayBD()} ${formatTimeBD()}`,
    };

    if (exactOrderSmsMatch && matchingOrderSms) {
      matchingOrderSms.status = 'Matched';
      matchingOrderSms.matchedRefId = ord.id;
      logActivity(
        db,
        'Order Verified via SMS',
        `${ord.id} · ৳${ord.finalPrice} (${matchingOrderSms.provider}, TrxID: ${trxClean}) verified automatically via SMS`,
        'success',
        'SMS Auto-Matcher'
      );
    }

    if (b.saveProfile && matchedGame) {
      const nick = (b.saveProfile.nickname || '').trim().slice(0, 28) || 'Main ID';
      const profObj: SavedPlayerProfile = {
        id: `uid-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        gameId: matchedGame.id,
        playerUid: ord.playerUid,
        nickname: nick,
        savedAt: formatTimeBD(),
      };
      const existingIdx = u.savedProfiles.findIndex(
        (p) => p.gameId === profObj.gameId && p.playerUid === profObj.playerUid
      );
      if (existingIdx >= 0) u.savedProfiles.splice(existingIdx, 1);
      u.savedProfiles.unshift(profObj);
      u.savedProfiles = u.savedProfiles.slice(0, 15);
    }

    u.orders.unshift(ord);
    u.orders = u.orders.slice(0, 20);

    let refRewarded = false;
    if (!u.firstOrderCompleted) {
      u.firstOrderCompleted = true;
      if (u.referredBy && db.users[u.referredBy]) {
        const ref = db.users[u.referredBy];
        ref.scratchers += 1;
        ref.goldenSpins += 1;
        ref.referredCount += 1;
        ref.referralBonusEarned += 1;
        u.scratchers += 1;
        u.goldenSpins += 1;
        u.referralBonusEarned += 1;
        refRewarded = true;
      }
    }

    db.ordersLog.unshift(ord);
    db.ordersLog = db.ordersLog.slice(0, 100);
    saveDb(db);

    let autoDelivered = false;
    let autoErr: string | undefined;
    if (ord.status === 'Processing') {
      const autoRes = await tryAutoDeliverOrder(db, ord, 'Order Auto-Delivery');
      autoDelivered = autoRes.delivered;
      autoErr = autoRes.error;
    }

    let tgOk = true;
    if (!autoDelivered) {
      const tg = await sendTelegram(
        db,
        `💎 <b>New Crazy_top_up (24) Order!</b>${exactOrderSmsMatch ? ' 🤖 <b>[SMS Verified]</b>' : ''}\n🆔 Order: <code>${ord.id}</code> (${ord.status})\n👤 User: ${u.name} (${u.identifier})\n🎮 Game: ${ord.gameName}\n📦 Package: ${ord.packageLabel}\n🎯 UID: <code>${ord.playerUid}</code>\n💰 Base: ৳${ord.originalPrice}\n📉 Saved: -৳${ord.discountSaved}\n✅ <b>Payable: ৳${ord.finalPrice}</b>\n💳 Payment: ${ord.paymentMethod}${
          ord.trxId ? `\n📱 Sender: <code>${ord.senderNumber}</code> | TrxID: <code>${ord.trxId}</code>` : ''
        }${cleanOrderProof ? '\n📸 Payment Screenshot Attached' : ''}${
          autoErr && ord.autoDeliveryStatus === 'Failed' ? `\n⚠️ Auto-Delivery: ${autoErr}` : ''
        }`,
        orderInlineMarkup(ord.id)
      );
      tgOk = tg.ok;
    }

    res.json({
      order: ord,
      referralRewarded: refRewarded,
      vipUpgradedTo,
      telegramSent: tgOk,
      ...serializeUser(db, u),
    });
  });

  app.post('/api/sms-webhook', async (req: Request, res: Response) => {
    if (!verifySmsWebhookSecret(req, db)) {
      logActivity(
        db,
        'Unauthorized SMS Webhook',
        'Rejected /api/sms-webhook call due to missing or invalid webhook secret.',
        'warning',
        'Security Guard'
      );
      saveDb(db);
      res.status(401).json({ ok: false, error: 'INVALID_WEBHOOK_SECRET' });
      return;
    }

    const parsed = parseMobileBankingSms((req.body || {}) as Record<string, unknown>);
    if (!parsed.ok) {
      res.status(400).json({ ok: false, error: parsed.error });
      return;
    }

    const result = await ingestSmsPayment(db, parsed, 'Android SMS Forwarder');
    res.json({
      ok: true,
      duplicate: result.duplicate,
      matched: Boolean(result.matched),
      matchedRefId: result.matched?.refId || null,
      sms: result.sms,
    });
  });

  async function verifyAndFulfillUddoktaIntent(
    txRef: string,
    invoiceId: string,
    actor: string
  ): Promise<{
    ok: boolean;
    pending?: boolean;
    alreadyCompleted?: boolean;
    error?: string;
    intent?: UddoktaPaymentIntent;
    order?: ServerOrder;
    deposit?: WalletDepositRequest;
  }> {
    if (!Array.isArray(db.uddoktaPayments)) db.uddoktaPayments = [];
    const intent = db.uddoktaPayments.find((p) => p.txRef === txRef);
    if (!intent) return { ok: false, error: 'PAYMENT_SESSION_NOT_FOUND' };
    if (intent.status === 'Completed') {
      const owner = db.users[intent.userIdentifier.toLowerCase()];
      const existingOrd =
        intent.kind === 'order' && intent.fulfilledRefId
          ? owner?.orders.find((o) => o.id === intent.fulfilledRefId) ||
            db.ordersLog.find((o) => o.id === intent.fulfilledRefId)
          : undefined;
      const existingDep =
        intent.kind === 'wallet' && intent.fulfilledRefId
          ? db.walletDeposits.find((d) => d.id === intent.fulfilledRefId)
          : undefined;
      return {
        ok: true,
        alreadyCompleted: true,
        intent,
        order: existingOrd,
        deposit: existingDep,
      };
    }
    if (intent.status !== 'Pending') {
      return { ok: false, error: `PAYMENT_${intent.status.toUpperCase()}` };
    }

    const creds = getUddoktaCredentials(db);
    if (!creds.enabled || !creds.baseUrl || !creds.apiKey) {
      return { ok: false, error: 'UDDOKTAPAY_NOT_CONFIGURED' };
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    let verifyData: Record<string, unknown> = {};
    try {
      const resp = await fetch(`${creds.baseUrl}/api/verify-payment`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'RT-UDDOKTAPAY-API-KEY': creds.apiKey,
        },
        body: JSON.stringify({ invoice_id: invoiceId }),
      });
      verifyData = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
      if (!resp.ok) {
        return {
          ok: false,
          error: String(verifyData.message || `VERIFY_HTTP_${resp.status}`),
        };
      }
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'UDDOKTAPAY_VERIFY_FAILED',
      };
    } finally {
      clearTimeout(timer);
    }

    const remoteStatus = String(verifyData.status || '').toUpperCase();
    if (remoteStatus === 'PENDING') {
      return { ok: false, pending: true, error: 'PAYMENT_STILL_PENDING', intent };
    }
    if (remoteStatus !== 'COMPLETED') {
      intent.status = 'Failed';
      saveDb(db);
      return { ok: false, error: `GATEWAY_STATUS_${remoteStatus || 'ERROR'}`, intent };
    }

    const meta = (verifyData.metadata && typeof verifyData.metadata === 'object'
      ? verifyData.metadata
      : {}) as Record<string, unknown>;
    if (meta.tx_ref && String(meta.tx_ref) !== intent.txRef) {
      logActivity(
        db,
        'UddoktaPay Metadata Mismatch',
        `Rejected txRef ${intent.txRef} — gateway returned metadata tx_ref ${String(meta.tx_ref)}`,
        'danger',
        'Security Guard'
      );
      saveDb(db);
      return { ok: false, error: 'METADATA_MISMATCH' };
    }

    const paidAmt = Math.round(Number(verifyData.amount || 0));
    if (!Number.isFinite(paidAmt) || paidAmt < Math.round(intent.amountBdt)) {
      logActivity(
        db,
        'UddoktaPay Amount Mismatch',
        `Rejected ${intent.txRef} — expected ৳${intent.amountBdt}, verified ৳${paidAmt}`,
        'danger',
        'Security Guard'
      );
      saveDb(db);
      return { ok: false, error: 'AMOUNT_MISMATCH' };
    }

    const gatewayMethod = String(verifyData.payment_method || 'MFS').trim().slice(0, 40);
    const senderNum = String(verifyData.sender_number || '').trim().slice(0, 40);
    const trxClean = normalizeTrxId(
      String(verifyData.transaction_id || invoiceId || intent.txRef)
    );
    if (trxClean) {
      const dup = findDuplicateTrxId(db, trxClean);
      if (dup) {
        logActivity(
          db,
          'Duplicate TrxID Blocked',
          `UddoktaPay ${intent.txRef} blocked — TrxID ${trxClean} already used in ${dup.refId}`,
          'danger',
          'Security Guard'
        );
        saveDb(db);
        return { ok: false, error: `DUPLICATE_TRXID_${dup.refId}` };
      }
    }

    // Atomic state transition before wallet credit / order creation
    intent.status = 'Completed';
    intent.invoiceId = invoiceId;
    intent.paymentMethod = gatewayMethod;
    intent.senderNumber = senderNum;
    intent.transactionId = trxClean;
    intent.completedAt = `${getTodayBD()} ${formatTimeBD()}`;

    const u = getOrCreateUser(db, intent.userIdentifier, intent.userName);

    if (intent.kind === 'wallet') {
      u.walletBalanceBdt = (u.walletBalanceBdt || 0) + intent.amountBdt;
      const dep: WalletDepositRequest = {
        id: `DEP-${Math.floor(100000 + Math.random() * 900000)}`,
        userIdentifier: u.identifier,
        userName: u.name,
        method: `UddoktaPay (${gatewayMethod})`,
        amountBdt: intent.amountBdt,
        senderNumber: senderNum || gatewayMethod,
        trxId: trxClean,
        status: 'Approved',
        autoMatched: true,
        createdAt: `${getTodayBD()} ${formatTimeBD()}`,
      };
      intent.fulfilledRefId = dep.id;
      u.walletRequests = [dep, ...(u.walletRequests || [])].slice(0, 15);
      db.walletDeposits.unshift(dep);
      db.walletDeposits = db.walletDeposits.slice(0, 100);
      logActivity(
        db,
        'UddoktaPay Auto-Verified',
        `Wallet ${dep.id} · ৳${dep.amountBdt} (${gatewayMethod}, TrxID: ${trxClean}) credited automatically to ${u.name}`,
        'success',
        actor
      );
      saveDb(db);
      await sendTelegram(
        db,
        `⚡ <b>UddoktaPay Instant Wallet Deposit!</b>\n🆔 ID: <code>${dep.id}</code>\n👤 User: ${u.name} (${u.identifier})\n💰 Amount: <b>৳${dep.amountBdt}</b> (${gatewayMethod})\n📱 Sender: <code>${dep.senderNumber}</code>\n🧾 TrxID: <code>${dep.trxId}</code>`
      );
      return { ok: true, intent, deposit: dep };
    }

    const draft = intent.orderDraft;
    if (!draft) {
      saveDb(db);
      return { ok: false, error: 'ORDER_DRAFT_MISSING' };
    }

    if (draft.appliedOfferId) {
      const offer = u.offers.find((o) => o.id === draft.appliedOfferId && !o.used);
      if (offer) offer.used = true;
    }
    if (draft.promoCodeUsed) {
      const promo = db.config.promoCodes.find(
        (p) => p.code.toUpperCase() === draft.promoCodeUsed!.toUpperCase()
      );
      if (promo) promo.usedCount = (promo.usedCount || 0) + 1;
    }

    const prevVipRank = getVipSpendStatus(u.lifetimeSpendBdt || 0).rank;
    const prevMultiplier = getVipRankMultiplier(prevVipRank);
    u.lifetimeSpendBdt = (u.lifetimeSpendBdt || 0) + draft.finalPrice;
    const nextVip = getVipSpendStatus(u.lifetimeSpendBdt);
    u.vipMultiplier = nextVip.multiplier;
    if (nextVip.multiplier > prevMultiplier) {
      u.goldenSpins += 1;
    }
    u.spins += 1;
    u.goldenSpins += 1;

    const ord: ServerOrder = {
      id: `ORD-${Math.floor(100000 + Math.random() * 900000)}`,
      packageId: draft.packageId,
      userIdentifier: u.identifier,
      userName: u.name,
      gameName: draft.gameName,
      packageLabel: `${draft.packageLabel}${draft.bonusExtra || ''}`,
      playerUid: draft.playerUid,
      originalPrice: draft.originalPrice,
      discountSaved: draft.discountSaved,
      finalPrice: draft.finalPrice,
      appliedOfferCode: draft.appliedOfferCode,
      promoCodeUsed: draft.promoCodeUsed,
      paymentMethod: `UddoktaPay (${gatewayMethod})`,
      senderNumber: senderNum || gatewayMethod,
      trxId: trxClean,
      supportMessages: [],
      status: 'Processing',
      autoMatched: true,
      createdAt: `${getTodayBD()} ${formatTimeBD()}`,
    };
    intent.fulfilledRefId = ord.id;

    if (draft.saveProfile && draft.gameId) {
      const nick = (draft.saveProfile.nickname || '').trim().slice(0, 28) || 'Main ID';
      const profObj: SavedPlayerProfile = {
        id: `uid-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        gameId: draft.gameId,
        playerUid: ord.playerUid,
        nickname: nick,
        savedAt: formatTimeBD(),
      };
      const existingIdx = u.savedProfiles.findIndex(
        (p) => p.gameId === profObj.gameId && p.playerUid === profObj.playerUid
      );
      if (existingIdx >= 0) u.savedProfiles.splice(existingIdx, 1);
      u.savedProfiles.unshift(profObj);
      u.savedProfiles = u.savedProfiles.slice(0, 15);
    }

    u.orders.unshift(ord);
    u.orders = u.orders.slice(0, 20);

    if (!u.firstOrderCompleted) {
      u.firstOrderCompleted = true;
      if (u.referredBy && db.users[u.referredBy]) {
        const ref = db.users[u.referredBy];
        ref.scratchers += 1;
        ref.goldenSpins += 1;
        ref.referredCount += 1;
        ref.referralBonusEarned += 1;
        u.scratchers += 1;
        u.goldenSpins += 1;
        u.referralBonusEarned += 1;
      }
    }

    db.ordersLog.unshift(ord);
    db.ordersLog = db.ordersLog.slice(0, 100);
    logActivity(
      db,
      'UddoktaPay Auto-Verified',
      `Order ${ord.id} · ৳${ord.finalPrice} (${gatewayMethod}, TrxID: ${trxClean}) verified automatically for ${u.name}`,
      'success',
      actor
    );
    saveDb(db);

    const autoRes = await tryAutoDeliverOrder(db, ord, 'UddoktaPay + Auto-Delivery');
    if (!autoRes.delivered) {
      await sendTelegram(
        db,
        `⚡ <b>UddoktaPay Instant Verified Order!</b>\n🆔 Order: <code>${ord.id}</code> (${ord.status})\n👤 User: ${u.name} (${u.identifier})\n🎮 Game: ${ord.gameName}\n📦 Package: ${ord.packageLabel}\n🎯 UID: <code>${ord.playerUid}</code>\n✅ <b>Paid: ৳${ord.finalPrice}</b> (${gatewayMethod})\n📱 Sender: <code>${ord.senderNumber}</code> | TrxID: <code>${ord.trxId}</code>${
          autoRes.error && ord.autoDeliveryStatus === 'Failed' ? `\n⚠️ Auto-Delivery: ${autoRes.error}` : ''
        }`,
        orderInlineMarkup(ord.id)
      );
    }

    return { ok: true, intent, order: ord };
  }

  app.post('/api/uddoktapay/create-charge', async (req: Request, res: Response) => {
    const creds = getUddoktaCredentials(db);
    if (!creds.enabled || !creds.baseUrl || !creds.apiKey) {
      res.status(400).json({
        error:
          'UddoktaPay গেটওয়ে এখনও সেটআপ করা হয়নি। Admin Panel → UddoktaPay Auto Gateway থেকে Base URL ও API Key সেট করুন।',
      });
      return;
    }

    const b = (req.body || {}) as {
      identifier?: string;
      kind?: 'wallet' | 'order';
      amountBdt?: number;
      gameId?: string;
      gameName?: string;
      packageId?: string;
      packageLabel?: string;
      playerUid?: string;
      originalPrice?: number;
      promoCode?: string;
      appliedOfferId?: string;
      saveProfile?: { nickname?: string } | boolean;
      profileNickname?: string;
      returnHash?: string;
    };

    if (!b.identifier || !b.identifier.trim()) {
      res.status(401).json({ error: 'অনুগ্রহ করে আগে Sign In করুন।' });
      return;
    }

    const kind: 'wallet' | 'order' = b.kind === 'wallet' ? 'wallet' : 'order';
    const u = getOrCreateUser(db, b.identifier);
    const returnHash = sanitizeReturnHash(b.returnHash);
    let chargeAmount = 0;
    let orderDraft: UddoktaPaymentIntent['orderDraft'];

    if (kind === 'wallet') {
      const amt = Math.round(Number(b.amountBdt || 0));
      if (!Number.isFinite(amt) || amt < 20 || amt > 100000) {
        res.status(400).json({ error: 'সর্বনিম্ন ৳২০ থেকে সর্বোচ্চ ৳১,০০,০০০ টাকা Add Money করা যাবে।' });
        return;
      }
      chargeAmount = amt;
    } else {
      if (!b.playerUid || !b.originalPrice) {
        res.status(400).json({ error: 'অর্ডারের তথ্য সম্পূর্ণ নয়।' });
        return;
      }
      const cat = db.config.catalog;
      const matchedPkg = b.packageId
        ? cat.packages.find((p) => p.id === b.packageId)
        : undefined;
      const matchedGame = matchedPkg
        ? cat.games.find((g) => g.id === matchedPkg.gameId)
        : b.gameId
        ? cat.games.find((g) => g.id === b.gameId)
        : cat.games.find((g) => g.name === b.gameName);

      if (matchedGame && matchedGame.active === false) {
        res.status(400).json({ error: `${matchedGame.name} বর্তমানে মেইনটেন্যান্সে আছে।` });
        return;
      }
      if (matchedPkg && matchedPkg.inStock === false) {
        res.status(400).json({ error: `${matchedPkg.amountLabel} প্যাকেজটি বর্তমানে Out of Stock!` });
        return;
      }
      if (matchedGame) {
        const uidCheck = validatePlayerUid(matchedGame, b.playerUid);
        if (!uidCheck.valid) {
          res.status(400).json({ error: uidCheck.error });
          return;
        }
      }

      const basePrice = matchedPkg
        ? Math.max(10, Number(matchedPkg.priceBdt))
        : Math.max(10, Number(b.originalPrice));
      let offerSaved = 0;
      let codeUsed = '';
      let appliedOfferId = '';
      let bonusExtra = '';
      if (b.appliedOfferId) {
        const offer = u.offers.find((o) => o.id === b.appliedOfferId && !o.used);
        if (
          offer &&
          (!offer.expiresAt || Date.now() < offer.expiresAt) &&
          (!offer.minOrderBdt || basePrice >= offer.minOrderBdt)
        ) {
          if (offer.rewardType === 'percent_discount') {
            offerSaved = Math.round((basePrice * offer.value) / 100);
            if ((offer.maxDiscountBdt ?? 0) > 0) {
              offerSaved = Math.min(offerSaved, offer.maxDiscountBdt!);
            }
          } else if (offer.rewardType === 'flat_discount') {
            offerSaved = offer.value;
            if ((offer.maxDiscountBdt ?? 0) > 0) {
              offerSaved = Math.min(offerSaved, offer.maxDiscountBdt!);
            }
          } else {
            bonusExtra = ` (+${offer.value}% Spin Bonus)`;
          }
          appliedOfferId = offer.id;
          codeUsed = offer.code;
        }
      }

      let flashSaved = 0;
      const fsCfg = db.config.flashSale;
      if (
        fsCfg &&
        fsCfg.active &&
        fsCfg.extraPercent > 0 &&
        (!fsCfg.endsAt || Date.now() < fsCfg.endsAt)
      ) {
        flashSaved = Math.round((basePrice * fsCfg.extraPercent) / 100);
      }

      const vipStatus = getVipSpendStatus(u.lifetimeSpendBdt || 0);
      const vipSaved =
        vipStatus.discountPercent > 0 ? Math.round((basePrice * vipStatus.discountPercent) / 100) : 0;

      let promoSaved = 0;
      let promoCodeUsed = '';
      if (b.promoCode && b.promoCode.trim()) {
        const pEval = evaluatePromoCode(db, b.promoCode, basePrice);
        if (pEval.ok && pEval.promo) {
          promoSaved = pEval.discount;
          promoCodeUsed = pEval.promo.code;
        }
      }

      const totalDiscount = Math.min(
        Math.max(0, basePrice - 10),
        offerSaved + flashSaved + vipSaved + promoSaved
      );
      const finalPrice = Math.max(10, basePrice - totalDiscount);
      chargeAmount = finalPrice;

      const saveProfObj =
        b.saveProfile === true
          ? { nickname: String(b.profileNickname || 'Main ID') }
          : b.saveProfile && typeof b.saveProfile === 'object'
          ? b.saveProfile
          : undefined;

      orderDraft = {
        gameId: matchedGame?.id || b.gameId,
        gameName: (matchedGame?.name || b.gameName || 'Game Top-Up').trim(),
        packageId: matchedPkg?.id || b.packageId,
        packageLabel: (matchedPkg?.amountLabel || b.packageLabel || 'Package').trim(),
        playerUid: b.playerUid.trim(),
        originalPrice: basePrice,
        discountSaved: totalDiscount,
        finalPrice,
        bonusExtra,
        appliedOfferId: appliedOfferId || undefined,
        appliedOfferCode: codeUsed || undefined,
        promoCodeUsed: promoCodeUsed || undefined,
        saveProfile: saveProfObj,
      };
    }

    const txRef = `UDP-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const origin = getSafeRequestOrigin(req);
    const custEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.identifier)
      ? u.identifier
      : 'player@crazytopup24.local';

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const resp = await fetch(`${creds.baseUrl}/api/checkout-v2`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'RT-UDDOKTAPAY-API-KEY': creds.apiKey,
        },
        body: JSON.stringify({
          full_name: (u.name || 'Player').slice(0, 60),
          email: custEmail,
          amount: String(chargeAmount),
          metadata: {
            tx_ref: txRef,
            kind,
            identifier: u.identifier,
          },
          redirect_url: `${origin}/api/uddoktapay/callback/${txRef}`,
          return_type: 'GET',
          cancel_url: `${origin}/api/uddoktapay/cancel/${txRef}`,
          webhook_url: `${origin}/api/uddoktapay/webhook`,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        status?: boolean;
        message?: string;
        payment_url?: string;
      };
      if (!resp.ok || !data.payment_url) {
        logActivity(
          db,
          'UddoktaPay Charge Failed',
          `Checkout-v2 error for ${u.identifier} (৳${chargeAmount}): ${data.message || `HTTP ${resp.status}`}`,
          'warning',
          'UddoktaPay Gateway'
        );
        saveDb(db);
        res.status(502).json({
          error: data.message || 'UddoktaPay পেমেন্ট লিংক তৈরি করতে পারেনি। Base URL ও API Key যাচাই করুন।',
        });
        return;
      }

      if (!Array.isArray(db.uddoktaPayments)) db.uddoktaPayments = [];
      db.uddoktaPayments.unshift({
        txRef,
        kind,
        userIdentifier: u.identifier,
        userName: u.name,
        amountBdt: chargeAmount,
        status: 'Pending',
        returnHash,
        createdAtMs: Date.now(),
        orderDraft,
      });
      db.uddoktaPayments = db.uddoktaPayments.slice(0, 300);
      saveDb(db);

      res.json({
        ok: true,
        paymentUrl: data.payment_url,
        txRef,
        amountBdt: chargeAmount,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      res.status(502).json({ error: `UddoktaPay সংযোগ ব্যর্থ: ${msg}` });
    } finally {
      clearTimeout(timer);
    }
  });

  app.get('/api/uddoktapay/callback/:txRef', async (req: Request, res: Response) => {
    const txRef = String(req.params.txRef || '').trim();
    const invoiceId = String(req.query.invoice_id || '').trim();
    const intent = (db.uddoktaPayments || []).find((p) => p.txRef === txRef);
    const safeHash = sanitizeReturnHash(intent?.returnHash);

    if (!txRef || !invoiceId || !intent) {
      res.redirect(`/?uddokta=failed${safeHash}`);
      return;
    }

    const result = await verifyAndFulfillUddoktaIntent(
      txRef,
      invoiceId,
      'UddoktaPay Redirect'
    );
    if (result.ok) {
      const refId = encodeURIComponent(result.intent?.fulfilledRefId || '');
      res.redirect(
        `/?uddokta=success&kind=${encodeURIComponent(intent.kind)}&txRef=${encodeURIComponent(
          txRef
        )}&refId=${refId}${safeHash}`
      );
      return;
    }
    if (result.pending) {
      res.redirect(`/?uddokta=pending&txRef=${encodeURIComponent(txRef)}${safeHash}`);
      return;
    }
    res.redirect(`/?uddokta=failed&txRef=${encodeURIComponent(txRef)}${safeHash}`);
  });

  app.get('/api/uddoktapay/cancel/:txRef', (req: Request, res: Response) => {
    const txRef = String(req.params.txRef || '').trim();
    const intent = (db.uddoktaPayments || []).find((p) => p.txRef === txRef);
    const safeHash = sanitizeReturnHash(intent?.returnHash);
    if (intent && intent.status === 'Pending') {
      intent.status = 'Cancelled';
      saveDb(db);
    }
    res.redirect(`/?uddokta=cancelled${safeHash}`);
  });

  app.post('/api/uddoktapay/webhook', async (req: Request, res: Response) => {
    const creds = getUddoktaCredentials(db);
    const hdrKey = String(req.header('rt-uddoktapay-api-key') || '').trim();
    if (!creds.apiKey || !timingSafeEqualsStr(hdrKey, creds.apiKey)) {
      logActivity(
        db,
        'Unauthorized UddoktaPay Webhook',
        'Rejected /api/uddoktapay/webhook call due to invalid RT-UDDOKTAPAY-API-KEY header.',
        'warning',
        'Security Guard'
      );
      saveDb(db);
      res.status(401).json({ ok: false, error: 'INVALID_API_KEY' });
      return;
    }

    const body = (req.body || {}) as {
      invoice_id?: string;
      metadata?: { tx_ref?: string };
    };
    const invoiceId = String(body.invoice_id || '').trim();
    const txRef = String(body.metadata?.tx_ref || '').trim();
    if (!invoiceId || !txRef) {
      res.status(400).json({ ok: false, error: 'MISSING_INVOICE_OR_TX_REF' });
      return;
    }

    const result = await verifyAndFulfillUddoktaIntent(
      txRef,
      invoiceId,
      'UddoktaPay IPN Webhook'
    );
    if (!result.ok && !result.pending) {
      res.status(400).json({ ok: false, error: result.error || 'VERIFY_FAILED' });
      return;
    }
    res.json({
      ok: true,
      status: result.intent?.status || 'Pending',
      fulfilledRefId: result.intent?.fulfilledRefId || null,
    });
  });

  app.get('/api/uddoktapay/status/:txRef', (req: Request, res: Response) => {
    const txRef = String(req.params.txRef || '').trim();
    const intent = (db.uddoktaPayments || []).find((p) => p.txRef === txRef);
    if (!intent) {
      res.status(404).json({ error: 'NOT_FOUND' });
      return;
    }
    const owner = db.users[intent.userIdentifier.toLowerCase()];
    const order =
      intent.kind === 'order' && intent.fulfilledRefId
        ? owner?.orders.find((o) => o.id === intent.fulfilledRefId) ||
          db.ordersLog.find((o) => o.id === intent.fulfilledRefId) ||
          null
        : null;
    const deposit =
      intent.kind === 'wallet' && intent.fulfilledRefId
        ? db.walletDeposits.find((d) => d.id === intent.fulfilledRefId) || null
        : null;
    res.json({
      txRef: intent.txRef,
      kind: intent.kind,
      status: intent.status,
      amountBdt: intent.amountBdt,
      fulfilledRefId: intent.fulfilledRefId || null,
      order,
      deposit,
    });
  });

  // ADMIN ROUTES
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const passkey = ((req.body as { passkey?: string } | undefined)?.passkey || '').trim();
    if (passkey === getAdminKey()) {
      logActivity(db, 'Admin Login', 'Admin control panel unlocked successfully.', 'success', 'Admin');
      saveDb(db);
      res.json({ ok: true });
      return;
    }
    logActivity(db, 'Failed Admin Login', 'Invalid passkey attempt on admin panel.', 'warning', 'Security Guard');
    saveDb(db);
    res.status(401).json({ error: 'INVALID_PASSKEY' });
  });

  app.get('/api/admin/dashboard', (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const usersList = Object.values(db.users).map((u) => ({
      name: u.name,
      identifier: u.identifier,
      totalSpinsPerformed: u.totalSpinsPerformed,
      walletBalanceBdt: u.walletBalanceBdt || 0,
      lifetimeSpendBdt: u.lifetimeSpendBdt || 0,
      vipRank: getVipSpendStatus(u.lifetimeSpendBdt || 0).rank,
      lastSpinDate: u.lastSpinDate,
      streakCount: u.streakCount,
      referralCode: u.referralCode,
      referredCount: u.referredCount,
      offersCount: u.offers.length,
      usedOffersCount: u.offers.filter((o) => o.used).length,
      ordersCount: u.orders.length,
    }));

    const udpCreds = getUddoktaCredentials(db);
    const { telegramWebhookSecret: _tgSec, ucbot: _rawUcbot, ...safeCfg } = db.config;

    res.json({
      config: {
        ...safeCfg,
        smsWebhookSecret: getSmsWebhookSecret(db),
        smsSecretFromEnv: Boolean((process.env.SMS_WEBHOOK_SECRET || '').trim().length >= 8),
        telegramWebhookConfigured: Boolean(_tgSec),
        uddoktapay: {
          enabled: udpCreds.enabled,
          baseUrl: udpCreds.baseUrl,
          hasApiKey: Boolean(udpCreds.apiKey),
          envManaged: udpCreds.envManaged,
        },
        ucbot: sanitizeUcbotForAdmin(db),
      },
      unipinVault: sanitizeVaultForAdmin(db),
      regularWedges: REGULAR_WHEEL_WEDGES.map((w) => ({
        id: w.id,
        title: w.title,
        line1: w.line1,
        weight: db.config.regularWeights[w.id] ?? w.weight,
      })),
      goldenWedges: GOLDEN_WHEEL_WEDGES.map((w) => ({
        id: w.id,
        title: w.title,
        line1: w.line1,
        weight: db.config.goldenWeights[w.id] ?? w.weight,
      })),
      stats: {
        totalUsers: usersList.length,
        totalSpins: db.spinsLog.length,
        totalOrders: db.ordersLog.length,
        totalDiscountGiven: db.ordersLog.reduce((a, o) => a + (o.discountSaved || 0), 0),
        pendingDeposits: db.walletDeposits.filter((d) => d.status === 'Pending').length,
        blockedDuplicates: (db.activityLog || []).filter((a) => a.action === 'Duplicate TrxID Blocked').length,
        smsReceivedCount: (db.smsPayments || []).length,
        smsMatchedCount: (db.smsPayments || []).filter((s) => s.status === 'Matched').length,
        uddoktapayCompletedCount: (db.uddoktaPayments || []).filter((p) => p.status === 'Completed').length,
        ucbotAutoDeliveredCount: db.ordersLog.filter((o) => o.autoDeliveryStatus === 'Delivered').length,
      },
      users: usersList,
      spinsLog: db.spinsLog.slice(0, 40),
      ordersLog: db.ordersLog.slice(0, 50),
      walletDeposits: db.walletDeposits.slice(0, 50),
      smsPayments: (db.smsPayments || []).slice(0, 60),
      activityLog: (db.activityLog || []).slice(0, 60),
    });
  });

  app.post('/api/admin/config', (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const b = (req.body || {}) as Partial<SpinStoreDatabase['config']>;
    if (b.regularWeights) db.config.regularWeights = { ...db.config.regularWeights, ...b.regularWeights };
    if (b.goldenWeights) db.config.goldenWeights = { ...db.config.goldenWeights, ...b.goldenWeights };
    if (b.rules) db.config.rules = { ...db.config.rules, ...b.rules };
    if (b.paymentNumbers) db.config.paymentNumbers = { ...db.config.paymentNumbers, ...b.paymentNumbers };
    if (b.support) db.config.support = { ...db.config.support, ...b.support };
    if (typeof b.walletCashbackPercent === 'number') {
      db.config.walletCashbackPercent = Math.max(0, Math.min(25, b.walletCashbackPercent));
    }
    if (b.flashSale) db.config.flashSale = { ...db.config.flashSale, ...b.flashSale };
    if (Array.isArray(b.promoCodes)) db.config.promoCodes = b.promoCodes;
    if (b.announcement && typeof b.announcement.text === 'string') {
      db.config.announcement = {
        active: Boolean(b.announcement.active),
        tagLabel: String(b.announcement.tagLabel || 'NOTICE').trim().slice(0, 18) || 'NOTICE',
        text: String(b.announcement.text || '').trim().slice(0, 260),
      };
    }
    if (Array.isArray(b.banners)) {
      db.config.banners = b.banners
        .filter((bn) => bn && typeof bn.title === 'string' && bn.title.trim())
        .slice(0, 10)
        .map((bn, idx) => ({
          id: String(bn.id || `bn-${Date.now()}-${idx}`),
          badge: String(bn.badge || 'OFFER').trim().slice(0, 24),
          title: String(bn.title || '').trim().slice(0, 90),
          subtitle: String(bn.subtitle || '').trim().slice(0, 160),
          ctaLabel: String(bn.ctaLabel || 'View').trim().slice(0, 28),
          actionType:
            bn.actionType === 'wallet' || bn.actionType === 'game' || bn.actionType === 'promo'
              ? bn.actionType
              : 'spin',
          actionTarget: bn.actionTarget ? String(bn.actionTarget).trim().slice(0, 40) : undefined,
          accent:
            bn.accent === 'blue' || bn.accent === 'emerald' || bn.accent === 'rose'
              ? bn.accent
              : 'gold',
          active: bn.active !== false,
        }));
    }
    if (b.catalog && Array.isArray(b.catalog.games) && Array.isArray(b.catalog.packages)) {
      db.config.catalog = {
        games: b.catalog.games.map((g: TopUpGame) => ({
          ...g,
          id: String(g.id || '').trim() || `game-${Date.now()}`,
          name: String(g.name || 'Game').trim(),
          publisher: String(g.publisher || 'Official').trim(),
          currencyName: String(g.currencyName || 'Credits').trim(),
          uidLabel: String(g.uidLabel || 'Player UID').trim(),
          uidPlaceholder: String(g.uidPlaceholder || 'Enter UID').trim(),
          active: g.active !== false,
        })),
        packages: b.catalog.packages.map((pk: TopUpPackage) => ({
          ...pk,
          id: String(pk.id || '').trim() || `pkg-${Date.now()}`,
          gameId: String(pk.gameId || ''),
          amountLabel: String(pk.amountLabel || 'Package').trim(),
          bonusLabel: pk.bonusLabel ? String(pk.bonusLabel).trim() : '',
          priceBdt: Math.max(10, Math.round(Number(pk.priceBdt) || 100)),
          popular: Boolean(pk.popular),
          inStock: pk.inStock !== false,
        })),
      };
    }
    if (b.siteSettings && typeof b.siteSettings === 'object') {
      const s = b.siteSettings;
      const cur = db.config.siteSettings || DEFAULT_SITE_SETTINGS;
      const cleanStr = (v: unknown, max: number, fb: string) =>
        typeof v === 'string' ? v.trim().slice(0, max) : fb;
      const validFontStyles = new Set(['default', 'esports', 'royal', 'bangla', 'neon']);
      const validSvgStyles = new Set(['none', 'gold_svg', 'neon_svg', 'fire_svg']);
      const cleanHex = (v: unknown, fb: string) =>
        typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim()) ? v.trim().toLowerCase() : fb;
      db.config.siteSettings = {
        siteName: cleanStr(s.siteName, 80, cur.siteName) || DEFAULT_SITE_SETTINGS.siteName,
        logoUrl: typeof s.logoUrl === 'string' && s.logoUrl.trim() ? s.logoUrl.trim().slice(0, 1500000) : cur.logoUrl,
        themeColor: cleanHex(s.themeColor, cur.themeColor || '#d97706'),
        themeAccent: cleanHex(s.themeAccent, cur.themeAccent || '#f59e0b'),
        fontStyle:
          typeof s.fontStyle === 'string' && validFontStyles.has(s.fontStyle)
            ? (s.fontStyle as SiteSettingsConfig['fontStyle'])
            : cur.fontStyle || 'default',
        svgTitleStyle:
          typeof s.svgTitleStyle === 'string' && validSvgStyles.has(s.svgTitleStyle)
            ? (s.svgTitleStyle as SiteSettingsConfig['svgTitleStyle'])
            : cur.svgTitleStyle || 'none',
        heroBanners: Array.isArray(s.heroBanners)
          ? s.heroBanners
              .filter((hb) => hb && typeof hb.imageUrl === 'string' && hb.imageUrl.trim())
              .slice(0, 12)
              .map((hb, idx) => ({
                id: String(hb.id || `hb-${Date.now()}-${idx}`),
                imageUrl: String(hb.imageUrl).trim().slice(0, 2500000),
                linkUrl: typeof hb.linkUrl === 'string' ? hb.linkUrl.trim().slice(0, 500) : '',
                alt: typeof hb.alt === 'string' ? hb.alt.trim().slice(0, 80) : `Banner ${idx + 1}`,
                active: hb.active !== false,
              }))
          : cur.heroBanners,
        popupActive: typeof s.popupActive === 'boolean' ? s.popupActive : cur.popupActive,
        popupImageUrl:
          typeof s.popupImageUrl === 'string' && s.popupImageUrl.trim()
            ? s.popupImageUrl.trim().slice(0, 2000000)
            : cur.popupImageUrl,
        popupText: typeof s.popupText === 'string' ? s.popupText.slice(0, 1000) : cur.popupText,
        telegramChannel: cleanStr(s.telegramChannel, 300, cur.telegramChannel),
        telegramGroup: cleanStr(s.telegramGroup, 300, cur.telegramGroup),
        youtubeChannel: cleanStr(s.youtubeChannel, 300, cur.youtubeChannel),
        helplineTitle: cleanStr(s.helplineTitle, 80, cur.helplineTitle) || DEFAULT_SITE_SETTINGS.helplineTitle,
        helplineHours: cleanStr(s.helplineHours, 80, cur.helplineHours) || DEFAULT_SITE_SETTINGS.helplineHours,
        appDownloadMode:
          s.appDownloadMode === 'play_store' || s.appDownloadMode === 'direct_apk'
            ? s.appDownloadMode
            : 'auto',
        appDownloadUrl: cleanStr(s.appDownloadUrl, 500, cur.appDownloadUrl),
        appStoreLabel: cleanStr(s.appStoreLabel, 40, cur.appStoreLabel) || 'Google Play',
        footerNoticeTitle: cleanStr(s.footerNoticeTitle, 40, cur.footerNoticeTitle) || 'নোটিশ:',
        footerNoticeText: cleanStr(s.footerNoticeText, 400, cur.footerNoticeText),
        footerAlertTitle: cleanStr(s.footerAlertTitle, 40, cur.footerAlertTitle) || 'বিশেষ সতর্কতা:',
        footerAlertText: cleanStr(s.footerAlertText, 400, cur.footerAlertText),
        productCards: Array.isArray(s.productCards)
          ? s.productCards
              .filter((pc) => pc && typeof pc.id === 'string')
              .slice(0, 20)
              .map((pc) => ({
                id: String(pc.id).trim().slice(0, 50),
                title: String(pc.title || '').trim().slice(0, 60),
                imageUrl: String(pc.imageUrl || '').trim().slice(0, 1500000),
              }))
          : cur.productCards,
      };
      if (db.config.siteSettings.telegramChannel) {
        db.config.support.telegram = db.config.siteSettings.telegramChannel;
      }
    }
    if (typeof b.telegramBotToken === 'string') db.config.telegramBotToken = b.telegramBotToken.trim();
    if (typeof b.telegramChatId === 'string') db.config.telegramChatId = b.telegramChatId.trim();
    if (typeof b.smsWebhookSecret === 'string' && b.smsWebhookSecret.trim().length >= 8) {
      db.config.smsWebhookSecret = b.smsWebhookSecret.trim().slice(0, 128);
    }
    if (b.uddoktapay && typeof b.uddoktapay === 'object') {
      const curUdp = db.config.uddoktapay || {
        enabled: false,
        explicitlyDisabled: false,
        baseUrl: '',
        apiKey: '',
      };
      const nextEnabled =
        typeof b.uddoktapay.enabled === 'boolean' ? b.uddoktapay.enabled : curUdp.enabled;
      const incomingBase =
        typeof b.uddoktapay.baseUrl === 'string' ? b.uddoktapay.baseUrl.trim() : curUdp.baseUrl;
      const validatedBase = incomingBase ? validateUddoktaBaseUrl(incomingBase) : '';
      if (incomingBase && !validatedBase) {
        res.status(400).json({
          error:
            'Invalid UddoktaPay Base URL. Must be a public https:// URL (e.g. https://sandbox.uddoktapay.com).',
        });
        return;
      }
      const nextKey =
        typeof b.uddoktapay.apiKey === 'string' && b.uddoktapay.apiKey.trim().length >= 8
          ? b.uddoktapay.apiKey.trim().slice(0, 256)
          : curUdp.apiKey;
      db.config.uddoktapay = {
        enabled: nextEnabled,
        explicitlyDisabled: !nextEnabled,
        baseUrl: validatedBase,
        apiKey: nextKey,
      };
    }
    if (b.ucbot && typeof b.ucbot === 'object') {
      const curUc = db.config.ucbot || {
        enabled: false,
        explicitlyDisabled: false,
        apiToken: '',
        shellCode: 'shell' as const,
        shellUsername: '',
        shellPassword: '',
        shellAutocode: '',
        packageRules: {},
      };
      const ucIn = b.ucbot as Partial<UcbotConfig>;
      const nextEnabled =
        typeof ucIn.enabled === 'boolean' ? ucIn.enabled : curUc.enabled;
      const nextToken =
        typeof ucIn.apiToken === 'string' && ucIn.apiToken.trim().length >= 8
          ? ucIn.apiToken.trim().slice(0, 128)
          : curUc.apiToken;
      const nextShellPass =
        typeof ucIn.shellPassword === 'string' && ucIn.shellPassword.length >= 1
          ? ucIn.shellPassword.slice(0, 200)
          : curUc.shellPassword;
      const nextShellAuto =
        typeof ucIn.shellAutocode === 'string' && ucIn.shellAutocode.trim().length >= 4
          ? ucIn.shellAutocode.trim().slice(0, 128)
          : curUc.shellAutocode;
      const cleanRules: Record<string, UcbotPackageRule> = {};
      if (ucIn.packageRules && typeof ucIn.packageRules === 'object') {
        for (const [k, rawR] of Object.entries(ucIn.packageRules)) {
          if (!rawR || typeof rawR !== 'object') continue;
          const mode =
            rawR.mode === 'unipin' || rawR.mode === 'shell' ? rawR.mode : 'manual';
          if (mode === 'manual') continue;
          cleanRules[String(k).slice(0, 60)] = {
            mode,
            unipinCount:
              mode === 'unipin'
                ? Math.max(1, Math.min(5, Math.round(Number(rawR.unipinCount) || 1)))
                : undefined,
            shellPackage:
              mode === 'shell'
                ? String(rawR.shellPackage || 'LITE').trim().slice(0, 40)
                : undefined,
          };
        }
      }
      const nextDiscordRaw =
        typeof ucIn.discordWebhookUrl === 'string'
          ? ucIn.discordWebhookUrl.trim()
          : undefined;
      let nextDiscord = curUc.discordWebhookUrl || '';
      if (nextDiscordRaw !== undefined) {
        if (nextDiscordRaw === '') {
          nextDiscord = '';
        } else {
          const validDiscord = validateDiscordWebhookUrl(nextDiscordRaw);
          if (!validDiscord) {
            res.status(400).json({
              error: 'Invalid Discord Webhook URL. Must be https://discord.com/api/webhooks/...',
            });
            return;
          }
          nextDiscord = validDiscord;
        }
      }
      db.config.ucbot = {
        enabled: nextEnabled,
        explicitlyDisabled: !nextEnabled,
        apiToken: nextToken,
        shellCode: ucIn.shellCode === 'sgshell' ? 'sgshell' : 'shell',
        shellUsername:
          typeof ucIn.shellUsername === 'string'
            ? ucIn.shellUsername.trim().slice(0, 80)
            : curUc.shellUsername,
        shellPassword: nextShellPass,
        shellAutocode: nextShellAuto,
        discordWebhookUrl: nextDiscord,
        packageRules:
          ucIn.packageRules && typeof ucIn.packageRules === 'object'
            ? cleanRules
            : curUc.packageRules,
      };
    }
    logActivity(
      db,
      'Settings Saved',
      'Updated store configuration, payment gateway, auto-delivery, branding, banners, or weights.',
      'info',
      'Admin'
    );
    saveDb(db);
    const savedUdp = getUddoktaCredentials(db);
    const { telegramWebhookSecret: _savedTgSec, ucbot: _savedUcRaw, ...safeSavedCfg } = db.config;
    res.json({
      ok: true,
      config: {
        ...safeSavedCfg,
        smsWebhookSecret: getSmsWebhookSecret(db),
        telegramWebhookConfigured: Boolean(_savedTgSec),
        uddoktapay: {
          enabled: savedUdp.enabled,
          baseUrl: savedUdp.baseUrl,
          hasApiKey: Boolean(savedUdp.apiKey),
          envManaged: savedUdp.envManaged,
        },
        ucbot: sanitizeUcbotForAdmin(db),
      },
      unipinVault: sanitizeVaultForAdmin(db),
    });
  });

  app.post('/api/admin/uddoktapay/test', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const creds = getUddoktaCredentials(db);
    if (!creds.baseUrl || !creds.apiKey) {
      res.status(400).json({
        ok: false,
        error: 'Please enter & save a valid HTTPS Base URL and API Key first.',
      });
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const resp = await fetch(`${creds.baseUrl}/api/verify-payment`, {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'RT-UDDOKTAPAY-API-KEY': creds.apiKey,
        },
        body: JSON.stringify({ invoice_id: 'CONNECTION_PROBE_TEST' }),
      });
      const body = (await resp.json().catch(() => ({}))) as { message?: string };
      const msg = String(body.message || '');
      if (resp.status === 401 || resp.status === 403 || /unauthorized|invalid api key/i.test(msg)) {
        res.status(400).json({
          ok: false,
          error: 'API Key rejected by UddoktaPay (Unauthorized). Check your RT-UDDOKTAPAY-API-KEY.',
        });
        return;
      }
      res.json({
        ok: true,
        message: `Connected to ${creds.baseUrl} cleanly (${msg || `HTTP ${resp.status}`}).`,
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to connect to UddoktaPay server',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/admin/sms/test', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const parsed = parseMobileBankingSms((req.body || {}) as Record<string, unknown>);
    if (!parsed.ok) {
      res.status(400).json({ ok: false, error: parsed.error });
      return;
    }
    const result = await ingestSmsPayment(db, parsed, 'Admin SMS Test');
    res.json({
      ok: true,
      duplicate: result.duplicate,
      matched: Boolean(result.matched),
      matchedRefId: result.matched?.refId || null,
      sms: result.sms,
    });
  });

  app.post('/api/admin/orders/status', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const { orderId, status } = (req.body || {}) as { orderId?: string; status?: OrderStatus };
    const allowed: OrderStatus[] = ['Pending', 'Processing', 'Completed', 'Rejected'];
    if (!orderId || !status || !allowed.includes(status)) {
      res.status(400).json({ error: 'INVALID_STATUS' });
      return;
    }
    const result = applyOrderStatusUpdate(db, orderId, status, 'Admin');
    if (!result.ok || !result.order) {
      res.status(404).json({ error: result.error });
      return;
    }
    if (status === 'Processing') {
      await tryAutoDeliverOrder(db, result.order, 'Admin Processing Auto-Deliver');
    }
    res.json({ ok: true, order: result.order });
  });

  app.post('/api/admin/ucbot/run-queue', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const summary = await processAutoOrderQueue(db, true);
    res.json({ ok: true, ...summary });
  });

  app.post('/api/admin/discord/test', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const result = await sendDiscordAlert(db, {
      title: '🤖 FF Auto Order Bot Connected!',
      description: 'Discord Auto Order & Stock alerts are working cleanly for your storefront.',
      color: 0x14b8a6,
    });
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/orders/auto-deliver', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const { orderId } = (req.body || {}) as { orderId?: string };
    const logOrd = db.ordersLog.find((o) => o.id === orderId);
    if (!logOrd) {
      res.status(404).json({ error: 'ORDER_NOT_FOUND' });
      return;
    }
    if (logOrd.status === 'Rejected' || logOrd.status === 'Completed') {
      res.status(400).json({ error: `Order is already ${logOrd.status}` });
      return;
    }
    if (logOrd.autoDeliveryStatus === 'Failed') {
      logOrd.autoDeliveryStatus = 'Pending';
    }
    const resAuto = await tryAutoDeliverOrder(db, logOrd, 'Admin Retry');
    if (!resAuto.attempted) {
      res.status(400).json({ ok: false, error: resAuto.error || 'Auto-delivery rule or token not configured.' });
      return;
    }
    res.json({ ok: resAuto.delivered, order: logOrd, error: resAuto.error });
  });

  app.post('/api/admin/ucbot/status', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const creds = getUcbotCredentials(db);
    if (!creds.apiToken) {
      res.status(400).json({ ok: false, error: 'Please paste & save your UcBot UUID API Token first.' });
      return;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const resp = await fetch(
        `${UCBOT_API_BASE}/status/${encodeURIComponent(creds.apiToken)}`,
        {
          signal: ctrl.signal,
          headers: { Accept: 'application/json' },
        }
      );
      const data = (await resp.json().catch(() => ({}))) as {
        status?: string;
        data?: {
          name?: string;
          account_status?: string;
          credits?: { max_limit?: number; limit_left?: number; used_this_month?: number };
          expiry_date?: string;
          is_expired?: boolean;
        };
        error?: string;
        message?: string;
      };
      if (!resp.ok || data.status !== 'success' || !data.data) {
        res.status(400).json({
          ok: false,
          error: data.error || data.message || `UcBot returned HTTP ${resp.status}`,
        });
        return;
      }
      res.json({ ok: true, statusData: data.data });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to reach ffapi.ucbot.net',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/admin/ucbot/vault/add', (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const { packageId, codesText } = (req.body || {}) as {
      packageId?: string;
      codesText?: string;
    };
    const cleanPkgId = String(packageId || '').trim();
    if (!cleanPkgId) {
      res.status(400).json({ error: 'Please select a package.' });
      return;
    }
    const lines = String(codesText || '')
      .split(/[\r\n,]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 8 && s.length <= 80);
    if (lines.length === 0) {
      res.status(400).json({ error: 'Paste at least 1 valid UniPin code (BDMB-... / UPBD-...).' });
      return;
    }
    if (!Array.isArray(db.unipinVault)) db.unipinVault = [];
    const existingSet = new Set(db.unipinVault.map((v) => v.code));
    let added = 0;
    let skipped = 0;
    for (const c of lines) {
      if (existingSet.has(c)) {
        skipped += 1;
        continue;
      }
      existingSet.add(c);
      db.unipinVault.unshift({
        id: `UP-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
        packageId: cleanPkgId,
        code: c,
        status: 'Unused',
        addedAt: `${getTodayBD()} ${formatTimeBD()}`,
      });
      added += 1;
    }
    db.unipinVault = db.unipinVault.slice(0, 800);
    logActivity(
      db,
      'UniPin Stock Added',
      `Added ${added} UniPin code(s) for package ${cleanPkgId}${skipped ? ` (${skipped} duplicates skipped)` : ''}`,
      'info',
      'Admin'
    );
    saveDb(db);
    res.json({ ok: true, added, skipped, unipinVault: sanitizeVaultForAdmin(db) });
  });

  app.post('/api/admin/ucbot/vault/delete', (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const { id } = (req.body || {}) as { id?: string };
    if (!Array.isArray(db.unipinVault)) db.unipinVault = [];
    const idx = db.unipinVault.findIndex((v) => v.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'CODE_NOT_FOUND' });
      return;
    }
    if (db.unipinVault[idx].status === 'InProgress') {
      res.status(400).json({ error: 'Code is currently in progress.' });
      return;
    }
    db.unipinVault.splice(idx, 1);
    saveDb(db);
    res.json({ ok: true, unipinVault: sanitizeVaultForAdmin(db) });
  });

  app.post('/api/admin/wallet/action', (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const { depositId, action } = (req.body || {}) as {
      depositId?: string;
      action?: 'Approved' | 'Rejected';
    };
    if (!depositId || (action !== 'Approved' && action !== 'Rejected')) {
      res.status(400).json({ error: 'INVALID_ACTION' });
      return;
    }
    const result = applyDepositActionUpdate(db, depositId, action, 'Admin');
    if (!result.ok) {
      res.status(result.error === 'DEPOSIT_NOT_FOUND' ? 404 : 400).json({ error: result.error });
      return;
    }
    res.json({ ok: true, deposit: result.deposit });
  });

  app.post('/api/admin/orders/reply', (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const { orderId, message } = (req.body || {}) as { orderId?: string; message?: string };
    const cleanMsg = (message || '').trim().slice(0, 600);
    if (!orderId || !cleanMsg) {
      res.status(400).json({ error: 'Please write a message.' });
      return;
    }
    const logOrd = db.ordersLog.find((o) => o.id === orderId);
    if (!logOrd) {
      res.status(404).json({ error: 'ORDER_NOT_FOUND' });
      return;
    }
    const replyMsg: SupportMessage = {
      id: `adm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      sender: 'admin',
      senderName: 'Admin Support',
      text: cleanMsg,
      createdAt: formatTimeBD(),
    };
    logOrd.supportMessages = [...(logOrd.supportMessages || []), replyMsg].slice(-40);
    const owner = db.users[logOrd.userIdentifier.toLowerCase()];
    if (owner) {
      const uOrd = owner.orders.find((o) => o.id === orderId);
      if (uOrd && uOrd !== logOrd) {
        uOrd.supportMessages = [...(uOrd.supportMessages || []), replyMsg].slice(-40);
      }
    }
    logActivity(
      db,
      'Support Reply Sent',
      `Replied to ${orderId}: "${cleanMsg.slice(0, 60)}${cleanMsg.length > 60 ? '...' : ''}"`,
      'info',
      'Admin'
    );
    saveDb(db);
    res.json({ ok: true, order: logOrd });
  });

  app.post('/api/admin/telegram/test', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const result = await sendTelegram(
      db,
      '✅ <b>Crazy_top_up (24) Test Alert</b>\nTelegram Order &amp; Wallet Notification is working properly!'
    );
    logActivity(
      db,
      'Telegram Test Alert',
      result.ok ? 'Test notification sent to Telegram.' : `Telegram error: ${result.error}`,
      result.ok ? 'success' : 'danger',
      'Admin'
    );
    saveDb(db);
    if (!result.ok) {
      res.status(400).json(result);
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/telegram/register-webhook', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const { token, chatId } = getTelegramCreds(db);
    if (!token || !chatId) {
      res.status(400).json({ ok: false, error: 'Please save Telegram Bot Token & Chat ID first.' });
      return;
    }
    if (!db.config.telegramWebhookSecret || db.config.telegramWebhookSecret.length < 16) {
      db.config.telegramWebhookSecret = crypto.randomBytes(16).toString('hex');
      saveDb(db);
    }
    const origin = getSafeRequestOrigin(req);
    const webhookUrl = `${origin}/api/telegram/webhook`;
    if (!webhookUrl.startsWith('https://')) {
      res.status(400).json({
        ok: false,
        error: `Telegram requires an HTTPS public URL for 1-Tap buttons (current origin: ${origin}). Deploy to HTTPS / set APP_URL first.`,
      });
      return;
    }
    try {
      const resp = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: webhookUrl,
          secret_token: db.config.telegramWebhookSecret,
          allowed_updates: ['callback_query', 'message'],
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; description?: string };
      if (!resp.ok || !data.ok) {
        res.status(400).json({ ok: false, error: data.description || `HTTP ${resp.status}` });
        return;
      }
      logActivity(db, 'Telegram Bot Webhook Enabled', `Registered Telegram bot commands & 1-Tap buttons on ${webhookUrl}`, 'success', 'Admin');
      saveDb(db);
      res.json({ ok: true, webhookUrl });
    } catch (err) {
      res.status(502).json({ ok: false, error: err instanceof Error ? err.message : 'Telegram setWebhook failed' });
    }
  });

  app.post('/api/telegram/webhook', async (req: Request, res: Response) => {
    const expectedSec = (db.config.telegramWebhookSecret || '').trim();
    const hdrSec = String(req.header('x-telegram-bot-api-secret-token') || '').trim();
    if (!expectedSec || !timingSafeEqualsStr(hdrSec, expectedSec)) {
      res.status(401).json({ ok: false });
      return;
    }
    const { token, chatId } = getTelegramCreds(db);
    const body = (req.body || {}) as {
      callback_query?: {
        id?: string;
        data?: string;
        from?: { first_name?: string; username?: string };
        message?: { message_id?: number; chat?: { id?: number | string } };
      };
      message?: {
        text?: string;
        chat?: { id?: number | string };
        from?: { first_name?: string; username?: string };
      };
    };

    const replyToTgChat = async (targetChatId: string, htmlText: string) => {
      if (!token || !targetChatId) return;
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: targetChatId,
          text: htmlText,
          parse_mode: 'HTML',
        }),
      }).catch(() => {});
    };

    // Handle Telegram Bot Commands (/start, /packages, /check, /status, Admin /queue & /credits)
    const msg = body.message;
    if (msg && msg.text && msg.chat?.id != null) {
      const msgChatId = String(msg.chat.id);
      const rawText = String(msg.text || '').trim();
      const [cmdRaw, ...args] = rawText.split(/\s+/);
      const cmd = (cmdRaw || '').split('@')[0].toLowerCase();
      const origin = getSafeRequestOrigin(req);
      const isAdminChat = Boolean(chatId && msgChatId === chatId);

      if (cmd === '/start' || cmd === '/help') {
        const siteTitle = escapeTelegramHtml(db.config.siteSettings?.siteName || 'Crazy_Top_Up (24)');
        const autoMeta = getPublicAutoOrderBotMeta(db);
        await replyToTgChat(
          msgChatId,
          `🤖 <b>${siteTitle} — FF Auto Order Bot</b>\n` +
            `Status: ${autoMeta.enabled ? '🟢 24/7 Auto Delivery Active' : '🟡 Manual + Admin Queue'}\n\n` +
            `📌 <b>Available Commands:</b>\n` +
            `• <code>/packages</code> — View live FF packages & prices\n` +
            `• <code>/check 123456789</code> — Verify FF Player Name by UID\n` +
            `• <code>/status ORD-123456</code> — Track live order delivery\n` +
            (isAdminChat
              ? `• <code>/queue</code> — Run & inspect Admin Auto-Order Queue\n• <code>/credits</code> — Check UcBot API credits\n`
              : '') +
            `\n🌐 Instant Web Checkout: ${escapeTelegramHtml(origin)}`
        );
      } else if (cmd === '/packages') {
        const autoMeta = getPublicAutoOrderBotMeta(db);
        const ffPkgs = (db.config.catalog?.packages || [])
          .filter((p) => p && (p.gameId.includes('ff') || p.gameId.includes('free') || p.gameId.includes('uid')))
          .slice(0, 15);
        const list = (ffPkgs.length > 0 ? ffPkgs : (db.config.catalog?.packages || []).slice(0, 12))
          .map((p) => {
            const isAuto = autoMeta.autoPackageIds.includes(p.id);
            return `• <b>${escapeTelegramHtml(p.amountLabel)}</b> — ৳${p.priceBdt}${isAuto ? ' ⚡Auto' : ''}`;
          })
          .join('\n');
        await replyToTgChat(
          msgChatId,
          `💎 <b>Live Top-Up Packages</b>\n\n${list || 'No packages found.'}\n\n👉 Order anytime: ${escapeTelegramHtml(origin)}`
        );
      } else if (cmd === '/check') {
        const uid = String(args[0] || '').trim();
        if (!/^\d{5,15}$/.test(uid)) {
          await replyToTgChat(msgChatId, '❌ Usage: <code>/check 5162333961</code> (5–15 digit FF UID)');
        } else {
          try {
            const pResp = await fetch(`https://auraffxserverinfocheckerapi.onrender.com/api/player?uid=${encodeURIComponent(uid)}`);
            const pData = (await pResp.json().catch(() => ({}))) as { nickname?: string; name?: string; region?: string; level?: number };
            const nick = pData.nickname || pData.name;
            if (pResp.ok && nick) {
              await replyToTgChat(
                msgChatId,
                `🎮 <b>FF Player Found!</b>\n👤 Nickname: <b>${escapeTelegramHtml(nick)}</b>\n🆔 UID: <code>${uid}</code>${
                  pData.region ? `\n🌍 Region: ${escapeTelegramHtml(String(pData.region))}` : ''
                }${pData.level ? ` · Lv.${Number(pData.level)}` : ''}`
              );
            } else {
              await replyToTgChat(msgChatId, `⚠️ Player not found for UID <code>${uid}</code>.`);
            }
          } catch {
            await replyToTgChat(msgChatId, '⚠️ Player lookup service busy. Please try again.');
          }
        }
      } else if (cmd === '/status') {
        const oid = String(args[0] || '').trim().toUpperCase();
        const found = oid ? db.ordersLog.find((o) => o.id.toUpperCase() === oid) : undefined;
        if (!found) {
          await replyToTgChat(msgChatId, '❌ Order not found. Usage: <code>/status ORD-123456</code>');
        } else {
          const maskedUid = found.playerUid.length > 4 ? `${found.playerUid.slice(0, 3)}***${found.playerUid.slice(-2)}` : found.playerUid;
          await replyToTgChat(
            msgChatId,
            `📦 <b>Order Live Status</b>\n🆔 ID: <code>${escapeTelegramHtml(found.id)}</code>\n🎮 Package: ${escapeTelegramHtml(found.packageLabel)}\n🎯 UID: <code>${escapeTelegramHtml(maskedUid)}</code>\n📊 Status: <b>${escapeTelegramHtml(found.status || 'Pending')}</b>${
              found.autoDeliveryStatus ? `\n🤖 Bot Engine: <b>${escapeTelegramHtml(found.autoDeliveryStatus)}</b>` : ''
            }${found.deliveredNickname ? `\n✨ Player: <b>${escapeTelegramHtml(found.deliveredNickname)}</b>` : ''}`
          );
        }
      } else if (cmd === '/queue' && isAdminChat) {
        const resQ = await processAutoOrderQueue(db, true);
        await replyToTgChat(
          msgChatId,
          `⚙️ <b>Auto Order Queue Processed</b>\n• Checked: <b>${resQ.checked}</b>\n• Delivered: <b>${resQ.delivered}</b>\n• Failed/Paused: <b>${resQ.failed}</b>`
        );
      } else if (cmd === '/credits' && isAdminChat) {
        const creds = getUcbotCredentials(db);
        if (!creds.apiToken) {
          await replyToTgChat(msgChatId, '⚠️ UcBot API Token is not configured in Admin Panel.');
        } else {
          try {
            const cResp = await fetch(`${UCBOT_API_BASE}/status/${encodeURIComponent(creds.apiToken)}`, { headers: { Accept: 'application/json' } });
            const cData = (await cResp.json().catch(() => ({}))) as { status?: string; data?: { name?: string; credits?: { limit_left?: number; max_limit?: number }; expiry_date?: string } };
            if (cResp.ok && cData.status === 'success' && cData.data) {
              const cr = cData.data.credits || {};
              await replyToTgChat(
                msgChatId,
                `⚡ <b>UcBot API Status</b>\n👤 Account: <b>${escapeTelegramHtml(cData.data.name || 'Active')}</b>\n💳 Credits Left: <b>${cr.limit_left ?? '?'} / ${cr.max_limit ?? '?'}</b>`
              );
            } else {
              await replyToTgChat(msgChatId, '⚠️ Could not fetch UcBot credits.');
            }
          } catch {
            await replyToTgChat(msgChatId, '⚠️ Network error reaching ffapi.ucbot.net.');
          }
        }
      }
      res.json({ ok: true });
      return;
    }

    const cb = body.callback_query;
    if (!cb || !cb.id || !cb.data) {
      res.json({ ok: true });
      return;
    }
    const incomingChatId = String(cb.message?.chat?.id ?? '');
    if (!chatId || incomingChatId !== chatId) {
      res.json({ ok: true });
      return;
    }
    const parts = String(cb.data).split(':');
    const actor = cb.from?.username ? `@${cb.from.username}` : cb.from?.first_name || 'Telegram Admin';
    let toastText = 'Action noted';

    if (parts[0] === 'ord' && parts[2]) {
      if (parts[1] === 'deliver') {
        const logOrd = db.ordersLog.find((o) => o.id === parts[2]);
        if (!logOrd) {
          toastText = 'Order not found';
        } else {
          if (logOrd.autoDeliveryStatus === 'Failed') logOrd.autoDeliveryStatus = 'Pending';
          const autoR = await tryAutoDeliverOrder(db, logOrd, `Telegram Bot (${actor})`);
          toastText = autoR.delivered ? `Delivered ${parts[2]}!` : `Bot: ${autoR.error || 'Not configured'}`;
        }
      } else {
        const nextStatus: OrderStatus | null =
          parts[1] === 'complete' ? 'Completed' : parts[1] === 'reject' ? 'Rejected' : null;
        if (nextStatus) {
          const r = applyOrderStatusUpdate(db, parts[2], nextStatus, `Telegram (${actor})`);
          toastText = r.ok ? `Order ${parts[2]} → ${nextStatus}` : `Order error: ${r.error}`;
        }
      }
    } else if (parts[0] === 'dep' && parts[2]) {
      const nextAction =
        parts[1] === 'approve' ? 'Approved' : parts[1] === 'reject' ? 'Rejected' : null;
      if (nextAction) {
        const r = applyDepositActionUpdate(db, parts[2], nextAction, `Telegram (${actor})`);
        toastText = r.ok ? `Deposit ${parts[2]} → ${nextAction}` : `Deposit: ${r.error}`;
      }
    }

    if (token) {
      await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callback_query_id: cb.id, text: toastText }),
      }).catch(() => {});
      if (cb.message?.message_id) {
        await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: incomingChatId,
            message_id: cb.message.message_id,
            reply_markup: { inline_keyboard: [] },
          }),
        }).catch(() => {});
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/ff-player', async (req: Request, res: Response) => {
    const uid = String(req.query.uid || '').trim();
    if (!/^\d{5,15}$/.test(uid)) {
      res.status(400).json({ error: 'Invalid UID' });
      return;
    }
    const targetUrl =
      'https://auraffxserverinfocheckerapi.onrender.com/api/player?uid=' +
      encodeURIComponent(uid);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const upstream = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'User-Agent': 'CrazyTopUp24/1.0',
        },
      });
      const text = await upstream.text();
      let parsed: unknown = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
      if (!upstream.ok) {
        res
          .status(upstream.status)
          .json(parsed && typeof parsed === 'object' ? parsed : { error: 'Upstream error' });
        return;
      }
      if (!parsed || typeof parsed !== 'object') {
        res.status(502).json({ error: 'Invalid upstream JSON' });
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json(parsed);
    } catch (err) {
      const aborted = err instanceof Error && err.name === 'AbortError';
      res.status(aborted ? 504 : 502).json({
        error: aborted ? 'Player API timeout' : 'Failed to fetch player info',
      });
    } finally {
      clearTimeout(timer);
    }
  });

  const serveUpdatedZip = (_req: Request, res: Response) => {
    const candidates = [
      path.resolve(process.cwd(), 'public', 'crazy-topup-spin.zip'),
      path.resolve(process.cwd(), 'dist', 'crazy-topup-spin.zip'),
    ];
    const zipPath = candidates.find((p) => fs.existsSync(p));
    if (!zipPath) {
      res.status(404).json({ error: 'Zip bundle not found' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.download(zipPath, 'crazy-topup-spin.zip');
  };

  app.get('/crazy-topup-spin.zip', serveUpdatedZip);
  app.get('/api/download-zip', serveUpdatedZip);

  app.post('/api/admin/github-push', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const body = (req.body || {}) as {
      repo?: string;
      branch?: string;
      token?: string;
      commitMessage?: string;
    };

    const token = String(body.token || process.env.GITHUB_TOKEN || '').trim();
    if (!token) {
      res.status(400).json({ error: 'GitHub Personal Access Token দিন।' });
      return;
    }

    let rawRepo = String(body.repo || '').trim();
    rawRepo = rawRepo
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/^\/+|\/+$/g, '');
    const parts = rawRepo.split('/').filter(Boolean);
    if (parts.length < 2) {
      res.status(400).json({ error: 'সঠিক GitHub Repo দিন (যেমন: username/repo)' });
      return;
    }
    const owner = parts[0];
    const repoName = parts[1];
    if (
      !/^[A-Za-z0-9_.-]+$/.test(owner) ||
      !/^[A-Za-z0-9_.-]+$/.test(repoName) ||
      owner === '.' ||
      owner === '..' ||
      repoName === '.' ||
      repoName === '..'
    ) {
      res.status(400).json({ error: 'Invalid GitHub owner or repository name.' });
      return;
    }

    const requestedBranch = String(body.branch || '').trim();
    if (
      requestedBranch &&
      requestedBranch.toLowerCase() !== 'auto' &&
      (!/^[A-Za-z0-9._/-]+$/.test(requestedBranch) ||
        requestedBranch.includes('..') ||
        requestedBranch.startsWith('/') ||
        requestedBranch.endsWith('/'))
    ) {
      res.status(400).json({ error: 'Invalid branch name.' });
      return;
    }

    const commitMessage =
      String(body.commitMessage || '').trim().slice(0, 180) ||
      'Deploy Crazy_top_up (24) project with full folder structure';

    const baseApi = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`;
    const ghHeaders = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'CrazyTopUp24-AdminDeployer',
      'Content-Type': 'application/json',
    };

    const ghCall = async (subPath: string, method: string, payload?: unknown) => {
      const resp = await fetch(`${baseApi}${subPath}`, {
        method,
        headers: ghHeaders,
        body: payload !== undefined ? JSON.stringify(payload) : undefined,
      });
      const data = await resp.json().catch(() => ({}));
      return { ok: resp.ok, status: resp.status, data };
    };

    try {
      const repoInfo = await ghCall('', 'GET');
      if (!repoInfo.ok) {
        const msg =
          repoInfo.status === 401
            ? 'GitHub Token ভুল বা মেয়াদ শেষ হয়েছে।'
            : repoInfo.status === 404
            ? `Repository (${owner}/${repoName}) পাওয়া যায়নি বা টোকেনে অ্যাক্সেস নেই।`
            : String((repoInfo.data as { message?: string })?.message || `GitHub error (${repoInfo.status})`);
        res.status(repoInfo.status >= 400 && repoInfo.status < 500 ? repoInfo.status : 502).json({ error: msg });
        return;
      }

      const defaultBranch = String((repoInfo.data as { default_branch?: string })?.default_branch || 'main');
      const branch =
        !requestedBranch || requestedBranch.toLowerCase() === 'auto'
          ? defaultBranch
          : requestedBranch;
      const encodedBranch = branch.split('/').map(encodeURIComponent).join('/');
      let parentSha: string | null = null;
      let branchExists = false;

      const refCheck = await ghCall(`/git/ref/heads/${encodedBranch}`, 'GET');
      if (refCheck.ok && (refCheck.data as { object?: { sha?: string } })?.object?.sha) {
        parentSha = (refCheck.data as { object: { sha: string } }).object.sha;
        branchExists = true;
      } else {
        if (branch !== defaultBranch) {
          const encDef = defaultBranch.split('/').map(encodeURIComponent).join('/');
          const defRef = await ghCall(`/git/ref/heads/${encDef}`, 'GET');
          if (defRef.ok && (defRef.data as { object?: { sha?: string } })?.object?.sha) {
            parentSha = (defRef.data as { object: { sha: string } }).object.sha;
          }
        }
        if (!parentSha) {
          const initRes = await ghCall('/contents/README.md', 'PUT', {
            message: 'Initialize repository',
            content: Buffer.from(`# ${repoName}\n`).toString('base64'),
            branch,
          });
          if (!initRes.ok) {
            const initMsg = String(
              (initRes.data as { message?: string })?.message || 'Failed to initialize empty repository.'
            );
            res.status(400).json({ error: `GitHub repo init failed: ${initMsg}` });
            return;
          }
          const initCommitSha = (initRes.data as { commit?: { sha?: string } })?.commit?.sha || null;
          parentSha = initCommitSha;
          branchExists = true;
        }
      }

      const rootDir = process.cwd();
      const excludeDirs = new Set(['node_modules', 'dev-dist', '.git', '.aistudio']);
      const excludeFiles = new Set([
        '.env',
        '.env.local',
        'crazy-topup-spin.zip',
        'crazy-topup-spin.zip.tmp',
      ]);

      const collectedFiles: { relPath: string; absPath: string }[] = [];
      const walkProject = (dir: string) => {
        const entries = fs.readdirSync(dir, { withFileTypes: true });
        for (const entry of entries) {
          const full = path.join(dir, entry.name);
          const rel = path.relative(rootDir, full).replace(/\\/g, '/');
          if (entry.isDirectory()) {
            if (excludeDirs.has(entry.name)) continue;
            if (
              rel === 'data' ||
              rel === 'public/assets/aistudio' ||
              rel === 'dist/assets/aistudio'
            ) {
              continue;
            }
            walkProject(full);
          } else if (entry.isFile()) {
            if (
              excludeFiles.has(entry.name) ||
              entry.name.startsWith('.env.') && entry.name !== '.env.example' ||
              entry.name.endsWith('.log')
            ) {
              continue;
            }
            collectedFiles.push({ relPath: rel, absPath: full });
          }
        }
      };
      walkProject(rootDir);

      if (collectedFiles.length === 0) {
        res.status(500).json({ error: 'No project files found to push.' });
        return;
      }

      const treeEntries: { path: string; mode: '100644'; type: 'blob'; sha: string }[] = [];
      const treePathSet = new Set<string>();
      const pushTreeEntry = (entry: { path: string; mode: '100644'; type: 'blob'; sha: string }) => {
        if (!entry.path || !entry.sha || treePathSet.has(entry.path)) return;
        treePathSet.add(entry.path);
        treeEntries.push(entry);
      };

      const hasServerJs = collectedFiles.some((f) => f.relPath === 'server.js');
      if (!hasServerJs) {
        const shimRes = await ghCall('/git/blobs', 'POST', {
          content: Buffer.from("import './server.ts';\n", 'utf8').toString('base64'),
          encoding: 'base64',
        });
        if (shimRes.ok && (shimRes.data as { sha?: string })?.sha) {
          pushTreeEntry({
            path: 'server.js',
            mode: '100644',
            type: 'blob',
            sha: (shimRes.data as { sha: string }).sha,
          });
        }
      }

      const batchSize = 6;
      for (let i = 0; i < collectedFiles.length; i += batchSize) {
        const batch = collectedFiles.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map(async (f) => {
            const buf = fs.readFileSync(f.absPath);
            const blobRes = await ghCall('/git/blobs', 'POST', {
              content: buf.toString('base64'),
              encoding: 'base64',
            });
            if (!blobRes.ok || !(blobRes.data as { sha?: string })?.sha) {
              throw new Error(
                String((blobRes.data as { message?: string })?.message || `Blob upload failed for ${f.relPath}`)
              );
            }
            return {
              path: f.relPath,
              mode: '100644' as const,
              type: 'blob' as const,
              sha: (blobRes.data as { sha: string }).sha,
            };
          })
        );
        for (const item of batchResults) pushTreeEntry(item);
      }

      // Preserve custom storefront/banner/card images already in the user's GitHub repository
      if (parentSha) {
        try {
          const existingTreeRes = await ghCall(`/git/trees/${encodeURIComponent(parentSha)}?recursive=1`, 'GET');
          const rawTree = Array.isArray((existingTreeRes.data as { tree?: unknown[] })?.tree)
            ? ((existingTreeRes.data as { tree: { path?: string; type?: string; sha?: string }[] }).tree)
            : [];
          for (const item of rawTree) {
            if (item.type !== 'blob' || !item.path || !item.sha) continue;
            const itemPath = String(item.path).replace(/^\/+/, '');
            const lowerPath = itemPath.toLowerCase();
            if (!/\.(jpg|jpeg|png|webp)$/i.test(lowerPath)) continue;
            if (
              lowerPath.startsWith('node_modules/') ||
              lowerPath.startsWith('src/assets/') ||
              lowerPath.startsWith('dist/assets/') ||
              lowerPath.includes('assets/aistudio/')
            ) {
              continue;
            }
            const baseName = path.posix.basename(itemPath);
            const lowerBase = baseName.toLowerCase();
            if (
              lowerBase.startsWith('pwa-') ||
              lowerBase.startsWith('apple-touch-icon') ||
              lowerBase.startsWith('crest-') ||
              lowerBase.startsWith('guild-glory-bot')
            ) {
              continue;
            }
            if (lowerPath.startsWith('public/uploads/') || lowerPath.startsWith('uploads/')) {
              pushTreeEntry({
                path: `public/uploads/${baseName}`,
                mode: '100644',
                type: 'blob',
                sha: item.sha,
              });
            } else {
              pushTreeEntry({
                path: `public/${baseName}`,
                mode: '100644',
                type: 'blob',
                sha: item.sha,
              });
              pushTreeEntry({
                path: `dist/${baseName}`,
                mode: '100644',
                type: 'blob',
                sha: item.sha,
              });
            }
          }
        } catch {
          // Non-fatal: continue pushing without legacy tree inspection
        }
      }

      const treeRes = await ghCall('/git/trees', 'POST', { tree: treeEntries });
      if (!treeRes.ok || !(treeRes.data as { sha?: string })?.sha) {
        res.status(502).json({
          error: String((treeRes.data as { message?: string })?.message || 'Failed to create Git tree'),
        });
        return;
      }

      const commitRes = await ghCall('/git/commits', 'POST', {
        message: commitMessage,
        tree: (treeRes.data as { sha: string }).sha,
        parents: parentSha ? [parentSha] : [],
      });
      if (!commitRes.ok || !(commitRes.data as { sha?: string })?.sha) {
        res.status(502).json({
          error: String((commitRes.data as { message?: string })?.message || 'Failed to create Git commit'),
        });
        return;
      }

      const commitSha = (commitRes.data as { sha: string }).sha;
      const refUpdate = branchExists
        ? await ghCall(`/git/refs/heads/${encodedBranch}`, 'PATCH', { sha: commitSha, force: true })
        : await ghCall('/git/refs', 'POST', { ref: `refs/heads/${branch}`, sha: commitSha });

      if (!refUpdate.ok) {
        res.status(502).json({
          error: String((refUpdate.data as { message?: string })?.message || 'Failed to update branch ref'),
        });
        return;
      }

      res.json({
        ok: true,
        repo: `${owner}/${repoName}`,
        branch,
        filesCount: treeEntries.length,
        commitSha,
        repoUrl: `https://github.com/${owner}/${repoName}/tree/${encodeURIComponent(branch)}`,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'GitHub push failed',
      });
    }
  });

  const hasValidImageMagic = (buf: Buffer): boolean => {
    if (buf.length < 12) return false;
    const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    const isWebp =
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP';
    return isPng || isJpg || isWebp;
  };

  app.post('/api/admin/upload-image', (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { dataUrl, filename } = (req.body || {}) as {
      dataUrl?: string;
      filename?: string;
    };
    const raw = String(dataUrl || '').trim();
    const match = raw.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!match) {
      res.status(400).json({ error: 'Invalid image format. Allowed: PNG, JPG, WEBP.' });
      return;
    }
    const extRaw = match[1].toLowerCase();
    const ext = extRaw === 'jpeg' ? 'jpg' : extRaw;
    const base64Clean = match[2].replace(/\s+/g, '');
    const buf = Buffer.from(base64Clean, 'base64');
    if (buf.length < 32 || buf.length > 4 * 1024 * 1024 || !hasValidImageMagic(buf)) {
      res.status(400).json({ error: 'Valid PNG/JPG/WEBP image under 4 MB required.' });
      return;
    }

    const rawStem = String(filename || 'upload')
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'img';
    const outName = `${rawStem}-${Date.now().toString(36)}.${ext}`;
    const targetPath = path.resolve(uploadsDir, outName);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid filename' });
      return;
    }
    fs.writeFileSync(targetPath, buf);
    const publicUrl = `/uploads/${outName}`;
    logActivity(db, 'Image Uploaded', `Saved ${publicUrl} (${Math.round(buf.length / 1024)} KB)`, 'info', 'Admin');
    saveDb(db);
    res.json({ ok: true, url: publicUrl, sizeKb: Math.round(buf.length / 1024) });
  });

  app.post('/api/admin/github-pull-images', async (req: Request, res: Response) => {
    if (!isAdmin(req)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const body = (req.body || {}) as {
      repo?: string;
      branch?: string;
      token?: string;
    };
    let rawRepo = String(body.repo || '').trim();
    rawRepo = rawRepo
      .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/^\/+|\/+$/g, '');
    const parts = rawRepo.split('/').filter(Boolean);
    if (parts.length < 2) {
      res.status(400).json({ error: 'সঠিক GitHub Repo দিন (যেমন: username/repo)' });
      return;
    }
    const owner = parts[0];
    const repoName = parts[1];
    if (
      !/^[A-Za-z0-9_.-]+$/.test(owner) ||
      !/^[A-Za-z0-9_.-]+$/.test(repoName) ||
      owner === '.' ||
      owner === '..' ||
      repoName === '.' ||
      repoName === '..'
    ) {
      res.status(400).json({ error: 'Invalid GitHub owner or repository name.' });
      return;
    }
    const branch = String(body.branch || 'main').trim() || 'main';
    if (!/^[A-Za-z0-9._/-]+$/.test(branch) || branch.includes('..')) {
      res.status(400).json({ error: 'Invalid branch name.' });
      return;
    }

    const token = String(body.token || process.env.GITHUB_TOKEN || '').trim();
    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'CrazyTopUp24-AdminImporter',
    };
    if (token) ghHeaders.Authorization = `Bearer ${token}`;

    const encodedBranch = branch.split('/').map(encodeURIComponent).join('/');
    const baseApi = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`;

    try {
      const treeResp = await fetch(`${baseApi}/git/trees/${encodedBranch}?recursive=1`, {
        headers: ghHeaders,
      });
      const treeJson = (await treeResp.json().catch(() => ({}))) as {
        tree?: Array<{ path?: string; type?: string; sha?: string; size?: number }>;
        message?: string;
      };
      if (!treeResp.ok || !Array.isArray(treeJson.tree)) {
        res.status(treeResp.status >= 400 && treeResp.status < 500 ? treeResp.status : 502).json({
          error: treeJson.message || `GitHub repo tree loaded failed (HTTP ${treeResp.status}).`,
        });
        return;
      }

      const imageItems = treeJson.tree
        .filter((it) => {
          if (it.type !== 'blob' || !it.path || !it.sha) return false;
          if (it.size && it.size > 4.5 * 1024 * 1024) return false;
          if (it.path.startsWith('src/assets/') || it.path.includes('pwa-') || it.path.includes('apple-touch-icon')) return false;
          return /\.(jpg|jpeg|png|webp)$/i.test(it.path);
        })
        .slice(0, 25);

      if (imageItems.length === 0) {
        res.status(404).json({ error: 'এই GitHub রিপোতে কোনো কাস্টম ব্যানার বা কার্ডের ছবি পাওয়া যায়নি।' });
        return;
      }

      const importedMap: Record<string, string> = {};
      for (const item of imageItems) {
        const bName = path.basename(item.path!);
        const safeOut = bName
          .toLowerCase()
          .replace(/[^a-z0-9._-]+/g, '-')
          .replace(/^-+|-+$/g, '');
        if (!safeOut || safeOut.startsWith('.')) continue;
        const target = path.resolve(uploadsDir, safeOut);
        if (!target.startsWith(uploadsDir + path.sep)) continue;

        const blobResp = await fetch(`${baseApi}/git/blobs/${encodeURIComponent(item.sha!)}`, {
          headers: ghHeaders,
        });
        const blobData = (await blobResp.json().catch(() => ({}))) as {
          content?: string;
          encoding?: string;
        };
        if (blobResp.ok && blobData.encoding === 'base64' && blobData.content) {
          const buf = Buffer.from(blobData.content.replace(/\s+/g, ''), 'base64');
          if (!hasValidImageMagic(buf)) continue;
          fs.writeFileSync(target, buf);
          importedMap[bName.toLowerCase()] = `/uploads/${safeOut}`;
        }
      }

      const ss = db.config.siteSettings || { ...DEFAULT_SITE_SETTINGS };
      const matchImported = (curUrl?: string): string | undefined => {
        const key = path.basename(String(curUrl || '').trim()).toLowerCase();
        return key && importedMap[key] ? importedMap[key] : undefined;
      };

      if (importedMap['main logo.jpg'] || importedMap['main-logo.jpg'] || matchImported(ss.logoUrl)) {
        ss.logoUrl =
          matchImported(ss.logoUrl) ||
          importedMap['main logo.jpg'] ||
          importedMap['main-logo.jpg'] ||
          ss.logoUrl;
      }
      if (importedMap['notification.jpg'] || matchImported(ss.popupImageUrl)) {
        ss.popupImageUrl =
          matchImported(ss.popupImageUrl) || importedMap['notification.jpg'] || ss.popupImageUrl;
      }
      if (Array.isArray(ss.heroBanners)) {
        ss.heroBanners = ss.heroBanners.map((hb) => ({
          ...hb,
          imageUrl: matchImported(hb.imageUrl) || hb.imageUrl,
        }));
      }
      if (Array.isArray(ss.productCards)) {
        ss.productCards = ss.productCards.map((pc) => ({
          ...pc,
          imageUrl: matchImported(pc.imageUrl) || pc.imageUrl,
        }));
      }
      db.config.siteSettings = ss;
      const importedCount = Object.keys(importedMap).length;
      logActivity(
        db,
        'GitHub Images Imported',
        `Imported ${importedCount} image(s) from ${owner}/${repoName}`,
        'success',
        'Admin'
      );
      saveDb(db);

      res.json({
        ok: true,
        importedCount,
        files: Object.values(importedMap),
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'GitHub image import failed',
      });
    }
  });

  app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
    const rawJson = String(process.env.TWA_ASSETLINKS_JSON || '').trim();
    if (rawJson) {
      try {
        const parsed = JSON.parse(rawJson);
        res.setHeader('Cache-Control', 'no-cache');
        res.json(parsed);
        return;
      } catch {
        // Fall through to structured env builder
      }
    }
    const pkg = String(process.env.ANDROID_PACKAGE_NAME || 'com.crazytopup24.app').trim();
    const fps = String(process.env.ANDROID_SHA256 || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    res.setHeader('Cache-Control', 'no-cache');
    if (fps.length === 0) {
      res.json([]);
      return;
    }
    res.json([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: pkg,
          sha256_cert_fingerprints: fps,
        },
      },
    ]);
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const shouldUseVite =
    process.env.NODE_ENV !== 'production' || !fs.existsSync(distIndex);

  if (shouldUseVite) {
    if (process.env.NODE_ENV === 'production' && !fs.existsSync(distIndex)) {
      console.warn('dist/index.html not found in production; falling back to Vite SSR/middleware.');
    }
    const hmrDisabled = process.env.DISABLE_HMR === 'true' || process.env.NODE_ENV === 'production';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : undefined,
        ws: hmrDisabled ? false : undefined,
        watch: hmrDisabled ? null : undefined,
      },
      appType: 'spa',
    });

    if (hmrDisabled) {
      app.use((req, res, next) => {
        if (req.url && req.url.split('?')[0] === '/@vite/client') {
          const origEnd = res.end.bind(res);
          const chunks: Buffer[] = [];
          const origWrite = res.write.bind(res);
          res.write = ((chunk: unknown, ...args: unknown[]) => {
            if (chunk != null) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
            }
            return true;
          }) as typeof res.write;
          res.end = ((chunk?: unknown, ...args: unknown[]) => {
            if (chunk != null && typeof chunk !== 'function') {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
            }
            let code = Buffer.concat(chunks).toString('utf8');
            code = code.replace(
              'transport.connect(createHMRHandler(handleMessage));',
              '/* HMR transport disabled via DISABLE_HMR */'
            );
            code = code.replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              'else return;'
            );
            code = code.replace(
              'else throw new SendBeforeConnectError("invoke was called before connect");',
              'else return;'
            );
            res.removeHeader('Content-Length');
            res.write = origWrite;
            const cb =
              typeof chunk === 'function'
                ? (chunk as () => void)
                : typeof args[0] === 'function'
                ? (args[0] as () => void)
                : typeof args[1] === 'function'
                ? (args[1] as () => void)
                : undefined;
            return cb ? origEnd(code, cb) : origEnd(code);
          }) as typeof res.end;
        }
        next();
      });
    }

    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(distIndex);
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Crazy_top_up (24) running on http://0.0.0.0:${PORT}`);
  });

  // 24/7 FF Auto Order Queue Background Worker
  setInterval(() => {
    void processAutoOrderQueue(db, false).catch(() => {});
  }, 25000);
}

startServer().catch((err) => {
  console.error('Server boot error:', err);
  process.exit(1);
});
