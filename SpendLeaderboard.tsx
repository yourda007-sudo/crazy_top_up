import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Trophy } from 'lucide-react';
import type { LeaderboardData, LeaderboardEntry } from '../types/spin';
import {
  buildSeededTop100,
  getProfileRankForSpend,
  pickAvatarColor,
  type LeaderboardPeriod,
} from '../data/leaderboardData';
import { RANK_ICON_URIS } from '../data/rankIcons';

interface SpendLeaderboardProps {
  leaderboard: LeaderboardData;
  currentUserName?: string | null;
}

function formatBdt(amount: number): string {
  return `৳${Math.max(0, Math.round(Number(amount) || 0)).toLocaleString('en-US')}`;
}

function getRankInfo(entry: LeaderboardEntry) {
  if (entry.rankLevel && RANK_ICON_URIS[entry.rankLevel]) {
    return {
      level: entry.rankLevel,
      name: entry.vipRank || getProfileRankForSpend(entry.metricValue).name,
    };
  }
  return getProfileRankForSpend(entry.metricValue);
}

/** Crisp solid golden Crown SVG matching screenshot #1 floating crown */
function TopCrownSvg() {
  return (
    <svg
      viewBox="0 0 64 46"
      className="w-[38px] h-[29px] sm:w-[48px] sm:h-[36px] drop-shadow-[0_6px_12px_rgba(250,204,21,0.45)] lb-crown-float"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lbCrownGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#eab308" />
        </linearGradient>
      </defs>
      <path
        d="M11 35 L6 14.5 Q5.5 12 8 13.5 L20.5 23 L30.2 8.5 Q32 6 33.8 8.5 L43.5 23 L56 13.5 Q58.5 12 58 14.5 L53 35 Q52.5 37.5 49.5 37.5 L14.5 37.5 Q11.5 37.5 11 35 Z"
        fill="url(#lbCrownGrad)"
      />
      <circle cx="6.5" cy="12" r="2.6" fill="#fde047" />
      <circle cx="32" cy="7.2" r="3.1" fill="#fef08a" />
      <circle cx="57.5" cy="12" r="2.6" fill="#fde047" />
    </svg>
  );
}

/** Exact Metallic Winged Podium Emblem (/assets/crest-1.png, crest-2.png, crest-3.png) */
function PodiumWingCrest({ place }: { place: 1 | 2 | 3 }) {
  const src =
    place === 1
      ? '/assets/crest-1.png?v=hd2'
      : place === 2
      ? '/assets/crest-2.png?v=hd2'
      : '/assets/crest-3.png?v=hd2';

  // 1st is larger; 2nd and 3rd share the exact same slightly smaller size
  const sizeClass =
    place === 1 ? 'w-[54px] sm:w-[68px]' : 'w-[44px] sm:w-[56px]';

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      referrerPolicy="no-referrer"
      width={640}
      height={place === 1 ? 504 : place === 2 ? 466 : 381}
      className={`${sizeClass} h-auto object-contain select-none pointer-events-none`}
    />
  );
}

/** Smooth Golden-Amber Shield SVG with Rank Number (#4 - #100) */
function RankShieldBadge({ rank }: { rank: number }) {
  return (
    <div className="relative w-8 h-9 sm:w-9 sm:h-10 flex items-center justify-center shrink-0">
      <svg
        viewBox="0 0 36 40"
        className="absolute inset-0 w-full h-full drop-shadow-[0_3px_6px_rgba(245,158,11,0.34)] pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="lbShieldGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="55%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#ea580c" stopOpacity="0.92" />
          </linearGradient>
        </defs>
        <path
          d="M18 2.5 L31.5 7.5 V19.2 C31.5 27.6 25.4 33.8 18 37.4 C10.6 33.8 4.5 27.6 4.5 19.2 V7.5 L18 2.5 Z"
          fill="url(#lbShieldGrad)"
        />
      </svg>
      <span
        className={`relative z-10 font-lb-sans font-extrabold text-white leading-none -mt-0.5 drop-shadow-[0_1px_1px_rgba(120,53,15,0.45)] ${
          rank >= 100 ? 'text-[10px]' : rank >= 10 ? 'text-[11px]' : 'text-xs'
        }`}
      >
        {rank}
      </span>
    </div>
  );
}

