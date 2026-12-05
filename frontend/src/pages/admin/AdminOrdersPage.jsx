import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertCircle, RefreshCw, RotateCcw } from 'lucide-react';
import api from '../../services/api';
import { formatINR, formatDate, getStatusBadgeStyle } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

const ORDER_STATUSES = [
  'ORDERED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'RETURN_REQUESTED',
  'RETURN_PICKUP_SCHEDULED',
  'RETURN_PICKED_UP',
  'RETURNED',
  'REPLACEMENT_REQUESTED',
  'REPLACEMENT_APPROVED',
  'REPLACEMENT_SHIPPED',
  'REPLACED',
  'CANCELLED',
];

const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [updatingId, setUpdatingId] = useState(null);
  const { showToast } = useToast();

  const loadOrders = async () => {
    try {
      const res = await api.get('/admin/orders');
      setOrders(res.data || []);
    } catch {
      showToast('Failed to load orders', 'error');
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handlePaymentStatusChange = async (orderId, newPaymentStatus) => {
    setUpdatingId(`pay-${orderId}`);
    try {
      await api.put(`/admin/orders/${orderId}/payment-status`, {
        paymentStatus: newPaymentStatus,
      });
      showToast(`Payment status updated to ${newPaymentStatus}`, 'success');
      await loadOrders();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update payment status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStatusChange = async (ord, newStatus) => {
    if (newStatus === 'DELIVERED' && ord.paymentStatus !== 'PAID') {
      showToast(
        'Please update Payment Status to PAID first before marking this order as DELIVERED!',
        'error'
      );
      return;
    }
    setUpdatingId(`ord-${ord.id}`);
    try {
      await api.put(`/admin/orders/${ord.id}/status`, { orderStatus: newStatus });
      showToast(`Order status updated to ${newStatus.replaceAll('_', ' ')}`, 'success');
      await loadOrders();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update order status', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1F3A5F]">Order Management</h1>
          <p className="text-sm text-[#64748B]">
            Manage deliveries, COD payments, and live Return / Replacement tracking steps.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Rule: Mark Payment PAID before DELIVERED</span>
        </div>
      </div>

      {/* Mobile & Tablet Order Management Cards (< lg) */}
      <div className="space-y-3.5 lg:hidden">
        {orders.map((ord) => {
          const isPaid = ord.paymentStatus === 'PAID';
          const isReturn = (ord.orderStatus || '').startsWith('RETURN');
          const isReplace = (ord.orderStatus || '').startsWith('REPLACE');
          return (
            <div
              key={ord.id}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    to={`/orders/${ord.id}`}
                    className="font-display text-sm font-bold text-[#1F3A5F] hover:text-[#5AA9E6] hover:underline"
                  >
                    #{ord.orderNumber || `PLX-${ord.id}`}
                  </Link>
                  <p className="mt-0.5 text-xs font-semibold text-[#1F3A5F] truncate">
                    {ord.customerName}
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">{ord.customerEmail}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display text-base font-extrabold text-[#1F3A5F]">
                    {formatINR(ord.grandTotal)}
                  </p>
                  <p className="text-[11px] text-[#64748B]">{formatDate(ord.createdAt)}</p>
                </div>
              </div>

              {(isReturn || isReplace) && (
                <div
                  className={`rounded-xl border p-2.5 text-[11px] ${
                    isReturn
                      ? 'border-amber-200 bg-amber-50 text-amber-900'
                      : 'border-purple-200 bg-purple-50 text-purple-900'
                  }`}
                >
                  <div className="flex items-center gap-1 font-bold">
                    {isReturn ? <RotateCcw className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" />}
                    <span>{isReturn ? 'Return Request' : 'Replacement Request'}</span>
                  </div>
                  {ord.actionReason && <p className="mt-0.5 opacity-90">Reason: {ord.actionReason}</p>}
                  {isReplace && ord.replacementProductName && (
                    <p className="mt-1 font-semibold">New Item: {ord.replacementProductName}</p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t border-[#E2E8F0] pt-3">
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Payment ({ord.paymentMethod})
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={ord.paymentStatus}
                      disabled={updatingId === `pay-${ord.id}`}
                      onChange={(e) => handlePaymentStatusChange(ord.id, e.target.value)}
                      className={`flex-1 rounded-lg border px-2.5 py-1.5 text-xs font-bold focus:outline-none ${getStatusBadgeStyle(
                        ord.paymentStatus
                      )}`}
                    >
                      {PAYMENT_STATUSES.map((ps) => (
                        <option key={ps} value={ps} className="bg-white text-[#1F3A5F]">
                          {ps}
                        </option>
                      ))}
                    </select>
                    {!isPaid && ord.paymentStatus !== 'REFUNDED' && (
                      <button
                        type="button"
                        disabled={updatingId === `pay-${ord.id}`}
                        onClick={() => handlePaymentStatusChange(ord.id, 'PAID')}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-sm shrink-0"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Paid
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Order Status
                  </label>
                  <select
                    value={ord.orderStatus}
                    disabled={updatingId === `ord-${ord.id}`}
                    onChange={(e) => handleStatusChange(ord, e.target.value)}
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white py-1.5 px-2.5 text-xs font-semibold text-[#1F3A5F] focus:border-[#5AA9E6] focus:outline-none"
                  >
                    {ORDER_STATUSES.map((s) => {
                      const locked = s === 'DELIVERED' && !isPaid;
                      return (
                        <option key={s} value={s} disabled={locked}>
                          {s.replaceAll('_', ' ')}
                          {locked ? ' (Mark Paid first)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            </div>
          );
        })}
        {orders.length === 0 && (
          <p className="rounded-2xl border border-[#E2E8F0] bg-white py-10 text-center text-sm text-[#64748B]">
            No orders found yet.
          </p>
        )}
      </div>

      {/* Desktop Orders Table (>= lg) */}
      <div className="hidden lg:block rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#E2E8F0] text-xs uppercase text-[#64748B]">
              <th className="py-3 pr-3">Order ID</th>
              <th className="py-3 pr-3">Customer &amp; Request</th>
              <th className="py-3 pr-3">Date</th>
              <th className="py-3 pr-3">Payment Status</th>
              <th className="py-3 pr-3">Total</th>
              <th className="py-3">Live Fulfillment / Return / Replace</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {orders.map((ord) => {
              const isPaid = ord.paymentStatus === 'PAID';
              const isReturn = (ord.orderStatus || '').startsWith('RETURN');
              const isReplace = (ord.orderStatus || '').startsWith('REPLACE');

              return (
                <tr key={ord.id} className="hover:bg-[#F8FAFC] transition-colors align-top">
                  <td className="py-3.5 pr-3 font-bold text-[#1F3A5F] whitespace-nowrap">
                    <Link to={`/orders/${ord.id}`} className="hover:text-[#5AA9E6] hover:underline">
                      #{ord.orderNumber || `PLX-${ord.id}`}
                    </Link>
                  </td>
                  <td className="py-3.5 pr-3">
                    <p className="font-semibold text-[#1F3A5F]">{ord.customerName}</p>
                    <p className="text-xs text-[#64748B]">{ord.customerEmail}</p>

                    {/* Live Return / Replacement Details for Admin */}
                    {(isReturn || isReplace) && (
                      <div
                        className={`mt-2 rounded-xl border p-2.5 text-[11px] ${
                          isReturn
                            ? 'border-amber-200 bg-amber-50 text-amber-900'
                            : 'border-purple-200 bg-purple-50 text-purple-900'
                        }`}
                      >
                        <div className="flex items-center gap-1 font-bold">
                          {isReturn ? (
                            <RotateCcw className="h-3.5 w-3.5" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                          )}
                          <span>{isReturn ? 'Return Request' : 'Replacement Request'}</span>
                        </div>
                        {ord.actionReason && (
                          <p className="mt-0.5 text-[11px] opacity-90">Reason: {ord.actionReason}</p>
                        )}
                        {isReplace && ord.replacementProductName && (
                          <p className="mt-1 font-semibold">
                            New Item: {ord.replacementProductName}
                            {Number(ord.replacementPriceDiff || 0) > 0 && (
                              <span className="ml-1 text-purple-700">
                                (+{formatINR(ord.replacementPriceDiff)}{' '}
                                {ord.replacementPaymentStatus === 'EXTRA_PAID' ? 'PAID' : 'DUE'})
                              </span>
                            )}
                            {Number(ord.replacementPriceDiff || 0) < 0 && (
                              <span className="ml-1 text-emerald-700">
                                (Refund {formatINR(Math.abs(Number(ord.replacementPriceDiff)))}{' '}
                                {ord.replacementPaymentStatus})
                              </span>
                            )}
                          </p>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 pr-3 text-[#64748B] whitespace-nowrap">
                    {formatDate(ord.createdAt)}
                  </td>
                  <td className="py-3.5 pr-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-bold text-[#1F3A5F]">
                        {ord.paymentMethod}
                      </span>
                      <select
                        value={ord.paymentStatus}
                        disabled={updatingId === `pay-${ord.id}`}
                        onChange={(e) => handlePaymentStatusChange(ord.id, e.target.value)}
                        className={`rounded-lg border px-2.5 py-1 text-xs font-bold focus:outline-none ${getStatusBadgeStyle(
                          ord.paymentStatus
                        )}`}
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps} className="bg-white text-[#1F3A5F]">
                            {ps}
                          </option>
                        ))}
                      </select>
                      {!isPaid && ord.paymentStatus !== 'REFUNDED' && (
                        <button
                          type="button"
                          disabled={updatingId === `pay-${ord.id}`}
                          onClick={() => handlePaymentStatusChange(ord.id, 'PAID')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Paid
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 pr-3 font-bold text-[#1F3A5F] whitespace-nowrap">
                    {formatINR(ord.grandTotal)}
                  </td>
                  <td className="py-3.5">
                    <select
                      value={ord.orderStatus}
                      disabled={updatingId === `ord-${ord.id}`}
                      onChange={(e) => handleStatusChange(ord, e.target.value)}
                      className="rounded-lg border border-[#CBD5E1] bg-white py-1.5 px-3 text-xs font-semibold text-[#1F3A5F] focus:border-[#5AA9E6] focus:outline-none"
                    >
                      {ORDER_STATUSES.map((s) => {
                        const locked = s === 'DELIVERED' && !isPaid;
                        return (
                          <option key={s} value={s} disabled={locked}>
                            {s.replaceAll('_', ' ')}
                            {locked ? ' (Mark Paid first)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {orders.length === 0 && (
          <p className="py-10 text-center text-sm text-[#64748B]">No orders found yet.</p>
        )}
      </div>
    </div>
  );
}
