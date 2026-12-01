import React, { useState } from 'react';
import { Loader2, LogIn, ShieldCheck, User, X } from 'lucide-react';
import { signInWithGoogleAccount } from '../firebase';
import { soundEngine } from '../utils/sound';

export interface AuthUser {
  name: string;
  identifier: string;
  photoURL?: string;
  provider?: 'google' | 'manual';
}

interface SignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignIn: (user: AuthUser) => void;
}

export const SignInModal: React.FC<SignInModalProps> = ({ isOpen, onClose, onSignIn }) => {
  const [name, setName] = useState<string>('');
  const [identifier, setIdentifier] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [googleLoading, setGoogleLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setError('');
    setGoogleLoading(true);
    soundEngine.playClick();
    try {
      const fbUser = await signInWithGoogleAccount();
      const email = (fbUser.email || '').trim();
      const displayName = (fbUser.displayName || email.split('@')[0] || 'Player').trim();
      if (!email) {
        setError('Could not retrieve Gmail address from Google account.');
        setGoogleLoading(false);
        return;
      }
      onSignIn({
        name: displayName,
        identifier: email,
        photoURL: fbUser.photoURL || undefined,
        provider: 'google',
      });
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code?: string }).code || '')
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Google sign-in popup was closed. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Popup blocked by browser. Please allow popups for this site and tap again.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(`Domain (${window.location.hostname}) needs to be authorized in Firebase Auth.`);
      } else {
        setError('Google Sign-In failed. Please try again or sign in with your mobile/Gmail below.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanIdent = identifier.trim();
    if (!cleanName || cleanName.length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!cleanIdent || cleanIdent.length < 5) {
      setError('Please enter a valid mobile number or Gmail (e.g. 017XXXXXXXX or name@gmail.com).');
      return;
    }
    setError('');
    soundEngine.playClick();
    onSignIn({ name: cleanName, identifier: cleanIdent, provider: 'manual' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-modal-in">
      <div className="relative w-full max-w-md rounded-[24px] border border-[#e1e8f5] bg-white shadow-2xl p-6 text-[#0f172a]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in"
          className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-[#eff6ff] border border-[#dbeafe] flex items-center justify-center text-blue-600 shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[#0f172a] tracking-tight">
              Crazy_Top_Up (24) Sign In
            </h2>
            <p className="text-xs text-[#666b85] mt-0.5">
              Sign in with Gmail to save your wallet balance, UIDs &amp; orders
            </p>
          </div>
        </div>

        {/* One-Tap Google / Gmail Login */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          className="w-full py-3 px-4 rounded-xl bg-[#f8faff] hover:bg-[#eff6ff] border border-[#bcd0fb] disabled:opacity-70 text-[#0f172a] font-extrabold text-sm shadow-xs flex items-center justify-center gap-3 transition-colors cursor-pointer"
        >
          {googleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          ) : (
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
          )}
          <span>{googleLoading ? 'Connecting to Google...' : 'Continue with Google (Gmail)'}</span>
        </button>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#e1e8f5]" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            or manual sign in
          </span>
          <div className="h-px flex-1 bg-[#e1e8f5]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="auth-name" className="block text-xs font-bold text-[#0f172a] mb-1.5">
              Your Name
            </label>
            <input
              id="auth-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Rayhan Ahmed"
              className="w-full rounded-xl bg-white border border-[#bcd0fb] focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none px-4 py-2.5 text-sm text-[#0f172a]"
            />
          </div>

          <div>
            <label htmlFor="auth-ident" className="block text-xs font-bold text-[#0f172a] mb-1.5">
              Mobile Number or Gmail
            </label>
            <input
              id="auth-ident"
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                setError('');
              }}
              placeholder="017XXXXXXXX or name@gmail.com"
              className="w-full rounded-xl bg-white border border-[#bcd0fb] focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none px-4 py-2.5 text-sm font-mono-num text-[#0f172a]"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}
            className="w-full py-3 rounded-xl hover:brightness-105 text-white font-extrabold text-sm shadow-[0_8px_20px_-6px_rgba(37,99,235,0.6)] flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <LogIn className="w-4 h-4" />
            <span>Continue to Store</span>
          </button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-[#666b85]">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>Your Gmail session &amp; wallet balance stay securely synced</span>
        </div>
      </div>
    </div>
  );
};