function PlayerAvatar({
  entry,
  sizeClass,
  textClass,
  forceLowercase = false,
}: {
  entry: LeaderboardEntry;
  sizeClass: string;
  textClass: string;
  forceLowercase?: boolean;
}) {
  const rawChar = (entry.name || 'P').trim().charAt(0);
  const initial = forceLowercase ? rawChar.toLowerCase() : rawChar.toUpperCase();
  const bg = entry.avatarColor || pickAvatarColor(entry.name || 'P');

  if (entry.avatarUrl) {
    return (
      <img
        src={entry.avatarUrl}
        alt={entry.name}
        referrerPolicy="no-referrer"
        className={`${sizeClass} rounded-full object-cover shrink-0`}
      />
    );
  }

  return (
    <div
      style={{ backgroundColor: bg }}
      className={`${sizeClass} rounded-full flex items-center justify-center font-lb-sans font-bold text-white shrink-0 select-none`}
    >
      <span className={textClass}>{initial}</span>
    </div>
  );
}

export const SpendLeaderboard: React.FC<SpendLeaderboardProps> = ({
  leaderboard,
  currentUserName,
}) => {
  const [period, setPeriod] = useState<LeaderboardPeriod>('lifetime');
  const [visibleCount, setVisibleCount] = useState<number>(20);

  const rows = useMemo<LeaderboardEntry[]>(() => {
    const fromServer =
      period === 'weekly'
        ? leaderboard?.weeklyTop100
        : period === 'monthly'
        ? leaderboard?.monthlyTop100
        : leaderboard?.lifetimeTop100;

    if (Array.isArray(fromServer) && fromServer.length >= 3) {
      return fromServer.slice(0, 100);
    }
    return buildSeededTop100(period);
  }, [leaderboard, period]);

  const first = rows[0];
  const second = rows[1];
  const third = rows[2];
  const restRows = rows.slice(3, Math.min(visibleCount, rows.length));
  const shownCount = Math.min(visibleCount, rows.length);
  const canLoadMore = shownCount < rows.length;

  const normalizedMe = (currentUserName || '').trim().toLowerCase();

  const handleTabChange = (nextPeriod: LeaderboardPeriod) => {
    setPeriod(nextPeriod);
    setVisibleCount(20);
  };

  return (
    <section
      id="spend-leaderboard"
      aria-label="Top 100 Spend Leaderboard"
      className="mt-8 font-lb-sans rounded-[28px] bg-white border border-[#eceef2] shadow-[0_22px_60px_rgba(2,6,23,0.42)] px-4 sm:px-8 py-7 sm:py-10 text-slate-900"
    >
      {/* Header Badge & Title */}
      <div className="flex flex-col items-center text-center">
        <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#fef6e6] text-[#b45309] text-[10px] sm:text-[11px] font-extrabold tracking-[0.16em] uppercase">
          <Trophy className="w-3.5 h-3.5 text-[#d97706]" />
          <span>LEADERBOARD</span>
        </div>

        <h2
          className="mt-3.5 font-lb-display font-black uppercase tracking-[-0.015em] text-[18px] min-[400px]:text-[20px] sm:text-[28px] md:text-[31px] leading-[1.15] bg-clip-text text-transparent"
          style={{
            backgroundImage:
              'linear-gradient(90deg, #f59e0b 0%, #f97316 32%, #ec4899 68%, #9333ea 100%)',
          }}
        >
          TOP 100 SPEND LEADERBOARD
        </h2>

        <p className="mt-2.5 text-[11px] sm:text-[13px] text-[#64748b] font-semibold leading-relaxed">
          Explore the highest spenders. Rankings use the same rank system as your profile.
        </p>

        {/* Segmented Tabs: WEEKLY | MONTHLY | LIFETIME */}
        <div
          role="tablist"
          aria-label="Leaderboard timeframe"
          className="mt-6 inline-flex items-center bg-[#f1f5f9] p-1 rounded-[14px] border border-slate-200/70"
        >
          {(
            [
              { id: 'weekly', label: 'WEEKLY' },
              { id: 'monthly', label: 'MONTHLY' },
              { id: 'lifetime', label: 'LIFETIME' },
            ] as const
          ).map((tab) => {
            const active = period === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(tab.id)}
                className={`px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-[11px] text-[9.5px] sm:text-[11px] tracking-[0.07em] transition-all cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 font-extrabold shadow-[0_3px_10px_rgba(15,23,42,0.08)]'
                    : 'text-[#64748b] hover:text-slate-800 font-bold'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top 3 Podium */}
      {first && second && third && (
        <div className="mt-9 sm:mt-11 grid grid-cols-3 items-end gap-2 sm:gap-6 max-w-[540px] mx-auto">
          {/* 2ND PLACE (Left) — Soft Slate Pad + Rotating Dashed Silver Ring + Top #2 Crest */}
          {(() => {
            const rank = getRankInfo(second);
            const isMe = Boolean(normalizedMe && second.name.toLowerCase() === normalizedMe);
            return (
              <div className="flex flex-col items-center text-center">
                <div className="relative flex items-center justify-center">
                  {/* Top overlapping #2 Wing Emblem */}
                  <div className="absolute -top-[14px] sm:-top-[18px] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                    <PodiumWingCrest place={2} />
                  </div>

                  {/* Soft Frosted Slate Pad + Rotating Circular Dashed Ring */}
                  <div className="relative w-[62px] h-[62px] sm:w-[80px] sm:h-[80px] flex items-center justify-center rounded-full bg-[#e2e8f0]/75">
                    <div className="absolute inset-0 lb-ring-spin-2nd pointer-events-none" aria-hidden="true">
                      <svg viewBox="0 0 100 100" className="w-full h-full">
                        <circle
                          cx="50"
                          cy="50"
                          r="47"
                          fill="none"
                          stroke="#94a3b8"
                          strokeWidth="2"
                          strokeDasharray="5 4"
                        />
                      </svg>
                    </div>

                    <div className="relative z-10 rounded-full p-[2px] bg-white shadow-sm ring-1 ring-slate-400/70">
                      <PlayerAvatar
                        entry={second}
                        sizeClass="w-[44px] h-[44px] sm:w-[58px] sm:h-[58px]"
                        textClass="text-base sm:text-xl"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 text-[11px] sm:text-[13px] font-extrabold text-slate-900 truncate max-w-[104px] sm:max-w-[160px]">
                  {second.name}
                  {isMe && (
                    <span className="ml-1 text-[9px] font-black text-amber-600 uppercase">(You)</span>
                  )}
                </div>

                <div className="mt-1 inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-[#f1f5f9] text-[9px] sm:text-[10.5px] font-bold text-[#475569] max-w-full">
                  <img
                    src={RANK_ICON_URIS[rank.level]}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    width={14}
                    height={14}
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 object-contain shrink-0"
                  />
                  <span className="truncate">{rank.name}</span>
                </div>

                <div className="mt-1 font-lb-sans font-extrabold text-[11.5px] sm:text-[13.5px] text-[#dc2626] tabular-nums">
                  {formatBdt(second.metricValue)}
                </div>
              </div>
            );
          })()}

          {/* 1ST PLACE (Center Elevated) — Floating Crown + Golden Radial Halo + Bottom #1 Crest */}
          {(() => {
            const rank = getRankInfo(first);
            const isMe = Boolean(normalizedMe && first.name.toLowerCase() === normalizedMe);
            return (
              <div className="flex flex-col items-center text-center">
                <div className="mb-4 sm:mb-6">
                  <TopCrownSvg />
                </div>

                <div className="relative flex items-center justify-center">
                  {/* Soft warm golden halo behind #1 avatar */}
                  <div
                    className="absolute -inset-6 sm:-inset-8 rounded-full pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(250,204,21,0.44) 0%, rgba(253,224,71,0.18) 50%, rgba(255,255,255,0) 74%)',
                    }}
                    aria-hidden="true"
                  />

                  <div className="relative z-10 rounded-full ring-[3px] ring-[#facc15] shadow-[0_10px_28px_rgba(234,179,8,0.35)]">
                    <PlayerAvatar
                      entry={first}
                      sizeClass="w-[72px] h-[72px] sm:w-[92px] sm:h-[92px]"
                      textClass="text-[32px] sm:text-[42px] leading-none"
                      forceLowercase
                    />
                  </div>

                  {/* Bottom overlapping #1 Wing Emblem */}
                  <div className="absolute -bottom-[15px] sm:-bottom-[19px] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                    <PodiumWingCrest place={1} />
                  </div>
                </div>

                <div className="mt-4 sm:mt-5 relative z-10 text-[12px] sm:text-[14px] font-extrabold text-slate-900 truncate max-w-[110px] sm:max-w-[175px]">
                  {first.name}
                  {isMe && (
                    <span className="ml-1 text-[9px] font-black text-amber-600 uppercase">(You)</span>
                  )}
                </div>

                <div className="mt-1 inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-[#fefce8] border border-[#fde68a] text-[9px] sm:text-[10.5px] font-bold text-[#92400e] max-w-full">
                  <img
                    src={RANK_ICON_URIS[rank.level]}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    width={14}
                    height={14}
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 object-contain shrink-0"
                  />
                  <span className="truncate">{rank.name}</span>
                </div>

                <div className="mt-1 font-lb-sans font-extrabold text-[12px] sm:text-[14px] text-[#eab308] tabular-nums">
                  {formatBdt(first.metricValue)}
                </div>
              </div>
            );
          })()}

          {/* 3RD PLACE (Right) — Soft Peach Pad + Rotating Dashed Orange Ring + Top #3 Crest */}
          {(() => {
            const rank = getRankInfo(third);
            const isMe = Boolean(normalizedMe && third.name.toLowerCase() === normalizedMe);
            return (
              <div className="flex flex-col items-center text-center">
                <div className="relative flex items-center justify-center">
                  {/* Top overlapping #3 Wing Emblem */}
                  <div className="absolute -top-[12px] sm:-top-[16px] left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                    <PodiumWingCrest place={3} />
                  </div>

                  {/* Soft Peach Pad + Rotating Circular Dashed Ring (Reverse Orbit) */}
                  <div className="relative w-[62px] h-[62px] sm:w-[80px] sm:h-[80px] flex items-center justify-center rounded-full bg-[#ffedd5]/80">
                    <div className="absolute inset-0 lb-ring-spin-3rd pointer-events-none" aria-hidden="true">
                      <svg viewBox="0 0 100 100" className="w-full h-full">
                        <circle
                          cx="50"
                          cy="50"
                          r="47"
                          fill="none"
                          stroke="#fb923c"
                          strokeWidth="2"
                          strokeDasharray="5 4"
                        />
                      </svg>
                    </div>

                    <div className="relative z-10 rounded-full p-[2px] bg-white shadow-sm ring-1 ring-amber-400/80">
                      <PlayerAvatar
                        entry={third}
                        sizeClass="w-[44px] h-[44px] sm:w-[58px] sm:h-[58px]"
                        textClass="text-base sm:text-xl"
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-3 text-[11px] sm:text-[13px] font-extrabold text-slate-900 truncate max-w-[104px] sm:max-w-[160px]">
                  {third.name}
                  {isMe && (
                    <span className="ml-1 text-[9px] font-black text-amber-600 uppercase">(You)</span>
                  )}
                </div>

                <div className="mt-1 inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full bg-[#fef6e6] text-[9px] sm:text-[10.5px] font-bold text-[#92400e] max-w-full">
                  <img
                    src={RANK_ICON_URIS[rank.level]}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    width={14}
                    height={14}
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 object-contain shrink-0"
                  />
                  <span className="truncate">{rank.name}</span>
                </div>

                <div className="mt-1 font-lb-sans font-extrabold text-[11.5px] sm:text-[13.5px] text-[#dc2626] tabular-nums">
                  {formatBdt(third.metricValue)}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Divider */}
      <div className="mt-9 border-t border-slate-100" />

      {/* Ranked Table Header */}
      <div className="mt-5 px-3 sm:px-5 grid grid-cols-[44px_1fr_56px_92px] sm:grid-cols-[54px_1fr_92px_124px] items-center gap-2 text-[10px] sm:text-[11px] font-bold tracking-[0.08em] text-slate-400 uppercase">
        <div className="text-center sm:text-left">RANK</div>
        <div>PLAYER</div>
        <div className="text-center">TIER</div>
        <div className="text-right">SPEND BDT</div>
      </div>

      {/* Rows #4 to #100 */}
      <div className="mt-3 space-y-2.5">
        {restRows.map((entry, idx) => {
          const rankNum = idx + 4;
          const rankInfo = getRankInfo(entry);
          const isMe = Boolean(normalizedMe && entry.name.toLowerCase() === normalizedMe);

          return (
            <div
              key={`${period}-${rankNum}-${entry.name}`}
              className={`grid grid-cols-[44px_1fr_56px_92px] sm:grid-cols-[54px_1fr_92px_124px] items-center gap-2 rounded-2xl px-3 sm:px-5 py-2.5 sm:py-3 border transition-all ${
                isMe
                  ? 'border-amber-400 bg-amber-50/60 shadow-sm'
                  : 'border-slate-200/75 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.035)] hover:border-amber-200 hover:shadow-[0_4px_14px_rgba(15,23,42,0.06)]'
              }`}
            >
              <div className="flex items-center justify-center sm:justify-start">
                <RankShieldBadge rank={rankNum} />
              </div>

              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <PlayerAvatar
                  entry={entry}
                  sizeClass="w-8 h-8 sm:w-9 sm:h-9"
                  textClass="text-xs sm:text-sm"
                />
                <span className="font-bold text-slate-900 text-[12.5px] sm:text-[14px] truncate">
                  {entry.name}
                </span>
                {isMe && (
                  <span className="shrink-0 text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-200 text-amber-900">
                    YOU
                  </span>
                )}
              </div>

              <div className="flex justify-center">
                <span
                  title={rankInfo.name}
                  className="inline-flex items-center justify-center w-11 h-7 rounded-full bg-slate-50 border border-slate-200/70"
                >
                  <img
                    src={RANK_ICON_URIS[rankInfo.level]}
                    alt={rankInfo.name}
                    referrerPolicy="no-referrer"
                    width={20}
                    height={20}
                    className="w-5 h-5 object-contain"
                  />
                </span>
              </div>

              <div className="flex justify-end">
                <span className="inline-flex items-center justify-center rounded-full bg-[#fef9e7] px-2.5 sm:px-3.5 py-1 font-lb-sans font-bold text-[11px] sm:text-[12.5px] text-[#d97706] tabular-nums whitespace-nowrap">
                  {formatBdt(entry.metricValue)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination Footer */}
      <div className="mt-7 flex flex-col items-center gap-3">
        <div className="text-[12px] font-medium text-slate-500">
          Showing <span className="font-bold text-slate-900">{shownCount}</span> of{' '}
          <span className="font-bold text-slate-900">{rows.length}</span> ranked players
        </div>

        {canLoadMore ? (
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => Math.min(rows.length, prev + 20))}
            className="inline-flex items-center gap-2 rounded-full bg-[#111827] hover:bg-black text-white font-bold text-xs sm:text-sm px-7 py-3 shadow-[0_10px_24px_rgba(15,23,42,0.22)] transition-colors cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
            <span>Load More Players</span>
          </button>
        ) : (
          rows.length > 20 && (
            <button
              type="button"
              onClick={() => setVisibleCount(20)}
              className="inline-flex items-center gap-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm px-6 py-2.5 border border-slate-200 transition-colors cursor-pointer"
            >
              <ChevronUp className="w-4 h-4" />
              <span>Show Top 20</span>
            </button>
          )
        )}
      </div>
    </section>
  );
};
