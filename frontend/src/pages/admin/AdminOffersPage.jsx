import { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  Pencil,
  Power,
  Clock,
  Tag,
  Layers,
  Package,
  Globe,
  TicketPercent,
  UserCheck,
  ChevronDown,
  Check,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const FESTIVAL_THEMES = [
  { id: 'DIWALI', label: 'Diwali (Firecrackers)', emoji: '🎆', defaultTitle: 'Diwali Mega Gaming Sale' },
  { id: 'HOLI', label: 'Holi (Color Splash)', emoji: '🎨', defaultTitle: 'Holi Color Blast Deals' },
  { id: 'CHRISTMAS', label: 'Christmas (Snowfall)', emoji: '❄️', defaultTitle: 'Christmas Winter Drop' },
  { id: 'NEW_YEAR', label: 'New Year (Confetti)', emoji: '🎉', defaultTitle: 'New Year Level-Up Sale' },
  { id: 'INDEPENDENCE', label: 'Independence Day (Tricolor)', emoji: '🇮🇳', defaultTitle: 'Freedom Gaming Carnival' },
  { id: 'FLASH_SALE', label: 'Flash Deal (Neon Sparks)', emoji: '⚡', defaultTitle: 'Limited-Time Flash Sale' },
  { id: 'NONE', label: 'Clean Banner (No Animation)', emoji: '🏷️', defaultTitle: 'Special PlayX Offer' },
];

function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function getDefaultForm() {
  const now = new Date();
  const end = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  return {
    title: '',
    subtitle: '',
    discountPercent: 20,
    scopeType: 'ALL',
    targetCategoryId: '',
    targetProductId: '',
    festivalTheme: 'DIWALI',
    startTime: toLocalDateTimeInput(now),
    endTime: toLocalDateTimeInput(end),
    active: true,
  };
}

function getDefaultCouponForm() {
  return {
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: 10,
    minOrderAmount: 0,
    maxDiscount: 2000,
    newUsersOnly: false,
    oneTimePerUser: true,
    description: '',
    expiryDate: '',
    active: true,
  };
}

/**
 * Custom responsive select dropdown — stays strictly within card width on mobile & desktop.
 */
function AdminSelect({ value, onChange, options, placeholder = 'Select...' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const selected = options.find((o) => String(o.value) === String(value));

  return (
    <div ref={ref} className="relative w-full min-w-0">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="playx-input flex w-full items-center justify-between gap-2 text-left text-xs sm:text-sm"
      >
        <span className={`truncate ${selected ? 'text-playx-text font-medium' : 'text-playx-muted'}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-playx-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-playx-border bg-white dark:bg-[#19142B] p-1 shadow-[0_14px_34px_rgba(18,6,43,0.18)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.65)]">
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs sm:text-sm transition ${
                  isSelected
                    ? 'bg-[#6D28D9] text-white font-semibold'
                    : 'text-playx-text hover:bg-[#F5EEFF] dark:hover:bg-[#241C3D]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Mobile-safe Date + Time picker — avoids Chrome's wide datetime-local popup overflowing mobile screens.
 */
function SplitDateTimeInput({ value, onChange, required = false, allowClear = false }) {
  const datePart = value && value.includes('T') ? value.split('T')[0] : '';
  const timePart = value && value.includes('T') ? value.split('T')[1].slice(0, 5) : '';

  const handleDateChange = (newDate) => {
    if (!newDate) {
      onChange('');
      return;
    }
    onChange(`${newDate}T${timePart || '23:59'}`);
  };

  const handleTimeChange = (newTime) => {
    const fallbackDate = datePart || toLocalDateTimeInput(new Date()).split('T')[0];
    onChange(`${fallbackDate}T${newTime || '23:59'}`);
  };

  return (
    <div className="flex items-center gap-2 min-w-0">
      <div className="grid flex-1 grid-cols-2 gap-2 min-w-0">
        <input
          type="date"
          required={required}
          value={datePart}
          onChange={(e) => handleDateChange(e.target.value)}
          className="playx-input min-w-0 px-2.5 py-2 text-xs sm:text-sm"
        />
        <input
          type="time"
          required={required}
          value={timePart}
          onChange={(e) => handleTimeChange(e.target.value)}
          className="playx-input min-w-0 px-2.5 py-2 text-xs sm:text-sm"
        />
      </div>
      {allowClear && value && (
        <button
          type="button"
          onClick={() => onChange('')}
          title="Clear expiry"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-playx-border bg-white dark:bg-[#19142B] text-playx-muted hover:text-rose-500"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export default function AdminOffersPage() {
  const [activeTab, setActiveTab] = useState('offers');
  const [offers, setOffers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(getDefaultForm);
  const [couponForm, setCouponForm] = useState(getDefaultCouponForm);
  const [editingId, setEditingId] = useState(null);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savingCoupon, setSavingCoupon] = useState(false);
  const { showToast } = useToast();

  const loadAll = async () => {
    try {
      const [offRes, coupRes, catRes, prodRes] = await Promise.all([
        api.get('/admin/offers'),
        api.get('/admin/coupons'),
        api.get('/categories'),
        api.get('/products', { params: { size: 200 } }),
      ]);
      setOffers(offRes.data || []);
      setCoupons(coupRes.data || []);
      setCategories(catRes.data || []);
      setProducts(prodRes.data?.content || []);
    } catch {
      showToast('Failed to load offers & coupons', 'error');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const applyThemePreset = (theme) => {
    setForm((prev) => ({
      ...prev,
      festivalTheme: theme.id,
      title: prev.title.trim() ? prev.title : theme.defaultTitle,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Please enter an offer title', 'error');
      return;
    }
    if (form.scopeType === 'CATEGORY' && !form.targetCategoryId) {
      showToast('Please select a target category', 'error');
      return;
    }
    if (form.scopeType === 'PRODUCT' && !form.targetProductId) {
      showToast('Please select a target product', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        discountPercent: Number(form.discountPercent),
        scopeType: form.scopeType,
        targetCategoryId: form.scopeType === 'CATEGORY' ? Number(form.targetCategoryId) : null,
        targetProductId: form.scopeType === 'PRODUCT' ? Number(form.targetProductId) : null,
        festivalTheme: form.festivalTheme,
        startTime: form.startTime.length === 16 ? `${form.startTime}:00` : form.startTime,
        endTime: form.endTime.length === 16 ? `${form.endTime}:00` : form.endTime,
        active: form.active,
      };

      if (editingId) {
        await api.put(`/admin/offers/${editingId}`, payload);
        showToast('Offer updated successfully!', 'success');
      } else {
        await api.post('/admin/offers', payload);
        showToast('Festival / Flash offer published live!', 'success');
      }
      setEditingId(null);
      setForm(getDefaultForm());
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save offer', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (o) => {
    setEditingId(o.id);
    setForm({
      title: o.title || '',
      subtitle: o.subtitle || '',
      discountPercent: o.discountPercent || 15,
      scopeType: o.scopeType || 'ALL',
      targetCategoryId: o.targetCategoryId ? String(o.targetCategoryId) : '',
      targetProductId: o.targetProductId ? String(o.targetProductId) : '',
      festivalTheme: o.festivalTheme || 'FLASH_SALE',
      startTime: (o.startTime || '').slice(0, 16),
      endTime: (o.endTime || '').slice(0, 16),
      active: Boolean(o.active),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggle = async (id) => {
    try {
      await api.patch(`/admin/offers/${id}/toggle`);
      showToast('Offer status updated', 'info');
      loadAll();
    } catch {
      showToast('Could not toggle offer', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this offer permanently?')) return;
    try {
      await api.delete(`/admin/offers/${id}`);
      showToast('Offer deleted', 'info');
      loadAll();
    } catch {
      showToast('Failed to delete offer', 'error');
    }
  };

  const handleCouponSubmit = async (e) => {
    e.preventDefault();
    if (!couponForm.code.trim()) {
      showToast('Please enter a promo code', 'error');
      return;
    }
    setSavingCoupon(true);
    try {
      const payload = {
        code: couponForm.code.trim().toUpperCase(),
        discountType: couponForm.discountType,
        discountValue: Number(couponForm.discountValue),
        minOrderAmount: Number(couponForm.minOrderAmount || 0),
        maxDiscount: couponForm.maxDiscount ? Number(couponForm.maxDiscount) : null,
        newUsersOnly: Boolean(couponForm.newUsersOnly),
        oneTimePerUser: Boolean(couponForm.oneTimePerUser),
        description: couponForm.description.trim(),
        expiryDate: couponForm.expiryDate
          ? couponForm.expiryDate.length === 16
            ? `${couponForm.expiryDate}:00`
            : couponForm.expiryDate
          : null,
        active: couponForm.active,
      };
      if (editingCouponId) {
        await api.put(`/admin/coupons/${editingCouponId}`, payload);
        showToast('Promo code updated!', 'success');
      } else {
        await api.post('/admin/coupons', payload);
        showToast(`Promo code ${payload.code} created!`, 'success');
      }
      setEditingCouponId(null);
      setCouponForm(getDefaultCouponForm());
      loadAll();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save promo code', 'error');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleEditCoupon = (c) => {
    setEditingCouponId(c.id);
    setCouponForm({
      code: c.code || '',
      discountType: c.discountType || 'PERCENTAGE',
      discountValue: Number(c.discountValue || 10),
      minOrderAmount: Number(c.minOrderAmount || 0),
      maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : '',
      newUsersOnly: Boolean(c.newUsersOnly),
      oneTimePerUser: Boolean(c.oneTimePerUser),
      description: c.description || '',
      expiryDate: c.expiryDate ? String(c.expiryDate).slice(0, 16) : '',
      active: Boolean(c.active),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleCoupon = async (id) => {
    try {
      await api.patch(`/admin/coupons/${id}/toggle`);
      showToast('Promo code status updated', 'info');
      loadAll();
    } catch {
      showToast('Could not toggle promo code', 'error');
    }
  };

  const handleDeleteCoupon = async (id) => {
    if (!window.confirm('Delete this promo code permanently?')) return;
    try {
      await api.delete(`/admin/coupons/${id}`);
      showToast('Promo code deleted', 'info');
      loadAll();
    } catch {
      showToast('Failed to delete promo code', 'error');
    }
  };

  const getOfferState = (o) => {
    const now = new Date();
    const start = o.startTime ? new Date(o.startTime) : null;
    const end = o.endTime ? new Date(o.endTime) : null;
    if (!o.active) return { label: 'PAUSED', cls: 'bg-slate-100 text-slate-600 border-slate-200' };
    if (end && end <= now) return { label: 'EXPIRED', cls: 'bg-rose-50 text-rose-600 border-rose-200' };
    if (start && start > now) return { label: 'SCHEDULED', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    return { label: 'LIVE NOW', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1F3A5F]">
            Offers &amp; Promo Codes
          </h1>
          <p className="text-sm text-[#6A789A]">
            Manage timed festival/category/product offers and storefront promo codes (including New
            User offers).
          </p>
        </div>

        {/* Clean 2-Tab Switcher */}
        <div className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto rounded-xl border border-[#DCE5F2] dark:border-[#2A2242] bg-white dark:bg-[#13101E] p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('offers')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-bold transition-all ${
              activeTab === 'offers'
                ? 'bg-[#6D28D9] text-white shadow-sm'
                : 'text-[#6A789A] hover:text-[#1F3A5F]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Festival Offers ({offers.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('coupons')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-bold transition-all ${
              activeTab === 'coupons'
                ? 'bg-[#6D28D9] text-white shadow-sm'
                : 'text-[#6A789A] hover:text-[#1F3A5F]'
            }`}
          >
            <TicketPercent className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Promo Codes ({coupons.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'coupons' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Create / Edit Promo Code Form */}
          <div className="playx-card p-5 sm:p-6 lg:col-span-5 h-fit">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-playx-text">
                <TicketPercent className="h-4 w-4 text-playx-primary" />
                {editingCouponId ? 'Edit Promo Code' : 'Create Promo Code'}
              </h2>
              {editingCouponId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCouponId(null);
                    setCouponForm(getDefaultCouponForm());
                  }}
                  className="text-xs font-semibold text-playx-muted hover:text-playx-primary"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleCouponSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold">Promo Code *</label>
                <input
                  required
                  value={couponForm.code}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                  placeholder="e.g., PLAYXNEW20 or DIWALI15"
                  className="playx-input font-mono uppercase"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Short Description</label>
                <input
                  value={couponForm.description}
                  onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                  placeholder="e.g., Flat 20% OFF on all products"
                  className="playx-input"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-semibold">Discount Type *</label>
                  <AdminSelect
                    value={couponForm.discountType}
                    onChange={(val) => setCouponForm({ ...couponForm, discountType: val })}
                    options={[
                      { value: 'PERCENTAGE', label: 'Percentage (%)' },
                      { value: 'FLAT', label: 'Flat Amount (₹)' },
                    ]}
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-semibold">
                    {couponForm.discountType === 'PERCENTAGE' ? 'Discount (%) *' : 'Discount (₹) *'}
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max={couponForm.discountType === 'PERCENTAGE' ? 90 : 50000}
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                    className="playx-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-semibold">Min Order (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={couponForm.minOrderAmount}
                    onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })}
                    className="playx-input"
                  />
                </div>
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-semibold">Max Discount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={couponForm.maxDiscount}
                    onChange={(e) => setCouponForm({ ...couponForm, maxDiscount: e.target.value })}
                    className="playx-input"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Expiry Date &amp; Time (Optional)</label>
                <SplitDateTimeInput
                  value={couponForm.expiryDate}
                  onChange={(val) => setCouponForm({ ...couponForm, expiryDate: val })}
                  allowClear
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-playx-border bg-[#FAF7FF] dark:bg-[#181428] px-3 py-2 text-xs font-semibold text-playx-text">
                  <input
                    type="checkbox"
                    checked={couponForm.newUsersOnly}
                    onChange={(e) =>
                      setCouponForm({
                        ...couponForm,
                        newUsersOnly: e.target.checked,
                        oneTimePerUser: e.target.checked ? true : couponForm.oneTimePerUser,
                      })
                    }
                    className="h-4 w-4 rounded text-playx-primary"
                  />
                  <span>New Users Only (First Order Only)</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-playx-border bg-[#FAF7FF] dark:bg-[#181428] px-3 py-2 text-xs font-semibold text-playx-text">
                  <input
                    type="checkbox"
                    checked={couponForm.oneTimePerUser}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, oneTimePerUser: e.target.checked })
                    }
                    className="h-4 w-4 rounded text-playx-primary"
                  />
                  <span>One-Time Use Per Customer (No Reuse)</span>
                </label>
              </div>

              <button type="submit" disabled={savingCoupon} className="btn-primary w-full py-3">
                <Plus className="h-4 w-4" />
                {savingCoupon ? 'Saving...' : editingCouponId ? 'Update Promo Code' : 'Add Promo Code'}
              </button>
            </form>
          </div>

          {/* All Promo Codes List */}
          <div className="playx-card p-4 sm:p-6 lg:col-span-7">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-4">
              <h2 className="font-display text-base font-bold text-playx-text">
                All Promo Codes ({coupons.length})
              </h2>
              <span className="text-xs text-playx-muted">Applicable on all products in Cart</span>
            </div>

            <div className="space-y-3">
              {coupons.map((c) => {
                const expired = c.expiryDate && new Date(c.expiryDate) <= new Date();
                return (
                  <div
                    key={c.id}
                    className="rounded-2xl border border-playx-border bg-[#FAF7FF] dark:bg-[#181428] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-[#6D28D9] px-2.5 py-1 font-mono text-xs font-extrabold text-white">
                            {c.code}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              !c.active
                                ? 'bg-slate-100 text-slate-600 border-slate-200'
                                : expired
                                ? 'bg-rose-50 text-rose-600 border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {!c.active ? 'PAUSED' : expired ? 'EXPIRED' : 'ACTIVE'}
                          </span>
                          {c.newUsersOnly && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/35 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                              <UserCheck className="h-3 w-3" /> New Users Only
                            </span>
                          )}
                          {c.oneTimePerUser && (
                            <span className="rounded-full bg-purple-50 dark:bg-purple-500/15 border border-purple-200 dark:border-purple-500/35 px-2 py-0.5 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                              1x Per User
                            </span>
                          )}
                        </div>
                        {c.description && (
                          <p className="mt-1.5 text-xs text-playx-muted">{c.description}</p>
                        )}
                      </div>
                      <span className="font-display text-sm font-extrabold text-playx-primary shrink-0">
                        {c.discountType === 'PERCENTAGE'
                          ? `${Number(c.discountValue)}% OFF`
                          : `₹${Number(c.discountValue)} OFF`}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-playx-border/60 pt-2.5 text-[11px] text-playx-muted">
                      <span>
                        Min Order: ₹{Number(c.minOrderAmount || 0)}
                        {c.maxDiscount ? ` • Max Cap: ₹${Number(c.maxDiscount)}` : ''}
                      </span>
                      <div className="grid grid-cols-3 sm:flex items-center gap-1.5 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => handleToggleCoupon(c.id)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-playx-border bg-white px-2.5 py-1.5 text-xs font-semibold text-playx-text"
                        >
                          <Power className="h-3.5 w-3.5 shrink-0" />
                          <span>{c.active ? 'Pause' : 'Activate'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditCoupon(c)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-playx-border bg-white px-2.5 py-1.5 text-xs font-semibold text-playx-primary"
                        >
                          <Pencil className="h-3.5 w-3.5 shrink-0" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(c.id)}
                          className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create / Edit Offer Form */}
        <div className="playx-card p-5 sm:p-6 lg:col-span-5 h-fit">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-playx-text">
              <Sparkles className="h-4 w-4 text-playx-primary" />
              {editingId ? 'Edit Offer' : 'Create New Offer'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm(getDefaultForm());
                }}
                className="text-xs font-semibold text-playx-muted hover:text-playx-primary"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Quick Festival Theme Chips */}
          <div className="mt-4">
            <label className="mb-1.5 block text-xs font-semibold text-playx-text">
              Festival Theme &amp; Entrance Animation
            </label>
            <div className="flex flex-wrap gap-1.5">
              {FESTIVAL_THEMES.map((t) => {
                const selected = form.festivalTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => applyThemePreset(t)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                      selected
                        ? 'border-[#6D28D9] bg-[#6D28D9] text-white shadow-sm'
                        : 'border-playx-border bg-white text-playx-text hover:border-[#7C3AED]'
                    }`}
                  >
                    <span>{t.emoji}</span>
                    <span>{t.id.replace('_', ' ')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold">Offer Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Diwali Mega Gaming Sale"
                className="playx-input"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Short Subtitle / Tagline</label>
              <input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="e.g., Extra discount on Pro Gaming Gear!"
                className="playx-input"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold">Discount (%) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max="90"
                  value={form.discountPercent}
                  onChange={(e) => setForm({ ...form, discountPercent: e.target.value })}
                  className="playx-input"
                />
              </div>

              <div className="min-w-0">
                <label className="mb-1 block text-xs font-semibold">Apply Offer To *</label>
                <AdminSelect
                  value={form.scopeType}
                  onChange={(val) =>
                    setForm({
                      ...form,
                      scopeType: val,
                      targetCategoryId: '',
                      targetProductId: '',
                    })
                  }
                  options={[
                    { value: 'ALL', label: 'Entire Store' },
                    { value: 'CATEGORY', label: 'Specific Category' },
                    { value: 'PRODUCT', label: 'Specific Product' },
                  ]}
                />
              </div>
            </div>

            {form.scopeType === 'CATEGORY' && (
              <div>
                <label className="mb-1 block text-xs font-semibold">Select Category *</label>
                <AdminSelect
                  value={form.targetCategoryId}
                  onChange={(val) => setForm({ ...form, targetCategoryId: val })}
                  placeholder="-- Choose a Category --"
                  options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
                />
              </div>
            )}

            {form.scopeType === 'PRODUCT' && (
              <div>
                <label className="mb-1 block text-xs font-semibold">Select Product *</label>
                <AdminSelect
                  value={form.targetProductId}
                  onChange={(val) => setForm({ ...form, targetProductId: val })}
                  placeholder="-- Choose a Product --"
                  options={products.map((p) => ({
                    value: String(p.id),
                    label: `${p.name} (${p.brandName})`,
                  }))}
                />
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Start Date &amp; Time *</label>
                <SplitDateTimeInput
                  required
                  value={form.startTime}
                  onChange={(val) => setForm({ ...form, startTime: val })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Offer Ends At *</label>
                <SplitDateTimeInput
                  required
                  value={form.endTime}
                  onChange={(val) => setForm({ ...form, endTime: val })}
                />
              </div>
            </div>

            <button type="submit" disabled={saving} className="btn-primary w-full py-3">
              <Plus className="h-4 w-4" />
              {saving ? 'Saving...' : editingId ? 'Update Offer' : 'Publish Offer Live'}
            </button>
          </form>
        </div>

        {/* Active & Scheduled Offers List */}
        <div className="playx-card p-4 sm:p-6 lg:col-span-7">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-4">
            <h2 className="font-display text-base font-bold text-playx-text">
              All Store Offers ({offers.length})
            </h2>
            <span className="text-xs text-playx-muted">
              Live offers auto-appear on Storefront
            </span>
          </div>

          {offers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-playx-border py-12 px-4 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-playx-primary/60" />
              <p className="mt-2 font-display text-sm font-bold text-playx-text">
                No Festival or Flash Offers Yet
              </p>
              <p className="mt-1 text-xs text-playx-muted">
                Create a Diwali, Holi, or Flash Sale offer on the left — it will appear instantly on
                the storefront with a live countdown timer!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {offers.map((o) => {
                const state = getOfferState(o);
                const themeMeta =
                  FESTIVAL_THEMES.find((t) => t.id === o.festivalTheme) || FESTIVAL_THEMES[5];
                return (
                  <div
                    key={o.id}
                    className="rounded-2xl border border-playx-border bg-[#FAF7FF] dark:bg-[#181428] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base">{themeMeta.emoji}</span>
                          <p className="font-display text-sm font-bold text-playx-text">
                            {o.title}
                          </p>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${state.cls}`}
                          >
                            {state.label}
                          </span>
                        </div>
                        {o.subtitle && (
                          <p className="mt-1 text-xs text-playx-muted">{o.subtitle}</p>
                        )}
                      </div>
                      <span className="rounded-xl bg-[#6D28D9] px-3 py-1 font-display text-xs font-extrabold text-white shrink-0">
                        {o.discountPercent}% OFF
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-playx-muted">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#221B38] border border-playx-border px-2.5 py-1 font-semibold text-playx-text">
                        {o.scopeType === 'CATEGORY' ? (
                          <>
                            <Layers className="h-3.5 w-3.5 text-playx-primary" />
                            Category: {o.targetCategoryName}
                          </>
                        ) : o.scopeType === 'PRODUCT' ? (
                          <>
                            <Package className="h-3.5 w-3.5 text-playx-primary" />
                            Product: {o.targetProductName}
                          </>
                        ) : (
                          <>
                            <Globe className="h-3.5 w-3.5 text-playx-primary" />
                            Entire Store
                          </>
                        )}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-[#221B38] border border-playx-border px-2.5 py-1">
                        <Tag className="h-3 w-3 text-playx-primary" />
                        {themeMeta.label}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Ends: {o.endTime ? new Date(o.endTime).toLocaleString('en-IN') : '—'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 sm:flex sm:items-center sm:justify-end gap-2 border-t border-playx-border/60 pt-2.5">
                      <button
                        type="button"
                        onClick={() => handleToggle(o.id)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-playx-border bg-white px-2.5 py-1.5 text-xs font-semibold text-playx-text hover:border-playx-primary"
                      >
                        <Power className="h-3.5 w-3.5 shrink-0" />
                        <span>{o.active ? 'Pause' : 'Activate'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(o)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-playx-border bg-white px-2.5 py-1.5 text-xs font-semibold text-playx-primary"
                      >
                        <Pencil className="h-3.5 w-3.5 shrink-0" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(o.id)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
