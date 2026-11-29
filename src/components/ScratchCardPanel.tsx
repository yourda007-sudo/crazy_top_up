import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { SCRATCH_REWARDS } from '../data/spinData';
import { WonOffer } from '../types/spin';
import { soundEngine } from '../utils/sound';

interface ScratchCardPanelProps {
  scratchers: number;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onScratchWin: (reward: (typeof SCRATCH_REWARDS)[number]) => Promise<WonOffer | null>;
  onApplyOffer: (offerId: string) => void;
  onGoToStoreForSpins: () => void;
}

export const ScratchCardPanel: React.FC<ScratchCardPanelProps> = ({
  scratchers,
  isSignedIn,
  onRequireSignIn,
  onScratchWin,
  onApplyOffer,
  onGoToStoreForSpins,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [wonOffer, setWonOffer] = useState<WonOffer | null>(null);
  const [currentReward, setCurrentReward] = useState<(typeof SCRATCH_REWARDS)[number]>(
    () => SCRATCH_REWARDS[Math.floor(Math.random() * SCRATCH_REWARDS.length)]
  );
  const samplesRef = useRef(0);
  const claimingRef = useRef(false);

  const initGoldenFoil = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'source-over';
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#fde047');
    grad.addColorStop(0.35, '#eab308');
    grad.addColorStop(0.7, '#fef08a');
    grad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 8;
    for (let i = -canvas.height; i < canvas.width + canvas.height; i += 28) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + canvas.height, canvas.height);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(15,23,42,0.85)';
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2 - 14, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 20px Montserrat, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('8', canvas.width / 2, canvas.height / 2 - 13);

    ctx.fillStyle = '#422006';
    ctx.font = '800 17px Montserrat, sans-serif';
    ctx.fillText('SCRATCH HERE TO WIN', canvas.width / 2, canvas.height / 2 + 28);

    samplesRef.current = 0;
    claimingRef.current = false;
  };

  useEffect(() => {
    if (!revealed && isSignedIn && scratchers > 0) {
      initGoldenFoil();
    }
  }, [revealed, currentReward, isSignedIn, scratchers]);

  const revealCard = async () => {
    if (claimingRef.current || revealed) return;
    claimingRef.current = true;
    setRevealed(true);
    soundEngine.playScratchReveal();

    if (
      typeof window !== 'undefined' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      confetti({
        particleCount: 55,
        spread: 75,
        origin: { y: 0.5 },
        colors: ['#fbbf24', '#34d399', '#38bdf8'],
      });
    }

    const offer = await onScratchWin(currentReward);
    setWonOffer(offer);
  };

  const scratchAt = (clientX: number, clientY: number) => {
    if (revealed || scratchers <= 0 || !isSignedIn) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();

    samplesRef.current += 1;
    if (samplesRef.current % 6 === 0) soundEngine.playTick();
    if (samplesRef.current >= 24) {
      revealCard();
    }
  };

  const handleNextCard = () => {
    soundEngine.playClick();
    setWonOffer(null);
    setCurrentReward(SCRATCH_REWARDS[Math.floor(Math.random() * SCRATCH_REWARDS.length)]);
    setRevealed(false);
  };

  if (!isSignedIn) {
    return (
      <div className="sw-panel">
        <div className="sw-panel-h">Golden Offer Scratcher</div>
        <p className="sw-panel-sub">Sign In to your account to unlock Golden Scratch Cards</p>
        <div className="sw-empty-card">
          <div style={{ fontSize: 28, marginBottom: 6 }}>🔒</div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#fff' }}>Sign In Required</div>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 12px' }}>
            Please sign in to scratch cards and collect instant Top-Up discounts.
          </p>
          <button type="button" className="sw-btn-gold" onClick={onRequireSignIn}>
            Sign In / Login
          </button>
        </div>
      </div>
    );
  }

  if (scratchers <= 0 && !revealed) {
    return (
      <div className="sw-panel">
        <div className="sw-panel-h">Golden Offer Scratcher</div>
        <p className="sw-panel-sub">
          Rub the golden foil to reveal an instant Top-Up discount or bonus voucher
        </p>
        <div className="sw-empty-card">
          <div style={{ fontSize: 26, marginBottom: 6 }}>✨</div>
          <div style={{ fontSize: 14, fontWeight: 800, color: '#fff' }}>No Scratch Cards Left</div>
          <p style={{ fontSize: 12, color: '#94a3b8', margin: '4px 0 12px' }}>
            Land on the yellow Scratcher wedge on the wheel to win free cards!
          </p>
          <button type="button" className="sw-btn-gold" onClick={onGoToStoreForSpins}>
            Top-Up to Earn Spins
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="sw-panel">
      <div className="sw-panel-h">Golden Offer Scratcher</div>
      <p className="sw-panel-sub">
        Rub the golden foil to reveal an instant Top-Up discount or bonus voucher
      </p>

      <div className="sw-scratch-box">
        <div className="sw-scratch-under">
          <div className="sw-scratch-badge">{currentReward.badgeText}</div>
          <div className="sw-scratch-title">{currentReward.title}</div>
          <div className="sw-scratch-desc">{currentReward.description}</div>
          {wonOffer && (
            <div className="mt-1.5 font-mono-num text-[11px] font-bold text-amber-300">
              Code: {wonOffer.code}
            </div>
          )}
          {revealed && <div className="sw-scratch-saved">✓ Saved to Offers Vault</div>}
        </div>

        {!revealed && (
          <canvas
            ref={canvasRef}
            width={340}
            height={190}
            onMouseDown={(e) => {
              setDrawing(true);
              scratchAt(e.clientX, e.clientY);
            }}
            onMouseMove={(e) => {
              if (drawing) scratchAt(e.clientX, e.clientY);
            }}
            onMouseUp={() => setDrawing(false)}
            onMouseLeave={() => setDrawing(false)}
            onTouchStart={(e) => {
              setDrawing(true);
              if (e.touches[0]) scratchAt(e.touches[0].clientX, e.touches[0].clientY);
            }}
            onTouchMove={(e) => {
              if (drawing && e.touches[0]) {
                scratchAt(e.touches[0].clientX, e.touches[0].clientY);
              }
            }}
            onTouchEnd={() => setDrawing(false)}
            className="sw-scratch-canvas"
          />
        )}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
        {!revealed ? (
          <button type="button" className="sw-btn-slate" onClick={revealCard}>
            Quick Reveal
          </button>
        ) : (
          <>
            {wonOffer && (
              <button
                type="button"
                className="sw-btn-gold"
                onClick={() => onApplyOffer(wonOffer.id)}
              >
                Apply {wonOffer.code} →
              </button>
            )}
            {scratchers > 0 && (
              <button type="button" className="sw-btn-gold" onClick={handleNextCard}>
                Scratch Next ({scratchers} left)
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
