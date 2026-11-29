import React from 'react';
import { Sparkles, Tag, X } from 'lucide-react';
import { WonOffer } from '../types/spin';

export interface OfferToastItem {
  id: string;
  offer: WonOffer;
}

interface OfferToastContainerProps {
  toasts: OfferToastItem[];
  onDismiss: (toastId: string) => void;
  onViewOffers: () => void;
}

export const OfferToastContainer: React.FC<OfferToastContainerProps> = ({
  toasts,
  onDismiss,
  onViewOffers,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-xs w-full pointer-events-none px-4 sm:px-0">
      {toasts.map(({ id, offer }) => (
        <div
          key={id}
          className="pointer-events-auto rounded-xl border border-amber-400/50 bg-[#121923]/95 backdrop-blur-md p-3.5 shadow-2xl animate-modal-in"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-extrabold">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>New Offer Unlocked!</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(id)}
              aria-label="Dismiss offer toast"
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-1.5 text-sm font-bold text-white">{offer.title}</div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="font-mono-num text-[11px] font-bold text-emerald-300">
              Code: {offer.code}
            </span>
            <button
              type="button"
              onClick={() => {
                onDismiss(id);
                onViewOffers();
              }}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              <Tag className="w-3 h-3" />
              <span>View Vault</span>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
