import type {
  PaymentNumbersConfig,
  RewardType,
  StoreSupportConfig,
  TopUpGame,
  TopUpPackage,
  VipSpendStatus,
  WheelWedge,
  WonOffer,
} from '../types/spin';

export const DEFAULT_OFFER_RULES = {
  expiryHours: 24,
  bigPercentThreshold: 40,
  bigFlatThreshold: 200,
  minOrderBdt: 300,
  maxDiscountBdt: 150,
};

export const DEFAULT_PAYMENT_NUMBERS: PaymentNumbersConfig = {
  bkash: '01700-000024',
  nagad: '01800-000024',
  rocket: '01900-000024',
};

export const DEFAULT_SUPPORT_CONFIG: StoreSupportConfig = {
  whatsapp: '8801700000024',
  telegram: 'https://t.me/crazy_top_up_24',
};

export const REGULAR_WHEEL_WEDGES: WheelWedge[] = [
  { id: 'w-50-off', line1: '50%', line2: 'OFF', color: 'pink', rewardType: 'percent_discount', value: 50, title: '50% Mega Top-Up Discount', description: 'Half-price discount on your next top-up order!', weight: 6 },
  { id: 'w-15-off', line1: '15%', line2: 'OFF', color: 'blue', rewardType: 'percent_discount', value: 15, title: '15% Instant Discount', description: 'Save 15% on any game package at checkout.', weight: 14 },
  { id: 'w-20-bonus', line1: '+20%', line2: 'Bonus', color: 'green', rewardType: 'bonus_percent', value: 20, title: '+20% Bonus Currency', description: 'Get 20% extra Diamonds / Cash on your next top-up.', weight: 12 },
  { id: 'w-200-off', line1: '৳200', line2: 'OFF', color: 'pink', rewardType: 'flat_discount', value: 200, title: '৳200 Flat Cash Discount', description: 'Instant ৳200 off any top-up order.', weight: 7 },
  { id: 'w-10-off', line1: '10%', line2: 'OFF', color: 'blue', rewardType: 'percent_discount', value: 10, title: '10% Instant Discount', description: 'Enjoy 10% off your next top-up checkout.', weight: 16 },
  { id: 'w-epic-box', line1: 'Epic Box', line2: '', color: 'purple', rewardType: 'mystery_box', value: 2, title: 'Epic Mystery Box', description: 'Open in Boxes vault for a high-value discount or bonus offer!', weight: 7 },
  { id: 'w-scratcher', line1: 'Scratcher', line2: '', color: 'yellow', rewardType: 'scratcher', value: 1, title: 'Bonus Scratch Offer Card', description: 'Reveals a hidden top-up promo code in the Scratch tab!', weight: 10 },
  { id: 'w-25-off', line1: '25%', line2: 'OFF', color: 'blue', rewardType: 'percent_discount', value: 25, title: '25% Flash Discount', description: 'Quarter off your next top-up bundle.', weight: 10 },
  { id: 'w-rare-box', line1: 'Rare Box', line2: '', color: 'green', rewardType: 'mystery_box', value: 1, title: 'Rare Mystery Box', description: 'Crack it open in the Boxes tab for a surprise top-up deal!', weight: 9 },
  { id: 'w-100-off', line1: '৳100', line2: 'Voucher', color: 'purple', rewardType: 'flat_discount', value: 100, title: '৳100 Top-Up Voucher', description: 'Instant ৳100 price reduction on any package.', weight: 9 },
  { id: 'w-75-jackpot', line1: '75%', line2: 'OFF', color: 'red', rewardType: 'percent_discount', value: 75, title: '75% JACKPOT Top-Up Deal', description: 'Mega jackpot discount — 75% off your selected top-up!', weight: 3 },
  { id: 'w-5-off', line1: '5%', line2: 'OFF', color: 'blue', rewardType: 'percent_discount', value: 5, title: '5% Instant Discount', description: 'Quick 5% savings on your next top-up.', weight: 18 },
  { id: 'w-35-bonus', line1: '+35%', line2: 'Bonus', color: 'green', rewardType: 'bonus_percent', value: 35, title: '+35% Bonus Top-Up', description: 'Get 35% extra bonus delivered with your order.', weight: 8 },
  { id: 'w-50-flat', line1: '৳50', line2: 'OFF', color: 'blue', rewardType: 'flat_discount', value: 50, title: '৳50 Instant Discount', description: 'Flat ৳50 off any top-up package.', weight: 14 },
];

