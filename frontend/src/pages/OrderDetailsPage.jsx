import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import {
  ClipboardCheck,
  Package,
  Truck,
  CheckCircle2,
  MapPin,
  CreditCard,
  ArrowLeft,
  FileDown,
  XCircle,
  RotateCcw,
  RefreshCw,
  Clock,
  Wallet,
  ShieldCheck,
  Sparkles,
  Star,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import api from '../services/api';
import {
  formatINR,
  formatDateTime,
  formatShortDate,
  formatExpectedDate,
  getOrderTimelineDates,
  getStatusBadgeStyle,
  downloadOrderInvoicePdf,
} from '../utils/formatters';
import { useToast } from '../context/ToastContext';

const ORDER_STEPS = [
  { key: 'ORDERED', label: 'Ordered', icon: ClipboardCheck },
  { key: 'SHIPPED', label: 'Shipped', icon: Package },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: CheckCircle2 },
];

const RETURN_STEPS = [
  { key: 'RETURN_REQUESTED', label: 'Return Requested', icon: RotateCcw },
  { key: 'RETURN_PICKUP_SCHEDULED', label: 'Pickup Scheduled', icon: Clock },
  { key: 'RETURN_PICKED_UP', label: 'Item Picked Up', icon: Truck },
  { key: 'RETURNED', label: 'Refund Completed', icon: Wallet },
];

const REPLACE_STEPS = [
  { key: 'REPLACEMENT_REQUESTED', label: 'Replace Requested', icon: RefreshCw },
  { key: 'REPLACEMENT_APPROVED', label: 'Approved & Packed', icon: Package },
  { key: 'REPLACEMENT_SHIPPED', label: 'Replacement Shipped', icon: Truck },
  { key: 'REPLACED', label: 'Replacement Delivered', icon: CheckCircle2 },
];

const RETURN_REASONS = [
  'Defective or damaged item',
  'Wrong item delivered',
  'Quality or performance not as expected',
  'Missing accessories in the box',
  'Other',
];

const REPLACE_REASONS = [
  'Product is defective / not working',
  'Damaged during delivery',
  'Wrong color or model received',
  'Want to switch to another model in same category',
  'Other',
];

