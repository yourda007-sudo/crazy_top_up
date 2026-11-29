import type { LeaderboardEntry } from '../types/spin';

export type LeaderboardPeriod = 'weekly' | 'monthly' | 'lifetime';

export function getProfileRankForSpend(spendRaw: number): { level: number; name: string } {
  const spend = Math.max(0, Math.round(Number(spendRaw) || 0));
  if (spend >= 100001) return { level: 8, name: 'Grand Master' };
  if (spend >= 50001) return { level: 7, name: 'Master' };
  if (spend >= 25001) return { level: 6, name: 'Heroic' };
  if (spend >= 10001) return { level: 5, name: 'Diamond' };
  if (spend >= 5001) return { level: 4, name: 'Platinum' };
  if (spend >= 1001) return { level: 3, name: 'Gold' };
  if (spend >= 101) return { level: 2, name: 'Silver' };
  return { level: 1, name: 'Bronze' };
}

const AVATAR_PALETTE = [
  '#ea580c',
  '#0f766e',
  '#15803d',
  '#7e22ce',
  '#be185d',
  '#4f46e5',
  '#0284c7',
  '#b45309',
  '#dc2626',
  '#059669',
];

const SEED_PLAYER_NAMES: string[] = [
  'mrkinges',
  'Prince Gaming',
  'FAHIM AL HASAN FF',
  'Zisan Vai YT',
  'Niloy Paul',
  'Habibur-Rahman 2205',
  'Setaj Uddin',
  'Bastob Kolpona',
  'Arefin Meraz',
  'Its Angon',
  'May Miraz',
  'DM RFFF',
  'Abir Hasan',
  'Iasin Arafat',
  'Saidul Alam',
  'ARMAN BHAI',
  'Samim Islam',
  'Md Saiful',
  'Sohan',
  'Free Fire 1',
  'Sakib Ahmed FF',
  'Tanvir Hasan',
  'Nabil Gaming 24',
  'Rafi Islam',
  'Arif Hossain',
  'Siam Chowdhury',
  'Mahmudul Hasan',
  'Mehedi Hasan RX',
  'Sajjad Vai',
  'Borno Hasan',
  'Shamim Khan',
  'Nayeem Ahmed',
  'Rakibul Islam',
  'Jubayer Hossain',
  'Tariqul Islam',
  'Ashikur Rahman',
  'Fahim Hossain',
  'Imran Khan FF',
  'Ridoy Ahmed',
  'Shuvo Sarkar',
  'Alamin Mia',
  'Rony Gaming BD',
  'Sumon Mia',
  'Noman Hossain',
  'Hasan Mahmud',
  'Tanjim Ahmed',
  'Rasel Mia',
  'Mizanur Rahman',
  'Kamrul Hasan',
  'Sohel Rana',
  'Foysal Ahmed',
  'Maruf Hossain',
  'Hridoy Khan',
  'Rubel Ahmed',
  'Biplob Hasan',
  'Jahidul Islam',
  'Farhan Sadik',
  'Tahmid Hasan',
  'Mustafizur FF',
  'Sabbir Hossain',
  'Tamim Iqbal FF',
  'Shakil Ahmed',
  'Mamun Mia',
  'Masud Rana',
  'Anisur Rahman',
  'Saifuddin Mia',
  'Emon Ahmed',
  'Limon Mia',
  'Rifat Hossain',
  'Sajib Khan',
  'Robin Ahmed',
  'Asif Mahmud',
  'Kawsar Mia',
  'Pappu Gaming',
  'Tuhin Sarkar',
  'Naimur Rahman',
  'Polash Ahmed',
  'Sharif Mia',
  'Ovi Hasan',
  'Naim Islam',
  'Sajol Ahmed',
  'Zihad Khan',
  'Mursalin FF',
  'Hasibul Islam',
  'Milon Mia',
  'Redwan Ahmed',
  'Tarek Aziz',
  'Habib Mia',
  'Shanto Gaming',
  'Rayhan Kabir',
  'Rashedul Islam',
  'Siyam Mia',
  'Miraj Hossain',
  'Nafis Iqbal',
  'Rana Ahmed',
  'Sujon Mia',
  'Jisan Khan',
  'Badhon Ahmed',
  'Tanimul Hasan',
  'Rakib FF Pro',
];

