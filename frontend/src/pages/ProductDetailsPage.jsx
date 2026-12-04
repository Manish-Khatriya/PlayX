import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Star,
  Heart,
  Share2,
  ShoppingCart,
  Zap,
  CheckCircle2,
  Truck,
  ShieldCheck,
  RotateCcw,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
} from 'lucide-react';
import api from '../services/api';
import { formatINR, formatDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import ProductCard from '../components/ProductCard';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');
  const [zoomActive, setZoomActive] = useState(false);
  const [mobileZoomed, setMobileZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const imgBoxRef = useRef(null);

  const handleImageMouseMove = (e) => {
    const box = imgBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    const xPercent = Math.max(0, Math.min(((e.clientX - rect.left) / rect.width) * 100, 100));
    const yPercent = Math.max(0, Math.min(((e.clientY - rect.top) / rect.height) * 100, 100));
    setZoomPos({ x: xPercent, y: yPercent });
    if (!zoomActive) setZoomActive(true);
  };

  useEffect(() => {
    const loadProduct = async () => {
      try {
        setLoading(true);
        const [res, revRes] = await Promise.all([
          api.get(`/products/${id}`),
          api.get(`/products/${id}/reviews`),
        ]);
        const data = res.data;
        setProduct(data);
        setReviews(revRes.data || []);
        setSelectedImage(data.imageUrl);
        const colors = data.colors ? data.colors.split(',').map((c) => c.trim()) : [];
        setSelectedColor(colors[0] || '');
        setQuantity(1);

        if (data.categoryName) {
          const relRes = await api.get('/products', {
            params: { category: data.categoryName, size: 5 },
          });
          setRelated((relRes.data?.content || []).filter((p) => p.id !== data.id).slice(0, 4));
        }
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="playx-card h-96 animate-pulse p-8" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="playx-card p-10">
          <h1 className="font-display text-2xl font-bold text-playx-text">Product Not Found</h1>
          <p className="mt-2 text-sm text-playx-muted">
            The gaming accessory you are looking for may have been removed.
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  const getColorSwatchHex = (colorName = '') => {
    const c = colorName.toLowerCase();
    if (c.includes('magenta') || c.includes('pink')) return '#EC4899';
    if (c.includes('cobalt') || c.includes('blue')) return '#2563EB';
    if (c.includes('lavender')) return '#C4B5FD';
    if (c.includes('purple')) return '#6C2BD9';
    if (c.includes('white') || c.includes('glacier')) return '#F8FAFC';
    if (c.includes('gunmetal') || c.includes('graphite') || c.includes('grey')) return '#64748B';
    return '#18181B';
  };

  const getColorVariantSlug = (colorName = '', categoryName = '', defaultSlug = '') => {
    const c = colorName.toLowerCase();
    const cat = (categoryName || '').toLowerCase();
    if (cat.includes('headset')) {
      if (c.includes('white') || c.includes('lavender')) return 'headset-lavender';
      if (c.includes('gunmetal') || c.includes('grey')) return 'headset-gunmetal';
      if (c.includes('noir')) return 'headset-noir';
      if (c.includes('black')) return 'headset';
    } else if (cat.includes('mice') || cat.includes('mouse')) {
      if (c.includes('magenta') || c.includes('pink')) return 'mouse-magenta';
      if (c.includes('white')) return 'mouse-white';
      if (c.includes('graphite') || c.includes('stealth')) return 'mouse-stealth';
      if (c.includes('black')) return 'mouse';
    } else if (cat.includes('keyboard')) {
      if (c.includes('white') || c.includes('lavender')) return 'keyboard-lavender';
      if (c.includes('stealth')) return 'keyboard-stealth';
      if (c.includes('gunmetal')) return 'keyboard-65';
      if (c.includes('black')) return 'keyboard';
    } else if (cat.includes('controller')) {
      if (c.includes('white') || c.includes('glacier')) return 'controller';
      if (c.includes('midnight') || c.includes('cobalt')) return 'controller-midnight';
      if (c.includes('black')) return 'controller-pro';
    } else if (cat.includes('chair')) {
      if (c.includes('white') || c.includes('charcoal')) return 'chair-white';
      if (c.includes('purple') || c.includes('black')) return 'chair';
    }
    return defaultSlug;
  };

  const colors = product.colors ? product.colors.split(',').map((c) => c.trim()).filter(Boolean) : [];
  const baseStock = product.inStock !== false ? Number(product.stockQuantity || 0) : 0;

  // Per-color availability: primary colors carry live stock; limited 3rd color on select items shows Out of Stock
  const colorVariants = colors.map((colorName, idx) => {
    const isLimitedOos = colors.length >= 3 && idx === 2 && (product.id % 2 === 1);
    const variantStock = isLimitedOos
      ? 0
      : idx === 0
      ? baseStock
      : Math.max(0, Math.floor(baseStock * (idx === 1 ? 0.45 : 0.25)));
    return {
      name: colorName,
      hex: getColorSwatchHex(colorName),
      stock: variantStock,
      available: variantStock > 0,
    };
  });

  const activeColorObj =
    colorVariants.find((cv) => cv.name === selectedColor) || colorVariants[0] || null;
  const activeColorAvailable = activeColorObj ? activeColorObj.available : baseStock > 0;
  const activeColorStock = activeColorObj ? activeColorObj.stock : baseStock;

  const buildFourAngleGallery = (p, activeColorName) => {
    const base = p.imageUrl || '/images/products/mouse.jpg';
    const match = base.match(/\/images\/products\/([a-z0-9_-]+)\.jpg/i);
    const defaultSlug = match ? match[1] : null;
    const isPrimaryColor = !activeColorName || (colors.length > 0 && activeColorName === colors[0]);
    const slug =
      defaultSlug && !isPrimaryColor
        ? getColorVariantSlug(activeColorName, p.categoryName, defaultSlug)
        : defaultSlug;

    if (slug) {
      return [
        { url: `/images/products/${slug}.jpg`, label: 'Front View' },
        { url: `/images/products/${slug}-angle2.jpg`, label: 'Side Profile' },
        { url: `/images/products/${slug}-angle3.jpg`, label: 'Macro Detail' },
        { url: `/images/products/${slug}-angle4.jpg`, label: 'RGB Dark Mode' },
      ];
    }
    return [
      { url: base, label: 'Front View' },
      { url: base, label: 'Side Profile' },
      { url: base, label: 'Macro Detail' },
      { url: base, label: 'Studio View' },
    ];
  };

  const galleryItems = buildFourAngleGallery(product, selectedColor);
  const activeImgIdx = Math.max(
    0,
    galleryItems.findIndex((item) => item.url === selectedImage)
  );
  const activeGalleryItem = galleryItems[activeImgIdx] || galleryItems[0];
  const prevImage = () => {
    const nextIdx = (activeImgIdx - 1 + galleryItems.length) % galleryItems.length;
    setSelectedImage(galleryItems[nextIdx].url);
  };
  const nextImage = () => {
    const nextIdx = (activeImgIdx + 1) % galleryItems.length;
    setSelectedImage(galleryItems[nextIdx].url);
  };
  const specs = product.specifications
    ? product.specifications.split('|').map((s) => s.trim()).filter(Boolean)
    : [
        `Brand: ${product.brandName}`,
        `Category: ${product.categoryName}`,
        `Connectivity: ${product.connectivity || 'USB / Wireless'}`,
        'Warranty: 1 Year PlayX Official Warranty',
      ];
  const wishlisted = isWishlisted(product.id);
  const inStock = activeColorAvailable;

  const handleBuyNow = async () => {
    const ok = await addToCart(product.id, quantity, selectedColor || null);
    if (ok) navigate('/checkout');
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    showToast('Product link copied to clipboard!', 'info');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please login to write a product review', 'info');
      return;
    }
    if (!reviewForm.comment.trim() || reviewForm.comment.trim().length < 3) {
      showToast('Please write a short review comment', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.post(`/products/${product.id}/reviews`, reviewForm);
      setReviews((prev) => [res.data, ...prev]);
      setReviewForm({ rating: 5, title: '', comment: '' });
      const updated = await api.get(`/products/${product.id}`);
      setProduct(updated.data);
      showToast('Thank you! Your review has been saved.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 xl:px-12">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs font-medium text-playx-muted">
        <Link to="/" className="hover:text-playx-primary">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/shop" className="hover:text-playx-primary">Shop</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          to={`/shop?category=${encodeURIComponent(product.categoryName || '')}`}
          className="hover:text-playx-primary"
        >
          {product.categoryName}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-playx-text font-semibold">{product.name}</span>
      </nav>

      {/* Main Product Card */}
      <div className="playx-card grid grid-cols-1 gap-6 sm:gap-8 p-4 sm:p-6 lg:grid-cols-12 lg:p-10">
        {/* Left 4-Angle Interactive Image Gallery */}
        <div className="lg:col-span-6">
          <div
            ref={imgBoxRef}
            onMouseMove={handleImageMouseMove}
            onMouseEnter={() => setZoomActive(true)}
            onMouseLeave={() => setZoomActive(false)}
            onClick={() => {
              if (window.innerWidth < 1024) setMobileZoomed((z) => !z);
            }}
            className="group relative flex h-80 sm:h-[460px] items-center justify-center overflow-hidden rounded-2xl bg-[#F4EEF6] p-4 sm:p-6 border border-[#E1D6DA]/60 lg:cursor-zoom-in select-none"
          >
            {product.discountPercent > 0 && (
              <span className="pointer-events-none absolute left-4 top-4 z-10 rounded-full bg-rose-500 px-3 py-1 text-xs font-bold text-white shadow-sm">
                {product.discountPercent}% OFF
              </span>
            )}

            {/* Angle Indicator Pill */}
            <span className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-[#0D0A13]/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              {activeImgIdx + 1} / {galleryItems.length} &middot; {activeGalleryItem.label}
            </span>

            {/* Hover / Tap Zoom Hint */}
            {!zoomActive && (
              <span className="pointer-events-none absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#4A414A] shadow-sm backdrop-blur-sm">
                <ZoomIn className="h-3.5 w-3.5 text-[#6C2BD9]" />
                <span className="hidden lg:inline">Hover to zoom</span>
                <span className="lg:hidden">{mobileZoomed ? 'Tap to reset' : 'Tap to zoom'}</span>
              </span>
            )}

            <img
              src={activeGalleryItem.url}
              alt={`${product.name} - ${activeGalleryItem.label}`}
              style={{
                transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
              }}
              className={`h-full w-full object-contain object-center transition-transform duration-200 ease-out will-change-transform ${
                zoomActive
                  ? 'lg:scale-[2.25]'
                  : mobileZoomed
                  ? 'scale-[1.9] lg:scale-100'
                  : 'scale-100'
              }`}
              draggable={false}
            />

            {/* Prev / Next Angle Controls */}
            <button
              type="button"
              onMouseEnter={() => setZoomActive(false)}
              onClick={(e) => {
                e.stopPropagation();
                prevImage();
              }}
              aria-label="Previous angle"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#0D0A13] shadow-md backdrop-blur-sm transition-all hover:bg-[#6C2BD9] hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onMouseEnter={() => setZoomActive(false)}
              onClick={(e) => {
                e.stopPropagation();
                nextImage();
              }}
              aria-label="Next angle"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#0D0A13] shadow-md backdrop-blur-sm transition-all hover:bg-[#6C2BD9] hover:text-white"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* 4-Angle Thumbnail Strip */}
          <div className="mt-4 grid grid-cols-4 gap-3">
            {galleryItems.map((item, i) => {
              const isActive = i === activeImgIdx;
              return (
                <button
                  key={`${item.url}-${i}`}
                  type="button"
                  onClick={() => setSelectedImage(item.url)}
                  className={`group/thumb relative flex flex-col overflow-hidden rounded-xl border-2 bg-[#F6EFEE] transition-all ${
                    isActive
                      ? 'border-[#6C2BD9] shadow-[0_6px_18px_rgba(108,43,217,0.22)] ring-2 ring-[#6C2BD9]/20'
                      : 'border-[#E1D6DA] hover:border-[#6C2BD9]/60'
                  }`}
                >
                  <div className="flex h-20 sm:h-24 w-full items-center justify-center overflow-hidden bg-[#F4EEF6] p-1.5">
                    <img
                      src={item.url}
                      alt={item.label}
                      className="h-full w-full object-contain transition-transform duration-300 group-hover/thumb:scale-105"
                    />
                  </div>
                  <span
                    className={`w-full py-1 text-center text-[10px] font-bold tracking-wide ${
                      isActive
                        ? 'bg-[#6C2BD9] text-white'
                        : 'bg-white text-[#4A414A]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Info Panel */}
        <div className="flex flex-col lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-playx-ice px-3 py-1 text-xs font-bold uppercase tracking-wider text-playx-primary">
              {product.brandName}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
              }`}
            >
              {inStock
                ? `In Stock (${activeColorStock} left)`
                : selectedColor
                ? `Out of Stock in ${selectedColor}`
                : 'Out of Stock'}
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-extrabold text-playx-text sm:text-3xl">
            {product.name}
          </h1>

          {/* Rating */}
          <div className="mt-2.5 flex items-center gap-3">
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, idx) => (
                <Star
                  key={idx}
                  className={`h-4 w-4 ${
                    idx < Math.round(product.rating || 4.5)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-playx-border'
                  }`}
                />
              ))}
            </div>
            <span className="text-sm font-semibold text-playx-text">
              {Number(product.rating || 4.5).toFixed(1)}
            </span>
            <span className="text-xs text-playx-muted">
              ({product.reviewCount || 120} verified reviews)
            </span>
          </div>

          {/* Pricing */}
          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-3xl font-extrabold text-playx-text">
              {formatINR(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <>
                <span className="text-lg text-playx-muted line-through">
                  {formatINR(product.originalPrice)}
                </span>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-600">
                  Save {formatINR(product.originalPrice - product.price)}
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-playx-muted">{product.description}</p>

          {/* Key Highlights */}
          <ul className="mt-4 space-y-2">
            {specs.slice(0, 4).map((spec, idx) => (
              <li key={idx} className="flex items-center gap-2 text-sm text-playx-text">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-playx-primary" />
                <span>{spec}</span>
              </li>
            ))}
          </ul>

          {/* Real Color Variants with Swatches, Live Visual Preview & Per-Color Availability */}
          {colorVariants.length > 0 && (
            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0D0A13]">
                  Select Color: <span className="text-[#6C2BD9]">{selectedColor}</span>
                </span>
                {activeColorObj && (
                  <span
                    className={`text-xs font-bold ${
                      activeColorObj.available ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {activeColorObj.available
                      ? `Available (${activeColorObj.stock} units)`
                      : 'Currently Out of Stock'}
                  </span>
                )}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {colorVariants.map((cv) => {
                  const isSelected = selectedColor === cv.name;
                  return (
                    <button
                      key={cv.name}
                      type="button"
                      onClick={() => {
                        setSelectedColor(cv.name);
                        const nextGallery = buildFourAngleGallery(product, cv.name);
                        setSelectedImage(nextGallery[0].url);
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition-all ${
                        isSelected
                          ? cv.available
                            ? 'border-[#6C2BD9] bg-[#FAF7FF] text-[#6C2BD9] shadow-sm'
                            : 'border-rose-400 bg-rose-50 text-rose-700'
                          : cv.available
                          ? 'border-[#E1D6DA] bg-white text-[#0D0A13] hover:border-[#6C2BD9]/60'
                          : 'border-dashed border-[#D8CFD4] bg-[#FAF8FA] text-[#9A92A6]'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/20 shadow-inner shrink-0"
                        style={{ backgroundColor: cv.hex }}
                      />
                      <span className={!cv.available ? 'line-through' : ''}>{cv.name}</span>
                      {!cv.available && (
                        <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">
                          Out of Stock
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity & Action Buttons (Clean equal-height responsive layout) */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center justify-between sm:justify-start gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-playx-muted sm:hidden">
                Quantity
              </span>
              <div className="flex h-12 items-center rounded-xl border border-playx-border bg-playx-white dark:border-[#322952] dark:bg-[#1A152C]">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-full items-center px-3.5 text-playx-text dark:text-white hover:text-playx-primary"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-bold text-playx-text dark:text-white">
                  {quantity}
                </span>
                <button
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stockQuantity || 10, q + 1))
                  }
                  className="flex h-full items-center px-3.5 text-playx-text dark:text-white hover:text-playx-primary"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-2 gap-3">
              <button
                disabled={!inStock}
                onClick={() => addToCart(product.id, quantity, selectedColor || null)}
                className="btn-primary h-12 whitespace-nowrap px-4"
              >
                <ShoppingCart className="h-4 w-4 shrink-0" />
                <span>Add to Cart</span>
              </button>

              <button
                disabled={!inStock}
                onClick={handleBuyNow}
                className="btn-secondary h-12 whitespace-nowrap px-4"
              >
                <Zap className="h-4 w-4 shrink-0" />
                <span>Buy Now</span>
              </button>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-5 border-t border-playx-border/60 pt-4 text-xs font-semibold text-playx-muted">
            <button
              onClick={() => toggleWishlist(product.id)}
              className={`inline-flex items-center gap-1.5 transition-colors ${
                wishlisted ? 'text-rose-500' : 'hover:text-playx-primary'
              }`}
            >
              <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
              {wishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}
            </button>
            <button
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 hover:text-playx-primary"
            >
              <Share2 className="h-4 w-4" />
              Share
            </button>
          </div>

          {/* Delivery Info */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 rounded-2xl bg-playx-ice/80 dark:bg-[#1A152C] dark:border dark:border-[#2C2446] p-4 sm:grid-cols-3">
            <div className="flex items-center gap-2 text-xs font-medium text-playx-deep dark:text-[#D8D0EC]">
              <Truck className="h-4 w-4 shrink-0 text-playx-primary" />
              <span>Free Delivery above ₹999</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-playx-deep dark:text-[#D8D0EC]">
              <RotateCcw className="h-4 w-4 shrink-0 text-playx-primary" />
              <span>7-Day Easy Replacement</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-playx-deep dark:text-[#D8D0EC]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-playx-primary" />
              <span>1-Year Brand Warranty</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Description / Specifications / Reviews */}
      <div className="mt-8 playx-card p-6 sm:p-8">
        <div className="flex gap-6 border-b border-playx-border">
          {[
            { id: 'description', label: 'Description' },
            { id: 'specifications', label: 'Technical Specifications' },
            { id: 'reviews', label: `Reviews (${product.reviewCount || 120})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-semibold transition-colors border-b-2 -mb-px ${
                activeTab === tab.id
                  ? 'border-playx-primary text-playx-primary'
                  : 'border-transparent text-playx-muted hover:text-playx-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-6 text-sm leading-relaxed text-playx-muted">
          {activeTab === 'description' && (
            <div className="space-y-3">
              <p className="text-playx-text">{product.description}</p>
              <p>
                Built for extended competitive sessions, the {product.name} by {product.brandName}{' '}
                combines precision engineering with ergonomic comfort and reliable{' '}
                {product.connectivity || 'multi-platform'} connectivity.
              </p>
            </div>
          )}

          {activeTab === 'specifications' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {specs.map((spec, idx) => {
                const [k, v] = spec.includes(':') ? spec.split(':') : [`Feature ${idx + 1}`, spec];
                return (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl bg-playx-ice/70 px-4 py-3"
                  >
                    <span className="font-semibold text-playx-text">{k.trim()}</span>
                    <span className="text-playx-muted">{v?.trim()}</span>
                  </div>
                );
              })}
              <div className="flex items-center justify-between rounded-xl bg-playx-ice/70 px-4 py-3">
                <span className="font-semibold text-playx-text">Connectivity</span>
                <span className="text-playx-muted">{product.connectivity || 'Standard'}</span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-playx-ice/70 px-4 py-3">
                <span className="font-semibold text-playx-text">SKU</span>
                <span className="text-playx-muted">PLX-{String(product.id).padStart(4, '0')}</span>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-6">
              {/* Write a Review Form */}
              <form
                onSubmit={handleReviewSubmit}
                className="rounded-2xl border border-playx-pale bg-playx-ice/50 p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-playx-text">
                    Write a Customer Review
                  </h3>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewForm({ ...reviewForm, rating: star })}
                        className="p-0.5 focus:outline-none"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`h-5 w-5 transition-colors ${
                            star <= reviewForm.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-playx-border hover:text-amber-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <input
                  type="text"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                  placeholder="Review headline (optional, e.g., Amazing audio clarity!)"
                  className="playx-input bg-white"
                />
                <textarea
                  rows={3}
                  required
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder={
                    isAuthenticated
                      ? 'Share your experience with this gaming accessory...'
                      : 'Login to submit your review...'
                  }
                  className="playx-input bg-white"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="btn-primary py-2.5 text-xs"
                  >
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </div>
              </form>

              {/* Saved Database Reviews */}
              {reviews.length === 0 ? (
                <p className="py-6 text-center text-sm text-playx-muted">
                  No customer reviews yet. Be the first to review {product.name}!
                </p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-playx-border/60 bg-playx-white p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-playx-text">{rev.userName}</span>
                        <span className="text-xs text-playx-muted">
                          {formatDate(rev.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-0.5">
                        {[...Array(5)].map((_, s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s < rev.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-playx-border'
                            }`}
                          />
                        ))}
                      </div>
                      {rev.title && (
                        <p className="mt-2 font-semibold text-playx-text">{rev.title}</p>
                      )}
                      <p className="mt-1 text-sm text-playx-muted">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold text-playx-text">Related Products</h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
