import React, { useEffect, useRef, useState } from 'react';
import { WheelWedge } from '../types/spin';
import { soundEngine } from '../utils/sound';

const WEDGE_GRADIENTS: Record<
  WheelWedge['color'],
  { inner: string; light: string; mid: string; dark: string }
> = {
  pink: { inner: '#f9a8d4', light: '#ec4899', mid: '#db2777', dark: '#9d174d' },
  blue: { inner: '#7dd3fc', light: '#0ea5e9', mid: '#0369a1', dark: '#0c4a6e' },
  purple: { inner: '#d8b4fe', light: '#a855f7', mid: '#7e22ce', dark: '#581c87' },
  green: { inner: '#bef264', light: '#84cc16', mid: '#4d7c0f', dark: '#365314' },
  yellow: { inner: '#fef08a', light: '#facc15', mid: '#d97706', dark: '#92400e' },
  red: { inner: '#fca5a5', light: '#ef4444', mid: '#b91c1c', dark: '#7f1d1d' },
};

function pickWeightedWedgeIndex(wedges: WheelWedge[]): number {
  const total = wedges.reduce((sum, w) => sum + Math.max(0, w.weight), 0);
  if (total <= 0) return 0;
  let r = Math.random() * total;
  for (let i = 0; i < wedges.length; i++) {
    r -= Math.max(0, wedges[i].weight);
    if (r <= 0) return i;
  }
  return wedges.length - 1;
}

interface SpinWheelProps {
  wedges: WheelWedge[];
  spinsLeft: number;
  isGolden?: boolean;
  isSignedIn?: boolean;
  hasSpunToday?: boolean;
  onSpinStart?: () => void;
  onRequestServerSpin?: () => Promise<number | null>;
  onSpinComplete: (wedge: WheelWedge) => void;
  onNoSpinsClick?: () => void;
  onRequireSignIn?: () => void;
  onDailyLimitReached?: () => void;
}

