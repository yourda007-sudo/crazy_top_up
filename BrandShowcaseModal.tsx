import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cloud,
  Code2,
  Database,
  Eye,
  Flame,
  Gem,
  Gift,
  HeartHandshake,
  Layers,
  Lock,
  Puzzle,
  Radio,
  RefreshCw,
  Rocket,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import { SiteSettingsConfig, StoreSupportConfig } from '../types/spin';

interface BrandShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  siteSettings?: SiteSettingsConfig;
  supportConfig?: StoreSupportConfig;
}

type TechCategory = 'all' | 'frontend' | 'backend' | 'database' | 'devops';

interface TechItem {
  name: string;
  category: Exclude<TechCategory, 'all'>;
  boxBg: string;
  renderIcon: () => React.ReactNode;
}

const TECH_STACK: TechItem[] = [
  {
    name: 'Next.js',
    category: 'frontend',
    boxBg: 'bg-[#090d16] border-slate-700',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <circle cx="12" cy="12" r="10" fill="#ffffff" />
        <path d="M9 16V8l7.5 9.5M15 8v4.5" stroke="#090d16" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    name: 'React',
    category: 'frontend',
    boxBg: 'bg-sky-500 border-sky-400/60',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" />
      </svg>
    ),
  },
  {
    name: 'Vue.js',
    category: 'frontend',
    boxBg: 'bg-emerald-600 border-emerald-400/50',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <path d="M3 5h4l5 8.5L17 5h4L12 20 3 5z" fill="#ffffff" />
        <path d="M7.5 5H10l2 3.4L14 5h2.5L12 12.6 7.5 5z" fill="#064e3b" />
      </svg>
    ),
  },
  {
    name: 'Nuxt.js',
    category: 'frontend',
    boxBg: 'bg-emerald-500 border-emerald-300/60',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <path d="M12 4L3.5 18.5h17L12 4z" stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />
        <path d="M12 9.5L8.5 15.5h7L12 9.5z" fill="#ffffff" />
      </svg>
    ),
  },
  {
    name: 'Tailwind CSS',
    category: 'frontend',
    boxBg: 'bg-blue-500 border-blue-300/50',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#ffffff">
        <path d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.11 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.15 14.48 6 12 6zm-5 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.11 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.61 13.15 9.48 12 7 12z" />
      </svg>
    ),
  },
  {
    name: 'Node.js',
    category: 'backend',
    boxBg: 'bg-green-600 border-green-400/50',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" stroke="#ffffff" strokeWidth="1.9" />
        <text x="12" y="14.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#ffffff">JS</text>
      </svg>
    ),
  },
  {
    name: 'Express.js',
    category: 'backend',
    boxBg: 'bg-slate-800 border-slate-600',
    renderIcon: () => (
      <span className="text-sm font-extrabold tracking-tight text-white border border-slate-400/60 rounded-full px-1.5 py-0.5">
        ex
      </span>
    ),
  },
  {
    name: 'AdonisJS',
    category: 'backend',
    boxBg: 'bg-indigo-500 border-indigo-400/60',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <circle cx="12" cy="12" r="8" fill="#ffffff" />
        <path d="M12 7l4 9h-2.5l-1.5-3.5L10.5 16H8l4-9z" fill="#4f46e5" />
      </svg>
    ),
  },
  {
    name: 'Laravel',
    category: 'backend',
    boxBg: 'bg-gradient-to-br from-rose-700 to-rose-950 border-rose-500/40',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6 text-rose-200" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
        <path d="M4 7l4-2 4 2v6l4 2 4-2v4l-8 4-8-4V7z" />
      </svg>
    ),
  },
  {
    name: 'Python',
    category: 'backend',
    boxBg: 'bg-amber-400 border-amber-300',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <path d="M12 4c-3.5 0-3.2 1.5-3.2 1.5v2h3.3v.6H7.5S5 7.8 5 11.4s2.2 3.4 2.2 3.4h1.3v-1.7s-.1-2.2 2.2-2.2h3.6s2 .1 2-2V6.3S16.6 4 12 4z" fill="#1e3a8a" />
        <path d="M12 20c3.5 0 3.2-1.5 3.2-1.5v-2h-3.3v-.6h4.6s2.5.3 2.5-3.3-2.2-3.4-2.2-3.4h-1.3v1.7s.1 2.2-2.2 2.2H9.7s-2-.1-2 2v2.6S7.4 20 12 20z" fill="#ffffff" />
      </svg>
    ),
  },
  {
    name: 'PostgreSQL',
    category: 'database',
    boxBg: 'bg-blue-500 border-blue-400/60',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6 text-white" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="9" rx="6" ry="5" />
        <path d="M9 13v4c0 1.5 1 2.5 3 2.5s2.5-1 2.5-2.5v-3" />
      </svg>
    ),
  },
  {
    name: 'MongoDB',
    category: 'database',
    boxBg: 'bg-lime-600 border-lime-400/60',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <path d="M12 3.5c2.8 3.2 4.2 6.4 4.2 9.4 0 3.2-1.8 5.5-4.2 7.1-2.4-1.6-4.2-3.9-4.2-7.1 0-3 1.4-6.2 4.2-9.4z" fill="#ffffff" />
        <path d="M12 7v13" stroke="#4d7c0f" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Redis',
    category: 'database',
    boxBg: 'bg-orange-600 border-orange-400/60',
    renderIcon: () => (
      <span className="text-lg font-black italic text-white">R</span>
    ),
  },
  {
    name: 'Docker',
    category: 'devops',
    boxBg: 'bg-sky-500 border-sky-300/60',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#ffffff">
        <path d="M6 10h2.5v2.2H6V10zm3 0h2.5v2.2H9V10zm3 0h2.5v2.2H12V10zm-3-2.7h2.5v2.2H9V7.3zm3 0h2.5v2.2H12V7.3zm7.4 4.5c-.4-.3-1.4-.4-1.9-.2-.1-.9-.7-1.6-1.4-2l-.3-.2-.2.3c-.3.5-.4 1.3-.1 1.9.2.4.4.7.8.9H3.8l-.1.6c-.2 1.8.3 3.7 1.4 5 1.3 1.5 3.3 2.2 5.8 2.2 5.3 0 9.1-2.4 10.8-6.7.7 0 2.1.1 2.8-1.2l.1-.2-.2-.4z" />
      </svg>
    ),
  },
  {
    name: 'AWS',
    category: 'devops',
    boxBg: 'bg-amber-500 border-amber-300/60',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <circle cx="12" cy="11" r="5" stroke="#ffffff" strokeWidth="2.2" />
        <path d="M6.5 16.5c3.5 2.3 7.8 2.3 11 0" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    name: 'Flutter',
    category: 'frontend',
    boxBg: 'bg-sky-600 border-sky-400/60',
    renderIcon: () => (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#ffffff">
        <path d="M13.5 3L5 11.5l2.6 2.6L18.7 3h-5.2zm0 8.5l-4.2 4.2 4.2 4.3h5.2l-4.2-4.3 4.2-4.2h-5.2z" />
      </svg>
    ),
  },
];

