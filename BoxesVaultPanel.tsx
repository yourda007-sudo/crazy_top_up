import React, { useState } from 'react';
import { formatOfferExpiry, isOfferExpired } from '../data/spinData';
import { MysteryBoxItem, StreakInfo, WonOffer } from '../types/spin';
import { soundEngine } from '../utils/sound';

interface BoxesVaultPanelProps {
  boxes: MysteryBoxItem[];
  offers: WonOffer[];
  activeOfferId: string | null;
  recentOfferIds: string[];
  streak?: StreakInfo;
  isSignedIn?: boolean;
  onOpenBox: (boxId: string) => Promise<WonOffer | null>;
  onApplyOffer: (offerId: string) => void;
}

export const BoxesVaultPanel: React.FC<BoxesVaultPanelProps> = ({
  boxes,
  offers,
  activeOfferId,
  recentOfferIds,
  streak,
  isSignedIn,
  onOpenBox,
  onApplyOffer,
}) => {
  const [openingId, setOpeningId] = useState<string | null>(null);
  const unopenedBoxes = boxes.filter((b) => !b.opened);
  const nowTick = Date.now();
  const activeOffers = offers.filter((o) => !o.used && !isOfferExpired(o.expiresAt, nowTick));

  const handleCrackBox = async (boxId: string) => {
    setOpeningId(boxId);
    soundEngine.playBoxOpen();
    await onOpenBox(boxId);
    setOpeningId(null);
  };

  return (
    <div className="sw-vault">
      {isSignedIn && streak && (
        <div className="sw-streak-card-sm">
          <div className="sw-streak-hd">
            <span>🔥 7-Day Spin Streak ({streak.streakCount}/7)</span>
            <span style={{ color: '#34d399', fontSize: 10 }}>
              Day 7: Golden Spin + Legend Box
            </span>
          </div>
          <div className="sw-streak-days">
            {[1, 2, 3, 4, 5, 6, 7].map((day) => {
              const done = streak.streakCount >= day;
              return (
                <div
                  key={`vault-st-${day}`}
                  className={`sw-streak-day${done ? ' done' : ''}${day === 7 ? ' day7' : ''}`}
                >
                  {day === 7 ? '🎁D7' : `D${day}`}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <div className="sw-vault-head">
          <div className="sw-vault-title">Mystery Boxes ({unopenedBoxes.length})</div>
          <span className="sw-vault-sub">Open boxes to unlock offers</span>
        </div>

        {unopenedBoxes.length === 0 ? (
          <div className="sw-vault-empty">
            No unopened boxes yet. Land on <b style={{ color: '#a3e635' }}>Rare Box</b> or{' '}
            <b style={{ color: '#c084fc' }}>Epic Box</b> on the wheel!
          </div>
        ) : (
          <div className="sw-boxes-grid">
            {unopenedBoxes.map((box) => (
              <div key={box.id} className="sw-box-card">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>🎁 {box.tier}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>
                    {box.wonAt ? `Won at ${box.wonAt}` : 'Tap to crack open'}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={openingId === box.id}
                  onClick={() => handleCrackBox(box.id)}
                  className="sw-btn-gold"
                  style={{ padding: '6px 12px' }}
                >
                  {openingId === box.id ? 'Opening...' : 'Open'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="sw-vault-head">
          <div className="sw-vault-title white">Offers ({activeOffers.length})</div>
          <span className="sw-vault-sub">Apply code to Top-Up checkout</span>
        </div>

        {activeOffers.length === 0 ? (
          <div className="sw-vault-empty" style={{ textAlign: 'center' }}>
            Spin the wheel or scratch a card to collect reward codes!
          </div>
        ) : (
          <div className="sw-offer-list">
            {activeOffers.map((offer) => {
              const isApplied = offer.id === activeOfferId;
              const isNew = recentOfferIds.includes(offer.id);
              const metaExt = offer as WonOffer & {
                minOrderBdt?: number;
                maxDiscountBdt?: number;
              };
              const condParts: string[] = [];
              if (metaExt.minOrderBdt && metaExt.minOrderBdt > 0) {
                condParts.push(`Min ৳${metaExt.minOrderBdt} order`);
              }
              if (metaExt.maxDiscountBdt && metaExt.maxDiscountBdt > 0) {
                condParts.push(`Max ৳${metaExt.maxDiscountBdt} off`);
              }

              return (
                <div
                  key={offer.id}
                  className={`sw-offer-card${isNew ? ' pulse' : isApplied ? ' applied' : ''}`}
                >
                  <div className="sw-offer-meta">
                    <div className="sw-offer-name">
                      {offer.title}
                      {isNew && (
                        <span style={{ color: '#fcd34d', fontSize: 10, marginLeft: 6 }}>NEW</span>
                      )}
                    </div>
                    <div className="sw-offer-code-row">
                      <span className="sw-code-txt font-mono-num">{offer.code}</span>
                      <span>·</span>
                      <span>{offer.source}</span>
                    </div>
                    <div className="sw-offer-cond">
                      {offer.expiresAt && (
                        <span className="exp">⏳ {formatOfferExpiry(offer.expiresAt, nowTick)}</span>
                      )}
                      {condParts.length > 0 && <span>{condParts.join(' · ')}</span>}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onApplyOffer(offer.id)}
                    className={`sw-copy-btn${isApplied ? ' applied' : ''}`}
                  >
                    {isApplied ? '✓ Applied' : 'Apply Code'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
