export type SpinTab = 'spin' | 'scratch' | 'boxes';

export type RewardType = 'percent_discount' | 'flat_discount' | 'bonus_percent' | 'mystery_box' | 'scratcher';

export type StoreTheme = 'violet' | 'gold' | 'blue' | 'crimson';

export interface WheelWedge {
  id: string;
  line1: string;
  line2: string;
  color: 'pink' | 'blue' | 'purple' | 'green' | 'yellow' | 'red';
  rewardType: RewardType;
  value: number;
  title: string;
  description: string;
  weight: number;
}

export interface WonOffer {
  id: string;
  code: string;
  title: string;
  description: string;
  rewardType: RewardType;
  value: number;
  wonAt: string;
  source: 'Spin Wheel' | 'Golden Spin' | 'Scratch Card' | 'Mystery Box';
  used: boolean;
  minOrderBdt?: number;
  maxDiscountBdt?: number;
  expiresAt?: number;
}

export interface MysteryBoxItem {
  id: string;
  tier: 'Rare Box' | 'Epic Box' | 'Legendary Box';
  wonAt: string;
  opened: boolean;
  rewardTitle?: string;
}

export interface SpinHistoryEntry {
  id: string;
  timestamp: string;
  rewardTitle: string;
  rewardType: RewardType;
  source: 'Spin Wheel' | 'Golden Spin';
}

export type OrderStatus = 'Pending' | 'Processing' | 'Completed' | 'Rejected';

export interface SupportMessage {
  id: string;
  sender: 'user' | 'admin';
  senderName: string;
  text: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  packageId?: string;
  gameName: string;
  packageLabel: string;
  playerUid: string;
  originalPrice: number;
  discountSaved: number;
  finalPrice: number;
  appliedOfferCode?: string;
  promoCodeUsed?: string;
  paymentMethod: string;
  senderNumber?: string;
  trxId?: string;
  screenshotUrl?: string;
  supportMessages?: SupportMessage[];
  status?: OrderStatus;
  autoMatched?: boolean;
  autoDeliveryStatus?: 'Pending' | 'InProgress' | 'Delivered' | 'Failed';
  autoDeliveryNote?: string;
  deliveredNickname?: string;
  cashbackEarned?: number;
  createdAt: string;
}

export interface WalletDepositRequest {
  id: string;
  userIdentifier: string;
  userName: string;
  method: string;
  amountBdt: number;
  senderNumber: string;
  trxId: string;
  screenshotUrl?: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  autoMatched?: boolean;
  createdAt: string;
}

export interface SmsPaymentRecord {
  id: string;
  provider: 'bKash' | 'Nagad' | 'Rocket' | 'Upay' | 'Unknown';
  amountBdt: number;
  trxId: string;
  sender: string;
  rawText: string;
  status: 'Unused' | 'Matched';
  matchedRefId?: string;
  receivedAt: string;
  createdAtMs: number;
}

export interface TopUpGame {
  id: string;
  name: string;
  publisher: string;
  currencyName: string;
  uidLabel: string;
  uidPlaceholder: string;
  requiresZone?: boolean;
  accentColor?: string;
  active?: boolean;
}

export interface TopUpPackage {
  id: string;
  gameId: string;
  amountLabel: string;
  bonusLabel?: string;
  priceBdt: number;
  popular?: boolean;
  inStock?: boolean;
}

export interface SavedPlayerProfile {
  id: string;
  gameId: string;
  playerUid: string;
  nickname: string;
  savedAt: string;
}

export interface PromoCodeConfig {
  code: string;
  discountType: 'percent' | 'flat';
  value: number;
  minOrderBdt: number;
  maxDiscountBdt: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
}

export interface PaymentNumbersConfig {
  bkash: string;
  nagad: string;
  rocket: string;
}

export interface StoreSupportConfig {
  whatsapp: string;
  telegram: string;
}

export interface FlashSaleConfig {
  active: boolean;
  title: string;
  extraPercent: number;
  endsAt?: number | null;
}

export interface DynamicCatalogData {
  games: TopUpGame[];
  packages: TopUpPackage[];
}

export interface LeaderboardEntry {
  name: string;
  vipRank: string;
  metricValue: number;
  rankLevel?: number;
  avatarColor?: string;
  avatarUrl?: string;
  isRealUser?: boolean;
}

export interface LeaderboardData {
  topBuyers: LeaderboardEntry[];
  topReferrers: LeaderboardEntry[];
  weeklyTop100?: LeaderboardEntry[];
  monthlyTop100?: LeaderboardEntry[];
  lifetimeTop100?: LeaderboardEntry[];
}

export interface LiveWinnerItem {
  id: string;
  userName: string;
  rewardTitle: string;
  timeLabel: string;
}

export interface PublicRecentOrder {
  id: string;
  customerName: string;
  packageLabel: string;
  finalPrice: number;
  status: 'Done' | 'In Progress';
  createdAt?: string;
}

export interface StreakInfo {
  streakCount: number;
  streakLastDate: string | null;
  streakUnlockedToday: boolean;
}

export interface ReferralInfo {
  referralCode: string;
  referredCount: number;
  referralBonusEarned: number;
}

export interface VipSpendStatus {
  rank: 'Bronze' | 'Silver' | 'Gold' | 'Diamond';
  multiplier: number;
  lifetimeSpendBdt: number;
  discountPercent: number;
  nextRank: string | null;
  nextThresholdBdt: number;
  progressPercent: number;
}

export interface AnnouncementConfig {
  active: boolean;
  tagLabel: string;
  text: string;
}

export interface PromoBannerSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  actionType: 'spin' | 'wallet' | 'game' | 'promo';
  actionTarget?: string;
  accent: 'gold' | 'blue' | 'emerald' | 'rose';
  active: boolean;
}

export interface AdminActivityEntry {
  id: string;
  action: string;
  detail: string;
  level: 'info' | 'success' | 'warning' | 'danger';
  actor: string;
  createdAt: string;
}

export interface HeroBannerItem {
  id: string;
  imageUrl: string;
  linkUrl?: string;
  alt?: string;
  active: boolean;
}

export interface ProductCardOverride {
  id: string;
  title: string;
  imageUrl: string;
}

export type SiteFontStyle = 'default' | 'esports' | 'royal' | 'bangla' | 'neon';
export type SvgTitleStyle = 'none' | 'gold_svg' | 'neon_svg' | 'fire_svg';

export interface SiteSettingsConfig {
  siteName: string;
  logoUrl: string;
  themeColor?: string;
  themeAccent?: string;
  fontStyle?: SiteFontStyle;
  svgTitleStyle?: SvgTitleStyle;
  heroBanners: HeroBannerItem[];
  popupActive: boolean;
  popupImageUrl: string;
  popupText: string;
  telegramChannel: string;
  telegramGroup: string;
  youtubeChannel: string;
  helplineTitle: string;
  helplineHours: string;
  appDownloadMode: 'auto' | 'play_store' | 'direct_apk';
  appDownloadUrl: string;
  appStoreLabel: string;
  footerNoticeTitle: string;
  footerNoticeText: string;
  footerAlertTitle: string;
  footerAlertText: string;
  productCards: ProductCardOverride[];
}

export interface AutoOrderBotPublicStatus {
  enabled: boolean;
  autoPackageIds: string[];
}
