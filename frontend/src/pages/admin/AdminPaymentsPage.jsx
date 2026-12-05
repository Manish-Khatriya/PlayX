import { useState, useEffect } from 'react';
import { CreditCard, CheckCircle2, Clock, XCircle } from 'lucide-react';
import api from '../../services/api';
import { formatINR, formatDateTime, getStatusBadgeStyle } from '../../utils/formatters';

export default function AdminPaymentsPage() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.get('/admin/orders')
      .then((res) => setOrders(res.data || []))
      .catch(() => setOrders([]));
  }, []);

  const paidTotal = orders
    .filter((o) => o.paymentStatus === 'PAID')
    .reduce((sum, o) => sum + Number(o.grandTotal || 0), 0);
  const pendingCount = orders.filter((o) => o.paymentStatus === 'PENDING').length;
  const failedCount = orders.filter((o) => o.paymentStatus === 'FAILED').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1F3A5F]">Payments &amp; Settlements</h1>
        <p className="text-sm text-[#6A789A]">
          Razorpay Test Mode transactions and Cash on Delivery ledger
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#6A789A]">
            <span>Verified Paid Volume</span>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#1F3A5F]">
            {formatINR(paidTotal)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#6A789A]">
            <span>Pending Payments</span>
            <Clock className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-amber-600">{pendingCount}</p>
        </div>
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#6A789A]">
            <span>Failed Attempts</span>
            <XCircle className="h-5 w-5 text-rose-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-rose-600">{failedCount}</p>
        </div>
      </div>

      {/* Mobile Payment Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {orders.map((o) => (
          <div
            key={o.id}
            className="rounded-2xl border border-[#E5ECF6] bg-white p-4 shadow-card space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm text-[#1F3A5F]">#{o.orderNumber}</p>
                <p className="text-xs text-[#222831] truncate">{o.customerName}</p>
              </div>
              <span className="font-display text-sm font-extrabold text-[#222831] shrink-0">
                {formatINR(o.grandTotal)}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5ECF6] pt-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F8FC] px-2.5 py-1 text-xs font-semibold text-[#1F3A5F]">
                <CreditCard className="h-3.5 w-3.5 text-[#5AA9E6]" />
                {o.paymentMethod}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(
                  o.paymentStatus
                )}`}
              >
                {o.paymentStatus}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#6A789A]">
              <span className="font-mono truncate max-w-[55%]">{o.razorpayPaymentId || 'COD'}</span>
              <span>{formatDateTime(o.createdAt)}</span>
            </div>
          </div>
        ))}
        {orders.length === 0 && (
          <div className="rounded-2xl border border-[#E5ECF6] bg-white py-10 text-center text-sm text-[#6A789A]">
            No payment transactions yet.
          </div>
        )}
      </div>

      {/* Desktop Payments Table (>= md) */}
      <div className="hidden md:block rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#E5ECF6] text-[11px] font-bold uppercase text-[#6A789A]">
              <th className="py-3">Order</th>
              <th className="py-3">Customer</th>
              <th className="py-3">Method</th>
              <th className="py-3">Razorpay Payment ID</th>
              <th className="py-3">Date</th>
              <th className="py-3">Status</th>
              <th className="py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5ECF6]">
            {orders.map((o) => (
              <tr key={o.id}>
                <td className="py-3.5 font-bold text-[#1F3A5F]">#{o.orderNumber}</td>
                <td className="py-3.5 text-[#222831]">{o.customerName}</td>
                <td className="py-3.5">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5F8FC] px-2.5 py-1 text-xs font-semibold text-[#1F3A5F]">
                    <CreditCard className="h-3.5 w-3.5 text-[#5AA9E6]" />
                    {o.paymentMethod}
                  </span>
                </td>
                <td className="py-3.5 font-mono text-xs text-[#6A789A]">
                  {o.razorpayPaymentId || '—'}
                </td>
                <td className="py-3.5 text-xs text-[#6A789A]">{formatDateTime(o.createdAt)}</td>
                <td className="py-3.5">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(
                      o.paymentStatus
                    )}`}
                  >
                    {o.paymentStatus}
                  </span>
                </td>
                <td className="py-3.5 text-right font-display font-bold text-[#222831]">
                  {formatINR(o.grandTotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && (
          <p className="py-10 text-center text-sm text-[#6A789A]">No payment transactions yet.</p>
        )}
      </div>
    </div>
  );
}