const HERO_REVIEWS = [
  {
    quote: 'Flawless execution, delivered ahead of schedule. Our topup platform runs like clockwork.',
    author: 'GameSwift',
  },
  {
    quote: 'The team built our tournament platform in record time. Automated brackets worked perfectly.',
    author: 'Esports Arena',
  },
  {
    quote: 'Auto diamond delivery and Telegram 1-tap order approvals saved hours of manual work daily.',
    author: 'BD Topup Network',
  },
];

const LIVE_STACKS = [
  'React 18 • Node.js 20 • MongoDB 7',
  'Vue 3 • Django 5 • PostgreSQL 16',
  'Tailwind CSS • Redis 7 • Docker Compose',
  'Next.js 15 • Express • Telegram Bot API',
];

const DEV_GUIDES = [
  {
    id: 'api',
    title: 'API integration best practices',
    summary:
      'Use idempotent order keys, keep supplier tokens strictly on server routes, enforce server-side price calculations, and log raw supplier payloads only in masked format.',
  },
  {
    id: 'security',
    title: 'Security checklist for topup sites',
    summary:
      'Protect admin endpoints with timed auth headers, validate webhook signatures with constant-time comparisons, prevent duplicate TrxID replay, and never expose private secrets to browser clients.',
  },
  {
    id: 'auto',
    title: 'How to automate order delivery',
    summary:
      'Connect payment verification (bKash/Nagad SMS or gateway webhook) directly to an atomic delivery queue that locks voucher codes before calling the supplier sync API and restores unused stock on error.',
  },
];

function normalizeHref(raw?: string, isTelegram = false): string {
  const val = String(raw || '').trim();
  if (!val || val === '#') return '';
  if (isTelegram && val.startsWith('@')) return `https://t.me/${val.slice(1)}`;
  if (!/^https?:\/\//i.test(val)) return `https://${val}`;
  return val;
}

const ShowcaseScrollRootContext = React.createContext<React.RefObject<HTMLDivElement | null> | null>(null);

const RevealBlock: React.FC<{
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}> = ({ children, className = '', delayMs = 0 }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const scrollRootRef = React.useContext(ShowcaseScrollRootContext);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    const rootEl = scrollRootRef?.current ?? null;
    if (!el) return;

    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      setVisible(true);
    };

    const checkInView = () => {
      if (revealed || !el) return;
      const rect = el.getBoundingClientRect();
      const rootBottom = rootEl ? rootEl.getBoundingClientRect().bottom : window.innerHeight;
      const rootTop = rootEl ? rootEl.getBoundingClientRect().top : 0;
      if (rect.top <= rootBottom - 18 && rect.bottom >= rootTop + 10) {
        reveal();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal();
            observer.unobserve(entry.target);
          }
        });
      },
      { root: rootEl, threshold: 0.04, rootMargin: '0px 0px -16px 0px' }
    );
    observer.observe(el);

    const rafCheck = requestAnimationFrame(checkInView);
    const scrollTarget: HTMLElement | Window = rootEl || window;
    scrollTarget.addEventListener('scroll', checkInView, { passive: true });
    window.addEventListener('resize', checkInView, { passive: true });

    return () => {
      cancelAnimationFrame(rafCheck);
      observer.disconnect();
      scrollTarget.removeEventListener('scroll', checkInView);
      window.removeEventListener('resize', checkInView);
    };
  }, [scrollRootRef]);

  return (
    <div
      ref={ref}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(0, 32px, 0) scale(0.97)',
        transition: `opacity 700ms cubic-bezier(0.22, 1, 0.36, 1) ${visible ? delayMs : 0}ms, transform 700ms cubic-bezier(0.22, 1, 0.36, 1) ${visible ? delayMs : 0}ms`,
        willChange: 'opacity, transform',
      }}
      className={className}
    >
      {children}
    </div>
  );
};

