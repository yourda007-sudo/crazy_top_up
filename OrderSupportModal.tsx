import React, { useState } from 'react';
import { MessageSquare, Send, ShieldCheck, X } from 'lucide-react';
import { OrderRecord } from '../types/spin';

interface OrderSupportModalProps {
  order: OrderRecord | null;
  onClose: () => void;
  onSendMessage: (orderId: string, message: string) => Promise<{ ok: boolean; error?: string }>;
}

export const OrderSupportModal: React.FC<OrderSupportModalProps> = ({
  order,
  onClose,
  onSendMessage,
}) => {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');

  if (!order) return null;

  const messages = order.supportMessages ?? [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    setSending(true);
    setErr('');
    const res = await onSendMessage(order.id, cleaned);
    setSending(false);
    if (!res.ok) {
      setErr(res.error || 'Failed to send message.');
    } else {
      setText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-modal-in">
      <div className="relative w-full max-w-md rounded-2xl border border-slate-700 bg-[#121923] shadow-2xl p-5 flex flex-col max-h-[88vh]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close support chat"
          className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-3 pr-8">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-300 shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-white truncate">
              Order Support · {order.id}
            </h3>
            <p className="text-[11px] text-slate-400 truncate">
              {order.gameName} · {order.packageLabel} (৳{order.finalPrice})
            </p>
          </div>
        </div>

        {order.screenshotUrl && (
          <div className="mb-3 rounded-xl border border-slate-800 bg-[#0b1017] p-2 flex items-center gap-2.5">
            <img
              src={order.screenshotUrl}
              alt="Payment proof"
              className="w-12 h-12 rounded-lg object-cover border border-slate-700"
            />
            <div className="text-[11px] text-slate-300">
              <div className="font-bold text-emerald-300">✓ Payment Screenshot Attached</div>
              <div className="text-slate-400">TrxID: {order.trxId || 'N/A'}</div>
            </div>
          </div>
        )}

        <div className="flex-1 min-h-[180px] max-h-[300px] overflow-y-auto rounded-xl border border-slate-800 bg-[#0b1017] p-3 space-y-2.5 mb-3">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 text-xs text-slate-400">
              <ShieldCheck className="w-7 h-7 text-sky-400/70 mb-2" />
              <p>Need help with an order or experiencing delays? Message admin directly here.</p>
            </div>
          ) : (
            messages.map((m) => {
              const isUser = m.sender === 'user';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3 py-2 text-xs ${
                      isUser
                        ? 'bg-amber-400/15 border border-amber-400/35 text-amber-100'
                        : 'bg-sky-500/15 border border-sky-400/40 text-sky-100'
                    }`}
                  >
                    <div className="text-[10px] font-bold opacity-75 mb-0.5">
                      {isUser ? m.senderName : '🛡️ Admin Support'} · {m.createdAt}
                    </div>
                    <div className="leading-relaxed whitespace-pre-wrap">{m.text}</div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {err && <p className="text-xs font-semibold text-red-400 mb-2">{err}</p>}

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write your issue or message..."
            className="flex-1 rounded-xl bg-[#0b1017] border border-slate-700 focus:border-sky-400 focus:outline-none px-3.5 py-2.5 text-xs text-white"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{sending ? '...' : 'Send'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
