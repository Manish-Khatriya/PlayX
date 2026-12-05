import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
import { useOffers } from '../context/OfferContext';

const THEME_STYLES = {
  DIWALI: {
    emoji: '🎆',
    bar: 'from-[#2A0E4A] via-[#6D28D9] to-[#D97706]',
    badge: 'bg-amber-400/20 text-amber-200 border-amber-300/40',
  },
  HOLI: {
    emoji: '🎨',
    bar: 'from-[#DB2777] via-[#7C3AED] to-[#0EA5E9]',
    badge: 'bg-pink-400/20 text-pink-100 border-pink-300/40',
  },
  CHRISTMAS: {
    emoji: '❄️',
    bar: 'from-[#0F172A] via-[#1E3A8A] to-[#047857]',
    badge: 'bg-sky-400/20 text-sky-100 border-sky-300/40',
  },
  NEW_YEAR: {
    emoji: '🎉',
    bar: 'from-[#180938] via-[#6D28D9] to-[#CA8A04]',
    badge: 'bg-yellow-400/20 text-yellow-200 border-yellow-300/40',
  },
  INDEPENDENCE: {
    emoji: '🇮🇳',
    bar: 'from-[#EA580C] via-[#1E3A8A] to-[#15803D]',
    badge: 'bg-white/20 text-white border-white/30',
  },
  FLASH_SALE: {
    emoji: '⚡',
    bar: 'from-[#4C1D95] via-[#6D28D9] to-[#2563EB]',
    badge: 'bg-violet-400/20 text-violet-100 border-violet-300/40',
  },
  NONE: {
    emoji: '🏷️',
    bar: 'from-[#1E1042] via-[#5B21B6] to-[#4F46E5]',
    badge: 'bg-white/15 text-white border-white/25',
  },
};

function formatCountdown(endIso) {
  const diff = new Date(endIso).getTime() - Date.now();
  if (diff <= 0) return null;
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return { days, hours: pad(hours), mins: pad(mins), secs: pad(secs) };
}

/**
 * Gentle, lightweight ~4.2-second festival entrance animation when user opens the storefront.
 */
function FestivalEntranceCanvas({ theme, offerId }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!theme || theme === 'NONE') return undefined;
    const seenKey = `playx_fest_anim_${offerId}_${theme}`;
    try {
      if (sessionStorage.getItem(seenKey) === '1') return undefined;
      sessionStorage.setItem(seenKey, '1');
    } catch {
      // ignore storage errors
    }

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animId;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const w = window.innerWidth;
    const h = window.innerHeight;
    const particles = [];
    const timeouts = [];

    if (theme === 'DIWALI' || theme === 'FLASH_SALE') {
      const palette =
        theme === 'DIWALI'
          ? ['#FACC15', '#FB923C', '#E000C8', '#A855F7', '#FDE047', '#FFFFFF']
          : ['#A855F7', '#38BDF8', '#286BFF', '#E000C8', '#FFFFFF'];

      const burst = (cx, cy, count = 42) => {
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
          const speed = 2.0 + Math.random() * 5.0;
          particles.push({
            kind: 'spark',
            x: cx,
            y: cy,
            prevX: cx,
            prevY: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            size: 2.0 + Math.random() * 2.2,
            color: palette[Math.floor(Math.random() * palette.length)],
            alpha: 0.95,
            decay: 0.013 + Math.random() * 0.008,
            gravity: 0.08,
            drag: 0.965,
          });
        }
      };

      timeouts.push(setTimeout(() => burst(w * 0.22, h * 0.22, 38), 180));
      timeouts.push(setTimeout(() => burst(w * 0.78, h * 0.20, 38), 520));
      timeouts.push(setTimeout(() => burst(w * 0.50, h * 0.16, 46), 920));
    } else if (theme === 'HOLI') {
      const holiColors = ['#EC4899', '#FACC15', '#06B6D4', '#22C55E', '#A855F7', '#FB7185'];
      const puff = (cx, cy) => {
        for (let i = 0; i < 24; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.2 + Math.random() * 4.2;
          particles.push({
            kind: 'gulal',
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.4,
            size: 8 + Math.random() * 14,
            color: holiColors[Math.floor(Math.random() * holiColors.length)],
            alpha: 0.55,
            decay: 0.007 + Math.random() * 0.006,
            gravity: 0.03,
            drag: 0.96,
          });
        }
      };
      timeouts.push(setTimeout(() => puff(w * 0.2, h * 0.24), 120));
      timeouts.push(setTimeout(() => puff(w * 0.8, h * 0.22), 450));
      timeouts.push(setTimeout(() => puff(w * 0.5, h * 0.18), 850));
    } else if (theme === 'CHRISTMAS') {
      for (let i = 0; i < 55; i++) {
        particles.push({
          kind: 'snow',
          x: Math.random() * w,
          y: -Math.random() * h * 0.5,
          vx: (Math.random() - 0.5) * 0.8,
          vy: 1.0 + Math.random() * 1.6,
          size: 2.5 + Math.random() * 3.5,
          color: '#FFFFFF',
          alpha: 0.85,
          decay: 0.0038 + Math.random() * 0.002,
          wobble: Math.random() * Math.PI * 2,
        });
      }
    } else {
      // NEW_YEAR or INDEPENDENCE gentle confetti shower
      const confColors =
        theme === 'INDEPENDENCE'
          ? ['#FF9933', '#FFFFFF', '#138808']
          : ['#FACC15', '#A855F7', '#38BDF8', '#E000C8', '#FFFFFF'];
      for (let i = 0; i < 65; i++) {
        particles.push({
          kind: 'confetti',
          x: Math.random() * w,
          y: -20 - Math.random() * 180,
          vx: (Math.random() - 0.5) * 1.6,
          vy: 1.8 + Math.random() * 2.4,
          size: 6 + Math.random() * 5,
          color: confColors[Math.floor(Math.random() * confColors.length)],
          alpha: 0.9,
          decay: 0.0045 + Math.random() * 0.003,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.18,
        });
      }
    }

    const startTime = performance.now();
    const render = (now) => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.alpha -= p.decay;
        if (p.alpha <= 0.015 || p.y > window.innerHeight + 40) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);

        if (p.kind === 'spark') {
          p.prevX = p.x;
          p.prevY = p.y;
          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.7;
          ctx.lineCap = 'round';
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else if (p.kind === 'gulal') {
          p.vx *= p.drag;
          p.vy = p.vy * p.drag + p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          p.size += 0.12;
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'snow') {
          p.wobble += 0.03;
          p.x += p.vx + Math.sin(p.wobble) * 0.5;
          p.y += p.vy;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.spin;
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
        }
        ctx.restore();
      }

      if (particles.length > 0 || now - startTime < 1200) {
        animId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      timeouts.forEach(clearTimeout);
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [theme, offerId]);

  if (!theme || theme === 'NONE') return null;

  return createPortal(
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9998] h-full w-full"
    />,
    document.body
  );
}