const TOP_LIFETIME_ANCHORS = [
  195218, 178345, 141904, 130782, 94000, 78732, 74370, 68156, 64210, 56838,
  54029, 50741, 50640, 50033, 46609, 44652, 43871, 41452, 40978, 40760,
];

function computeTieredSeedSpend(index: number, period: LeaderboardPeriod): number {
  let base: number;
  if (index < TOP_LIFETIME_ANCHORS.length) {
    base = TOP_LIFETIME_ANCHORS[index];
  } else {
    const progress = (index - 20) / 79;
    const raw = Math.round(39600 * Math.pow(1 - progress * 0.72, 1.45));
    const jitter = ((index * 173 + 37) % 240) - 120;
    base = Math.max(8500, raw + jitter);
  }

  if (period === 'lifetime') return base;
  if (period === 'monthly') {
    const ratio = 0.34 - (index % 5) * 0.012;
    return Math.max(2400, Math.round(base * ratio));
  }
  const weekRatio = 0.13 - (index % 4) * 0.008;
  return Math.max(850, Math.round(base * weekRatio));
}

const TOP_AVATAR_COLORS: Record<string, string> = {
  mrkinges: '#ea580c',
  'Prince Gaming': '#475569',
  'FAHIM AL HASAN FF': '#d97706',
  'Zisan Vai YT': '#0f766e',
  'Niloy Paul': '#15803d',
  'Habibur-Rahman 2205': '#dc2626',
  'Setaj Uddin': '#475569',
  'Bastob Kolpona': '#b45309',
  'Arefin Meraz': '#94a3b8',
  'Its Angon': '#1e293b',
  'May Miraz': '#be185d',
  'DM RFFF': '#ea580c',
  'Abir Hasan': '#7e22ce',
  'Iasin Arafat': '#be185d',
  'Saidul Alam': '#6366f1',
  'ARMAN BHAI': '#65a30d',
  'Samim Islam': '#166534',
  'Md Saiful': '#b45309',
  Sohan: '#0f172a',
  'Free Fire 1': '#4f46e5',
};

export function pickAvatarColor(name: string): string {
  if (TOP_AVATAR_COLORS[name]) return TOP_AVATAR_COLORS[name];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
}

export function buildSeededTop100(period: LeaderboardPeriod): LeaderboardEntry[] {
  const names =
    period === 'lifetime'
      ? SEED_PLAYER_NAMES
      : period === 'monthly'
      ? [...SEED_PLAYER_NAMES.slice(2, 6), ...SEED_PLAYER_NAMES.slice(0, 2), ...SEED_PLAYER_NAMES.slice(6)]
      : [...SEED_PLAYER_NAMES.slice(3, 8), ...SEED_PLAYER_NAMES.slice(0, 3), ...SEED_PLAYER_NAMES.slice(8)];

  return names.slice(0, 100).map((name, idx) => {
    const metricValue = computeTieredSeedSpend(idx, period);
    const rank = getProfileRankForSpend(metricValue);
    return {
      name,
      vipRank: rank.name,
      rankLevel: rank.level,
      metricValue,
      avatarColor: pickAvatarColor(name),
      isRealUser: false,
    };
  });
}

export function mergeRealUsersIntoTop100(
  realUsers: Array<{ name: string; metricValue: number }>,
  period: LeaderboardPeriod
): LeaderboardEntry[] {
  const seeded = buildSeededTop100(period);
  const existingNames = new Set<string>();
  const realEntries: LeaderboardEntry[] = [];

  for (const u of realUsers) {
    const cleanName = String(u.name || '').trim();
    const val = Math.round(Number(u.metricValue) || 0);
    if (!cleanName || val <= 0) continue;
    const key = cleanName.toLowerCase();
    if (existingNames.has(key)) continue;
    existingNames.add(key);
    const rank = getProfileRankForSpend(val);
    realEntries.push({
      name: cleanName,
      vipRank: rank.name,
      rankLevel: rank.level,
      metricValue: val,
      avatarColor: pickAvatarColor(cleanName),
      isRealUser: true,
    });
  }

  const filteredSeeded = seeded.filter((s) => !existingNames.has(s.name.toLowerCase()));
  return [...realEntries, ...filteredSeeded]
    .sort((a, b) => b.metricValue - a.metricValue)
    .slice(0, 100);
}
