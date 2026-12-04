import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Heart,
  MapPin,
  Settings,
  CreditCard,
  LogOut,
  ShoppingBag,
  IndianRupee,
  ArrowRight,
  Trash2,
  Lock,
  Eye,
  EyeOff,
  FileDown,
  XCircle,
  RotateCcw,
  RefreshCw,
  Calendar,
  Plus,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import {
  formatINR,
  formatDate,
  formatShortDate,
  getOrderTimelineDates,
  getStatusBadgeStyle,
  downloadOrderInvoicePdf,
} from '../utils/formatters';

export default function UserDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'dashboard');
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '' });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [changingPass, setChangingPass] = useState(false);
  const [orderModal, setOrderModal] = useState(null); // { orderId, type }
  const [actionReason, setActionReason] = useState('');
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    fullName: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: true,
  });
  const { user, logout, refreshProfile } = useAuth();
  const { items: wishlistItems } = useWishlist();
  const { showToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  useEffect(() => {
    if (user) {
      setProfileForm({ fullName: user.fullName || '', phone: user.phone || '' });
    }
  }, [user]);

  useEffect(() => {
    const loadAccountData = async () => {
      const [ordResult, addrResult] = await Promise.allSettled([
        api.get('/orders'),
        api.get('/addresses'),
      ]);
      if (ordResult.status === 'fulfilled') {
        setOrders(ordResult.value.data || []);
      }
      if (addrResult.status === 'fulfilled') {
        setAddresses(addrResult.value.data || []);
      }
    };
    loadAccountData();
  }, [activeTab]);

  const totalSpent = orders
    .filter((o) => o.paymentStatus === 'PAID' || o.orderStatus !== 'CANCELLED')
    .reduce((sum, o) => sum + Number(o.grandTotal || 0), 0);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/profile', profileForm);
      await refreshProfile();
      showToast('Profile updated successfully!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword.length < 6) {
      showToast('New password must be at least 6 characters', 'error');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      showToast('New passwords do not match', 'error');
      return;
    }
    setChangingPass(true);
    try {
      const res = await api.put('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      showToast(res.data?.message || 'Password updated successfully!', 'success');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not change password', 'error');
    } finally {
      setChangingPass(false);
    }
  };

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    if (
      !newAddress.fullName.trim() ||
      !newAddress.phone.trim() ||
      !newAddress.street.trim() ||
      !newAddress.city.trim() ||
      !newAddress.state.trim() ||
      !newAddress.postalCode.trim()
    ) {
      showToast('Please fill all required address fields', 'error');
      return;
    }
    setSavingAddress(true);
    try {
      const res = await api.post('/addresses', newAddress);
      setAddresses((prev) => [...prev, res.data]);
      setNewAddress({
        fullName: user?.fullName || '',
        phone: user?.phone || '',
        street: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
        isDefault: false,
      });
      setShowAddAddress(false);
      showToast('Address added successfully!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save address', 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/addresses/${id}`);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address removed', 'info');
    } catch {
      showToast('Could not delete address', 'error');
    }
  };

  const handleOrderActionSubmit = async (e) => {
    e.preventDefault();
    if (!orderModal) return;
    try {
      const res = await api.post(`/orders/${orderModal.orderId}/${orderModal.type}`, {
        reason: actionReason,
      });
      setOrders((prev) => prev.map((o) => (o.id === res.data.id ? res.data : o)));
      setOrderModal(null);
      setActionReason('');
      showToast('Order request submitted successfully!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed', 'error');
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'orders', label: 'My Orders', icon: Package },
    { id: 'wishlist', label: 'Wishlist', icon: Heart },
    { id: 'addresses', label: 'Saved Addresses', icon: MapPin },
    { id: 'payments', label: 'Payment History', icon: CreditCard },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 xl:px-12">
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left Sidebar */}
        <aside className="lg:col-span-3">
          <div className="playx-card p-5">
            <div className="flex items-center gap-3 border-b border-playx-border/60 pb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-playx-primary font-display text-lg font-bold text-white">
                {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-playx-text">
                  {user?.fullName}
                </p>
                <p className="truncate text-xs text-playx-muted">{user?.email}</p>
              </div>
            </div>

            <nav className="mt-4 grid grid-cols-2 gap-2 lg:flex lg:flex-col lg:space-y-1 lg:gap-0">
              {navItems.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => switchTab(id)}
                  className={`flex w-full items-center gap-2 lg:gap-3 rounded-xl border lg:border-0 px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors ${
                    activeTab === id
                      ? 'border-[#6D28D9]/40 dark:border-[#7C3AED]/60 bg-playx-ice dark:bg-[#231B3D] text-playx-primary dark:text-[#C4B5FD] font-semibold'
                      : 'border-playx-border/70 dark:border-[#26203A] text-playx-muted hover:bg-playx-ice/60 dark:hover:bg-[#1E1833] hover:text-playx-text dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="col-span-2 lg:col-span-1 flex w-full items-center justify-center lg:justify-start gap-2 lg:gap-3 rounded-xl border border-rose-200/70 dark:border-rose-500/25 lg:border-0 px-3 py-2.5 text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        </aside>

        {/* Right Content Area */}
        <div className="lg:col-span-9">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold text-playx-text">
                  Welcome Back, {user?.fullName?.split(' ')[0]}!
                </h1>
                <p className="text-sm text-playx-muted">
                  Here&apos;s what&apos;s happening with your PlayX account.
                </p>
              </div>

              {/* 3 Stat Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="playx-card p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-playx-muted">
                    <ShoppingBag className="h-4 w-4 text-playx-primary" />
                    Total Orders
                  </div>
                  <p className="mt-2 font-display text-3xl font-extrabold text-playx-text">
                    {orders.length}
                  </p>
                </div>

                <div className="playx-card p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-playx-muted">
                    <Heart className="h-4 w-4 text-rose-500" />
                    Wishlist Items
                  </div>
                  <p className="mt-2 font-display text-3xl font-extrabold text-playx-text">
                    {wishlistItems.length}
                  </p>
                </div>

                <div className="playx-card p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-playx-muted">
                    <IndianRupee className="h-4 w-4 text-emerald-600" />
                    Total Spent
                  </div>
                  <p className="mt-2 font-display text-3xl font-extrabold text-playx-primary">
                    {formatINR(totalSpent)}
                  </p>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="playx-card p-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-playx-text">Recent Orders</h2>
                  <button
                    onClick={() => switchTab('orders')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-playx-primary hover:underline"
                  >
                    View All <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p className="mt-4 text-sm text-playx-muted">
                    You haven&apos;t placed any orders yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {orders.slice(0, 4).map((ord) => {
                      const firstItem = ord.items?.[0];
                      const extraCount = (ord.items?.length || 1) - 1;
                      return (
                        <Link
                          key={ord.id}
                          to={`/orders/${ord.id}`}
                          className="group flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 rounded-2xl border border-[#EAE2F8] dark:border-[#2A2242] bg-[#FAF7FF] dark:bg-[#181428] p-3.5 transition-all hover:border-[#7C3AED] dark:hover:border-[#7C3AED] hover:bg-white dark:hover:bg-[#1E1833] hover:shadow-sm"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F4EEF6] p-1.5">
                              {firstItem?.productImage ? (
                                <img
                                  src={firstItem.productImage}
                                  alt={firstItem.productName || 'Order item'}
                                  className="h-full w-full object-contain mix-blend-multiply"
                                />
                              ) : (
                                <Package className="h-5 w-5 text-[#6D28D9]" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-md bg-[#EFE6FA] dark:bg-[#271F45] px-2 py-0.5 font-mono text-[11px] font-bold text-[#6D28D9] dark:text-[#C4B5FD]">
                                  #{ord.orderNumber || `PLX-${ord.id}`}
                                </span>
                                <span className="text-[11px] text-playx-muted">
                                  {formatDate(ord.createdAt)}
                                </span>
                              </div>
                              <p className="mt-1 truncate font-display text-sm font-bold text-playx-text group-hover:text-playx-primary transition-colors">
                                {firstItem?.productName || `Order #${ord.orderNumber || `PLX-${ord.id}`}`}
                                {extraCount > 0 && (
                                  <span className="ml-1.5 text-xs font-medium text-playx-muted">
                                    +{extraCount} more
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0 ml-auto">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${getStatusBadgeStyle(
                                ord.orderStatus
                              )}`}
                            >
                              {ord.orderStatus}
                            </span>
                            <span className="font-display text-base font-extrabold text-playx-text">
                              {formatINR(ord.grandTotal)}
                            </span>
                            <ArrowRight className="h-4 w-4 text-playx-muted transition-transform group-hover:translate-x-0.5 group-hover:text-playx-primary" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="playx-card p-6">
              <h2 className="font-display text-xl font-bold text-playx-text">My Orders</h2>
              {orders.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm text-playx-muted">No orders found yet.</p>
                  <Link to="/shop" className="btn-primary mt-4">
                    Start Shopping
                  </Link>
                </div>
              ) : (
                <div className="mt-5 space-y-4">
                  {orders.map((ord) => {
                    const st = (ord.orderStatus || '').toUpperCase();
                    const dates = getOrderTimelineDates(ord);
                    let dateLabel = '';
                    let dateTone = 'text-[#6C2BD9]';
                    if (dates && st !== 'CANCELLED') {
                      if (st.startsWith('RETURN')) {
                        dateLabel =
                          st === 'RETURNED'
                            ? `Refunded on ${formatShortDate(dates.expectedRefundDate)}`
                            : `Exp. Refund by ${formatShortDate(dates.expectedRefundDate)}`;
                        dateTone = st === 'RETURNED' ? 'text-emerald-700' : 'text-amber-700';
                      } else if (st.startsWith('REPLACE')) {
                        dateLabel =
                          st === 'REPLACED'
                            ? `Replaced on ${formatShortDate(dates.expectedReplaceDate)}`
                            : `Exp. Replacement by ${formatShortDate(dates.expectedReplaceDate)}`;
                        dateTone = st === 'REPLACED' ? 'text-emerald-700' : 'text-[#6C2BD9]';
                      } else if (st === 'DELIVERED') {
                        dateLabel = `Delivered on ${formatShortDate(dates.expectedDeliveryDate)}`;
                        dateTone = 'text-emerald-700';
                      } else {
                        dateLabel = `Exp. Delivery by ${formatShortDate(dates.expectedDeliveryDate)}`;
                      }
                    }
                    return (
                    <div
                      key={ord.id}
                      className="rounded-2xl border border-playx-border/80 dark:border-[#2A2242] bg-playx-white dark:bg-[#181426] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-playx-border/50 pb-3">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-display text-sm font-bold text-playx-text">
                            #{ord.orderNumber || `PLX-${ord.id}`}
                          </span>
                          <span className="text-xs text-playx-muted">
                            Placed on {formatDate(ord.createdAt)}
                          </span>
                          {dateLabel && (
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-semibold ${dateTone}`}
                            >
                              <Calendar className="h-3.5 w-3.5" />
                              {dateLabel}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(
                              ord.paymentStatus
                            )}`}
                          >
                            {ord.paymentStatus}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(
                              ord.orderStatus
                            )}`}
                          >
                            {ord.orderStatus}
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-sm font-bold text-playx-primary">
                          Total: {formatINR(ord.grandTotal)}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            onClick={() => downloadOrderInvoicePdf(ord.id, ord.orderNumber)}
                            className="btn-ghost py-1.5 px-3 text-xs"
                          >
                            <FileDown className="h-3.5 w-3.5 text-playx-primary" />
                            Invoice PDF
                          </button>
                          {['ORDERED', 'SHIPPED'].includes((ord.orderStatus || '').toUpperCase()) && (
                            <button
                              onClick={() => setOrderModal({ orderId: ord.id, type: 'cancel' })}
                              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/25"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Cancel
                            </button>
                          )}
                          {(ord.orderStatus || '').toUpperCase() === 'DELIVERED' && (
                            <>
                              <Link
                                to={`/orders/${ord.id}?action=replace`}
                                className="inline-flex items-center gap-1 rounded-xl border border-[#DFD2F6] bg-[#FAF7FF] px-3 py-1.5 text-xs font-semibold text-[#6C2BD9] hover:bg-[#EFE5FF]"
                              >
                                <RefreshCw className="h-3.5 w-3.5" /> Replace
                              </Link>
                              <Link
                                to={`/orders/${ord.id}?action=return`}
                                className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                              >
                                <RotateCcw className="h-3.5 w-3.5" /> Return
                              </Link>
                            </>
                          )}
                          <Link
                            to={`/orders/${ord.id}`}
                            className="btn-secondary py-1.5 px-3.5 text-xs"
                          >
                            Track &amp; Details
                          </Link>
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div className="playx-card p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-playx-text">Saved Wishlist</h2>
                <Link to="/wishlist" className="text-xs font-semibold text-playx-primary hover:underline">
                  Open Full Wishlist
                </Link>
              </div>
              {wishlistItems.length === 0 ? (
                <p className="mt-4 text-sm text-playx-muted">No items saved in your wishlist.</p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {wishlistItems.map((w) => (
                    <Link
                      key={w.id}
                      to={`/product/${w.product.id}`}
                      className="flex items-center gap-3 rounded-xl border border-playx-border/70 p-3 hover:border-playx-primary"
                    >
                      <img
                        src={w.product.imageUrl}
                        alt={w.product.name}
                        className="h-14 w-14 rounded-lg bg-playx-ice object-contain p-1"
                      />
                      <div>
                        <p className="text-sm font-bold text-playx-text">{w.product.name}</p>
                        <p className="text-xs font-semibold text-playx-primary">
                          {formatINR(w.product.price)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="playx-card p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-playx-text">Saved Addresses</h2>
                  <p className="text-xs text-playx-muted mt-0.5">
                    Add and manage your delivery addresses anytime for faster checkout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!showAddAddress && !newAddress.fullName) {
                      setNewAddress((prev) => ({
                        ...prev,
                        fullName: user?.fullName || '',
                        phone: user?.phone || '',
                      }));
                    }
                    setShowAddAddress((prev) => !prev);
                  }}
                  className={showAddAddress ? 'btn-ghost px-4 py-2 text-xs' : 'btn-primary px-4 py-2 text-xs'}
                >
                  {showAddAddress ? (
                    <>
                      <X className="h-4 w-4" /> Cancel
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" /> Add New Address
                    </>
                  )}
                </button>
              </div>

              {showAddAddress && (
                <form
                  onSubmit={handleSaveNewAddress}
                  className="rounded-2xl border border-playx-primary/25 bg-playx-ice/50 p-5 space-y-4"
                >
                  <h3 className="font-display text-sm font-bold text-playx-text">
                    New Delivery Address
                  </h3>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-playx-text">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.fullName}
                        onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                        placeholder="Recipient full name"
                        className="playx-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-playx-text">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        required
                        value={newAddress.phone}
                        onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                        placeholder="10-digit mobile number"
                        className="playx-input"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-playx-text">
                        Street / House No. / Landmark *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.street}
                        onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                        placeholder="Flat / Building / Street / Area"
                        className="playx-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-playx-text">
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.city}
                        onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                        placeholder="e.g. Bengaluru"
                        className="playx-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-playx-text">
                        State *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.state}
                        onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                        placeholder="e.g. Karnataka"
                        className="playx-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-playx-text">
                        PIN / Postal Code *
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddress.postalCode}
                        onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                        placeholder="e.g. 560076"
                        className="playx-input"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-playx-text">
                        Country
                      </label>
                      <input
                        type="text"
                        value={newAddress.country}
                        onChange={(e) => setNewAddress({ ...newAddress, country: e.target.value })}
                        className="playx-input"
                      />
                    </div>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-playx-text">
                    <input
                      type="checkbox"
                      checked={Boolean(newAddress.isDefault)}
                      onChange={(e) => setNewAddress({ ...newAddress, isDefault: e.target.checked })}
                      className="h-4 w-4 rounded border-playx-border text-playx-primary focus:ring-playx-primary"
                    />
                    Set as default shipping address
                  </label>

                  <div className="flex flex-wrap justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddAddress(false)}
                      className="btn-ghost px-4 py-2 text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingAddress}
                      className="btn-primary px-5 py-2 text-xs"
                    >
                      {savingAddress ? 'Saving...' : 'Save Address'}
                    </button>
                  </div>
                </form>
              )}

              {addresses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-playx-border p-8 text-center">
                  <MapPin className="mx-auto h-8 w-8 text-playx-primary/60" />
                  <p className="mt-2 text-sm font-semibold text-playx-text">No saved addresses yet</p>
                  <p className="mt-1 text-xs text-playx-muted">
                    Add your home or office address once and use it across all future orders.
                  </p>
                  {!showAddAddress && (
                    <button
                      type="button"
                      onClick={() => setShowAddAddress(true)}
                      className="btn-primary mt-4 px-5 py-2 text-xs"
                    >
                      <Plus className="h-4 w-4" /> Add Your First Address
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="flex items-start justify-between rounded-2xl border border-playx-border/80 bg-playx-white p-4 hover:border-playx-primary/40 transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-playx-text">{addr.fullName}</p>
                          {addr.isDefault && (
                            <span className="rounded-full bg-playx-ice px-2 py-0.5 text-[10px] font-bold text-playx-primary">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-playx-muted">
                          {addr.street}, {addr.city}, {addr.state} - {addr.postalCode}
                        </p>
                        <p className="mt-1 text-xs font-medium text-playx-deep">{addr.phone}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="rounded-lg p-1.5 text-playx-muted hover:bg-rose-50 hover:text-rose-500"
                        title="Delete address"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'payments' && (
            <div className="playx-card p-6">
              <h2 className="font-display text-xl font-bold text-playx-text">Payment History</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-playx-border text-xs uppercase text-playx-muted">
                      <th className="py-3">Order</th>
                      <th className="py-3">Date</th>
                      <th className="py-3">Method</th>
                      <th className="py-3">Status</th>
                      <th className="py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-playx-border/60">
                    {orders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-3 font-semibold text-playx-text">
                          #{ord.orderNumber || `PLX-${ord.id}`}
                        </td>
                        <td className="py-3 text-playx-muted">{formatDate(ord.createdAt)}</td>
                        <td className="py-3 text-playx-muted">{ord.paymentMethod || 'RAZORPAY'}</td>
                        <td className="py-3">
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(
                              ord.paymentStatus
                            )}`}
                          >
                            {ord.paymentStatus}
                          </span>
                        </td>
                        <td className="py-3 text-right font-bold text-playx-text">
                          {formatINR(ord.grandTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {orders.length === 0 && (
                  <p className="py-6 text-center text-sm text-playx-muted">No payments recorded yet.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="playx-card p-6">
                <h2 className="font-display text-xl font-bold text-playx-text">Account Profile</h2>
                <form onSubmit={handleUpdateProfile} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={profileForm.fullName}
                      onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                      className="playx-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="playx-input bg-playx-ice/70 text-playx-muted"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="playx-input"
                    />
                  </div>
                  <button type="submit" className="btn-primary">
                    Save Changes
                  </button>
                </form>
              </div>

              {/* Set / Change New Password */}
              <div className="playx-card p-6">
                <div className="flex items-center gap-2">
                  <Lock className="h-5 w-5 text-playx-primary" />
                  <h2 className="font-display text-xl font-bold text-playx-text">
                    Set New Password
                  </h2>
                </div>
                <p className="mt-1 text-xs text-playx-muted">
                  Update your account password securely (BCrypt encrypted).
                </p>
                <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                      Current Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        value={passwordForm.currentPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, currentPassword: e.target.value })
                        }
                        placeholder="Enter current password"
                        className="playx-input pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-playx-muted"
                      >
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                      New Password
                    </label>
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                      }
                      placeholder="Minimum 6 characters"
                      className="playx-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                      Confirm New Password
                    </label>
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                      }
                      placeholder="Re-enter new password"
                      className="playx-input"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button type="submit" disabled={changingPass} className="btn-primary">
                      {changingPass ? 'Updating...' : 'Update Password'}
                    </button>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-playx-primary hover:underline"
                    >
                      Forgot current password?
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Cancel / Replace / Return Modal — Portal to document.body so it ALWAYS centers on top of everything */}
      {orderModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#0D0A13]/60 p-4 backdrop-blur-sm"
            onClick={() => {
              setOrderModal(null);
              setActionReason('');
            }}
          >
            <form
              onSubmit={handleOrderActionSubmit}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border border-[#EAE2F8] bg-white p-6 shadow-[0_24px_60px_rgba(13,10,19,0.28)] space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0D0A13]">
                    {orderModal.type === 'cancel'
                      ? 'Cancel Order'
                      : orderModal.type === 'return'
                      ? 'Request Order Return'
                      : 'Request Product Replacement'}
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6B5F6B]">
                    Please tell us the reason for your request.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOrderModal(null);
                    setActionReason('');
                  }}
                  className="rounded-lg p-1 text-[#6B5F6B] hover:bg-[#F5EEFF] hover:text-[#0D0A13]"
                  aria-label="Close modal"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {orderModal.type === 'cancel' && (
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Ordered by mistake',
                    'Found a better price',
                    'Delivery taking too long',
                    'Changed my mind',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setActionReason(preset)}
                      className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                        actionReason === preset
                          ? 'border-[#6C2BD9] bg-[#F5EEFF] text-[#6C2BD9]'
                          : 'border-[#E1D6DA] bg-white text-[#574C63] hover:border-[#6C2BD9]/50'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}

              <textarea
                rows={3}
                required
                autoFocus
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
                placeholder="Enter reason for your request..."
                className="playx-input"
              />
              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOrderModal(null);
                    setActionReason('');
                  }}
                  className="btn-ghost px-4 py-2 text-xs"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className={`rounded-xl px-5 py-2 text-xs font-bold text-white shadow-sm transition ${
                    orderModal.type === 'cancel'
                      ? 'bg-rose-600 hover:bg-rose-700'
                      : 'bg-[#6C2BD9] hover:bg-[#4C1D95]'
                  }`}
                >
                  {orderModal.type === 'cancel' ? 'Confirm Cancel' : 'Confirm Request'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