export const SpinWheel: React.FC<SpinWheelProps> = ({
  wedges,
  spinsLeft,
  isGolden = false,
  isSignedIn = true,
  hasSpunToday = false,
  onSpinStart,
  onRequestServerSpin,
  onSpinComplete,
  onNoSpinsClick,
  onRequireSignIn,
  onDailyLimitReached,
}) => {
  const [rotation, setRotation] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [pointerKick, setPointerKick] = useState<number>(0);
  const [showTapArrow, setShowTapArrow] = useState<boolean>(true);
  const [arrowBlinkPhase, setArrowBlinkPhase] = useState<number>(0);

  const rotationRef = useRef<number>(0);
  const animFrameRef = useRef<number | null>(null);
  const lastPegIndexRef = useRef<number>(0);
  const spinLockRef = useRef<boolean>(false);

  const numWedges = wedges.length;
  const sliceAngle = 360 / numWedges;

  useEffect(() => {
    if (!showTapArrow || isSpinning || spinsLeft <= 0 || hasSpunToday) return;
    const intervalId = window.setInterval(() => {
      setArrowBlinkPhase((prev) => (prev + 1) % 2);
    }, 360);
    return () => window.clearInterval(intervalId);
  }, [showTapArrow, isSpinning, spinsLeft, hasSpunToday]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  const triggerSpin = async () => {
    if (isSpinning || spinLockRef.current) return;
    if (!isSignedIn) {
      soundEngine.playClick();
      onRequireSignIn?.();
      return;
    }
    if (hasSpunToday) {
      soundEngine.playClick();
      onDailyLimitReached?.();
      return;
    }
    if (spinsLeft <= 0) {
      soundEngine.playClick();
      onNoSpinsClick?.();
      return;
    }

    spinLockRef.current = true;
    setShowTapArrow(false);
    setIsSpinning(true);

    let winningIndex: number;
    if (onRequestServerSpin) {
      const serverIdx = await onRequestServerSpin();
      if (serverIdx === null || serverIdx < 0 || serverIdx >= wedges.length) {
        setIsSpinning(false);
        spinLockRef.current = false;
        return;
      }
      winningIndex = serverIdx;
    } else {
      onSpinStart?.();
      winningIndex = pickWeightedWedgeIndex(wedges);
    }

    // Wedge i is centered at angle = i * sliceAngle (clockwise from top 12 o'clock).
    // When wheel rotates clockwise by `R` degrees, wedge i's center is at `(i * sliceAngle + R) % 360`.
    // To land wedge `winningIndex` at 0° (top pointer), we need `(winningIndex * sliceAngle + R) % 360 === 0`,
    // i.e. R ≡ -winningIndex * sliceAngle (mod 360).
    const jitter = (Math.random() - 0.5) * (sliceAngle * 0.42);
    const targetMod = (((-winningIndex * sliceAngle + jitter) % 360) + 360) % 360;
    const currentRot = rotationRef.current;
    const currentMod = ((currentRot % 360) + 360) % 360;
    let delta = targetMod - currentMod;
    if (delta <= 0) delta += 360;

    const fullSpins = (6 + Math.floor(Math.random() * 3)) * 360;
    const startRot = currentRot;
    const finalRot = startRot + fullSpins + delta;
    const duration = 5000;
    const startTime = performance.now();

    lastPegIndexRef.current = Math.floor((startRot + sliceAngle / 2) / sliceAngle);

    const easeOutQuartic = (t: number) => 1 - Math.pow(1 - t, 4.2);

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutQuartic(progress);
      const nextRot = startRot + (finalRot - startRot) * eased;

      rotationRef.current = nextRot;
      setRotation(nextRot);

      // Peg collision detection (pegs sit at (k + 0.5) * sliceAngle)
      const pegIndex = Math.floor((nextRot + sliceAngle / 2) / sliceAngle);
      if (pegIndex !== lastPegIndexRef.current) {
        lastPegIndexRef.current = pegIndex;
        soundEngine.playTick();
        setPointerKick(-18);
        setTimeout(() => setPointerKick(0), 65);
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        spinLockRef.current = false;
        setPointerKick(0);
        const winningWedge = wedges[winningIndex];
        const isJackpot =
          winningWedge.color === 'red' ||
          (winningWedge.rewardType === 'percent_discount' && winningWedge.value >= 50) ||
          (winningWedge.rewardType === 'flat_discount' && winningWedge.value >= 200) ||
          isGolden;
        soundEngine.playWinFanfare(isJackpot);
        onSpinComplete(winningWedge);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  };

  // Helper to compute SVG wedge path centered around top (0 deg = 12 o'clock)
  const describeWedge = (index: number, radius: number, cx: number, cy: number) => {
    const startDeg = index * sliceAngle - sliceAngle / 2 - 90;
    const endDeg = startDeg + sliceAngle;
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;
    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);
    const largeArc = sliceAngle > 180 ? 1 : 0;
    return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
  };

  const cx = 220;
  const cy = 220;
  const wheelRadius = 186;

  return (
    <div className="relative flex items-center justify-center select-none">
      {/* Subtle radiant halo behind wheel */}
      <div
        className={`absolute inset-4 rounded-full blur-2xl pointer-events-none ${
          isGolden
            ? 'bg-amber-400/30'
            : 'bg-sky-400/20'
        }`}
      />

      {/* Main Wheel Container */}
      <div className="relative w-[238px] h-[238px] min-[390px]:w-[266px] min-[390px]:h-[266px] sm:w-[365px] sm:h-[365px] md:w-[395px] md:h-[395px]">
        <svg
          viewBox="0 0 440 440"
          className="w-full h-full drop-shadow-[0_14px_28px_rgba(0,0,0,0.75)]"
        >
          <defs>
            {/* Outer Metallic Ring Bezel */}
            <linearGradient id="chromeRingOuter" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor={isGolden ? '#fef9c3' : '#ffffff'} />
              <stop offset="18%" stopColor={isGolden ? '#f59e0b' : '#cbd5e1'} />
              <stop offset="42%" stopColor={isGolden ? '#fef08a' : '#f8fafc'} />
              <stop offset="68%" stopColor={isGolden ? '#b45309' : '#475569'} />
              <stop offset="88%" stopColor={isGolden ? '#fde047' : '#e2e8f0'} />
              <stop offset="100%" stopColor={isGolden ? '#92400e' : '#64748b'} />
            </linearGradient>

            <linearGradient id="chromeRingInner" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="50%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>

            {/* Center Hub Chrome */}
            <linearGradient id="hubChrome" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor={isGolden ? '#fef9c3' : '#ffffff'} />
              <stop offset="28%" stopColor={isGolden ? '#f59e0b' : '#94a3b8'} />
              <stop offset="52%" stopColor="#ffffff" />
              <stop offset="80%" stopColor={isGolden ? '#b45309' : '#334155'} />
              <stop offset="100%" stopColor={isGolden ? '#fde047' : '#e2e8f0'} />
            </linearGradient>

            {/* Center SPIN Button Gloss */}
            <radialGradient id="spinBtnBg" cx="50%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#4b5060" />
              <stop offset="46%" stopColor="#171920" />
              <stop offset="100%" stopColor="#050608" />
            </radialGradient>

            <linearGradient id="spinGoldText" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="45%" stopColor="#fde047" />
              <stop offset="100%" stopColor="#eab308" />
            </linearGradient>

            {/* Peg Metallic Gradient */}
            <radialGradient id="pegGold" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#854d0e" />
            </radialGradient>

            {/* Specular Rim Flare Glow */}
            <radialGradient id="rimFlare" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
              <stop offset="35%" stopColor="rgba(255,255,255,0.45)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>

            {/* Subtle Outer Recessed Rim Vignette */}
            <radialGradient id="wheelEdgeVignette" cx="50%" cy="50%" r="50%">
              <stop offset="72%" stopColor="rgba(0,0,0,0)" />
              <stop offset="91%" stopColor="rgba(0,0,0,0.18)" />
              <stop offset="100%" stopColor="rgba(0,0,0,0.46)" />
            </radialGradient>

            {/* Bright White Center Bloom around Hub (Exact Screenshot Match) */}
            <radialGradient id="hubRainbowGlow" cx="50%" cy="50%" r="50%">
              <stop offset="52%" stopColor="rgba(255,255,255,0)" />
              <stop offset="68%" stopColor="rgba(255,255,255,0.88)" />
              <stop offset="86%" stopColor="rgba(255,255,255,0.34)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>

            {/* Wedge Radial Gradients centered at the Wheel Hub (userSpaceOnUse) */}
            {Object.entries(WEDGE_GRADIENTS).map(([key, grad]) => (
              <radialGradient
                key={key}
                id={`wedge-${key}`}
                gradientUnits="userSpaceOnUse"
                cx={cx}
                cy={cy}
                r={wheelRadius}
              >
                <stop offset="28%" stopColor={grad.inner} />
                <stop offset="46%" stopColor={grad.light} />
                <stop offset="78%" stopColor={grad.mid} />
                <stop offset="100%" stopColor={grad.dark} />
              </radialGradient>
            ))}

            {/* Drop shadow for wedge text */}
            <filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1.4" stdDeviation="1.1" floodColor="#000000" floodOpacity="0.92" />
            </filter>
          </defs>

          {/* Outer Bevel Ring */}
          <circle cx={cx} cy={cy} r={206} fill="url(#chromeRingOuter)" />
          <circle cx={cx} cy={cy} r={195} fill="url(#chromeRingInner)" />
          <circle cx={cx} cy={cy} r={189} fill="#111827" />

          {/* Rotating Wheel Group */}
          <g transform={`rotate(${rotation} ${cx} ${cy})`}>
            {wedges.map((wedge, idx) => {
              const midAngleDeg = idx * sliceAngle; // 0 = top 12 o'clock
              return (
                <g key={wedge.id}>
                  <path
                    d={describeWedge(idx, wheelRadius, cx, cy)}
                    fill={`url(#wedge-${wedge.color})`}
                    stroke="rgba(15,23,42,0.55)"
                    strokeWidth="1.2"
                  />
                  {/* Parallel Radial Text Label matching screenshot orientation */}
                  <g
                    transform={`rotate(${midAngleDeg} ${cx} ${cy})`}
                    filter="url(#textShadow)"
                  >
                    <g transform={`rotate(90 ${cx} ${cy - 126})`}>
                      {wedge.line2 ? (
                        <>
                          <text
                            x={cx}
                            y={cy - 133}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#ffffff"
                            fontSize="13.5"
                            fontWeight="800"
                            fontFamily="Montserrat, Plus Jakarta Sans, sans-serif"
                            letterSpacing="-0.01em"
                          >
                            {wedge.line1}
                          </text>
                          <text
                            x={cx}
                            y={cy - 118}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#ffffff"
                            fontSize="12"
                            fontWeight="700"
                            fontFamily="Montserrat, Plus Jakarta Sans, sans-serif"
                          >
                            {wedge.line2}
                          </text>
                        </>
                      ) : (
                        <text
                          x={cx}
                          y={cy - 126}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#ffffff"
                          fontSize="14.5"
                          fontWeight="800"
                          fontFamily="Montserrat, Plus Jakarta Sans, sans-serif"
                          letterSpacing="-0.01em"
                        >
                          {wedge.line1}
                        </text>
                      )}
                    </g>
                  </g>
                </g>
              );
            })}

            {/* Outer Edge Vignette, Glossy Rim & Inner Hub Halo */}
            <circle cx={cx} cy={cy} r={wheelRadius} fill="url(#wheelEdgeVignette)" pointerEvents="none" />
            <circle
              cx={cx}
              cy={cy}
              r={wheelRadius}
              fill="none"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="3.5"
            />
            <circle cx={cx} cy={cy} r={92} fill="url(#hubRainbowGlow)" pointerEvents="none" />

            {/* 14 Metallic Rim Pegs on Segment Boundaries */}
            {wedges.map((_, idx) => {
              const pegAngle = ((idx * sliceAngle - sliceAngle / 2 - 90) * Math.PI) / 180;
              const px = cx + 189 * Math.cos(pegAngle);
              const py = cy + 189 * Math.sin(pegAngle);
              return (
                <circle
                  key={`peg-${idx}`}
                  cx={px}
                  cy={py}
                  r={4.2}
                  fill="url(#pegGold)"
                  stroke="#451a03"
                  strokeWidth="0.9"
                />
              );
            })}
          </g>

          {/* Outer Bezel Specular Highlight Arcs & Rim Glow Flares */}
          <circle
            cx={cx}
            cy={cy}
            r={201}
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="2"
            strokeDasharray="190 900"
            strokeDashoffset="-40"
          />
          <circle cx={cx + 58} cy={cy - 190} r={28} fill="url(#rimFlare)" pointerEvents="none" />
          <circle cx={cx - 48} cy={cy + 192} r={28} fill="url(#rimFlare)" pointerEvents="none" />

          {/* Center SPIN Hub */}
          <g
            onClick={triggerSpin}
            className={`cursor-pointer group ${
              !hasSpunToday && !isSpinning && spinsLeft > 0 ? 'animate-spin-jitter' : ''
            } ${isSignedIn && hasSpunToday ? 'opacity-90' : ''}`}
            style={{ transformOrigin: `${cx}px ${cy}px` }}
            role="button"
            tabIndex={0}
            aria-label={!isSignedIn ? 'Sign in to spin the wheel' : hasSpunToday ? 'Daily spin limit reached' : 'Spin the wheel'}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerSpin();
              }
            }}
          >
            {/* Outer Chrome Ring of Hub */}
            <circle cx={cx} cy={cy} r={58} fill="url(#hubChrome)" stroke="#0f172a" strokeWidth="2.5" />
            <circle cx={cx} cy={cy} r={49} fill="#18181b" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
            {/* Glossy Black Button */}
            <circle cx={cx} cy={cy} r={46} fill="url(#spinBtnBg)" />
            {/* Top Gloss Reflection */}
            <ellipse cx={cx} cy={cy - 18} rx={28} ry={13} fill="rgba(255,255,255,0.14)" />

            <text
              x={cx}
              y={isSignedIn && hasSpunToday ? cy - 5 : cy + 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="url(#spinGoldText)"
              fontSize={isSignedIn && hasSpunToday ? '20' : '24'}
              fontWeight="900"
              fontFamily="Montserrat, Plus Jakarta Sans, sans-serif"
              letterSpacing="0.04em"
              className="transition-transform duration-150 group-hover:scale-105"
              style={{ transformOrigin: `${cx}px ${cy}px` }}
              filter="url(#textShadow)"
            >
              SPIN
            </text>
            {isSignedIn && hasSpunToday && (
              <text
                x={cx}
                y={cy + 18}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#7dd3fc"
                fontSize="9"
                fontWeight="800"
                fontFamily="Montserrat, Plus Jakarta Sans, sans-serif"
                letterSpacing="0.05em"
              >
                1/DAY DONE
              </text>
            )}
          </g>

          {/* Top 12 o'clock Pointer Badge ("8" emblem + golden downward needle) */}
          <g
            transform={`rotate(${pointerKick} ${cx} 24)`}
            style={{ transition: 'transform 65ms ease-out' }}
          >
            {/* Golden Downward Needle */}
            <polygon
              points={`${cx - 8},30 ${cx + 8},30 ${cx},52`}
              fill="url(#spinGoldText)"
              stroke="#451a03"
              strokeWidth="1.4"
            />
            {/* Circular 8-Ball Pointer Badge with Gold Rim */}
            <circle cx={cx} cy={21} r={14.5} fill="url(#spinGoldText)" stroke="#451a03" strokeWidth="1.4" />
            <circle cx={cx} cy={21} r={11.5} fill="#090b10" />
            <circle cx={cx} cy={21} r={6} fill="#ffffff" />
            <text
              x={cx}
              y={21.8}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#09090b"
              fontSize="9"
              fontWeight="900"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              8
            </text>
          </g>
        </svg>

        {/* Animated Cyan-Blue "TAP TO SPIN" Pointer Arrow (Exact Screenshot Angle & Colors) */}
        {showTapArrow && !hasSpunToday && !isSpinning && spinsLeft > 0 && (
          <button
            type="button"
            onClick={triggerSpin}
            aria-label="Tap to spin the wheel"
            className="absolute top-[20%] -right-[6%] sm:-right-[13%] z-20 cursor-pointer focus:outline-none -rotate-[32deg]"
          >
            <div className="relative flex items-center animate-arrow-poke">
              <svg
                viewBox="0 0 172 74"
                className="w-[126px] min-[380px]:w-[138px] sm:w-[172px] h-auto drop-shadow-[0_0_16px_rgba(56,189,248,0.95)]"
              >
                <defs>
                  <linearGradient id="tapArrowFill" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#67e8f9" />
                    <stop offset="35%" stopColor="#38bdf8" />
                    <stop offset="75%" stopColor="#0284c7" />
                    <stop offset="100%" stopColor="#1d4ed8" />
                  </linearGradient>
                  <filter id="bulbGlow" x="-50%" y="-50%" width="200%" height="200%">
                    <feDropShadow dx="0" dy="0" stdDeviation="1.8" floodColor="#ffffff" floodOpacity="0.95" />
                  </filter>
                </defs>
                {/* Arrow Body */}
                <path
                  d="M 4 37 L 42 8 L 42 22 L 160 22 Q 166 22 166 28 L 166 46 Q 166 52 160 52 L 42 52 L 42 66 Z"
                  fill="url(#tapArrowFill)"
                  stroke="#e0f2fe"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                {/* Alternating On/Off White Marquee Bulbs along arrow perimeter */}
                {[
                  // Tip & upper diagonal
                  [11, 37], [18, 31.5], [25, 26], [32, 20.5], [39, 15],
                  // Top horizontal edge
                  [39, 25], [48, 25], [57, 25], [66, 25], [75, 25], [84, 25], [93, 25],
                  [102, 25], [111, 25], [120, 25], [129, 25], [138, 25], [147, 25], [156, 25],
                  // Right vertical edge
                  [160, 31], [160, 37], [160, 43],
                  // Bottom horizontal edge (right to left)
                  [156, 49], [147, 49], [138, 49], [129, 49], [120, 49], [111, 49], [102, 49],
                  [93, 49], [84, 49], [75, 49], [66, 49], [57, 49], [48, 49], [39, 49],
                  // Lower diagonal back to tip
                  [39, 59], [32, 53.5], [25, 48], [18, 42.5],
                ].map(([dx, dy], idx) => {
                  const isLit = idx % 2 === arrowBlinkPhase;
                  return (
                    <circle
                      key={`arrow-dot-${idx}`}
                      cx={dx}
                      cy={dy}
                      r={isLit ? 2.1 : 1.5}
                      fill={isLit ? '#ffffff' : '#1e3a8a'}
                      fillOpacity={isLit ? 1 : 0.35}
                      filter={isLit ? 'url(#bulbGlow)' : undefined}
                    />
                  );
                })}
                <text
                  x="102"
                  y="38.5"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#09090b"
                  stroke="#ffffff"
                  strokeWidth="3.2"
                  paintOrder="stroke"
                  fontSize="13.5"
                  fontWeight="900"
                  fontFamily="Montserrat, Plus Jakarta Sans, sans-serif"
                  letterSpacing="0.02em"
                >
                  TAP TO SPIN
                </text>
              </svg>
            </div>
          </button>
        )}
      </div>
    </div>
  );
};
