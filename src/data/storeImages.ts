import ffBannerPromo from '../assets/images/ff_banner_promo_1795960801348.jpg';
import ffBannerMembership from '../assets/images/ff_banner_membership_1795960799551.jpg';
import ffCardUidTopup from '../assets/images/ff_card_uid_topup_1795960801170.jpg';
import ffCardLikes from '../assets/images/ff_card_likes_1795960801414.jpg';
import ffCardMemberships from '../assets/images/ff_card_memberships_1795960801775.jpg';
import ffCardSpecials from '../assets/images/ff_card_specials_1795960801622.jpg';
import type { HeroBannerItem } from '../types/spin';

const LEGACY_DELETED_FILENAMES = new Set([
  'banner 1.jpg',
  'banner 2.jpg',
  'banner 3.jpg',
  'ff likes.jpg',
  'uid topup (bd).jpg',
  'weeklymonthly.jpg',
  'weekly lite.jpg',
  'level up pass.jpg',
  'indonesia server.jpg',
  'uid checker.jpg',
  'notification.jpg',
  'wallet.jpg',
  'andmoney.jpg',
]);

function isLegacyDeletedPath(raw?: string): boolean {
  const s = String(raw || '').trim().toLowerCase().replace(/^\/+/, '');
  if (!s) return true;
  return LEGACY_DELETED_FILENAMES.has(s);
}

const UID_CHECKER_DATA_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1d4ed8"/>
          <stop offset="55%" stop-color="#2563eb"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
        <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#93c5fd"/>
          <stop offset="100%" stop-color="#38bdf8"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#bg)"/>
      <circle cx="320" cy="70" r="95" fill="#60a5fa" opacity="0.14"/>
      <circle cx="70" cy="340" r="110" fill="#38bdf8" opacity="0.12"/>
      <rect x="78" y="96" width="244" height="176" rx="24" fill="#ffffff" fill-opacity="0.12" stroke="#93c5fd" stroke-opacity="0.45" stroke-width="3"/>
      <circle cx="152" cy="182" r="40" fill="url(#ring)" fill-opacity="0.22" stroke="#93c5fd" stroke-width="6"/>
      <circle cx="152" cy="172" r="14" fill="#ffffff"/>
      <path d="M128 206c4-14 14-20 24-20s20 6 24 20" fill="#ffffff"/>
      <rect x="210" y="156" width="84" height="14" rx="7" fill="#ffffff" fill-opacity="0.9"/>
      <rect x="210" y="182" width="64" height="10" rx="5" fill="#bfdbfe" fill-opacity="0.85"/>
      <rect x="210" y="204" width="48" height="10" rx="5" fill="#38bdf8"/>
      <circle cx="292" cy="248" r="44" fill="#0f172a" stroke="#38bdf8" stroke-width="7"/>
      <path d="M276 248l11 11 22-24" fill="none" stroke="#34d399" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="324" y1="280" x2="356" y2="312" stroke="#38bdf8" stroke-width="11" stroke-linecap="round"/>
      <text x="200" y="346" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="26" fill="#ffffff" letter-spacing="2">UID CHECKER</text>
    </svg>`
  );

function buildSecondaryGameSvg(label: string, accent: string, subtitle: string): string {
  return (
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
        <defs>
          <linearGradient id="gbg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="${accent}"/>
          </linearGradient>
        </defs>
        <rect width="400" height="400" fill="url(#gbg)"/>
        <circle cx="200" cy="175" r="76" fill="#ffffff" fill-opacity="0.14" stroke="#ffffff" stroke-opacity="0.35" stroke-width="4"/>
        <text x="200" y="192" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="900" font-size="44" fill="#ffffff">${label}</text>
        <text x="200" y="316" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="800" font-size="24" fill="#e2e8f0">${subtitle}</text>
      </svg>`
    )
  );
}

export const STORE_ASSET_IMAGES = {
  bannerPromo: ffBannerPromo,
  bannerMembership: ffBannerMembership,
  cardUidTopup: ffCardUidTopup,
  cardLikes: ffCardLikes,
  cardMemberships: ffCardMemberships,
  cardSpecials: ffCardSpecials,
  uidChecker: UID_CHECKER_DATA_SVG,
  guildGloryBot: '/guild-glory-bot.png',
  mainLogo: '/Main logo.jpg',
  secondary8Ball: buildSecondaryGameSvg('8BP', '#0284c7', '8 BALL POOL'),
  secondaryPubg: buildSecondaryGameSvg('UC', '#ca8a04', 'PUBG MOBILE'),
  secondaryMlbb: buildSecondaryGameSvg('MLBB', '#7c3aed', 'MOBILE LEGENDS'),
};

export const DEFAULT_HERO_SLIDES: HeroBannerItem[] = [
  {
    id: 'hb-1',
    imageUrl: ffBannerPromo,
    linkUrl: '#uid-topup',
    alt: 'Free Fire Instant Diamond Top-Up & Spin Rewards',
    active: true,
  },
  {
    id: 'hb-2',
    imageUrl: ffBannerMembership,
    linkUrl: '#weekly-monthly',
    alt: 'Weekly & Monthly VIP Pass — Best Price in BD',
    active: true,
  },
];

const CARD_IMAGE_FALLBACKS: Record<string, string> = {
  'ff-likes': ffCardLikes,
  'uid-topup': ffCardUidTopup,
  freefire: ffCardUidTopup,
  'weekly-monthly': ffCardMemberships,
  'weekly-lite': ffCardSpecials,
  'level-up-pass': ffCardMemberships,
  'indonesia-server': ffCardSpecials,
  'guild-glory-bot': '/guild-glory-bot.png',
  'uid-checker': UID_CHECKER_DATA_SVG,
  '8ball': STORE_ASSET_IMAGES.secondary8Ball,
  pubg: STORE_ASSET_IMAGES.secondaryPubg,
  mlbb: STORE_ASSET_IMAGES.secondaryMlbb,
};

export function resolveCardImageUrl(cardId: string, configuredUrl?: string): string {
  const raw = String(configuredUrl || '').trim();
  if (raw && !isLegacyDeletedPath(raw)) {
    if (
      raw.startsWith('http://') ||
      raw.startsWith('https://') ||
      raw.startsWith('data:') ||
      raw.startsWith('/')
    ) {
      return raw;
    }
    return `/${raw}`;
  }
  return CARD_IMAGE_FALLBACKS[cardId] || ffCardUidTopup;
}

export function resolveHeroBannerList(configuredBanners?: HeroBannerItem[]): HeroBannerItem[] {
  const rawList = Array.isArray(configuredBanners) ? configuredBanners : [];
  const validCustom = rawList
    .filter((b) => b && b.active !== false && String(b.imageUrl || '').trim() && !isLegacyDeletedPath(b.imageUrl))
    .map((b) => {
      const u = String(b.imageUrl).trim();
      const normalized =
        u.startsWith('http://') || u.startsWith('https://') || u.startsWith('data:') || u.startsWith('/')
          ? u
          : `/${u}`;
      return { ...b, imageUrl: normalized };
    });

  if (validCustom.length > 0) {
    return validCustom;
  }
  return DEFAULT_HERO_SLIDES;
}

export function resolvePopupImageUrl(configuredUrl?: string): string {
  const raw = String(configuredUrl || '').trim();
  if (raw && !isLegacyDeletedPath(raw)) {
    if (
      raw.startsWith('http://') ||
      raw.startsWith('https://') ||
      raw.startsWith('data:') ||
      raw.startsWith('/')
    ) {
      return raw;
    }
    return `/${raw}`;
  }
  return ffBannerPromo;
}