export default function OrderDetailsPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionType, setActionType] = useState(null); // 'cancel' | 'return' | 'replace'
  const [selectedPresetReason, setSelectedPresetReason] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [sameCatProducts, setSameCatProducts] = useState([]);
  const [loadingCatProducts, setLoadingCatProducts] = useState(false);
  const [selectedReplaceProduct, setSelectedReplaceProduct] = useState(null);
  const [replacePayMethod, setReplacePayMethod] = useState('COD'); // 'COD' | 'ONLINE'
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const loadOrder = async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      setOrder(res.data);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  // Auto-open the exact Flipkart/Amazon Replace or Return modal when navigated from /dashboard?tab=orders
  useEffect(() => {
    const reqAction = searchParams.get('action');
    if (order && (reqAction === 'replace' || reqAction === 'return')) {
      if ((order.orderStatus || '').toUpperCase() === 'DELIVERED' && order.returnEligible) {
        openModal(reqAction);
      }
      setSearchParams({}, { replace: true });
    }
  }, [order, searchParams]);

  const openModal = async (type) => {
    setActionType(type);
    setSelectedPresetReason(
      type === 'return' ? RETURN_REASONS[0] : type === 'replace' ? REPLACE_REASONS[0] : ''
    );
    setCustomNote('');
    setReplacePayMethod('COD');

    if (type === 'replace' && order?.items?.length > 0) {
      const primaryItem = order.items[0];
      setLoadingCatProducts(true);
      try {
        const res = await api.get('/products', {
          params: { category: primaryItem.categoryName || '', size: 20, page: 0 },
        });
        const list = (res.data?.content || []).filter((p) => p.inStock !== false && p.stockQuantity > 0);
        setSameCatProducts(list);
        const orig = list.find((p) => p.id === primaryItem.productId) || list[0] || null;
        setSelectedReplaceProduct(orig);
      } catch {
        setSameCatProducts([]);
      } finally {
        setLoadingCatProducts(false);
      }
    }
  };

  const handleOrderAction = async (e) => {
    e.preventDefault();
    if (!actionType) return;

    const finalReason =
      actionType === 'cancel'
        ? customNote.trim()
        : customNote.trim()
        ? `${selectedPresetReason} — ${customNote.trim()}`
        : selectedPresetReason;

    if (!finalReason || finalReason.length < 3) {
      showToast('Please select or enter a reason', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = { reason: finalReason };
      if (actionType === 'replace' && selectedReplaceProduct) {
        payload.replacementProductId = selectedReplaceProduct.id;
        payload.replacementPaymentMethod = replacePayMethod;
      }
      const res = await api.post(`/orders/${order.id}/${actionType}`, payload);
      setOrder(res.data);
      setActionType(null);
      setCustomNote('');
      showToast(
        actionType === 'cancel'
          ? 'Order cancelled successfully'
          : actionType === 'return'
          ? 'Return request submitted! Live pickup tracker is now active.'
          : 'Replacement request submitted! Live replacement tracker is now active.',
        'success'
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="playx-card h-80 animate-pulse p-8" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="playx-card p-10">
          <h1 className="font-display text-2xl font-bold text-playx-text">Order Not Found</h1>
          <Link to="/dashboard?tab=orders" className="btn-primary mt-5">
            Back to My Orders
          </Link>
        </div>
      </div>
    );
  }

  const statusUpper = (order.orderStatus || 'ORDERED').toUpperCase();
  const isReturnFlow = statusUpper.startsWith('RETURN');
  const isReplaceFlow = statusUpper.startsWith('REPLACE');
  const isCancelled = statusUpper === 'CANCELLED';

  const orderStepIdx = isReturnFlow || isReplaceFlow
    ? 3
    : Math.max(0, ORDER_STEPS.findIndex((s) => s.key === statusUpper));
  const returnStepIdx = Math.max(0, RETURN_STEPS.findIndex((s) => s.key === statusUpper));
  const replaceStepIdx = Math.max(0, REPLACE_STEPS.findIndex((s) => s.key === statusUpper));
  const timelineDates = getOrderTimelineDates(order);

  const primaryItem = order.items?.[0];
  const origUnitPrice = Number(primaryItem?.unitPrice || order.grandTotal || 0);
  const selectedPriceDiff = selectedReplaceProduct
    ? Number(selectedReplaceProduct.price) - origUnitPrice
    : 0;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 xl:px-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/dashboard?tab=orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6C2BD9] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
          </Link>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0D0A13] sm:text-3xl">
            Order Details
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => downloadOrderInvoicePdf(order.id, order.orderNumber)}
            className="btn-secondary py-2 px-4 text-xs"
          >
            <FileDown className="h-4 w-4" />
            Download Invoice PDF
          </button>
          <div className="text-right">
            <p className="font-display text-sm font-bold text-[#0D0A13]">
              Order ID: #{order.orderNumber || `PLX-${order.id}`}
            </p>
            <p className="text-xs text-[#6B5F6B]">Placed on {formatDateTime(order.createdAt)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left: Your Order Summary & Payment Info */}
        <div className="lg:col-span-4">
          <div className="playx-card p-6">
            <h2 className="font-display text-base font-bold text-[#0D0A13]">Your Order</h2>

            <div className="mt-4 space-y-3 border-b border-[#E1D6DA] pb-4">
              {(order.items || []).map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <img
                    src={item.productImage}
                    alt={item.productName}
                    className="h-14 w-14 rounded-xl bg-[#F4EEF6] p-1 object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#0D0A13]">{item.productName}</p>
                    {item.categoryName && (
                      <p className="text-[10px] font-semibold text-[#6C2BD9]">{item.categoryName}</p>
                    )}
                    <p className="text-[11px] text-[#6B5F6B]">
                      {item.quantity} &times; {formatINR(item.unitPrice)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#0D0A13]">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-b border-[#E1D6DA] pb-4 text-xs">
              <div className="flex justify-between text-[#6B5F6B]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#0D0A13]">{formatINR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6B5F6B]">
                <span>Shipping</span>
                <span className="font-semibold text-emerald-600">
                  {Number(order.shippingCharge) === 0 ? 'Free' : formatINR(order.shippingCharge)}
                </span>
              </div>
              {Number(order.discount) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span className="font-semibold">-{formatINR(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 text-sm font-bold text-[#0D0A13]">
                <span>Total</span>
                <span className="text-[#6C2BD9]">{formatINR(order.grandTotal)}</span>
              </div>
            </div>

            {/* Payment Info */}
            <div className="mt-4">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0D0A13]">
                <CreditCard className="h-4 w-4 text-[#6C2BD9]" />
                Payment Information
              </div>
              <div className="mt-2 space-y-1.5 text-xs text-[#6B5F6B]">
                <div className="flex justify-between">
                  <span>Method</span>
                  <span className="font-semibold text-[#0D0A13]">{order.paymentMethod}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Status</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${getStatusBadgeStyle(
                      order.paymentStatus
                    )}`}
                  >
                    {order.paymentStatus}
                  </span>
                </div>
                {order.razorpayPaymentId && (
                  <div className="flex justify-between">
                    <span>Razorpay ID</span>
                    <span className="font-mono text-[11px] text-[#0D0A13]">
                      {order.razorpayPaymentId}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Tracking Timelines (Delivery + Return + Replacement) */}
        <div className="space-y-6 lg:col-span-8">
          {/* Standard Order Tracking Timeline */}
          <div className="playx-card p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#0D0A13]">
                  Order Delivery Timeline
                </h2>
                {!isCancelled && timelineDates && (
                  <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#F7F2FF] px-3 py-1 text-xs font-semibold text-[#6C2BD9]">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    {orderStepIdx >= 3 ? (
                      <span className="text-emerald-700">
                        Delivered on {formatExpectedDate(timelineDates.expectedDeliveryDate)}
                      </span>
                    ) : (
                      <span>
                        Expected Delivery by{' '}
                        <strong className="font-bold">
                          {formatExpectedDate(timelineDates.expectedDeliveryDate)}
                        </strong>
                        {timelineDates.isExpress ? ' (Express)' : ' (Standard)'}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-[11px] font-bold ${getStatusBadgeStyle(
                  order.orderStatus
                )}`}
              >
                {statusUpper.replaceAll('_', ' ')}
              </span>
            </div>

            {isCancelled ? (
              <div className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
                This order was cancelled. Reason: {order.actionReason || 'Cancelled by customer'}
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-4 gap-2">
                {ORDER_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const completed = idx <= orderStepIdx;
                  const stepDate = timelineDates?.orderStepDates?.[idx];
                  return (
                    <div key={step.key} className="relative flex flex-col items-center text-center">
                      {idx < ORDER_STEPS.length - 1 && (
                        <div
                          className={`absolute left-1/2 top-5 h-0.5 w-full ${
                            idx < orderStepIdx ? 'bg-[#6C2BD9]' : 'bg-[#E1D6DA]'
                          }`}
                        />
                      )}
                      <div
                        className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                          completed
                            ? 'border-[#6C2BD9] bg-[#6C2BD9] text-white shadow-sm'
                            : 'border-[#E1D6DA] bg-white text-[#9A92A6]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`mt-2.5 text-xs font-semibold ${
                          completed ? 'text-[#6C2BD9]' : 'text-[#6B5F6B]'
                        }`}
                      >
                        {step.label}
                      </span>
                      {stepDate && (
                        <span
                          className={`mt-1 text-[11px] font-medium ${
                            completed ? 'text-[#4A414A]' : 'text-[#8C8094]'
                          }`}
                        >
                          {completed
                            ? formatShortDate(stepDate)
                            : `Exp. ${formatShortDate(stepDate)}`}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* LIVE FLIPKART/AMAZON RETURN TRACKER */}
          {isReturnFlow && (
            <div className="rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-50/70 to-white p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <RotateCcw className="h-5 w-5 text-amber-600" />
                    <h2 className="font-display text-base font-extrabold text-[#0D0A13]">
                      Live Return &amp; Refund Tracker
                    </h2>
                  </div>
                  {timelineDates && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {statusUpper === 'RETURNED' ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                          <Calendar className="h-3.5 w-3.5" />
                          Refund Completed on {formatExpectedDate(timelineDates.expectedRefundDate)}
                        </span>
                      ) : (
                        <>
                          {returnStepIdx < 2 && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/80 px-3 py-1 text-xs font-semibold text-amber-900">
                              <Calendar className="h-3.5 w-3.5 text-amber-700" />
                              Expected Pickup:{' '}
                              <strong>{formatExpectedDate(timelineDates.expectedPickupDate)}</strong>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-white border border-amber-200 px-3 py-1 text-xs font-semibold text-amber-800">
                            <Wallet className="h-3.5 w-3.5 text-amber-600" />
                            Expected Refund by:{' '}
                            <strong>{formatExpectedDate(timelineDates.expectedRefundDate)}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                  {statusUpper === 'RETURNED'
                    ? `Refunded ${formatINR(order.grandTotal)}`
                    : `Refund Amount: ${formatINR(order.grandTotal)}`}
                </span>
              </div>

              <div className="mt-8 grid grid-cols-4 gap-2">
                {RETURN_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const completed = idx <= returnStepIdx;
                  const stepDate = timelineDates?.returnStepDates?.[idx];
                  return (
                    <div key={step.key} className="relative flex flex-col items-center text-center">
                      {idx < RETURN_STEPS.length - 1 && (
                        <div
                          className={`absolute left-1/2 top-5 h-0.5 w-full ${
                            idx < returnStepIdx ? 'bg-amber-500' : 'bg-amber-200'
                          }`}
                        />
                      )}
                      <div
                        className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                          completed
                            ? 'border-amber-500 bg-amber-500 text-white shadow-sm'
                            : 'border-amber-200 bg-white text-amber-400'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`mt-2.5 text-xs font-bold ${
                          completed ? 'text-amber-700' : 'text-[#6B5F6B]'
                        }`}
                      >
                        {step.label}
                      </span>
                      {stepDate && (
                        <span
                          className={`mt-1 text-[11px] font-medium ${
                            completed ? 'text-amber-800' : 'text-[#8C8094]'
                          }`}
                        >
                          {completed
                            ? formatShortDate(stepDate)
                            : `Exp. ${formatShortDate(stepDate)}`}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 rounded-2xl border border-amber-200/80 bg-white p-4 text-xs text-[#4A414A]">
                <p>
                  <strong className="text-[#0D0A13]">Return Reason:</strong> {order.actionReason}
                </p>
                <p className="mt-1 text-emerald-700 font-semibold">
                  {statusUpper === 'RETURNED'
                    ? 'Your refund has been processed and credited to your original payment method.'
                    : 'Once our courier picks up the item and completes quality check, your full refund will be credited automatically.'}
                </p>
              </div>
            </div>
          )}

          {/* LIVE FLIPKART/AMAZON REPLACEMENT TRACKER */}
          {isReplaceFlow && (
            <div className="rounded-3xl border-2 border-[#D8C7F8] bg-gradient-to-br from-[#F7F2FF] to-white p-6 sm:p-8 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <RefreshCw className="h-5 w-5 text-[#6C2BD9]" />
                    <h2 className="font-display text-base font-extrabold text-[#0D0A13]">
                      Live Replacement Tracker
                    </h2>
                  </div>
                  {timelineDates && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white border border-[#DFD2F6] px-3 py-1 text-xs font-semibold text-[#6C2BD9]">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      {statusUpper === 'REPLACED' ? (
                        <span className="text-emerald-700">
                          Replacement Delivered on{' '}
                          {formatExpectedDate(timelineDates.expectedReplaceDate)}
                        </span>
                      ) : (
                        <span>
                          Expected Replacement Delivery by{' '}
                          <strong className="font-bold">
                            {formatExpectedDate(timelineDates.expectedReplaceDate)}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <span className="rounded-full bg-[#6C2BD9] px-3 py-1 text-xs font-bold text-white">
                  {statusUpper.replaceAll('_', ' ')}
                </span>
              </div>

              <div className="mt-8 grid grid-cols-4 gap-2">
                {REPLACE_STEPS.map((step, idx) => {
                  const Icon = step.icon;
                  const completed = idx <= replaceStepIdx;
                  const stepDate = timelineDates?.replaceStepDates?.[idx];
                  return (
                    <div key={step.key} className="relative flex flex-col items-center text-center">
                      {idx < REPLACE_STEPS.length - 1 && (
                        <div
                          className={`absolute left-1/2 top-5 h-0.5 w-full ${
                            idx < replaceStepIdx ? 'bg-[#6C2BD9]' : 'bg-[#DFD2F6]'
                          }`}
                        />
                      )}
                      <div
                        className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition-all ${
                          completed
                            ? 'border-[#6C2BD9] bg-[#6C2BD9] text-white shadow-sm'
                            : 'border-[#DFD2F6] bg-white text-[#9A92A6]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span
                        className={`mt-2.5 text-xs font-bold ${
                          completed ? 'text-[#6C2BD9]' : 'text-[#6B5F6B]'
                        }`}
                      >
                        {step.label}
                      </span>
                      {stepDate && (
                        <span
                          className={`mt-1 text-[11px] font-medium ${
                            completed ? 'text-[#4A414A]' : 'text-[#8C8094]'
                          }`}
                        >
                          {completed
                            ? formatShortDate(stepDate)
                            : `Exp. ${formatShortDate(stepDate)}`}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Chosen Replacement Product & Payment Difference Settlement Card */}
              <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#EAE2F8] bg-white p-4 sm:grid-cols-2">
                {order.replacementProductName && (
                  <div className="flex items-center gap-3">
                    <img
                      src={order.replacementProductImage || primaryItem?.productImage}
                      alt={order.replacementProductName}
                      className="h-16 w-16 rounded-xl bg-[#F4EEF6] p-1 object-contain"
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[#6C2BD9]">
                        Replacement Item
                      </p>
                      <p className="truncate text-sm font-bold text-[#0D0A13]">
                        {order.replacementProductName}
                      </p>
                      <p className="mt-0.5 text-xs text-[#6B5F6B]">
                        Reason: {order.actionReason}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex flex-col justify-center rounded-xl bg-[#FAF7FF] p-3.5 text-xs">
                  <span className="font-bold text-[#0D0A13]">Payment Adjustment</span>
                  {Number(order.replacementPriceDiff || 0) > 0 ? (
                    <p className="mt-1 font-semibold text-[#6C2BD9]">
                      Extra Payable: +{formatINR(order.replacementPriceDiff)} (
                      {order.replacementPaymentStatus === 'EXTRA_PAID'
                        ? 'Paid'
                        : 'Pay on Delivery / Due'}
                      )
                    </p>
                  ) : Number(order.replacementPriceDiff || 0) < 0 ? (
                    <p className="mt-1 font-semibold text-emerald-700">
                      Balance Refund: {formatINR(Math.abs(Number(order.replacementPriceDiff)))} (
                      {order.replacementPaymentStatus === 'REFUNDED'
                        ? 'Refunded'
                        : 'Refund Pending Pickup'}
                      )
                    </p>
                  ) : (
                    <p className="mt-1 font-semibold text-emerald-700">
                      ₹0 Difference — Free Exact Replacement
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Delivery Address & 7-Day Return/Replace Actions */}
          <div className="playx-card p-6 sm:p-8">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[#6C2BD9]" />
              <h2 className="font-display text-base font-bold text-[#0D0A13]">Delivery Address</h2>
            </div>
            <div className="mt-3 text-sm text-[#6B5F6B]">
              <p className="font-semibold text-[#0D0A13]">{order.shippingFullName}</p>
              <p className="mt-0.5">{order.shippingAddress}</p>
              <p className="mt-0.5">Phone: {order.shippingPhone}</p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E1D6DA] pt-5">
              <div className="flex flex-wrap items-center gap-3">
                {['ORDERED', 'SHIPPED'].includes(statusUpper) && (
                  <button
                    onClick={() => openModal('cancel')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-100"
                  >
                    <XCircle className="h-4 w-4" /> Cancel Order
                  </button>
                )}

                {statusUpper === 'DELIVERED' && (
                  <>
                    <button
                      disabled={!order.returnEligible}
                      onClick={() => openModal('replace')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#6C2BD9] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#5B21B6] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <RefreshCw className="h-4 w-4" /> Replace Product
                    </button>
                    <button
                      disabled={!order.returnEligible}
                      onClick={() => openModal('return')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-5 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <RotateCcw className="h-4 w-4" /> Return Order
                    </button>
                  </>
                )}
              </div>

              {statusUpper === 'DELIVERED' && (
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    order.returnEligible
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-600 border border-rose-200'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {order.returnEligible
                    ? `7-Day Return/Replace Policy · ${order.daysLeftForReturn} day(s) left`
                    : '7-Day Return/Replace Window Expired'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* FLIPKART / AMAZON STYLE RETURN / REPLACE / CANCEL MODAL (Portal to document.body — always above Navbar!) */}
      {actionType &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0D0A13]/65 p-4 backdrop-blur-sm"
            onClick={() => setActionType(null)}
          >
          <form
            onSubmit={handleOrderAction}
            onClick={(e) => e.stopPropagation()}
            className={`flex max-h-[88vh] w-full ${
              actionType === 'replace' ? 'max-w-2xl' : 'max-w-xl'
            } flex-col overflow-hidden rounded-3xl border border-[#EAE2F8] bg-white shadow-2xl`}
          >
            {/* Sticky Modal Header — Always Visible */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#EFE8FA] px-6 py-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F5EEFF] px-3 py-0.5 text-[11px] font-bold text-[#6C2BD9]">
                  <Sparkles className="h-3 w-3" />
                  PlayX 7-Day Buyer Protection
                </span>
                <h3 className="mt-1.5 font-display text-lg sm:text-xl font-extrabold text-[#0D0A13]">
                  {actionType === 'cancel'
                    ? 'Cancel Order'
                    : actionType === 'return'
                    ? 'Return Order & Get Full Refund'
                    : 'Replace with Same-Category Product'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActionType(null)}
                className="rounded-full p-1.5 text-[#6B5F6B] transition hover:bg-[#F6EFEE] hover:text-[#0D0A13]"
                aria-label="Close modal"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            {/* Scrollable Body — Fits Any Laptop Screen Cleanly */}
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
              {/* Preset Reasons for Return / Replace */}
              {(actionType === 'return' || actionType === 'replace') && (
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-[#0D0A13]">
                    1. Select Reason
                  </label>
                  <div className="space-y-1.5">
                    {(actionType === 'return' ? RETURN_REASONS : REPLACE_REASONS).map((r) => (
                      <label
                        key={r}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                          selectedPresetReason === r
                            ? 'border-[#6C2BD9] bg-[#FAF7FF] text-[#6C2BD9]'
                            : 'border-[#E1D6DA] text-[#0D0A13] hover:border-[#6C2BD9]/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="presetReason"
                          checked={selectedPresetReason === r}
                          onChange={() => setSelectedPresetReason(r)}
                          className="accent-[#6C2BD9]"
                        />
                        <span>{r}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* SAME-CATEGORY PRODUCT PICKER FOR REPLACEMENT */}
              {actionType === 'replace' && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wide text-[#0D0A13]">
                      2. Choose Replacement ({primaryItem?.categoryName || 'Same Category'} Only)
                    </label>
                    <span className="text-[11px] font-semibold text-[#6C2BD9]">
                      {sameCatProducts.length} options
                    </span>
                  </div>

                  {loadingCatProducts ? (
                    <div className="h-24 animate-pulse rounded-2xl bg-[#F6EFEE]" />
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {sameCatProducts.map((p) => {
                        const isSel = selectedReplaceProduct?.id === p.id;
                        const diff = Number(p.price) - origUnitPrice;
                        const isSameItem = p.id === primaryItem?.productId;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedReplaceProduct(p)}
                            className={`flex items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition-all ${
                              isSel
                                ? 'border-[#6C2BD9] bg-[#FAF7FF] shadow-sm'
                                : 'border-[#EAE2F8] bg-white hover:border-[#6C2BD9]/50'
                            }`}
                          >
                            <img
                              src={p.imageUrl}
                              alt={p.name}
                              className="h-12 w-12 shrink-0 rounded-xl bg-[#F4EEF6] p-1 object-contain"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-bold text-[#0D0A13]">{p.name}</p>
                              <p className="text-xs font-extrabold text-[#6C2BD9]">
                                {formatINR(p.price)}
                              </p>
                              <span
                                className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  isSameItem || diff === 0
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : diff > 0
                                    ? 'bg-purple-50 text-[#6C2BD9]'
                                    : 'bg-teal-50 text-teal-700'
                                }`}
                              >
                                {isSameItem
                                  ? 'Same Exact Item (₹0)'
                                  : diff === 0
                                  ? 'Even Swap (₹0)'
                                  : diff > 0
                                  ? `+${formatINR(diff)} Extra`
                                  : `Refund ${formatINR(Math.abs(diff))}`}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* SELECTED REPLACEMENT PRODUCT FULL DETAILS PREVIEW + PAYMENT ADJUSTMENT */}
                  {selectedReplaceProduct && (
                    <div className="mt-3.5 rounded-2xl border-2 border-[#D8C7F8] bg-[#FAF7FF] p-4 space-y-3">
                      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-start">
                        <img
                          src={selectedReplaceProduct.imageUrl}
                          alt={selectedReplaceProduct.name}
                          className="h-24 w-24 shrink-0 rounded-2xl border border-[#E6DDF5] bg-[#F4EEF6] p-1.5 object-contain shadow-sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded-full bg-[#6C2BD9] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                              {selectedReplaceProduct.brandName || 'PlayX'}
                            </span>
                            <Link
                              to={`/product/${selectedReplaceProduct.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6C2BD9] hover:underline"
                            >
                              <span>View Full Page</span>
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          </div>

                          <h4 className="mt-1.5 font-display text-sm sm:text-base font-extrabold text-[#0D0A13] leading-snug">
                            {selectedReplaceProduct.name}
                          </h4>

                          <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs">
                            <span className="inline-flex items-center gap-1 font-bold text-[#0D0A13]">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {Number(selectedReplaceProduct.rating || 4.8).toFixed(1)}
                              <span className="font-normal text-[#6B5F6B]">
                                ({selectedReplaceProduct.reviewCount || 120} reviews)
                              </span>
                            </span>
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              In Stock ({selectedReplaceProduct.stockQuantity} left)
                            </span>
                          </div>

                          {selectedReplaceProduct.description && (
                            <p className="mt-1.5 text-xs leading-relaxed text-[#4A414A]">
                              {selectedReplaceProduct.description}
                            </p>
                          )}

                          {selectedReplaceProduct.specifications && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {selectedReplaceProduct.specifications
                                .split('|')
                                .map((spec) => spec.trim())
                                .filter(Boolean)
                                .slice(0, 4)
                                .map((spec) => (
                                  <span
                                    key={spec}
                                    className="rounded-lg border border-[#E6DDF5] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#383244]"
                                  >
                                    {spec}
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Price Comparison & Payment Method Selection */}
                      <div className="border-t border-[#E6DDF5] pt-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#0D0A13]">
                          <span>
                            Paid: {formatINR(origUnitPrice)} &rarr; New:{' '}
                            <span className="text-[#6C2BD9]">
                              {formatINR(selectedReplaceProduct.price)}
                            </span>
                          </span>
                          {selectedPriceDiff > 0 ? (
                            <span className="rounded-full bg-[#6C2BD9] px-3 py-0.5 text-[11px] text-white">
                              Pay Extra +{formatINR(selectedPriceDiff)}
                            </span>
                          ) : selectedPriceDiff < 0 ? (
                            <span className="rounded-full bg-emerald-600 px-3 py-0.5 text-[11px] text-white">
                              Refund Balance {formatINR(Math.abs(selectedPriceDiff))}
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] text-emerald-800">
                              ₹0 Free Exact Swap
                            </span>
                          )}
                        </div>

                        {selectedPriceDiff > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setReplacePayMethod('COD')}
                              className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                                replacePayMethod === 'COD'
                                  ? 'border-[#6C2BD9] bg-[#6C2BD9] text-white'
                                  : 'border-[#DFD2F6] bg-white text-[#0D0A13]'
                              }`}
                            >
                              Pay Extra on Delivery (COD)
                            </button>
                            <button
                              type="button"
                              onClick={() => setReplacePayMethod('ONLINE')}
                              className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                                replacePayMethod === 'ONLINE'
                                  ? 'border-[#6C2BD9] bg-[#6C2BD9] text-white'
                                  : 'border-[#DFD2F6] bg-white text-[#0D0A13]'
                              }`}
                            >
                              Pay Online / UPI Now
                            </button>
                          </div>
                        )}
                        {selectedPriceDiff < 0 && (
                          <p className="mt-1.5 text-[11px] text-emerald-700">
                            Balance refund of {formatINR(Math.abs(selectedPriceDiff))} will be
                            credited to your original payment method once pickup is complete.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Refund Summary Box for Return */}
              {actionType === 'return' && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-800">
                  <p className="font-bold">Full Refund Summary: {formatINR(order.grandTotal)}</p>
                  <p className="mt-0.5">
                    Our courier partner will pick up the product from your address and refund{' '}
                    <strong>{formatINR(order.grandTotal)}</strong> directly to your{' '}
                    {order.paymentMethod === 'COD'
                      ? 'Bank / UPI account'
                      : 'original payment method'}
                    .
                  </p>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0D0A13]">
                  {actionType === 'cancel'
                    ? 'Cancellation Reason'
                    : 'Additional Comments (Optional)'}
                </label>
                <textarea
                  rows={2}
                  required={actionType === 'cancel'}
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder={
                    actionType === 'cancel'
                      ? 'Enter reason (e.g., Ordered by mistake...)'
                      : 'Any extra details for our support team...'
                  }
                  className="playx-input text-xs"
                />
              </div>
            </div>

            {/* Sticky Modal Footer — Always Visible & Clickable */}
            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#EFE8FA] bg-[#FAF7FF] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setActionType(null)}
                className="rounded-xl border border-[#DFD2F6] bg-white px-4 py-2 text-xs font-bold text-[#4A414A] transition hover:bg-[#F6EFEE]"
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary py-2.5 px-6 text-xs">
                {submitting
                  ? 'Processing...'
                  : actionType === 'return'
                  ? 'Confirm Return Request'
                  : actionType === 'replace'
                  ? 'Confirm Replacement'
                  : 'Confirm Cancellation'}
              </button>
            </div>
          </form>
        </div>,
          document.body
        )}
    </div>
  );
}