export const GOLDEN_WHEEL_WEDGES: WheelWedge[] = [
  { id: 'g-80-off', line1: '80%', line2: 'OFF', color: 'pink', rewardType: 'percent_discount', value: 80, title: '80% Golden VIP Discount', description: 'Massive 80% off any top-up package!', weight: 6 },
  { id: 'g-30-off', line1: '30%', line2: 'OFF', color: 'blue', rewardType: 'percent_discount', value: 30, title: '30% Golden Discount', description: 'Instant 30% discount at checkout.', weight: 14 },
  { id: 'g-50-bonus', line1: '+50%', line2: 'Bonus', color: 'green', rewardType: 'bonus_percent', value: 50, title: '+50% Bonus Credits', description: '50% extra Diamonds / Bonus on your order.', weight: 12 },
  { id: 'g-500-off', line1: '৳500', line2: 'OFF', color: 'pink', rewardType: 'flat_discount', value: 500, title: '৳500 Golden Voucher', description: 'Flat ৳500 off any major top-up bundle.', weight: 7 },
  { id: 'g-25-off', line1: '25%', line2: 'OFF', color: 'blue', rewardType: 'percent_discount', value: 25, title: '25% VIP Discount', description: '25% off any game top-up.', weight: 15 },
  { id: 'g-legend-box', line1: 'Legend Box', line2: '', color: 'purple', rewardType: 'mystery_box', value: 3, title: 'Legendary Mystery Box', description: 'Guaranteed high-tier voucher inside!', weight: 8 },
  { id: 'g-2x-scratch', line1: '2x', line2: 'Scratch', color: 'yellow', rewardType: 'scratcher', value: 2, title: '2x Bonus Scratch Cards', description: 'Unlocks two Golden Scratch offer cards!', weight: 10 },
  { id: 'g-40-off', line1: '40%', line2: 'OFF', color: 'blue', rewardType: 'percent_discount', value: 40, title: '40% Super Saver', description: '40% off your next top-up checkout.', weight: 10 },
  { id: 'g-epic-box', line1: 'Epic Box', line2: '', color: 'green', rewardType: 'mystery_box', value: 2, title: 'Epic Mystery Box', description: 'Open in Boxes vault for a premium offer!', weight: 10 },
  { id: 'g-300-off', line1: '৳300', line2: 'Voucher', color: 'purple', rewardType: 'flat_discount', value: 300, title: '৳300 Golden Cashback', description: 'Flat ৳300 discount applied instantly.', weight: 9 },
  { id: 'g-90-jackpot', line1: '90%', line2: 'JACKPOT', color: 'red', rewardType: 'percent_discount', value: 90, title: '90% MEGA JACKPOT', description: 'Pay only 10% for your next top-up package!', weight: 3 },
  { id: 'g-20-off', line1: '20%', line2: 'OFF', color: 'blue', rewardType: 'percent_discount', value: 20, title: '20% Instant Discount', description: 'Save 20% on any order.', weight: 16 },
  { id: 'g-100-bonus', line1: '2X', line2: 'Bonus', color: 'green', rewardType: 'bonus_percent', value: 100, title: '2X Double Top-Up Bonus', description: 'Double your diamonds / top-up bonus on one order!', weight: 5 },
  { id: 'g-150-off', line1: '৳150', line2: 'OFF', color: 'blue', rewardType: 'flat_discount', value: 150, title: '৳150 Instant Off', description: 'Flat ৳150 discount on your top-up.', weight: 12 },
];

