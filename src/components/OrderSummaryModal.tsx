import React, { useState } from 'react';
import { Camera, CheckCircle2, Disc3, MessageCircle, Receipt, X } from 'lucide-react';
import { OrderRecord, StoreSupportConfig } from '../types/spin';

interface OrderSummaryModalProps {
  order: OrderRecord | null;
  support?: StoreSupportConfig;
  supportConfig?: StoreSupportConfig;
  onClose: () => void;
  onOpenSpinModal?: () => void;
}

export const OrderSummaryModal: React.FC<OrderSummaryModalProps> = ({
  order,
  support,
  supportConfig,
  onClose,
  onOpenSpinModal,
}) => {
  const [showProofPreview, setShowProofPreview] = useState(false);

  if (!order) return null;

  const activeSupport = supportConfig || support || {
    whatsapp: '8801700000024',
    telegram: 'https://t.me/crazy_top_up_24',
  };
  const waClean = (activeSupport.whatsapp || '8801700000024').replace(/[^0-9]/g, '');
  const waText = encodeURIComponent(
    `হ্যালো Crazy_top_up (24) সাপোর্ট,\nআমার নতুন অর্ডার রিসিপ্ট:\nঅর্ডার আইডি: ${order.id}\nগেম: ${order.gameName}\nপ্যাকেজ: ${order.packageLabel}\nUID: ${order.playerUid}\nমোট: ৳${order.finalPrice} (${order.paymentMethod}${order.trxId ? `, TrxID: ${order.trxId}` : ''})`
  );

  const senderTrxDisplay = order.senderNumber
    ? `${order.senderNumber}${order.trxId ? ` · ${order.trxId}` : ''}`
    : order.trxId || 'Instant Wallet';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-modal-in">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#121923] shadow-2xl p-6 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close transaction summary"
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Centered Top Status & Title */}
        <div className="flex flex-col items-center text-center pt-1">
          <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
            <Receipt className="w-3.5 h-3.5" />
            <span>STATUS: {(order.status || 'PENDING').toUpperCase()}</span>
          </div>

          <h2 className="mt-1 font-display-game text-2xl sm:text-3xl font-black text-white tracking-tight">
            Transaction Summary
          </h2>

          <p className="mt-0.5 text-xs font-mono-num text-slate-400">
            {order.id} · {order.createdAt}
          </p>
        </div>

        {/* Details Card */}
        <div className="mt-5 rounded-xl border border-slate-800 bg-[#0b1017] p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400">Game &amp; Package</span>
            <span className="font-bold text-white text-right">
              {order.gameName} · {order.packageLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400">Player UID</span>
            <span className="font-mono-num font-bold text-amber-300 text-right">
              {order.playerUid}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400">Payment Method</span>
            <span className="font-bold text-white text-right">{order.paymentMethod}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-400">Sender &amp; TrxID</span>
            <span className="font-mono-num font-semibold text-sky-300 text-right break-all">
              {senderTrxDisplay}
            </span>
          </div>

          {(order.autoDeliveryStatus || order.deliveredNickname || order.autoDeliveryNote) && (
            <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-400">FF Auto Order Bot</span>
                <span
                  className={`px-2 py-0.5 rounded border text-[10.5px] font-bold ${
                    order.autoDeliveryStatus === 'Delivered'
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : order.autoDeliveryStatus === 'InProgress'
                      ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                      : order.autoDeliveryStatus === 'Failed'
                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                      : 'border-slate-700 bg-slate-800/60 text-slate-300'
                  }`}
                >
                  {order.autoDeliveryStatus === 'Delivered'
                    ? '⚡ Bot Delivered'
                    : order.autoDeliveryStatus === 'InProgress'
                    ? '🤖 Delivering...'
                    : order.autoDeliveryStatus === 'Failed'
                    ? '⏳ Queued for Admin'
                    : order.autoDeliveryStatus || 'Queued'}
                </span>
              </div>
              {order.deliveredNickname && (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-400">Verified In-Game IGN</span>
                  <span className="font-bold text-emerald-300 text-right">
                    🎮 {order.deliveredNickname}
                  </span>
                </div>
              )}
              {order.autoDeliveryNote && (
                <div className="text-[11px] text-slate-400 bg-slate-900/70 rounded-lg px-2.5 py-1.5 border border-slate-800">
                  {order.autoDeliveryNote}
                </div>
              )}
            </div>
          )}

          {order.screenshotUrl && (
            <div className="pt-2 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Payment Screenshot</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowProofPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  <span>{showProofPreview ? 'Hide Proof' : 'View Proof'}</span>
                </button>
              </div>
              {showProofPreview && (
                <div className="rounded-lg overflow-hidden border border-slate-700 bg-black/40 p-1">
                  <img
                    src={order.screenshotUrl}
                    alt="Payment screenshot proof"
                    className="w-full max-h-56 object-contain rounded"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Pricing Card */}
        <div className="mt-3 rounded-xl border border-slate-800 bg-[#0b1017] p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-300">Original Price</span>
            <span className="font-mono-num font-semibold text-white">৳{order.originalPrice}</span>
          </div>
          <div className="flex items-center justify-between gap-3 text-emerald-400 font-semibold">
            <span>Total Savings</span>
            <span className="font-mono-num">
              {order.discountSaved > 0 ? `-৳${order.discountSaved}` : '৳0'}
            </span>
          </div>
          {order.cashbackEarned && order.cashbackEarned > 0 ? (
            <div className="flex items-center justify-between gap-3 text-sky-300 font-semibold">
              <span>Wallet Cashback</span>
              <span className="font-mono-num">+৳{order.cashbackEarned}</span>
            </div>
          ) : null}

          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
            <span className="text-sm font-bold text-white">Final Price Paid</span>
            <span className="font-mono-num text-2xl font-black text-amber-300">
              ৳{order.finalPrice}
            </span>
          </div>
        </div>

        {/* Bonus Banner */}
        <div className="mt-3.5 rounded-xl border border-amber-500/35 bg-amber-950/20 px-3 py-2.5 text-center text-xs font-semibold text-amber-200">
          Bonus Earned: +1 Spin &amp; +1 Golden Spin added to your account!
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex flex-col gap-2.5">
          {onOpenSpinModal ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSpinModal();
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#fbbf24] hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Disc3 className="w-4 h-4" />
              <span>Spin &amp; Win Now</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full py-3 px-4 rounded-xl bg-[#fbbf24] hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>Done</span>
            </button>
          )}
          <a
            href={`https://wa.me/${waClean}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-xl bg-[#10b981] hover:bg-emerald-400 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp Support</span>
          </a>
        </div>
      </div>
    </div>
  );
};