export default function FestivalOfferBanner() {
  const { offers } = useOffers();
  const location = useLocation();
  const [activeIdx, setActiveIdx] = useState(0);
  const [, setTick] = useState(0);

  // Tick every second for Flipkart-style live countdown
  useEffect(() => {
    if (offers.length === 0) return undefined;
    const t = setInterval(() => setTick((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, [offers.length]);

  // Cycle multiple active offers gently every 6 seconds
  useEffect(() => {
    if (offers.length <= 1) return undefined;
    const c = setInterval(() => setActiveIdx((i) => (i + 1) % offers.length), 6000);
    return () => clearInterval(c);
  }, [offers.length]);

  if (offers.length === 0) return null;

  const offer = offers[activeIdx % offers.length];
  const timeLeft = formatCountdown(offer.endTime);
  if (!timeLeft) return null;

  const style = THEME_STYLES[offer.festivalTheme] || THEME_STYLES.FLASH_SALE;
  const isHome = location.pathname === '/';

  const targetLink =
    offer.scopeType === 'PRODUCT' && offer.targetProductId
      ? `/product/${offer.targetProductId}`
      : offer.scopeType === 'CATEGORY' && offer.targetCategoryName
      ? `/shop?category=${encodeURIComponent(offer.targetCategoryName)}`
      : '/shop';

  const scopeLabel =
    offer.scopeType === 'PRODUCT'
      ? offer.targetProductName
      : offer.scopeType === 'CATEGORY'
      ? offer.targetCategoryName
      : 'All Gear';

  return (
    <>
      <FestivalEntranceCanvas theme={offer.festivalTheme} offerId={offer.id} />

      {/* Compact Floating Pill on Desktop (lg+), Clean In-Flow Card on Mobile/Tablet so Hero never overlaps */}
      <div
        className={`${
          isHome
            ? 'relative pt-[74px] pb-1.5 bg-[#F6EFEE] dark:bg-[#090710] lg:bg-transparent lg:dark:bg-transparent lg:pt-0 lg:pb-0 lg:fixed lg:top-[78px] lg:left-0 lg:right-0 lg:z-40 lg:pointer-events-none'
            : 'pt-2.5'
        } px-3 flex justify-center`}
      >
        <div
          className={`pointer-events-auto flex w-full sm:w-auto max-w-full flex-col lg:flex-row lg:inline-flex items-center justify-between lg:justify-center gap-1.5 sm:gap-2.5 lg:gap-3 rounded-2xl lg:rounded-full border border-white/15 bg-gradient-to-r ${style.bar} px-3.5 sm:px-5 py-2 lg:py-1.5 text-white shadow-[0_10px_28px_rgba(18,6,43,0.28)] backdrop-blur-md`}
        >
          <div className="flex w-full lg:w-auto items-center justify-center lg:justify-start gap-1.5 sm:gap-2 min-w-0">
            <span className="text-sm sm:text-base leading-none shrink-0">{style.emoji}</span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] sm:text-[11px] font-extrabold shrink-0 ${style.badge}`}
            >
              {offer.discountPercent}% OFF
            </span>
            <p className="font-display text-[11px] sm:text-xs font-bold truncate">
              {offer.title}
              <span className="hidden md:inline font-normal text-white/85">
                {' '}
                &middot; <strong className="text-white">{scopeLabel}</strong>
              </span>
            </p>
          </div>

          <div className="flex w-full lg:w-auto items-center justify-between lg:justify-end gap-2 sm:gap-2.5">
            <div className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-mono font-bold">
              <Clock className="h-3 w-3 text-amber-300 shrink-0" />
              <span className="text-amber-200">
                {timeLeft.days > 0 ? `${timeLeft.days}d:` : ''}
                {timeLeft.hours}h:{timeLeft.mins}m:{timeLeft.secs}s
              </span>
            </div>

            <Link
              to={targetLink}
              data-keep-light="true"
              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[10px] sm:text-[11px] font-bold text-[#0D0A13] shadow-sm transition hover:bg-white/90 hover:scale-[1.03] shrink-0"
            >
              <span>Shop</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
