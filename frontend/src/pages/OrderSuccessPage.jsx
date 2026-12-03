import { useState, useEffect } from 'react';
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

export default function OrderSuccessPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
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
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:py-10 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-[28px] border border-[#E6DCF5] bg-white shadow-[0_24px_60px_rgba(32,10,77,0.12)]">
        {/* Celebratory Dark-Purple Flagship Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#160832] via-[#2D1268] to-[#5B14D6] px-6 py-10 sm:px-10 text-center text-white">
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#A855F7]/25 blur-3xl" />
          <div className="pointer-events-none absolute -right-16 -bottom-16 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl" />

          <div className="relative z-10">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_0_40px_rgba(16,185,129,0.55)] ring-8 ring-emerald-400/25">
              <Check className="h-10 w-10" strokeWidth={3.2} />
            </div>

            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 py-1 text-xs font-bold tracking-wide text-emerald-200 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              ORDER CONFIRMED SUCCESSFULLY
            </div>

            <h1 className="mt-3.5 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Thank You for Your Order!
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm text-white/80">
              Your gaming gear is locked in and our team is preparing it for dispatch.
            </p>

            {/* Order ID + Payment Meta Pills */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 text-xs">
              <button
                type="button"
                onClick={handleCopyOrderNumber}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                title="Copy Order Number"
              >
                <span>Order #{orderCode}</span>
                {copied ? (
                  <CheckCheck className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-white/75" />
                )}
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 font-semibold text-white backdrop-blur-md">
                <Truck className="h-4 w-4 text-[#C084FC]" />
                Est. Delivery: <strong className="text-emerald-300">{formatDate(etaDate)}</strong>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 font-semibold text-white backdrop-blur-md">
                <CreditCard className="h-4 w-4 text-[#C084FC]" />
                {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid via Razorpay'}
                <span
                  className={`ml-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeStyle(
                    order.paymentStatus
                  )}`}
                >
                  {order.paymentStatus}
                </span>
              </span>
            </div>

            {order.razorpayPaymentId && (
              <p className="mt-3 font-mono text-[11px] text-white/65">
                Transaction ID: {order.razorpayPaymentId}
              </p>
            )}
          </div>
        </div>

        {/* Live 4-Step Delivery Journey Strip */}
        <div className="border-b border-[#EFE8FA] bg-[#FAF7FF] px-5 py-6 sm:px-8">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="relative flex flex-col items-center text-center">
                  {idx < steps.length - 1 && (
                    <div className="hidden sm:block absolute left-[60%] top-4 h-0.5 w-[80%] bg-[#E4DAF5]" />
                  )}
                  <div
                    className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 ${
                      step.done
                        ? 'border-emerald-500 bg-emerald-500 text-white shadow-sm'
                        : 'border-[#DDD0F5] bg-white text-[#8B7FA0]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <p
                    className={`mt-2 text-xs font-bold ${
                      step.done ? 'text-[#0D0A13]' : 'text-[#6B5F6B]'
                    }`}
                  >
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#8B7FA0]">{step.sub}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Details Body */}
        <div className="p-5 sm:p-8 space-y-6">
          {/* Items Ordered */}
          <div>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0D0A13]">
                <Package className="h-4 w-4 text-[#6C2BD9]" />
                Items Ordered ({order.items?.length || 0})
              </h2>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                100% Authentic Warranty
              </span>
            </div>

            <div className="mt-3 divide-y divide-[#EFE8FA] rounded-2xl border border-[#EAE2F8] bg-white px-4">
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
                      <p className="truncate font-display text-sm font-bold text-[#0D0A13]">
                        {item.productName}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6B5F6B]">
                        <span>
                          Qty: <strong className="text-[#0D0A13]">{item.quantity}</strong> &times;{' '}
                          {formatINR(item.unitPrice)}
                        </span>
                        {item.selectedColor && (
                          <span className="rounded-full bg-[#F5EEFF] px-2 py-0.5 text-[10px] font-semibold text-[#6C2BD9]">
                            {item.selectedColor}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-display text-sm sm:text-base font-extrabold text-[#0D0A13]">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Address & Payment Breakdown */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#EAE2F8] bg-[#FAF7FF] p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#6C2BD9]">
                <MapPin className="h-4 w-4" />
                Delivering To
              </div>
              <p className="mt-2.5 font-display text-sm font-bold text-[#0D0A13]">
                {order.shippingFullName}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#574C63]">
                {order.shippingAddress}
              </p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B1D73]">
                Phone: {order.shippingPhone}
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#EAE2F8] bg-[#FAF7FF] p-5">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-[#574C63]">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#0D0A13]">{formatINR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[#574C63]">
                  <span>
                    Shipping ({order.deliveryOption === 'EXPRESS' ? 'Express' : 'Standard'})
                  </span>
                  <span className="font-semibold text-emerald-600">
                    {Number(order.shippingCharge) === 0 ? 'Free' : formatINR(order.shippingCharge)}
                  </span>
                </div>
                {Number(order.discount) > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Promo Discount</span>
                    <span className="font-semibold">-{formatINR(order.discount)}</span>
                  </div>
                )}
              </div>
              <div className="mt-4 flex items-baseline justify-between border-t border-[#E6DCF5] pt-3">
                <span className="font-display text-sm font-bold text-[#0D0A13]">
                  {order.paymentMethod === 'COD' ? 'Amount Payable' : 'Total Paid'}
                </span>
                <span className="font-display text-2xl font-extrabold text-[#6C2BD9]">
                  {formatINR(order.grandTotal)}
                </span>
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

          <div className="flex items-center justify-center gap-2 rounded-xl bg-[#F6F1FC] px-4 py-2.5 text-center text-xs text-[#574C63]">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#6C2BD9]" />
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