export const SCRATCH_REWARDS: Array<{
  title: string;
  description: string;
  rewardType: RewardType;
  value: number;
  badgeText: string;
}> = [
  {
    title: '30% Scratch Winner Discount',
    description: 'Exclusive 30% discount unlocked via Scratch Card.',
    rewardType: 'percent_discount',
    value: 30,
    badgeText: '30% OFF',
  },
  {
    title: '৳150 Instant Cash Voucher',
    description: 'Flat ৳150 off any package in the Top-Up Store.',
    rewardType: 'flat_discount',
    value: 150,
    badgeText: '৳150 OFF',
  },
  {
    title: '+40% Extra Top-Up Bonus',
    description: 'Receive 40% extra currency with your next order.',
    rewardType: 'bonus_percent',
    value: 40,
    badgeText: '+40% BONUS',
  },
  {
    title: '45% VIP Scratch Jackpot',
    description: 'Rare scratch jackpot — 45% off your next top-up!',
    rewardType: 'percent_discount',
    value: 45,
    badgeText: '45% OFF',
  },
];

export const TOPUP_GAMES: TopUpGame[] = [
  {
    id: '8ball',
    name: '8 Ball Pool',
    publisher: 'Miniclip',
    currencyName: 'Pool Cash & Coins',
    uidLabel: 'Unique ID',
    uidPlaceholder: 'e.g. 318-492-014-8',
    accentColor: '#0284c7',
    active: true,
  },
  {
    id: 'freefire',
    name: 'Free Fire',
    publisher: 'Garena',
    currencyName: 'Diamonds',
    uidLabel: 'Player UID',
    uidPlaceholder: 'e.g. 2149083712',
    accentColor: '#f59e0b',
    active: true,
  },
  {
    id: 'pubg',
    name: 'PUBG Mobile',
    publisher: 'Krafton',
    currencyName: 'UC',
    uidLabel: 'Character ID',
    uidPlaceholder: 'e.g. 5189304721',
    accentColor: '#eab308',
    active: true,
  },
  {
    id: 'mlbb',
    name: 'Mobile Legends',
    publisher: 'Moonton',
    currencyName: 'Diamonds',
    uidLabel: 'User ID (Zone)',
    uidPlaceholder: 'e.g. 10492831 (2041)',
    requiresZone: true,
    accentColor: '#8b5cf6',
    active: true,
  },
  {
    id: 'guild-glory-bot',
    name: 'Guild Glory Bot',
    publisher: 'Special Product',
    currencyName: 'Glory Bot',
    uidLabel: 'Guild ID',
    uidPlaceholder: 'এখানে আপনার Guild ID লিখুন...',
    accentColor: '#7c3aed',
    active: true,
  },
];