export const BrandShowcaseModal: React.FC<BrandShowcaseModalProps> = ({
  isOpen,
  onClose,
  siteSettings,
  supportConfig,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const gaugeCardRef = useRef<HTMLDivElement | null>(null);
  const [techFilter, setTechFilter] = useState<TechCategory>('all');
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [stackTickerIdx, setStackTickerIdx] = useState<number>(0);
  const [reviewIdx, setReviewIdx] = useState<number>(0);
  const [gaugePercent, setGaugePercent] = useState<number>(0);
  const [openGuideId, setOpenGuideId] = useState<string | null>(null);
  const [quotePlan, setQuotePlan] = useState<string | null>(null);
  const [quoteName, setQuoteName] = useState('');
  const [quoteContact, setQuoteContact] = useState('');
  const [quoteType, setQuoteType] = useState('Topup Website');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteError, setQuoteError] = useState('');
  const [quoteSubmitted, setQuoteSubmitted] = useState(false);

  const brandName = siteSettings?.siteName || 'Crazy_Top_Up (24)';
  const brandLogo = siteSettings?.logoUrl || '/Main logo.jpg';
  const tgUrl =
    normalizeHref(siteSettings?.telegramChannel || supportConfig?.telegram, true) ||
    'https://t.me/crazy_top_up_24';
  const tgHandle = useMemo(() => {
    const m = tgUrl.match(/t\.me\/([A-Za-z0-9_]+)/i);
    return m ? `@${m[1]}` : '@crazy_top_up_24';
  }, [tgUrl]);
  const ytUrl = normalizeHref(siteSettings?.youtubeChannel, false) || tgUrl;

  const filteredTech = useMemo(
    () =>
      techFilter === 'all'
        ? TECH_STACK
        : TECH_STACK.filter((item) => item.category === techFilter),
    [techFilter]
  );

  // Reset scroll to top + trigger 0 -> 100% circular ring & counter when gauge enters viewport
  useEffect(() => {
    if (!isOpen) return;
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = 0;
    }
    setGaugePercent(0);

    let started = false;
    let rafId = 0;
    let delayTimer = 0;

    const startGaugeAnim = () => {
      if (started) return;
      started = true;
      delayTimer = window.setTimeout(() => {
        const duration = 1800;
        const start = performance.now();
        const tick = (now: number) => {
          const elapsed = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - elapsed, 3);
          setGaugePercent(Math.round(eased * 100));
          if (elapsed < 1) {
            rafId = requestAnimationFrame(tick);
          }
        };
        rafId = requestAnimationFrame(tick);
      }, 150);
    };

    const checkGaugeVisible = () => {
      if (started) return;
      const card = gaugeCardRef.current;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const rootBottom = container ? container.getBoundingClientRect().bottom : window.innerHeight;
      const rootTop = container ? container.getBoundingClientRect().top : 0;
      if (rect.top <= rootBottom - 24 && rect.bottom >= rootTop + 20) {
        startGaugeAnim();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            startGaugeAnim();
            observer.disconnect();
          }
        });
      },
      { root: container ?? null, threshold: 0.15 }
    );

    if (gaugeCardRef.current) {
      observer.observe(gaugeCardRef.current);
    }
    const initRaf = requestAnimationFrame(checkGaugeVisible);
    const scrollTarget: HTMLElement | Window = container || window;
    scrollTarget.addEventListener('scroll', checkGaugeVisible, { passive: true });

    return () => {
      cancelAnimationFrame(initRaf);
      cancelAnimationFrame(rafId);
      window.clearTimeout(delayTimer);
      observer.disconnect();
      scrollTarget.removeEventListener('scroll', checkGaugeVisible);
    };
  }, [isOpen]);

  // Auto-rotating 5-star review carousel inside hero ring card
  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => {
      setReviewIdx((prev) => (prev + 1) % HERO_REVIEWS.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [isOpen]);

  useEffect(() => {
    setSelectedTech(null);
  }, [techFilter]);

  // Rotating Live Stack Activity ticker
  useEffect(() => {
    if (!isOpen) return;
    const id = window.setInterval(() => {
      setStackTickerIdx((prev) => (prev + 1) % LIVE_STACKS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, [isOpen]);

  if (!isOpen) return null;

  const scrollToSection = (id: string) => {
    const container = scrollContainerRef.current;
    const el = document.getElementById(id);
    if (!el) return;
    if (!container) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const targetRect = el.getBoundingClientRect();
    const targetTop = Math.max(0, container.scrollTop + (targetRect.top - containerRect.top) - 72);
    container.scrollTo({ top: targetTop, behavior: 'smooth' });
  };

  const openQuoteModal = (planName: string) => {
    setQuotePlan(planName);
    setQuoteError('');
    setQuoteSubmitted(false);
  };

  const handleQuoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quoteName.trim().length < 2) {
      setQuoteError('Please enter your name.');
      return;
    }
    if (quoteContact.trim().length < 4) {
      setQuoteError('Please enter a valid Telegram username, phone number, or email.');
      return;
    }
    setQuoteError('');
    setQuoteSubmitted(true);
  };

  const buildTelegramQuoteUrl = () => {
    const text = `Hello ${brandName}! I want to request a quote.\nPlan: ${quotePlan || 'Professional'}\nProject: ${quoteType}\nName: ${quoteName.trim() || 'Interested Client'}\nContact: ${quoteContact.trim() || '-'}\nNotes: ${quoteNotes.trim() || 'Looking for details.'}`;
    return `${tgUrl}${tgUrl.includes('?') ? '&' : '?'}text=${encodeURIComponent(text)}`;
  };

  const ringCircumference = 326.7;
  const ringOffset = ringCircumference * (1 - gaugePercent / 100);
  const currentReview = HERO_REVIEWS[reviewIdx];

  return (
    <ShowcaseScrollRootContext.Provider value={scrollContainerRef}>
    <div
      ref={scrollContainerRef}
      className="fixed inset-0 z-[70] bg-[#050811] text-slate-100 overflow-y-auto overflow-x-hidden overscroll-contain scroll-smooth antialiased selection:bg-cyan-400/25 selection:text-cyan-200 animate-modal-in"
      style={{ WebkitOverflowScrolling: 'touch' }}
      role="dialog"
      aria-modal="true"
      aria-label={`${brandName} Digital Solutions`}
    >
      {/* Subtle top ambient radial light matching reference video */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] opacity-60"
        style={{
          background:
            'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(20, 184, 166, 0.16), rgba(37, 99, 235, 0.08) 55%, transparent 80%)',
        }}
      />

      {/* Clean Header matching video 00:04 */}
      <header className="sticky top-0 z-30 border-b border-slate-800/70 bg-[#050811]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="#brand-hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('brand-hero');
            }}
            className="flex items-center gap-3 shrink-0"
          >
            <div className="w-10 h-10 rounded-full p-[2px] bg-gradient-to-tr from-cyan-400 to-blue-500 shadow-lg shadow-cyan-500/20">
              <img
                src={brandLogo}
                alt={brandName}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/Main logo.jpg';
                }}
                className="w-full h-full rounded-full object-cover bg-[#050811]"
              />
            </div>
            <div className="leading-none">
              <div className="text-base sm:text-lg font-black tracking-tight text-white">
                {brandName.split(' ')[0]}{' '}
                <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                  {brandName.split(' ').slice(1).join(' ') || '(24)'}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[9px] font-bold tracking-[0.26em] uppercase text-slate-400">
                <span className="w-3 h-px bg-slate-600" />
                <span>DIGITAL SOLUTIONS</span>
                <span className="w-3 h-px bg-slate-600" />
              </div>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <button
              type="button"
              onClick={() => scrollToSection('brand-services')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('brand-portfolio')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('brand-tech')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tech Stack
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('brand-plans')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Packages
            </button>
          </nav>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pb-20 space-y-16 sm:space-y-24">
        {/* 1. Hero Section + Full-Width/Column Satisfaction Ring Card (Video 00:05 - 00:12) */}
        <section id="brand-hero" className="pt-8 sm:pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-teal-500/35 bg-[#091820] text-xs font-semibold text-teal-300">
              <Sparkles className="w-3.5 h-3.5 text-teal-400 shrink-0" />
              <span>Full-Stack Development Agency</span>
            </div>

            <h1
              className="font-extrabold tracking-tight text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 5vw, 3.6rem)', textWrap: 'balance' }}
            >
              Build{' '}
              <span className="bg-gradient-to-r from-teal-300 via-cyan-400 to-blue-500 bg-clip-text text-transparent">
                enterprise-grade
              </span>{' '}
              web solutions
            </h1>

            <p className="text-slate-300 text-base leading-relaxed max-w-xl">
              Custom topup platforms, e-commerce stores, tournament websites, automation bots, and
              business software engineered for scale and security.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={tgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 min-h-[44px] rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 hover:brightness-110 active:scale-[0.98] text-white text-sm font-bold shadow-lg shadow-blue-600/25 transition-all whitespace-nowrap shrink-0"
              >
                <span className="w-5 h-5 rounded-full bg-white text-sky-600 flex items-center justify-center shrink-0">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M21.5 3.2 2.7 10.6c-1 .4-1 1.2-.2 1.4l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.8c.3-1.2-.5-1.8-1.2-1.5zM8.4 13l9.2-5.8c.4-.3.8-.1.5.2l-7.6 6.9-.3 3.2z"
                    />
                  </svg>
                </span>
                <span>{tgHandle}</span>
              </a>

              <button
                type="button"
                onClick={() => scrollToSection('brand-portfolio')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl border border-slate-700/90 bg-[#0B1220] hover:bg-slate-800 active:scale-[0.98] text-slate-100 text-sm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Eye className="w-4 h-4 text-slate-300" />
                <span>View Our Work</span>
              </button>
            </div>
          </div>

          {/* 0 -> 100% Ring Gauge Card */}
          <div className="lg:col-span-5">
            <div ref={gaugeCardRef} className="rounded-2xl border border-slate-800/90 bg-[#0A101D] p-6 sm:p-7 text-center space-y-5 shadow-xl shadow-black/40">
              <div className="relative mx-auto w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" style={{ filter: 'drop-shadow(0 0 10px rgba(45, 212, 191, 0.35))' }} viewBox="0 0 120 120" aria-hidden="true">
                  <defs>
                    <linearGradient id="brandRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#2dd4bf" />
                      <stop offset="100%" stopColor="#3b82f6" />
                    </linearGradient>
                  </defs>
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#162032" strokeWidth="7.5" />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="url(#brandRingGrad)"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-4xl font-black text-white font-mono-num leading-none">
                    {gaugePercent}
                  </span>
                  <span className="text-[11px] font-bold text-teal-400 mt-1">%</span>
                </div>
              </div>

              <div className="space-y-3 min-h-[110px] flex flex-col justify-between">
                <div className="flex items-center justify-center gap-1.5 text-teal-400">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <div key={reviewIdx} className="space-y-1.5 animate-modal-in">
                  <p className="text-sm italic font-medium text-slate-200 leading-relaxed">
                    &ldquo;{currentReview.quote}&rdquo;
                  </p>
                  <div className="text-xs text-slate-400">— {currentReview.author}</div>
                </div>
                <div className="flex items-center justify-center gap-1.5 pt-1">
                  {HERO_REVIEWS.map((r, i) => (
                    <button
                      key={r.author}
                      type="button"
                      aria-label={`Show review ${i + 1}`}
                      onClick={() => setReviewIdx(i)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        reviewIdx === i ? 'w-5 bg-cyan-400' : 'w-1.5 bg-slate-700 hover:bg-slate-500'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800/80">
                <div>
                  <div className="text-lg sm:text-xl font-black text-cyan-300 font-mono-num">800+</div>
                  <div className="text-[10px] font-bold tracking-widest uppercase text-slate-400 mt-0.5">
                    Projects
                  </div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-black text-cyan-300 font-mono-num">24/7</div>
                  <div className="text-[10px] font-bold tracking-widest uppercase text-slate-400 mt-0.5">
                    Support
                  </div>
                </div>
                <div>
                  <div className="text-lg sm:text-xl font-black text-cyan-300 font-mono-num">
                    {gaugePercent}%
                  </div>
                  <div className="text-[10px] font-bold tracking-widest uppercase text-slate-400 mt-0.5">
                    Satisfaction
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Core Competencies (Video 00:12 - 00:18) */}
        <section id="brand-services" className="space-y-8 scroll-mt-20">
          <RevealBlock className="text-center max-w-2xl mx-auto space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-400">
              Core Competencies
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight" style={{ textWrap: 'balance' }}>
              Engineering solutions that drive business outcomes
            </h2>
            <p className="text-sm text-slate-400">
              Specialized in topup, e-commerce, tournament platforms, bots, and custom software.
            </p>
          </RevealBlock>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                icon: ShoppingBag,
                title: 'Topup Website',
                featured: false,
                desc: 'Complete game topup ecosystem with wallet, reseller panel, and auto/manual order processing.',
                items: ['Multi-game support', 'Reseller tiers', 'Auto delivery', 'Balance system'],
                chips: ['Game Topup', 'Reseller Panel', 'Auto Order'],
              },
              {
                icon: Zap,
                title: 'FF Auto Order Bot',
                featured: true,
                desc: 'Fully automated Free Fire order processing bot. Instant delivery, payment verification, and customer notifications.',
                items: ['24/7 automation', 'Payment gateway integration', 'Order queue', 'Live status tracking'],
                chips: ['Telegram Bot', 'Discord Bot', 'Auto Delivery'],
              },
              {
                icon: Layers,
                title: 'E-commerce Platform',
                featured: false,
                desc: 'Full-featured online store with inventory, coupons, order tracking, and customer dashboard.',
                items: ['Product catalog', 'Cart & checkout', 'Payment gateway', 'Analytics dashboard'],
                chips: ['Storefront', 'Inventory', 'Analytics'],
              },
              {
                icon: Trophy,
                title: 'Tournament Website',
                featured: false,
                desc: 'Esports tournament platforms with automated brackets, team registration, live scores, and prize distribution.',
                items: ['Bracket system', 'Team management', 'Live leaderboard', 'Prize pool'],
                chips: ['Brackets', 'Live Scores', 'Registration'],
              },
              {
                icon: Briefcase,
                title: 'Custom Business Software',
                featured: false,
                desc: 'Tailored ERP, booking systems, CRM, and internal tools for your unique operations.',
                items: ['Custom workflows', 'Role-based access', 'Reporting', 'API integration'],
                chips: ['SaaS', 'ERP', 'CRM'],
              },
              {
                icon: ShieldCheck,
                title: 'Admin Dashboard',
                featured: false,
                desc: 'Powerful role-based control panel for users, orders, reporting, and real-time analytics.',
                items: ['User management', 'Order overview', 'Revenue reports', 'System health'],
                chips: ['RBAC', 'Reports', 'Insights'],
              },
            ].map((srv, idx) => {
              const Icon = srv.icon;
              return (
                <RevealBlock key={srv.title} delayMs={idx * 45}>
                  <div
                    className={`h-full rounded-2xl border bg-[#0A101D] p-6 space-y-4 transition-all duration-200 hover:-translate-y-1 hover:border-teal-400/50 ${
                      srv.featured ? 'border-teal-500/45 shadow-lg shadow-teal-500/5' : 'border-slate-800/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Icon className="w-7 h-7 text-teal-400" strokeWidth={1.9} />
                      {srv.featured && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-teal-950/80 border border-teal-500/40 text-[11px] font-bold text-teal-300">
                          <Flame className="w-3 h-3 text-amber-400" />
                          <span>Popular</span>
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-white">{srv.title}</h3>
                      <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">{srv.desc}</p>
                    </div>
                    <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
                      {srv.items.map((bullet) => (
                        <li key={bullet} className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-2 flex flex-wrap gap-1.5">
                      {srv.chips.map((c) => (
                        <span
                          key={c}
                          className="px-2.5 py-1 rounded-md border border-slate-800 bg-[#0E1628] text-[11px] font-semibold text-slate-300"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </RevealBlock>
              );
            })}
          </div>
        </section>

        {/* 3. Client Success & Projects We've Delivered (Video 00:18 - 00:28) */}
        <section id="brand-portfolio" className="space-y-6 scroll-mt-20">
          <RevealBlock className="text-center max-w-2xl mx-auto space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-400">
              Client Success
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight" style={{ textWrap: 'balance' }}>
              Projects we&apos;ve delivered
            </h2>
            <p className="text-sm text-slate-400">
              Real solutions for real businesses — featuring flagship platform{' '}
              <span className="text-teal-300 font-semibold">{brandName}</span> and more.
            </p>
          </RevealBlock>

          {/* Featured Client Card */}
          <RevealBlock>
            <div className="rounded-2xl border border-indigo-500/40 bg-gradient-to-br from-[#121226] via-[#0B111F] to-[#080D18] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-xl shadow-indigo-950/20">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 shrink-0">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-widest text-teal-400">
                      Featured Client
                    </div>
                    <h3 className="text-xl sm:text-2xl font-black text-white uppercase">
                      {brandName}
                    </h3>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                  Complete game topup ecosystem handling{' '}
                  <span className="text-teal-300 font-bold">50,000+ monthly transactions</span> with
                  automated delivery and reseller management.
                </p>

                <div className="space-y-2">
                  {[
                    '20+ games supported',
                    'Reseller tiers: 3 levels',
                    '99.9% auto-delivery rate',
                  ].map((line) => (
                    <div
                      key={line}
                      className="inline-flex sm:flex items-center gap-2 px-3 py-1.5 mr-2 rounded-full border border-slate-700/70 bg-[#080E1B]/80 text-xs text-slate-200 w-fit"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                      <span>{line}</span>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800/90">
                  <div>
                    <div className="text-xl sm:text-2xl font-black text-white font-mono-num">50k+</div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Monthly Orders
                    </div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-black text-white font-mono-num">$1.2M+</div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Processed Volume
                    </div>
                  </div>
                  <div>
                    <div className="text-xl sm:text-2xl font-black text-white font-mono-num">98%</div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Repeat Resellers
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#090E1B]/95 p-5 space-y-3.5">
                <div className="flex items-center gap-1 text-amber-400">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <p className="text-sm italic text-slate-200 leading-relaxed">
                  &ldquo;{brandName} built a topup platform that scales effortlessly. Automated
                  delivery works like magic, and lifetime support is a lifesaver.&rdquo;
                </p>
                <div className="text-xs font-bold text-teal-300">— Founder of {brandName}</div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {['Next.js', 'Laravel', 'Redis', 'Payment Gateway'].map((t) => (
                    <span
                      key={t}
                      className="px-2.5 py-1 rounded-full border border-teal-500/30 bg-teal-950/60 text-[11px] font-semibold text-teal-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </RevealBlock>

          {/* 4 Sub-Portfolio Cards (OP TOPUP, hhhesports, Welfir, ai.itbazar.co) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                icon: ShoppingBag,
                tags: ['Auto delivery', 'Reseller tiers'],
                category: 'TOPUP PLATFORM',
                title: 'OP TOPUP',
                desc: 'Enterprise gaming commerce platform with instant delivery, reseller infrastructure, wallet system, and automation.',
                stack: ['Nuxt.js', 'AdonisJS', 'Laravel', 'Tailwind CSS', 'Redis', 'Docker', 'MySQL'],
                metric: '570+',
                metricLabel: 'TOPUP SITES',
                plan: 'Professional',
              },
              {
                icon: Trophy,
                tags: ['Live brackets', 'Team registration'],
                category: 'TOURNAMENT PLATFORM',
                title: 'hhhesports',
                desc: 'Modern esports platform with automated brackets, registrations, live scoring, and prize distribution.',
                stack: ['React.js', 'Node.js', 'Tailwind CSS', 'Socket.io'],
                metric: '10+',
                metricLabel: 'TOURNAMENT SITES',
                plan: 'Professional',
              },
              {
                icon: Layers,
                tags: ['Multi-vendor', 'Coupon engine'],
                category: 'E-COMMERCE',
                title: 'Welfir',
                desc: 'Advanced multi-vendor commerce platform with analytics, promotions, inventory, and vendor management.',
                stack: ['Next.js', 'MySQL', 'Tailwind CSS', 'Elasticsearch'],
                metric: '20+',
                metricLabel: 'E-COMMERCE STORES',
                plan: 'Professional',
              },
              {
                icon: Bot,
                tags: ['Auto delivery', 'Multi-platform'],
                category: 'BOT AUTOMATION',
                title: 'ai.itbazar.co',
                desc: 'AI-powered automation engine for instant order processing, payment verification, messaging, and multi-platform integrations.',
                stack: ['Python', 'Telegram API', 'Celery'],
                metric: 'All topup platforms',
                metricLabel: 'INTEGRATED',
                plan: 'Enterprise',
              },
            ].map((proj, idx) => {
              const Icon = proj.icon;
              return (
                <RevealBlock key={proj.title} delayMs={idx * 55}>
                  <div className="h-full rounded-2xl border border-slate-800/90 bg-[#0A101D] p-6 flex flex-col justify-between space-y-5 transition-all duration-200 hover:-translate-y-1 hover:border-teal-500/45">
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-11 h-11 rounded-full border border-slate-700 bg-[#0E1628] flex items-center justify-center text-slate-200">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {proj.tags.map((tg) => (
                            <span
                              key={tg}
                              className="px-2.5 py-0.5 rounded-full border border-slate-700/80 bg-[#0E1628] text-[10.5px] font-medium text-slate-300"
                            >
                              {tg}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10.5px] font-extrabold uppercase tracking-widest text-teal-400">
                          {proj.category}
                        </div>
                        <h3 className="text-xl font-extrabold text-white mt-0.5">{proj.title}</h3>
                      </div>
                      <p className="text-sm text-slate-400 leading-relaxed">{proj.desc}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {proj.stack.map((st) => (
                          <span
                            key={st}
                            className="px-2.5 py-1 rounded-full border border-slate-800 bg-[#070B14] text-[11px] text-slate-300"
                          >
                            {st}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between">
                      <div>
                        <div className="text-2xl font-black text-white font-mono-num">{proj.metric}</div>
                        <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                          {proj.metricLabel}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => openQuoteModal(proj.plan)}
                        aria-label={`Request ${proj.title}`}
                        className="w-9 h-9 rounded-full border border-slate-700 bg-slate-900 hover:bg-teal-400 hover:text-slate-950 hover:border-teal-400 flex items-center justify-center text-slate-300 transition-colors cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </RevealBlock>
              );
            })}
          </div>

          <RevealBlock className="text-center space-y-3 pt-1">
            <p className="text-xs text-slate-400">
              ⭐ Plus many more — <span className="text-teal-400">rrresports, riyanshop</span>, and others. Contact us for full portfolio.
            </p>
            <button
              type="button"
              onClick={() => openQuoteModal('Full Portfolio Inquiry')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-xl border border-slate-700 bg-[#0A101D] hover:border-teal-400/50 text-xs sm:text-sm font-bold text-sky-300 transition-colors cursor-pointer"
            >
              <span>Request full portfolio</span>
            </button>
          </RevealBlock>
        </section>

        {/* 4. Why Choose Us + Premium Future Add-ons (Video 00:29 - 00:34) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3.5">
            <RevealBlock className="text-center lg:text-left space-y-1.5 pb-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-400">
                Why Choose Us
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Engineering excellence, delivered
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                We combine technical depth with business acumen to create software that actually works for your users and your team.
              </p>
            </RevealBlock>

            {[
              { icon: Code2, title: 'Full-Stack Engineering', desc: 'End-to-end development using modern frameworks.' },
              { icon: Shield, title: 'Enterprise Security', desc: 'Encryption, secure auth, and compliance-ready.' },
              { icon: Cloud, title: 'Cloud Infrastructure', desc: 'AWS, VPS, Docker, CI/CD with zero downtime.' },
              { icon: BarChart3, title: 'Analytics & Reporting', desc: 'Custom dashboards with real-time metrics.' },
              { icon: Clock, title: 'Transparent Timeline', desc: 'From day one — clear milestones and weekly updates.', badge: 'From day one', badgeTone: 'blue' },
              { icon: HeartHandshake, title: 'Free Basic Support', desc: 'Lifetime basic support for all projects.', badge: 'Lifetime included', badgeTone: 'teal' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <RevealBlock key={item.title} delayMs={idx * 45}>
                  <div className="rounded-xl border border-slate-800/90 bg-[#0A101D] p-4 flex items-start gap-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-500/40">
                    <Icon className="w-5 h-5 text-teal-400 mt-0.5 shrink-0" />
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-white">{item.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-400">{item.desc}</p>
                      {item.badge && (
                        <span
                          className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                            item.badgeTone === 'teal'
                              ? 'bg-teal-950/90 border border-teal-500/40 text-teal-300'
                              : 'bg-blue-950/90 border border-blue-500/40 text-blue-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                  </div>
                </RevealBlock>
              );
            })}
          </div>

          <RevealBlock delayMs={100} className="lg:col-span-5">
            <div className="rounded-2xl border border-amber-500/35 bg-gradient-to-b from-[#1A130B] to-[#110C07] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Gem className="w-6 h-6 text-amber-400 shrink-0" />
                  <h3 className="text-lg font-extrabold text-white leading-tight">
                    Premium Future Add-ons
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-950/90 border border-amber-500/40 text-[10.5px] font-bold text-amber-300 shrink-0">
                  Upgrade anytime
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-300">
                Start with a core solution, then enhance with these modules.{' '}
                <strong className="text-white">SEO and Analytics are now free!</strong>
              </p>

              <div className="space-y-3">
                {[
                  { icon: TrendingUp, title: 'SEO Optimization', desc: 'Rank higher on search engines — included', tag: 'Free' },
                  { icon: BarChart3, title: 'Advanced Analytics', desc: 'Custom dashboard + reports — included', tag: 'Free' },
                  { icon: Zap, title: 'FF Auto Order Bot', desc: '24/7 automation for orders and payments', tag: 'Custom' },
                  { icon: Puzzle, title: 'Custom Integrations', desc: 'ERP, CRM, payment gateways', tag: 'Custom' },
                ].map((ad) => {
                  const Icon = ad.icon;
                  return (
                    <div
                      key={ad.title}
                      className="rounded-xl border border-slate-800/80 bg-[#0A0805]/80 p-3.5 space-y-1 transition-colors hover:border-amber-500/40"
                    >
                      <Icon className="w-4 h-4 text-amber-400" />
                      <div className="text-sm font-bold text-white pt-0.5">{ad.title}</div>
                      <div className="text-xs text-slate-400">{ad.desc}</div>
                      <div className="text-[11px] font-bold text-amber-400 pt-0.5">{ad.tag}</div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => openQuoteModal('Premium Add-ons')}
                  className="inline-flex items-center gap-2 py-2.5 px-4 rounded-xl border border-slate-700 bg-[#0E1422] hover:border-amber-400/50 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>Ask about add-ons</span>
                </button>
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* 5. How We Work (Video 00:34 - 00:38) */}
        <section className="space-y-7">
          <RevealBlock className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-400">How We Work</div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">A transparent, agile process</h2>
            <p className="text-sm text-slate-400">We keep you involved at every stage, delivering value incrementally.</p>
          </RevealBlock>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { step: 'Discovery', icon: Eye, desc: 'Understand requirements, goals, and technical feasibility.' },
              { step: 'Architecture', icon: Layers, desc: 'Design scalable system and database schema.' },
              { step: 'Development', icon: Code2, desc: 'Agile sprints with regular demos and feedback.' },
              { step: 'QA & Security', icon: ShieldCheck, desc: 'Automated testing, code review, and security audit.' },
              { step: 'Deployment', icon: Rocket, desc: 'CI/CD to production with monitoring and support.' },
            ].map((stage, idx) => {
              const Icon = stage.icon;
              return (
                <RevealBlock key={stage.step} delayMs={idx * 65}>
                  <div className="h-full rounded-2xl border border-slate-800/90 bg-[#0A101D] p-5 space-y-3 transition-all duration-200 hover:-translate-y-1 hover:border-sky-500/45">
                    <div className="w-10 h-10 rounded-xl bg-[#0F1B2E] border border-sky-500/20 flex items-center justify-center text-cyan-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-extrabold text-white">{stage.step}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">{stage.desc}</p>
                  </div>
                </RevealBlock>
              );
            })}
          </div>

          <RevealBlock className="flex flex-col items-center gap-3 text-center pt-1">
            <div className="w-full max-w-2xl px-4 py-2.5 rounded-2xl border border-teal-500/35 bg-[#081920] text-xs sm:text-sm text-teal-200 flex items-center justify-center gap-2">
              <Zap className="w-4 h-4 text-teal-400 shrink-0" />
              <span>
                After payment, website delivered within <strong className="text-white">24 hours</strong> (depending on complexity)
              </span>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-indigo-500/35 bg-[#0E1528] text-xs text-sky-200 font-semibold">
              <Gift className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>
                <strong className="text-white">Free basic support</strong> for lifetime
              </span>
            </div>
          </RevealBlock>
        </section>

        {/* 6. Technology We Master (Video 00:39 - 00:52 — Traveling Wave + Filter + Live Stack Activity) */}
        <section id="brand-tech" className="space-y-6 scroll-mt-20">
          <RevealBlock className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-400">Modern Toolchain</div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">Technology we master</h2>
            <p className="text-sm text-slate-400">We choose the right stack for your project, not a one-size-fits-all.</p>
          </RevealBlock>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'frontend', label: 'Frontend' },
                { id: 'backend', label: 'Backend' },
                { id: 'database', label: 'Database' },
                { id: 'devops', label: 'DevOps' },
              ] as { id: TechCategory; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTechFilter(tab.id)}
                className={`px-4 py-2 min-h-[38px] rounded-full text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                  techFilter === tab.id
                    ? 'bg-gradient-to-r from-cyan-400 to-blue-600 text-white font-bold shadow-lg shadow-cyan-500/25'
                    : 'bg-[#0A101D] border border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
            {filteredTech.map((tech) => {
              const isHighlighted = selectedTech === tech.name;
              return (
                <button
                  key={`${techFilter}-${tech.name}`}
                  type="button"
                  aria-pressed={isHighlighted}
                  onClick={() =>
                    setSelectedTech((prev) => (prev === tech.name ? null : tech.name))
                  }
                  className={`relative rounded-2xl border p-5 flex flex-col items-center text-center gap-3 transition-all duration-300 animate-modal-in overflow-hidden cursor-pointer ${
                    isHighlighted
                      ? 'bg-[#0E1B30] border-teal-400/80 -translate-y-0.5 shadow-xl shadow-teal-500/20'
                      : 'bg-[#0A101D] border-slate-800/90 hover:border-slate-600'
                  }`}
                >
                  {isHighlighted && (
                    <div
                      className="pointer-events-none absolute inset-0 opacity-70"
                      style={{
                        background:
                          'radial-gradient(circle at 50% 35%, rgba(45, 212, 191, 0.22), transparent 70%)',
                      }}
                    />
                  )}
                  <div
                    className={`relative z-10 w-12 h-12 rounded-2xl border flex items-center justify-center transition-transform duration-300 ${
                      isHighlighted ? 'scale-110' : ''
                    } ${tech.boxBg}`}
                  >
                    {tech.renderIcon()}
                  </div>
                  <div className="relative z-10 text-sm font-bold text-white">{tech.name}</div>
                  <div className="relative z-10 px-2.5 py-0.5 rounded-full border border-slate-800 bg-[#070B14] text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {tech.category}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Stack Activity Rotating Bar */}
          <div className="rounded-2xl border border-slate-800/90 bg-[#0A101D] px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono-num text-teal-400 shrink-0">
              <Radio className="w-4 h-4 shrink-0" />
              <span>Live stack activity:</span>
            </div>
            <span key={stackTickerIdx} className="text-xs sm:text-sm font-semibold text-white text-center animate-modal-in">
              {LIVE_STACKS[stackTickerIdx]}
            </span>
            <button
              type="button"
              onClick={() => setStackTickerIdx((prev) => (prev + 1) % LIVE_STACKS.length)}
              aria-label="Next tech stack combination"
              className="p-1.5 rounded-lg text-teal-400 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* 7. Lightning-Fast Delivery & Developer Resources (Video 00:52 - 00:54) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <RevealBlock>
            <div className="h-full rounded-2xl border border-slate-800/90 bg-[#0A101D] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-teal-500/10 border border-teal-500/25 flex items-center justify-center text-teal-400 shrink-0">
                  <Rocket className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-extrabold text-white">Lightning-fast delivery</h3>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                After payment confirmation, we deliver your{' '}
                <span className="text-teal-300 font-bold">professional website within 24 hours</span>{' '}
                (for standard projects). Complex platforms may take a few days — but we never keep
                you waiting.
              </p>
              <div className="space-y-2 text-xs sm:text-sm text-teal-300">
                <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" />Transparent timeline from day one</div>
                <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" />Free basic support for lifetime</div>
              </div>
            </div>
          </RevealBlock>

          <RevealBlock delayMs={70}>
            <div className="h-full rounded-2xl border border-slate-800/90 bg-[#0A101D] p-6 sm:p-7 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
                  <Database className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-extrabold text-white">Developer resources</h3>
              </div>
              <p className="text-sm text-slate-400">
                Explore our free guides and API documentation — built from real project experience.
              </p>

              <div className="space-y-2.5">
                {DEV_GUIDES.map((g, i) => {
                  const open = openGuideId === g.id;
                  const RowIcon = i === 0 ? Code2 : i === 1 ? Shield : Zap;
                  const rowColor = i === 0 ? 'text-teal-400' : i === 1 ? 'text-blue-400' : 'text-emerald-400';
                  return (
                    <div key={g.id} className="rounded-xl border border-slate-800/90 bg-[#0F1727] overflow-hidden transition-colors hover:border-slate-700">
                      <button
                        type="button"
                        onClick={() => setOpenGuideId(open ? null : g.id)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-semibold text-slate-200 hover:text-white cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <RowIcon className={`w-4 h-4 shrink-0 ${rowColor}`} />
                          <span>{g.title}</span>
                        </span>
                        <ArrowRight className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-90 text-teal-400' : ''}`} />
                      </button>
                      {open && (
                        <div className="px-4 pb-3.5 text-xs text-slate-400 leading-relaxed border-t border-slate-800/70 pt-2.5 animate-modal-in">
                          {g.summary}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div className="text-center text-[11px] text-slate-500 pt-1">
                *More resources available upon request
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* 8. Engagement Models (Video 00:54 - 00:57) */}
        <section id="brand-plans" className="space-y-8 scroll-mt-20">
          <RevealBlock className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-teal-400">Engagement Models</div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">Flexible ways to collaborate</h2>
          </RevealBlock>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <RevealBlock>
              <div
                onClick={() => openQuoteModal('Essential')}
                className="h-full rounded-2xl border border-slate-800/90 bg-[#0A101D] p-6 flex flex-col justify-between space-y-6 transition-all duration-200 hover:-translate-y-1 hover:border-slate-600 cursor-pointer"
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="text-2xl font-extrabold text-white">Essential</h3>
                    <div className="text-sm font-semibold text-teal-400 mt-0.5">Starter</div>
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-300">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Business website</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Responsive design</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Contact forms</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />SEO basics</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />1-month support</li>
                  </ul>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <span>Select Essential</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </RevealBlock>

            <RevealBlock delayMs={65}>
              <div
                onClick={() => openQuoteModal('Professional')}
                className="h-full rounded-2xl border border-teal-500/60 bg-[#0A1421] p-6 flex flex-col justify-between space-y-6 transition-all duration-200 hover:-translate-y-1 hover:border-teal-400 cursor-pointer shadow-lg shadow-teal-500/10"
              >
                <div className="space-y-4">
                  <div>
                    <span className="inline-block mb-2 px-3 py-0.5 rounded-full bg-teal-500 text-slate-950 text-[11px] font-extrabold">
                      Most Popular
                    </span>
                    <h3 className="text-2xl font-extrabold text-white">Professional</h3>
                    <div className="text-sm font-semibold text-teal-400 mt-0.5">Business</div>
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-200">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Full e-commerce / Topup platform</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Admin dashboard</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Payment integration</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Order management</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />3-month support</li>
                  </ul>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-300">
                  <span>Select Professional</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </RevealBlock>

            <RevealBlock delayMs={130}>
              <div
                onClick={() => openQuoteModal('Enterprise')}
                className="h-full rounded-2xl border border-slate-800/90 bg-[#0A101D] p-6 flex flex-col justify-between space-y-6 transition-all duration-200 hover:-translate-y-1 hover:border-slate-600 cursor-pointer"
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="text-2xl font-extrabold text-white">Enterprise</h3>
                    <div className="text-sm font-semibold text-teal-400 mt-0.5">Custom</div>
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-300">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Custom software / SaaS</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Multi-tenant architecture</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Advanced analytics</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />Dedicated infrastructure</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />12-month SLA</li>
                  </ul>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <span>Select Enterprise</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </RevealBlock>
          </div>
        </section>

        {/* 9. Ready Banner (Video 00:57 - 00:59) */}
        <RevealBlock>
          <section className="rounded-2xl border border-slate-800 bg-gradient-to-b from-[#0E182B] to-[#080D18] p-8 sm:p-12 text-center space-y-4">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white" style={{ textWrap: 'balance' }}>
              Ready to build something great?
            </h2>
            <p className="text-sm sm:text-base text-slate-300 max-w-md mx-auto">
              Let&apos;s discuss your project. No obligation, just a conversation.
            </p>
            <div className="max-w-sm mx-auto space-y-2.5 pt-2">
              <a
                href={tgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-gradient-to-r from-teal-400 to-blue-600 hover:brightness-110 text-white text-sm font-extrabold transition-all"
              >
                <span>{tgHandle}</span>
              </a>
              <button
                type="button"
                onClick={() => openQuoteModal('Professional')}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] rounded-xl border border-slate-700 bg-[#0A101D] hover:bg-slate-800 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                <Calendar className="w-4 h-4" />
                <span>Request Quote</span>
              </button>
            </div>
          </section>
        </RevealBlock>

        {/* Footer matching Video 00:59 - 01:02 */}
        <footer className="border-t border-slate-800/80 pt-10 grid grid-cols-1 md:grid-cols-12 gap-8 text-sm">
          <div className="md:col-span-4 space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full p-[2px] bg-gradient-to-tr from-cyan-400 to-blue-500">
                <img
                  src={brandLogo}
                  alt={brandName}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/Main logo.jpg';
                  }}
                  className="w-full h-full rounded-full object-cover bg-[#050811]"
                />
              </div>
              <div className="leading-none">
                <div className="text-lg font-black text-white">
                  {brandName}
                </div>
                <div className="mt-1 text-[9px] font-bold tracking-[0.24em] uppercase text-slate-400">
                  DIGITAL SOLUTIONS
                </div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {brandName} builds premium topup platforms, e-commerce systems, automation bots,
              dashboards, and custom business software with production-ready support.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={ytUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-800 bg-[#0A101D] hover:border-slate-700 text-xs font-semibold text-slate-200"
              >
                <Youtube className="w-3.5 h-3.5 text-red-500" />
                <span>YouTube</span>
              </a>
              <a
                href={tgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-500/35 bg-teal-950/50 hover:bg-teal-900/50 text-xs font-semibold text-teal-200"
              >
                <span>{tgHandle}</span>
              </a>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-300">Explore</div>
            <div className="flex flex-col gap-2 text-slate-400 text-xs sm:text-sm">
              <button type="button" onClick={() => scrollToSection('brand-services')} className="text-left hover:text-white cursor-pointer">Services</button>
              <button type="button" onClick={() => scrollToSection('brand-portfolio')} className="text-left hover:text-white cursor-pointer">Portfolio</button>
              <button type="button" onClick={() => scrollToSection('brand-tech')} className="text-left hover:text-white cursor-pointer">Tech Stack</button>
              <button type="button" onClick={() => scrollToSection('brand-plans')} className="text-left hover:text-white cursor-pointer">Packages</button>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-widest text-slate-300">Solutions</div>
            <div className="flex flex-col gap-2 text-slate-400 text-xs sm:text-sm">
              <button type="button" onClick={() => scrollToSection('brand-services')} className="text-left hover:text-white cursor-pointer">Topup Website</button>
              <button type="button" onClick={() => scrollToSection('brand-services')} className="text-left hover:text-white cursor-pointer">E-commerce Store</button>
              <button type="button" onClick={() => scrollToSection('brand-services')} className="text-left hover:text-white cursor-pointer">Admin Dashboard</button>
              <button type="button" onClick={() => scrollToSection('brand-services')} className="text-left hover:text-white cursor-pointer">Automation Bot</button>
            </div>
          </div>

          <div className="md:col-span-4 rounded-2xl border border-slate-800 bg-[#0A101D] p-5 space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-widest text-white">Start a Project</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Share your idea and get guidance for the best stack, design, budget, and launch plan.
            </p>
            <button
              type="button"
              onClick={() => openQuoteModal('Professional')}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 min-h-[42px] rounded-xl bg-gradient-to-r from-teal-400 to-cyan-500 text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>Request Quote</span>
            </button>
          </div>

          <div className="md:col-span-12 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <span>&copy; 2026 {brandName} Digital Solutions. All rights reserved.</span>
            <button
              type="button"
              onClick={onClose}
              className="text-teal-300 hover:underline font-semibold cursor-pointer"
            >
              Return to {brandName} Store
            </button>
          </div>
        </footer>
      </main>

      {/* Interactive Request Quote Modal */}
      {quotePlan && (
        <div
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setQuotePlan(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-[#0A101D] p-6 space-y-4 shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-white">Request Quote</h3>
                <p className="text-xs text-teal-300">Selected Plan: {quotePlan}</p>
              </div>
              <button
                type="button"
                onClick={() => setQuotePlan(null)}
                aria-label="Close quote form"
                className="w-8 h-8 rounded-full bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {quoteSubmitted ? (
              <div className="space-y-4 text-center py-3">
                <div className="w-12 h-12 mx-auto rounded-full bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-300">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">Request Ready!</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Tap below to send your pre-filled inquiry directly to {brandName} on Telegram.
                  </p>
                </div>
                <a
                  href={buildTelegramQuoteUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-teal-400 to-blue-600 text-white text-sm font-extrabold"
                >
                  <span>Send on Telegram ({tgHandle})</span>
                </a>
              </div>
            ) : (
              <form onSubmit={handleQuoteSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Your Name</label>
                  <input
                    type="text"
                    value={quoteName}
                    onChange={(e) => setQuoteName(e.target.value)}
                    placeholder="e.g. Rahim"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050811] border border-slate-700 text-sm text-white focus:outline-none focus:border-teal-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Telegram / Phone / Email
                  </label>
                  <input
                    type="text"
                    value={quoteContact}
                    onChange={(e) => setQuoteContact(e.target.value)}
                    placeholder="e.g. @username or 017..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050811] border border-slate-700 text-sm text-white focus:outline-none focus:border-teal-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Project Type</label>
                  <select
                    value={quoteType}
                    onChange={(e) => setQuoteType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050811] border border-slate-700 text-sm text-white focus:outline-none focus:border-teal-400"
                  >
                    <option value="Topup Website">Topup Website</option>
                    <option value="FF Auto Order Bot">FF Auto Order Bot</option>
                    <option value="E-commerce Platform">E-commerce Platform</option>
                    <option value="Tournament Website">Tournament Website</option>
                    <option value="Custom Software">Custom Business Software</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Requirements (Optional)
                  </label>
                  <textarea
                    rows={3}
                    value={quoteNotes}
                    onChange={(e) => setQuoteNotes(e.target.value)}
                    placeholder="Briefly describe what you need..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#050811] border border-slate-700 text-sm text-white focus:outline-none focus:border-teal-400"
                  />
                </div>
                {quoteError && <p className="text-xs font-semibold text-rose-400">{quoteError}</p>}
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 min-h-[44px] rounded-xl bg-gradient-to-r from-teal-400 to-blue-600 text-white text-sm font-extrabold cursor-pointer"
                >
                  Continue to Telegram
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
    </ShowcaseScrollRootContext.Provider>
  );
};
