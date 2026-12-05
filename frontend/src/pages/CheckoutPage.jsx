import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Plus,
  CreditCard,
  Smartphone,
  Banknote,
  ShieldCheck,
  Truck,
  Zap,
  ArrowRight,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { formatINR } from '../utils/formatters';

export default function CheckoutPage() {
  const { cart, fetchCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [deliveryOption, setDeliveryOption] = useState('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [processing, setProcessing] = useState(false);
  const [confirmingOrder, setConfirmingOrder] = useState(false);

  const [newAddress, setNewAddress] = useState({
    fullName: user?.fullName || '',
    phone: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: true,
  });

  useEffect(() => {
    const loadAddresses = async () => {
      try {
        const res = await api.get('/addresses');
        const list = res.data || [];
        setAddresses(list);
        if (list.length > 0) {
          const def = list.find((a) => a.isDefault) || list[0];
          setSelectedAddressId(def.id);
        } else {
          setShowAddressForm(true);
        }
      } catch {
        setShowAddressForm(true);
      }
    };
    loadAddresses();
  }, []);

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!newAddress.fullName || !newAddress.phone || !newAddress.street || !newAddress.city || !newAddress.postalCode) {
      showToast('Please fill all required address fields', 'error');
      return;
    }
    try {
      const res = await api.post('/addresses', newAddress);
      const saved = res.data;
      setAddresses((prev) => [...prev, saved]);
      setSelectedAddressId(saved.id);
      setShowAddressForm(false);
      showToast('Shipping address saved', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save address', 'error');
    }
  };

  const expressFee = deliveryOption === 'EXPRESS' ? 149 : 0;
  const displayTotal = Number(cart.grandTotal || 0) + expressFee;

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      showToast('Please select or add a shipping address', 'error');
      return;
    }
    if (!cart.items || cart.items.length === 0) {
      showToast('Your cart is empty', 'error');
      return;
    }

    setProcessing(true);
    try {
      if (paymentMethod === 'COD') {
        setConfirmingOrder(true);
        const [res] = await Promise.all([
          api.post('/orders', {
            addressId: selectedAddressId,
            deliveryOption,
            paymentMethod: 'COD',
          }),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
        showToast('Order placed successfully!', 'success');
        navigate(`/order-success/${res.data.id}`, { replace: true });
        fetchCart();
        return;
      }

      // Razorpay Standard Checkout (TEST MODE)
      const createRes = await api.post('/payments/create-order', {
        addressId: selectedAddressId,
        deliveryOption,
      });

      const {
        orderId,
        razorpayOrderId,
        amountInPaise,
        currency,
        razorpayKeyId,
        customerName,
        customerEmail,
      } = createRes.data;

      if (!window.Razorpay) {
        showToast('Razorpay SDK failed to load. Please refresh and try again.', 'error');
        setProcessing(false);
        return;
      }

      const options = {
        key: razorpayKeyId,
        amount: amountInPaise,
        currency: currency || 'INR',
        name: 'PlayX Gaming Store',
        description: `Order #PLX-${orderId}`,
        order_id: razorpayOrderId,
        prefill: {
          name: customerName || user?.fullName || '',
          email: customerEmail || user?.email || '',
        },
        theme: {
          color: isDark ? '#7C3AED' : '#6D28D9',
          backdrop_color: isDark ? '#090710' : '#120A24',
        },
        handler: async function (response) {
          setConfirmingOrder(true);
          try {
            const delay2s = new Promise((resolve) => setTimeout(resolve, 2000));
            await Promise.all([
              api.post('/payments/verify', {
                orderId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
              delay2s,
            ]);
            showToast('Payment verified & order confirmed!', 'success');
            navigate(`/order-success/${orderId}`, { replace: true });
            fetchCart();
          } catch (verifyErr) {
            setConfirmingOrder(false);
            showToast(
              verifyErr.response?.data?.message || 'Payment verification failed',
              'error'
            );
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: async function () {
            try {
              await api.post('/payments/failure', {
                orderId,
                razorpayOrderId,
                reason: 'Checkout dismissed by user',
              });
            } catch {
              // ignore logging failure
            }
            showToast('Payment cancelled. You can retry anytime.', 'info');
            setProcessing(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async function (resp) {
        try {
          await api.post('/payments/failure', {
            orderId,
            razorpayOrderId,
            razorpayPaymentId: resp.error?.metadata?.payment_id || null,
            reason: resp.error?.description || 'Payment failed',
          });
        } catch {
          // ignore
        }
        showToast(resp.error?.description || 'Payment failed. Please try again.', 'error');
        setProcessing(false);
      });
      rzp.open();
    } catch (err) {
      showToast(
        err.response?.data?.message ||
          'Could not initiate checkout. Ensure RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET are configured.',
        'error'
      );
      setProcessing(false);
    }
  };

  if (!confirmingOrder && !processing && (!cart.items || cart.items.length === 0)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="playx-card p-10">
          <h1 className="font-display text-2xl font-bold text-playx-text">No items to checkout</h1>
          <Link to="/shop" className="btn-primary mt-5">
            Shop Gaming Gear
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 xl:px-12">
      {/* 3-Step Progress Bar */}
      <div className="mb-8 flex items-center justify-center">
        <div className="flex items-center gap-3 sm:gap-6">
          {[
            { step: 1, label: 'Shipping', active: true },
            { step: 2, label: 'Payment', active: true },
            { step: 3, label: 'Confirm', active: false },
          ].map((s, idx) => (
            <div key={s.step} className="flex items-center gap-2.5">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                  s.active
                    ? 'bg-playx-primary text-white shadow-sm'
                    : 'border border-playx-border bg-white text-playx-muted'
                }`}
              >
                {s.step}
              </div>
              <span
                className={`text-sm font-semibold ${
                  s.active ? 'text-playx-text' : 'text-playx-muted'
                }`}
              >
                {s.label}
              </span>
              {idx < 2 && <div className="hidden h-0.5 w-12 bg-playx-pale sm:block" />}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Left Column: Address, Delivery, Payment */}
        <div className="space-y-6 lg:col-span-8">
          {/* Shipping Address */}
          <div className="playx-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MapPin className="h-5 w-5 text-playx-primary" />
                <h2 className="font-display text-lg font-bold text-playx-text">Shipping Address</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddressForm((p) => !p)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-playx-primary hover:underline"
              >
                <Plus className="h-4 w-4" /> Add New Address
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                      selectedAddressId === addr.id
                        ? 'border-playx-primary bg-playx-ice/70 dark:border-[#7C3AED] dark:bg-[#1E1638] shadow-sm'
                        : 'border-playx-border bg-white dark:border-[#2A2242] dark:bg-[#151122] hover:border-playx-secondary'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddressId === addr.id}
                          onChange={() => setSelectedAddressId(addr.id)}
                          className="mt-1 h-4 w-4 text-playx-primary"
                        />
                        <div>
                          <p className="text-sm font-bold text-playx-text">{addr.fullName}</p>
                          <p className="mt-0.5 text-xs text-playx-muted">
                            {addr.street}, {addr.city}, {addr.state} - {addr.postalCode}
                          </p>
                          <p className="mt-1 text-xs font-medium text-playx-deep dark:text-[#C4B5FD]">
                            Phone: {addr.phone}
                          </p>
                        </div>
                      </div>
                      {selectedAddressId === addr.id && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-playx-primary" />
                      )}
                    </div>
                  </label>
                ))}
              </div>
            )}

            {showAddressForm && (
              <form
                onSubmit={handleSaveAddress}
                className="mt-5 grid grid-cols-1 gap-3.5 rounded-2xl border border-playx-pale bg-playx-ice/40 p-4 sm:grid-cols-2"
              >
                <input
                  type="text"
                  placeholder="Full Name *"
                  value={newAddress.fullName}
                  onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                  className="playx-input"
                  required
                />
                <input
                  type="tel"
                  placeholder="Phone Number *"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  className="playx-input"
                  required
                />
                <input
                  type="text"
                  placeholder="Street Address / Flat / Landmark *"
                  value={newAddress.street}
                  onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                  className="playx-input sm:col-span-2"
                  required
                />
                <input
                  type="text"
                  placeholder="City *"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  className="playx-input"
                  required
                />
                <input
                  type="text"
                  placeholder="State *"
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  className="playx-input"
                  required
                />
                <input
                  type="text"
                  placeholder="PIN / Postal Code *"
                  value={newAddress.postalCode}
                  onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                  className="playx-input"
                  required
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(false)}
                    className="btn-ghost py-2 text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary py-2 text-xs">
                    Save Address
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Delivery Options */}
          <div className="playx-card p-6">
            <h2 className="font-display text-lg font-bold text-playx-text">Delivery Options</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 ${
                  deliveryOption === 'STANDARD'
                    ? 'border-playx-primary bg-playx-ice/70 dark:border-[#7C3AED] dark:bg-[#1E1638]'
                    : 'border-playx-border bg-white dark:border-[#2A2242] dark:bg-[#151122]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="delivery"
                    checked={deliveryOption === 'STANDARD'}
                    onChange={() => setDeliveryOption('STANDARD')}
                    className="h-4 w-4 text-playx-primary"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold text-playx-text">
                      <Truck className="h-4 w-4 text-playx-primary" /> Standard Delivery
                    </p>
                    <p className="text-xs text-playx-muted">4–6 Business Days</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  FREE
                </span>
              </label>

              <label
                className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 ${
                  deliveryOption === 'EXPRESS'
                    ? 'border-playx-primary bg-playx-ice/70 dark:border-[#7C3AED] dark:bg-[#1E1638]'
                    : 'border-playx-border bg-white dark:border-[#2A2242] dark:bg-[#151122]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="delivery"
                    checked={deliveryOption === 'EXPRESS'}
                    onChange={() => setDeliveryOption('EXPRESS')}
                    className="h-4 w-4 text-playx-primary"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold text-playx-text">
                      <Zap className="h-4 w-4 text-playx-primary" /> Express Delivery
                    </p>
                    <p className="text-xs text-playx-muted">1–2 Business Days</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-playx-primary">₹149</span>
              </label>
            </div>
          </div>

          {/* Payment Method */}
          <div className="playx-card p-6">
            <h2 className="font-display text-lg font-bold text-playx-text">Payment Method</h2>
            <p className="mt-1 text-xs text-playx-muted">
              Razorpay Test Mode enabled — pay safely via UPI, Cards, Netbanking, or Wallets.
            </p>
            <div className="mt-4 space-y-3">
              <label
                className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 ${
                  paymentMethod === 'RAZORPAY'
                    ? 'border-playx-primary bg-playx-ice/70 dark:border-[#7C3AED] dark:bg-[#1E1638]'
                    : 'border-playx-border bg-white dark:border-[#2A2242] dark:bg-[#151122]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'RAZORPAY'}
                    onChange={() => setPaymentMethod('RAZORPAY')}
                    className="h-4 w-4 text-playx-primary"
                  />
                  <div className="flex items-center gap-2.5">
                    <Smartphone className="h-5 w-5 text-playx-primary" />
                    <div>
                      <p className="text-sm font-bold text-playx-text">
                        Razorpay Online (UPI / PhonePe / GPay / Cards / Netbanking)
                      </p>
                      <p className="text-xs text-playx-muted">
                        Instant verification via Razorpay Standard Checkout (Test Mode)
                      </p>
                    </div>
                  </div>
                </div>
                <CreditCard className="h-5 w-5 text-playx-primary" />
              </label>

              <label
                className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 ${
                  paymentMethod === 'COD'
                    ? 'border-playx-primary bg-playx-ice/70 dark:border-[#7C3AED] dark:bg-[#1E1638]'
                    : 'border-playx-border bg-white dark:border-[#2A2242] dark:bg-[#151122]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="h-4 w-4 text-playx-primary"
                  />
                  <div className="flex items-center gap-2.5">
                    <Banknote className="h-5 w-5 text-emerald-600" />
                    <div>
                      <p className="text-sm font-bold text-playx-text">Cash on Delivery</p>
                      <p className="text-xs text-playx-muted">Pay when your gear arrives</p>
                    </div>
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Order Summary */}
        <div className="lg:col-span-4">
          <div className="playx-card sticky top-20 p-6">
            <h2 className="font-display text-lg font-bold text-playx-text">Order Summary</h2>

            <div className="mt-4 max-h-56 space-y-3 overflow-y-auto border-b border-playx-border/60 pb-4">
              {cart.items.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <img
                    src={item.productImage}
                    alt={item.productName}
                    className="h-12 w-12 rounded-lg bg-playx-ice object-contain p-1"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-playx-text">{item.productName}</p>
                    <p className="text-[11px] text-playx-muted">Qty: {item.quantity}</p>
                  </div>
                  <span className="text-xs font-bold text-playx-text">
                    {formatINR(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2.5 border-b border-playx-border/60 pb-4 text-sm">
              <div className="flex justify-between text-playx-muted">
                <span>Subtotal</span>
                <span className="font-semibold text-playx-text">{formatINR(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between text-playx-muted">
                <span>Shipping</span>
                <span className="font-semibold text-emerald-600">
                  {Number(cart.shippingCharge) + expressFee === 0
                    ? 'Free'
                    : formatINR(Number(cart.shippingCharge) + expressFee)}
                </span>
              </div>
              {Number(cart.festivalSavings) > 0 && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-purple-50 dark:bg-[#231B3D] border border-purple-200/70 dark:border-[#3A2E63] px-3 py-2 text-xs text-[#6D28D9] dark:text-[#C4B5FD]">
                  <span className="font-semibold truncate">
                    ✨ {cart.festivalOfferTitle || 'Festival Offer'}
                  </span>
                  <span className="font-extrabold shrink-0">
                    -{formatINR(cart.festivalSavings)} saved
                  </span>
                </div>
              )}
              {Number(cart.discount) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span className="font-semibold">-{formatINR(cart.discount)}</span>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="font-display text-base font-bold text-playx-text">Total</span>
              <span className="font-display text-2xl font-extrabold text-playx-primary">
                {formatINR(displayTotal)}
              </span>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={processing || confirmingOrder}
              className="btn-primary mt-6 w-full py-3.5 text-sm"
            >
              {confirmingOrder ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Confirming Order...</span>
                </>
              ) : processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing Payment...</span>
                </>
              ) : (
                <>
                  <span>
                    {paymentMethod === 'RAZORPAY' ? 'Pay Now with Razorpay' : 'Place Order'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-playx-muted">
              <ShieldCheck className="h-4 w-4 text-playx-primary" />
              <span>Your order is encrypted &amp; secure</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