export const TOPUP_PACKAGES: TopUpPackage[] = [
  { id: '8bp-1', gameId: '8ball', amountLabel: '60 Pool Cash', bonusLabel: '+10K Coins', priceBdt: 120, inStock: true },
  { id: '8bp-2', gameId: '8ball', amountLabel: '200 Pool Cash', bonusLabel: '+50K Coins', priceBdt: 340, popular: true, inStock: true },
  { id: '8bp-3', gameId: '8ball', amountLabel: '550 Pool Cash', bonusLabel: '+150K Coins', priceBdt: 820, inStock: true },
  { id: '8bp-4', gameId: '8ball', amountLabel: '1,250 Pool Cash', bonusLabel: '+500K Coins', priceBdt: 1650, inStock: true },
  { id: '8bp-5', gameId: '8ball', amountLabel: 'Pro Membership', bonusLabel: '30 Days VIP', priceBdt: 590, inStock: true },
  { id: '8bp-6', gameId: '8ball', amountLabel: '3,000 Pool Cash', bonusLabel: '+2M Coins', priceBdt: 3450, inStock: true },

  { id: 'ff-1', gameId: 'freefire', amountLabel: '115 Diamonds', bonusLabel: 'Instant Delivery', priceBdt: 90, inStock: true },
  { id: 'ff-2', gameId: 'freefire', amountLabel: '355 Diamonds', bonusLabel: '+35 Bonus', priceBdt: 265, popular: true, inStock: true },
  { id: 'ff-3', gameId: 'freefire', amountLabel: '610 Diamonds', bonusLabel: '+60 Bonus', priceBdt: 455, inStock: true },
  { id: 'ff-4', gameId: 'freefire', amountLabel: '1,240 Diamonds', bonusLabel: '+120 Bonus', priceBdt: 910, inStock: true },
  { id: 'ff-5', gameId: 'freefire', amountLabel: 'Weekly Membership', bonusLabel: '450 Total', priceBdt: 165, inStock: true },
  { id: 'ff-6', gameId: 'freefire', amountLabel: '2,530 Diamonds', bonusLabel: '+250 Bonus', priceBdt: 1820, inStock: true },

  { id: 'pubg-1', gameId: 'pubg', amountLabel: '60 UC', bonusLabel: 'Global UID', priceBdt: 115, inStock: true },
  { id: 'pubg-2', gameId: 'pubg', amountLabel: '325 UC', bonusLabel: '+25 Bonus UC', priceBdt: 540, popular: true, inStock: true },
  { id: 'pubg-3', gameId: 'pubg', amountLabel: '660 UC', bonusLabel: '+60 Bonus UC', priceBdt: 1080, inStock: true },
  { id: 'pubg-4', gameId: 'pubg', amountLabel: '1,800 UC', bonusLabel: '+300 Bonus UC', priceBdt: 2700, inStock: true },
  { id: 'pubg-5', gameId: 'pubg', amountLabel: 'Royale Pass Pack', bonusLabel: 'Instant Code', priceBdt: 1120, inStock: true },
  { id: 'pubg-6', gameId: 'pubg', amountLabel: '3,850 UC', bonusLabel: '+850 Bonus UC', priceBdt: 5400, inStock: true },

  { id: 'ml-1', gameId: 'mlbb', amountLabel: '86 Diamonds', bonusLabel: '78 + 8 Bonus', priceBdt: 145, inStock: true },
  { id: 'ml-2', gameId: 'mlbb', amountLabel: '257 Diamonds', bonusLabel: '234 + 23 Bonus', priceBdt: 425, popular: true, inStock: true },
  { id: 'ml-3', gameId: 'mlbb', amountLabel: '514 Diamonds', bonusLabel: '468 + 46 Bonus', priceBdt: 840, inStock: true },
  { id: 'ml-4', gameId: 'mlbb', amountLabel: 'Weekly Diamond Pass', bonusLabel: '220 Diamonds', priceBdt: 210, inStock: true },
  { id: 'ml-5', gameId: 'mlbb', amountLabel: '1,050 Diamonds', bonusLabel: '955 + 95 Bonus', priceBdt: 1680, inStock: true },
  { id: 'ml-6', gameId: 'mlbb', amountLabel: '2,195 Diamonds', bonusLabel: '1995 + 200 Bonus', priceBdt: 3350, inStock: true },

  { id: 'gb-4', gameId: 'guild-glory-bot', amountLabel: '4 Glory Bot', bonusLabel: '⚡ ২ সেকেন্ডে টপআপ', priceBdt: 145, inStock: true },
  { id: 'gb-8', gameId: 'guild-glory-bot', amountLabel: '8 Glory Bot', bonusLabel: '⚡ ২ সেকেন্ডে টপআপ', priceBdt: 290, popular: true, inStock: true },
  { id: 'gb-12', gameId: 'guild-glory-bot', amountLabel: '12 Glory Bot', bonusLabel: '⚡ ২ সেকেন্ডে টপআপ', priceBdt: 430, inStock: true },
  { id: 'gb-16', gameId: 'guild-glory-bot', amountLabel: '16 Glory Bot', bonusLabel: '⚡ ২ সেকেন্ডে টপআপ', priceBdt: 560, inStock: true },
];

