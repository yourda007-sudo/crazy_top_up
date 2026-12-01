import React, { useState } from 'react';
import { Camera, CheckCircle2, MessageCircle, Receipt, X } from 'lucide-react';
import { OrderRecord, StoreSupportConfig } from '../types/spin';

interface OrderSummaryModalProps {
  order: OrderRecord | null;
  support?: StoreSupportConfig;
  supportConfig?: StoreSupportConfig;
  onClose: () => void;
}

export const OrderSummaryModal: React.FC<OrderSummaryModalProps> = ({
  order,
  support,
  supportConfig,
  onClose,
}) => {
  const [showProofPreview, setShowProofPreview] = useState(false);

  if (!order) return null;

  const activeSupport = supportConfig || support || {
    whatsapp: '8801700000024',
    telegram: 'https://t.me/crazy_top_up_24',
  };
  const waClean = (activeSupport.whatsapp || '8801700000024').replace(/[^0-9]/g, '');
  const waText = encodeURIComponent(
    `হ্যালো Crazy_Top_Up (24) সাপোর্ট,\nআমার নতুন অর্ডার রিসিপ্ট:\nঅর্ডার আইডি: ${order.id}\nগেম: ${order.gameName}\nপ্যাকেজ: ${order.packageLabel}\nUID: ${order.playerUid}\nমোট: ৳${order.finalPrice} (${order.paymentMethod}${order.trxId ? `, TrxID: ${order.trxId}` : ''})`
  );

  const senderTrxDisplay = order.senderNumber
    ? `${order.senderNumber}${order.trxId ? ` · ${order.trxId}` : ''}`
    : order.trxId || 'Instant Wallet';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-modal-in">
      <div className="relative w-full max-w-md rounded-[24px] border border-[#e1e8f5] bg-white shadow-2xl p-6 max-h-[92vh] overflow-y-auto text-[#0f172a]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close transaction summary"
          className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Centered Top Status & Title */}
        <div className="flex flex-col items-center text-center pt-1">
          <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
            <Receipt className="w-3.5 h-3.5" />
            <span>STATUS: {(order.status || 'PENDING').toUpperCase()}</span>
          </div>

          <h2 className="mt-2 text-2xl font-black text-[#0f172a] tracking-tight">
            Order Receipt
          </h2>

          <p className="mt-0.5 text-xs font-mono-num text-[#666b85]">
            {order.id} · {order.createdAt}
          </p>
        </div>

        {/* Details Card */}
        <div className="mt-5 rounded-2xl border border-[#e1e8f5] bg-[#f8faff] p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#666b85]">Product &amp; Package</span>
            <span className="font-extrabold text-[#0f172a] text-right">
              {order.gameName} · {order.packageLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#666b85]">Player UID</span>
            <span className="font-mono-num font-black text-blue-700 text-right">
              {order.playerUid}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#666b85]">Payment Method</span>
            <span className="font-extrabold text-[#0f172a] text-right">{order.paymentMethod}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#666b85]">Sender &amp; TrxID</span>
            <span className="font-mono-num font-bold text-blue-600 text-right break-all">
              {senderTrxDisplay}
            </span>
          </div>

          {(order.autoDeliveryStatus || order.deliveredNickname || order.autoDeliveryNote) && (
            <div className="pt-2 border-t border-[#e1e8f5] space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#666b85]">FF Auto Order Bot</span>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${
                    order.autoDeliveryStatus === 'Delivered'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : order.autoDeliveryStatus === 'InProgress'
                      ? 'border-blue-200 bg-blue-50 text-blue-700'
                      : order.autoDeliveryStatus === 'Failed'
                      ? 'border-amber-200 bg-amber-50 text-amber-700'
                      : 'border-slate-200 bg-slate-100 text-slate-700'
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
                  <span className="text-[#666b85]">Verified In-Game IGN</span>
                  <span className="font-bold text-emerald-700 text-right">
                    🎮 {order.deliveredNickname}
                  </span>
                </div>
              )}
              {order.autoDeliveryNote && (
                <div className="text-[11px] text-[#475569] bg-white rounded-lg px-2.5 py-1.5 border border-[#e1e8f5]">
                  {order.autoDeliveryNote}
                </div>
              )}
            </div>
          )}

          {order.screenshotUrl && (
            <div className="pt-2 border-t border-[#e1e8f5] space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#666b85] flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Payment Screenshot</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowProofPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  <span>{showProofPreview ? 'Hide Proof' : 'View Proof'}</span>
                </button>
              </div>
              {showProofPreview && (
                <div className="rounded-lg overflow-hidden border border-[#e1e8f5] bg-white p-1">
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
        <div className="mt-3 rounded-2xl border border-[#e1e8f5] bg-[#f8faff] p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#666b85]">Original Price</span>
            <span className="font-mono-num font-bold text-[#0f172a]">৳{order.originalPrice}</span>
          </div>
          {order.discountSaved > 0 && (
            <div className="flex items-center justify-between gap-3 text-emerald-700 font-bold">
              <span>Discount Saved</span>
              <span className="font-mono-num">-৳{order.discountSaved}</span>
            </div>
          )}
          {order.cashbackEarned && order.cashbackEarned > 0 ? (
            <div className="flex items-center justify-between gap-3 text-blue-700 font-bold">
              <span>Wallet Cashback</span>
              <span className="font-mono-num">+৳{order.cashbackEarned}</span>
            </div>
          ) : null}

          <div className="pt-2.5 border-t border-[#e1e8f5] flex items-center justify-between gap-3">
            <span className="text-sm font-extrabold text-[#0f172a]">Total Paid</span>
            <span className="font-mono-num text-2xl font-black text-blue-600">
              ৳{order.finalPrice}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}
            className="w-full py-3 px-4 rounded-xl hover:brightness-105 text-white font-extrabold text-sm shadow-[0_8px_20px_-6px_rgba(37,99,235,0.55)] flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <span>Done</span>
          </button>
          <a
            href={`https://wa.me/${waClean}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp Support</span>
          </a>
        </div>
      </div>
    </div>
  );
};
