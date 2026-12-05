import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, X, AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import { formatINR, formatDate } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const { showToast } = useToast();

  const loadCustomers = () => {
    api.get('/admin/customers')
      .then((res) => setCustomers(res.data || []))
      .catch(() => setCustomers([]));
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/admin/customers/${deleteTarget.id}`);
      showToast(`Customer "${deleteTarget.fullName}" permanently deleted`, 'success');
      setCustomers((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to delete customer', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-playx-text">Customer Management</h1>
        <p className="text-sm text-playx-muted">Registered gamers and their lifetime order summary</p>
      </div>

      {/* Mobile Customer Cards (< md) */}
      <div className="space-y-3 md:hidden">
        {customers.map((c) => (
          <div key={c.id} className="playx-card p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6D28D9] text-sm font-bold text-white">
                  {c.fullName?.charAt(0)?.toUpperCase() || 'U'}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-playx-text truncate">{c.fullName}</p>
                  <p className="text-xs text-playx-muted truncate">{c.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(c)}
                className="inline-flex items-center gap-1 rounded-xl border border-red-200 dark:border-rose-500/40 bg-red-50 dark:bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-red-600 dark:text-rose-300 shrink-0"
                title="Permanently delete customer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#FAF7FF] dark:bg-[#181428] p-2.5 text-center text-xs">
              <div>
                <p className="text-[10px] text-playx-muted">Orders</p>
                <p className="font-bold text-playx-text">{c.orderCount}</p>
              </div>
              <div>
                <p className="text-[10px] text-playx-muted">Spent</p>
                <p className="font-bold text-playx-primary">{formatINR(c.totalSpent)}</p>
              </div>
              <div>
                <p className="text-[10px] text-playx-muted">Joined</p>
                <p className="font-semibold text-playx-text">{formatDate(c.createdAt)}</p>
              </div>
            </div>
          </div>
        ))}
        {customers.length === 0 && (
          <div className="playx-card py-10 text-center text-sm text-playx-muted">
            No customers registered yet.
          </div>
        )}
      </div>

      {/* Desktop Customer Table (>= md) */}
      <div className="hidden md:block playx-card p-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-playx-border text-xs uppercase text-playx-muted">
              <th className="py-3">Customer</th>
              <th className="py-3">Phone</th>
              <th className="py-3">Joined</th>
              <th className="py-3">Orders</th>
              <th className="py-3 text-right">Total Spent</th>
              <th className="py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-playx-border/60">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="py-3.5">
                  <p className="font-semibold text-playx-text">{c.fullName}</p>
                  <p className="text-xs text-playx-muted">{c.email}</p>
                </td>
                <td className="py-3.5 text-playx-muted">{c.phone || '—'}</td>
                <td className="py-3.5 text-playx-muted">{formatDate(c.createdAt)}</td>
                <td className="py-3.5 font-semibold text-playx-text">{c.orderCount}</td>
                <td className="py-3.5 text-right font-bold text-playx-primary">
                  {formatINR(c.totalSpent)}
                </td>
                <td className="py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(c)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                    title="Permanently delete customer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {customers.length === 0 && (
          <p className="py-10 text-center text-sm text-playx-muted">No customers registered yet.</p>
        )}
      </div>

      {deleteTarget &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/45 p-4 backdrop-blur-md">
            <div className="w-full max-w-md rounded-2xl border border-playx-border bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 dark:bg-rose-500/20 text-red-600 dark:text-rose-400">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold text-playx-text">
                      Delete Customer Permanently?
                    </h2>
                    <p className="text-xs text-playx-muted truncate">{deleteTarget.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => !deleting && setDeleteTarget(null)}
                  className="rounded-lg p-1 text-playx-muted hover:bg-playx-ice"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-4 text-sm text-playx-muted">
                This will permanently remove <span className="font-semibold text-playx-text">{deleteTarget.fullName}</span> along with all their orders, cart, wishlist, addresses, and reviews. They can sign up again later using the same email.
              </p>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteTarget(null)}
                  className="btn-ghost px-4 py-2 text-sm disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleConfirmDelete}
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  {deleting ? 'Deleting...' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
