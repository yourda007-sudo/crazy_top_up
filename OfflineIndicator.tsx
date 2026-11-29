import React, { useEffect, useRef, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [showReconnected, setShowReconnected] = useState(false);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      setShowReconnected(false);
      return;
    }
    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setShowReconnected(true);
      const timer = window.setTimeout(() => setShowReconnected(false), 3000);
      return () => window.clearTimeout(timer);
    }
  }, [isOnline]);

  if (!isOnline) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-950/95 px-3.5 py-2 text-xs font-bold text-amber-200 shadow-2xl backdrop-blur-md"
      >
        <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0 animate-pulse" />
        <span>Offline Mode — Cached store view active</span>
      </div>
    );
  }

  if (showReconnected) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-950/95 px-3.5 py-2 text-xs font-bold text-emerald-200 shadow-2xl backdrop-blur-md animate-modal-in"
      >
        <Wifi className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>Back Online — Live store synced</span>
      </div>
    );
  }

  return null;
};
