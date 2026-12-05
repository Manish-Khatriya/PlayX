import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Trash2,
  Minus,
  Plus,
  ShoppingBag,
  ArrowRight,
  Tag,
  X,
  ShieldCheck,
} from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/formatters';

export default function CartPage() {
  const { cart, updateQuantity, removeItem, applyCoupon, removeCoupon } = useCart();
  const { isAuthenticated } = useAuth();
  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);
  const [activeCoupons, setActiveCoupons] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/coupons/active')
      .then((res) => setActiveCoupons(res.data || []))
      .catch(() => setActiveCoupons([]));
  }, []);

  const handleApplyCoupon = async (e, overrideCode) => {
    if (e) e.preventDefault();
    const code = (overrideCode ?? couponInput).trim();
    if (!code) return;
    setApplying(true);
    const ok = await applyCoupon(code);
    if (ok) setCouponInput('');
    setApplying(false);
  };

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="playx-card p-10">
          <ShoppingBag className="mx-auto h-12 w-12 text-playx-primary" />
          <h1 className="mt-4 font-display text-2xl font-bold text-playx-text">
            Sign in to view your Cart
          </h1>
          <p className="mt-2 text-sm text-playx-muted">
            Login to save your gaming gear, apply coupons, and checkout securely with Razorpay.
          </p>
          <Link to="/login" className="btn-primary mt-6">
            Login to Continue <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 xl:px-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-playx-text sm:text-3xl">
            Your Cart{' '}
            <span className="text-base font-medium text-playx-muted">
              ({cart.totalItems || 0} {cart.totalItems === 1 ? 'Item' : 'Items'})
            </span>
          </h1>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-playx-primary hover:underline"
        >
          Continue Shopping <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!cart.items || cart.items.length === 0 ? (
        <div className="playx-card p-14 text-center">
          <ShoppingBag className="mx-auto h-14 w-14 text-playx-pale" />
          <h2 className="mt-4 font-display text-xl font-bold text-playx-text">
            Your cart is currently empty
          </h2>
          <p className="mt-1 text-sm text-playx-muted">
            Explore our collection of pro gaming headsets, mice, keyboards, and controllers.
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Explore Gaming Gear
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
          {/* Cart Items Table / List */}
          <div className="space-y-4 lg:col-span-8">
            <div className="playx-card overflow-hidden">
              <div className="hidden grid-cols-12 border-b border-playx-border/70 bg-playx-ice/70 px-5 py-3 text-xs font-bold uppercase tracking-wider text-playx-muted sm:grid">
                <div className="col-span-6">Product</div>
                <div className="col-span-2 text-center">Price</div>
                <div className="col-span-2 text-center">Quantity</div>
                <div className="col-span-2 text-right">Total</div>
              </div>

              <div className="divide-y divide-playx-border/60">
                {cart.items.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 items-center gap-4 p-5 sm:grid-cols-12"
                  >
                    <div className="flex items-center gap-4 sm:col-span-6">
                      <Link
                        to={`/product/${item.productId}`}
                        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-playx-ice p-2"
                      >
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="max-h-full w-auto object-contain"
                        />
                      </Link>
                      <div>
                        <Link
                          to={`/product/${item.productId}`}
                          className="font-display text-sm font-bold text-playx-text hover:text-playx-primary"
                        >
                          {item.productName}
                        </Link>
                        <p className="mt-0.5 text-xs text-playx-muted">
                          {item.brandName}
                          {item.selectedColor ? ` • ${item.selectedColor}` : ''}
                        </p>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-rose-500 hover:underline sm:hidden"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    </div>

                    <div className="text-sm font-semibold text-playx-text sm:col-span-2 sm:text-center">
                      {formatINR(item.unitPrice)}
                    </div>

                    <div className="flex items-center sm:col-span-2 sm:justify-center">
                      <div className="inline-flex items-center rounded-xl border border-playx-border bg-playx-white">
                        <button
                          onClick={() =>
                            item.quantity > 1
                              ? updateQuantity(item.id, item.quantity - 1)
                              : removeItem(item.id)
                          }
                          className="px-2.5 py-1.5 text-playx-text hover:text-playx-primary"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="px-2.5 py-1.5 text-playx-text hover:text-playx-primary"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:col-span-2 sm:justify-end sm:gap-3">
                      <span className="font-display text-sm font-bold text-playx-text">
                        {formatINR(item.lineTotal)}
                      </span>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="hidden rounded-lg p-1.5 text-playx-muted hover:bg-rose-50 hover:text-rose-500 sm:inline-flex"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Coupon / Promo Code Card */}
            <div className="playx-card space-y-4 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <Tag className="h-5 w-5 text-playx-primary shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-playx-text">Have a Promo Code?</p>
                    <p className="text-xs text-playx-muted">
                      Enter a promo code or tap an available offer below
                    </p>
                  </div>
                </div>

                {cart.couponCode ? (
                  <div className="flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/35">
                    <span>Applied: {cart.couponCode}</span>
                    <button onClick={removeCoupon} className="hover:text-emerald-900 dark:hover:text-white">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex w-full sm:w-auto gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Enter Promo Code"
                      className="playx-input flex-1 sm:w-44 py-2 text-xs uppercase min-w-0"
                    />
                    <button type="submit" disabled={applying} className="btn-primary py-2 px-4 text-xs shrink-0">
                      Apply
                    </button>
                  </form>
                )}
              </div>

              {!cart.couponCode && activeCoupons.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-playx-border/60 pt-3">
                  {activeCoupons.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      disabled={applying}
                      onClick={() => handleApplyCoupon(null, c.code)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[#6D28D9]/45 bg-[#FAF7FF] dark:bg-[#1B162C] px-3 py-1.5 text-xs transition hover:border-[#6D28D9] hover:bg-[#F3E8FF] dark:hover:bg-[#261E42]"
                    >
                      <span className="font-mono font-extrabold text-[#6D28D9] dark:text-[#C4B5FD]">
                        {c.code}
                      </span>
                      <span className="text-playx-muted">
                        ({c.discountType === 'PERCENTAGE'
                          ? `${Number(c.discountValue)}% OFF`
                          : `₹${Number(c.discountValue)} OFF`}
                        {c.newUsersOnly ? ' • New Users' : ''})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-4">
            <div className="playx-card sticky top-20 p-6">
              <h2 className="font-display text-lg font-bold text-playx-text">Order Summary</h2>

              <div className="mt-5 space-y-3 border-b border-playx-border/70 pb-4 text-sm">
                <div className="flex justify-between text-playx-muted">
                  <span>Subtotal</span>
                  <span className="font-semibold text-playx-text">{formatINR(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between text-playx-muted">
                  <span>Shipping</span>
                  <span className="font-semibold text-emerald-600">
                    {Number(cart.shippingCharge) === 0 ? 'Free' : formatINR(cart.shippingCharge)}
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
                    <span>Discount ({cart.couponCode})</span>
                    <span className="font-semibold">-{formatINR(cart.discount)}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="font-display text-base font-bold text-playx-text">Grand Total</span>
                <span className="font-display text-2xl font-extrabold text-playx-primary">
                  {formatINR(cart.grandTotal)}
                </span>
              </div>

              <button
                onClick={() => navigate('/checkout')}
                className="btn-primary mt-6 w-full py-3 text-sm"
              >
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-playx-muted">
                <ShieldCheck className="h-4 w-4 text-playx-primary" />
                <span>100% Secure Razorpay Checkout</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
