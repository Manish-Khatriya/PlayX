import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link } from 'react-router-dom';
import {
  Check,
  Package,
  Truck,
  MapPin,
  CreditCard,
  ArrowRight,
  ShoppingBag,
  Sparkles,
  FileDown,
  ShieldCheck,
  Copy,
  CheckCheck,
  Clock,
  Box,
} from 'lucide-react';
import api from '../services/api';
import { formatINR, formatDate, getStatusBadgeStyle, downloadOrderInvoicePdf } from '../utils/formatters';
import { useToast } from '../context/ToastContext';

function CelebrationFireworks({ anchorRef }) {
  const canvasRef = useRef(null);

  useEffect(() => {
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

    const colors = ['#E000C8', '#A855F7', '#286BFF', '#10B981', '#FACC15', '#38BDF8', '#FFFFFF'];
    const particles = [];

    // Locate the exact center of the green checkmark circle
    const rect = anchorRef?.current?.getBoundingClientRect();
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth * 0.5;
    const cy = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.24;

    // Single crisp celebratory firecracker burst centered right on the green checkmark circle
    const count = 82;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
      const speed = 3.6 + Math.random() * 6.8;
      const isConfetti = i % 4 === 0;
      particles.push({
        x: cx,
        y: cy,
        prevX: cx,
        prevY: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.0,
        size: isConfetti ? 7 + Math.random() * 4.5 : 3.0 + Math.random() * 2.6,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.0095 + Math.random() * 0.007,
        gravity: isConfetti ? 0.08 : 0.10,
        drag: 0.968,
        isConfetti,
        rotation: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.25,
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        p.rotation += p.spin;

        if (p.alpha <= 0.02) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        if (p.isConfetti) {
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
        } else {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.75;
          ctx.lineCap = 'round';
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(p.prevX, p.prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (particles.length > 0) {
        animId = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    const startTimeout = setTimeout(() => {
      animId = requestAnimationFrame(render);
    }, 80);

    return () => {
      clearTimeout(startTimeout);
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [anchorRef]);

  return createPortal(
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[9999] h-full w-full"
    />,
    document.body
  );
}

export default function OrderSuccessPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const checkCircleRef = useRef(null);
  const { showToast } = useToast();

  const handleDownloadInvoice = async () => {
    setDownloading(true);
    try {
      await downloadOrderInvoicePdf(order.id, order.orderNumber);
      showToast('Invoice PDF downloaded!', 'success');
    } catch {
      showToast('Could not download invoice PDF', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyOrderNumber = () => {
    const code = order?.orderNumber || `PLX-${order?.id}`;
    navigator.clipboard?.writeText(code);
    setCopied(true);
    showToast(`Copied ${code}`, 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    api.get(`/orders/${id}`)
      .then((res) => setOrder(res.data))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="playx-card h-96 animate-pulse p-8" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="playx-card p-10">
          <h1 className="font-display text-2xl font-bold text-playx-text">Order Not Found</h1>
          <p className="mt-2 text-sm text-playx-muted">
            We couldn&apos;t find this order. Check your order history in your dashboard.
          </p>
          <Link to="/dashboard?tab=orders" className="btn-primary mt-6">
            Go to My Orders
          </Link>
        </div>
      </div>
    );
  }

  const orderCode = order.orderNumber || `PLX-${order.id}`;
  const etaDays = order.deliveryOption === 'EXPRESS' ? 2 : 5;
  const orderDate = new Date(order.createdAt || Date.now());
  const etaDate = new Date(orderDate);
  etaDate.setDate(etaDate.getDate() + etaDays);

  const steps = [
    { label: 'Order Confirmed', sub: formatDate(orderDate), icon: Check, done: true },
    { label: 'Packing Gear', sub: 'Quality Check', icon: Box, done: false },
    { label: 'Out for Delivery', sub: order.deliveryOption === 'EXPRESS' ? 'Express Courier' : 'Standard Courier', icon: Truck, done: false },
    { label: 'Delivered', sub: `By ${formatDate(etaDate)}`, icon: Sparkles, done: false },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
      <CelebrationFireworks anchorRef={checkCircleRef} />
      <div className="overflow-hidden rounded-[28px] border border-[#E6DCF5] dark:border-[#2A2242] bg-white dark:bg-[#13101E] shadow-[0_24px_60px_rgba(32,10,77,0.12)] dark:shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
        {/* Top Cyber-Esports Neon Accent Strip */}
        <div className="h-1 w-full bg-gradient-to-r from-[#E000C8] via-[#7C2AE8] to-[#286BFF]" />

        {/* Celebratory Hero Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0F0820] via-[#1E1042] to-[#3B157A] px-6 py-9 sm:px-10 text-center text-white">
          <div className="pointer-events-none absolute -left-20 -top-20 h-56 w-56 rounded-full bg-[#E000C8]/20 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 -bottom-20 h-56 w-56 rounded-full bg-[#286BFF]/25 blur-3xl" />

          <div className="relative z-10">
            <div
              ref={checkCircleRef}
              className="mx-auto flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_0_40px_rgba(16,185,129,0.55)] ring-8 ring-emerald-400/20"
            >
              <Check className="h-9 w-9 sm:h-10 sm:w-10" strokeWidth={3.2} />
            </div>

            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-1 text-[11px] font-bold tracking-wider text-emerald-200 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              ORDER CONFIRMED
            </div>

            <h1 className="mt-3 font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Thank You, {order.shippingFullName?.split(' ')[0] || 'Gamer'}!
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-xs sm:text-sm text-white/75">
              Your PlayX gear is locked in and our warehouse team is prepping it for dispatch.
            </p>

            {/* Quick Summary Stat Pills */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs">
              <button
                type="button"
                onClick={handleCopyOrderNumber}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                title="Copy Order Number"
              >
                <span>#{orderCode}</span>
                {copied ? (
                  <CheckCheck className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-white/75" />
                )}
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 font-semibold text-white backdrop-blur-md">
                <Truck className="h-4 w-4 text-[#A78BFA]" />
                Est. Delivery: <strong className="text-emerald-300">{formatDate(etaDate)}</strong>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 font-semibold text-white backdrop-blur-md">
                <CreditCard className="h-4 w-4 text-[#A78BFA]" />
                {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid via Razorpay'}
                <span className="ml-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                  {order.paymentStatus}
                </span>
              </span>
            </div>

            {order.razorpayPaymentId && (
              <p className="mt-3 font-mono text-[11px] text-white/55">
                Payment Ref: {order.razorpayPaymentId}
              </p>
            )}
          </div>
        </div>

        {/* Live 4-Step Delivery Journey Strip */}
        <div className="border-b border-[#EFE8FA] dark:border-[#26203A] bg-[#FAF7FF] dark:bg-[#171326] px-5 py-6 sm:px-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="relative flex flex-col items-center text-center">
                  {idx < steps.length - 1 && (
                    <div className="hidden sm:block absolute left-[60%] top-4 h-0.5 w-[80%] bg-[#E4DAF5] dark:bg-[#2E2646]" />
                  )}
                  <div
                    className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 ${
                      step.done
                        ? 'border-emerald-500 bg-emerald-500 text-white shadow-[0_0_16px_rgba(16,185,129,0.4)]'
                        : 'border-[#DDD0F5] dark:border-[#342B52] bg-white dark:bg-[#1E1833] text-[#8B7FA0] dark:text-[#9A90B5]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p
                    className={`mt-2 text-xs font-bold ${
                      step.done
                        ? 'text-[#0D0A13] dark:text-white'
                        : 'text-[#6B5F6B] dark:text-[#A89EC0]'
                    }`}
                  >
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#8B7FA0] dark:text-[#8E84A8]">{step.sub}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Clean 2-Column Bento Receipt Body */}
        <div className="p-5 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 7 Cols: Items Ordered */}
            <div className="lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0D0A13] dark:text-white">
                  <Package className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" />
                  Items Ordered ({order.items?.length || 0})
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  100% Authentic Warranty
                </span>
              </div>

              <div className="mt-3 divide-y divide-[#EFE8FA] dark:divide-[#26203A] rounded-2xl border border-[#EAE2F8] dark:border-[#2A2242] bg-white dark:bg-[#171326] px-4">
                {(order.items || []).map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F4EEF6] p-1.5">
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="h-full w-full object-contain mix-blend-multiply"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-[#0D0A13] dark:text-white">
                          {item.productName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6B5F6B] dark:text-[#A89EC0]">
                          <span>
                            Qty: <strong className="text-[#0D0A13] dark:text-white">{item.quantity}</strong> &times;{' '}
                            {formatINR(item.unitPrice)}
                          </span>
                          {item.selectedColor && (
                            <span className="rounded-full bg-[#F5EEFF] dark:bg-[#261E42] px-2 py-0.5 text-[10px] font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                              {item.selectedColor}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-display text-sm sm:text-base font-extrabold text-[#0D0A13] dark:text-white">
                      {formatINR(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 5 Cols: Delivery Address + Payment Summary */}
            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-2xl border border-[#EAE2F8] dark:border-[#2A2242] bg-[#FAF7FF] dark:bg-[#171326] p-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6D28D9] dark:text-[#A78BFA]">
                  <MapPin className="h-4 w-4" />
                  Delivering To
                </div>
                <p className="mt-2.5 font-display text-sm font-bold text-[#0D0A13] dark:text-white">
                  {order.shippingFullName}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#574C63] dark:text-[#A89EC0]">
                  {order.shippingAddress}
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B1D73] dark:text-[#C4B5FD]">
                  Phone: {order.shippingPhone}
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAE2F8] dark:border-[#2A2242] bg-[#FAF7FF] dark:bg-[#171326] p-5">
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-[#574C63] dark:text-[#A89EC0]">
                    <span>Subtotal</span>
                    <span className="font-semibold text-[#0D0A13] dark:text-white">
                      {formatINR(order.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#574C63] dark:text-[#A89EC0]">
                    <span>
                      Shipping ({order.deliveryOption === 'EXPRESS' ? 'Express' : 'Standard'})
                    </span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {Number(order.shippingCharge) === 0 ? 'Free' : formatINR(order.shippingCharge)}
                    </span>
                  </div>
                  {Number(order.discount) > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Promo Discount</span>
                      <span className="font-semibold">-{formatINR(order.discount)}</span>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex items-baseline justify-between border-t border-[#E6DCF5] dark:border-[#2A2242] pt-3">
                  <span className="font-display text-sm font-bold text-[#0D0A13] dark:text-white">
                    {order.paymentMethod === 'COD' ? 'Amount Payable' : 'Total Paid'}
                  </span>
                  <span className="font-display text-2xl font-extrabold text-[#6D28D9] dark:text-[#A78BFA]">
                    {formatINR(order.grandTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={handleDownloadInvoice}
              disabled={downloading}
              className="btn-primary px-6 py-3"
            >
              <FileDown className="h-4 w-4" />
              {downloading ? 'Downloading PDF...' : 'Download Invoice PDF'}
            </button>
            <Link to={`/orders/${order.id}`} className="btn-secondary px-6 py-3">
              <Truck className="h-4 w-4" />
              Track Order Details
            </Link>
            <Link to="/dashboard?tab=orders" className="btn-ghost px-5 py-3">
              <Package className="h-4 w-4" />
              My Orders
            </Link>
            <Link to="/shop" className="btn-ghost px-5 py-3">
              <ShoppingBag className="h-4 w-4" />
              Continue Shopping
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex items-center justify-center gap-2 rounded-xl bg-[#F6F1FC] dark:bg-[#1B162C] border border-transparent dark:border-[#2A2242] px-4 py-2.5 text-center text-xs text-[#574C63] dark:text-[#A89EC0]">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#6D28D9] dark:text-[#A78BFA]" />
            <span>
              A confirmation email with your order details, tracking link, and PDF invoice has been
              sent to your registered email.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