export const VIP_RANKS: Array<{
  rank: VipSpendStatus['rank'];
  multiplier: number;
  minSpendBdt: number;
  discountPercent: number;
  spinBonusExtra: number;
  emoji: string;
  perks: string[];
}> = [
  {
    rank: 'Bronze',
    multiplier: 1,
    minSpendBdt: 0,
    discountPercent: 0,
    spinBonusExtra: 0,
    emoji: '🥉',
    perks: ['Daily free spin & regular offers', 'Eligible for Promo & Spin Offer stacking'],
  },
  {
    rank: 'Silver',
    multiplier: 2,
    minSpendBdt: 1000,
    discountPercent: 2,
    spinBonusExtra: 5,
    emoji: '🥈',
    perks: [
      '2% Auto VIP Discount on every order',
      '+5% Spin Bonus Boost on checkout',
      'Rank-up bonus: +1 Golden Spin',
    ],
  },
  {
    rank: 'Gold',
    multiplier: 3,
    minSpendBdt: 3000,
    discountPercent: 4,
    spinBonusExtra: 10,
    emoji: '🥇',
    perks: [
      '4% Auto VIP Discount on every order',
      '+10% Spin Bonus Boost on checkout',
      'Rank-up bonus: +1 Golden Spin',
    ],
  },
  {
    rank: 'Diamond',
    multiplier: 4,
    minSpendBdt: 8000,
    discountPercent: 7,
    spinBonusExtra: 15,
    emoji: '💎',
    perks: [
      '7% Max Auto VIP Discount on every order',
      '+15% Spin Bonus Boost & priority delivery',
      'Rank-up bonus: +1 Golden Spin & Elite Status',
    ],
  },
];

export function getVipRankMultiplier(rank: VipSpendStatus['rank'] | string): number {
  const found = VIP_RANKS.find((r) => r.rank === rank);
  return found ? found.multiplier : 1;
}

export function getVipSpendStatus(spendRaw: number): VipSpendStatus {
  const spend = Math.max(0, Number(spendRaw) || 0);
  let idx = 0;
  for (let i = 0; i < VIP_RANKS.length; i++) {
    if (spend >= VIP_RANKS[i].minSpendBdt) idx = i;
  }
  const current = VIP_RANKS[idx];
  const next = idx < VIP_RANKS.length - 1 ? VIP_RANKS[idx + 1] : null;
  if (!next) {
    return {
      rank: current.rank,
      multiplier: current.multiplier,
      lifetimeSpendBdt: spend,
      discountPercent: current.discountPercent,
      nextRank: null,
      nextThresholdBdt: current.minSpendBdt,
      progressPercent: 100,
    };
  }
  const span = Math.max(1, next.minSpendBdt - current.minSpendBdt);
  const progressPercent = Math.min(100, Math.round(((spend - current.minSpendBdt) / span) * 100));
  return {
    rank: current.rank,
    multiplier: current.multiplier,
    lifetimeSpendBdt: spend,
    discountPercent: current.discountPercent,
    nextRank: next.rank,
    nextThresholdBdt: next.minSpendBdt,
    progressPercent,
  };
}

export function generateOfferCode(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${suffix}`;
}

export function isOfferExpired(expiresAt?: number | null, nowTick = Date.now()): boolean {
  if (!expiresAt) return false;
  return nowTick >= expiresAt;
}

export function formatOfferExpiry(expiresAt: number, nowTick = Date.now()): string {
  const diff = Math.max(0, expiresAt - nowTick);
  const totalSecs = Math.floor(diff / 1000);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hrs)}h : ${pad(mins)}m : ${pad(secs)}s`;
}

export function evaluateOfferPricing(
  basePrice: number,
  offer: WonOffer | null | undefined,
  nowTick = Date.now()
): { discount: number; bonusExtra: number; eligible: boolean; reason: string } {
  if (!offer) {
    return { discount: 0, bonusExtra: 0, eligible: true, reason: '' };
  }
  if (offer.used) {
    return { discount: 0, bonusExtra: 0, eligible: false, reason: 'This offer has already been used.' };
  }
  if (isOfferExpired(offer.expiresAt, nowTick)) {
    return { discount: 0, bonusExtra: 0, eligible: false, reason: 'This offer has expired.' };
  }
  const minOrder = offer.minOrderBdt ?? 0;
  if (minOrder > 0 && basePrice < minOrder) {
    return {
      discount: 0,
      bonusExtra: 0,
      eligible: false,
      reason: `Select at least a ৳${minOrder} package to use offer ${offer.code}.`,
    };
  }
  if (offer.rewardType === 'percent_discount') {
    let disc = Math.round((basePrice * offer.value) / 100);
    if ((offer.maxDiscountBdt ?? 0) > 0) {
      disc = Math.min(disc, offer.maxDiscountBdt!);
    }
    return { discount: Math.min(Math.max(0, basePrice - 10), disc), bonusExtra: 0, eligible: true, reason: '' };
  }
  if (offer.rewardType === 'flat_discount') {
    let disc = offer.value;
    if ((offer.maxDiscountBdt ?? 0) > 0) {
      disc = Math.min(disc, offer.maxDiscountBdt!);
    }
    return { discount: Math.min(Math.max(0, basePrice - 10), disc), bonusExtra: 0, eligible: true, reason: '' };
  }
  if (offer.rewardType === 'bonus_percent') {
    return { discount: 0, bonusExtra: offer.value, eligible: true, reason: '' };
  }
  return { discount: 0, bonusExtra: 0, eligible: true, reason: '' };
}

export function validatePlayerUid(
  game: TopUpGame,
  rawUid: string
): { valid: boolean; cleaned: string; error: string } {
  const cleaned = rawUid.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return { valid: false, cleaned, error: `Please enter a valid ${game.uidLabel}.` };
  }
  const digitsOnly = cleaned.replace(/[^0-9]/g, '');
  if (game.id === '8ball') {
    if (!/^[0-9-]+$/.test(cleaned) || digitsOnly.length < 8 || digitsOnly.length > 14) {
      return {
        valid: false,
        cleaned,
        error: '8 Ball Pool Unique ID must be 8-14 digits (e.g. 318-492-014-8).',
      };
    }
    return { valid: true, cleaned, error: '' };
  }
  if (game.id === 'freefire') {
    if (!/^\d{6,15}$/.test(cleaned)) {
      return {
        valid: false,
        cleaned,
        error: 'Free Fire Player UID must be 6 to 15 digits.',
      };
    }
    return { valid: true, cleaned, error: '' };
  }
  if (game.id === 'pubg') {
    if (!/^\d{8,14}$/.test(cleaned)) {
      return {
        valid: false,
        cleaned,
        error: 'PUBG Mobile Character ID must be 8 to 14 digits.',
      };
    }
    return { valid: true, cleaned, error: '' };
  }
  if (game.id === 'mlbb' || game.requiresZone) {
    if (!/\d{5,12}[\s(-]+\d{3,6}\)?/.test(cleaned)) {
      return {
        valid: false,
        cleaned,
        error: 'Enter both User ID and Zone ID for Mobile Legends (e.g. 10492831 (2041)).',
      };
    }
    return { valid: true, cleaned, error: '' };
  }
  if (game.id === 'guild-glory-bot') {
    if (!/^[A-Za-z0-9-]+$/.test(cleaned) || cleaned.length < 5) {
      return {
        valid: false,
        cleaned,
        error: 'সঠিক Guild ID দিন (ন্যূনতম ৫ অক্ষরের Guild ID)।',
      };
    }
    return { valid: true, cleaned, error: '' };
  }
  if (cleaned.length < 4) {
    return { valid: false, cleaned, error: `Please enter a valid ${game.uidLabel} (min 4 characters).` };
  }
  return { valid: true, cleaned, error: '' };
}
