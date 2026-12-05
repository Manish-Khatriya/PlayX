import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Star, Wifi, Usb, Bluetooth, Cable } from 'lucide-react';
import { formatINR } from '../utils/formatters';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useOffers } from '../context/OfferContext';

const ConnectivityIcon = ({ type }) => {
  const t = (type || '').toLowerCase();
  if (t.includes('wireless')) return <Wifi className="h-3 w-3" />;
  if (t.includes('bluetooth')) return <Bluetooth className="h-3 w-3" />;
  if (t.includes('usb')) return <Usb className="h-3 w-3" />;
  return <Cable className="h-3 w-3" />;
};

export default function ProductCard({ product, view = 'grid', variant = 'default', largeImage = false }) {
  const { addToCart } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { getBestOfferForProduct } = useOffers();
  const wishlisted = isWishlisted(product.id);
  const inStock = product.inStock !== false && (product.stockQuantity ?? 1) > 0;
  const activeOffer = getBestOfferForProduct(product);

  if (variant === 'featured') {
    return (
      <div className="playx-snake-card group hover:-translate-y-1">
        <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-[23px] bg-gradient-to-b from-[#F3ECF2] via-[#F7F2F5] to-white dark:from-[#171326] dark:via-[#13101E] dark:to-[#0F0C18] p-4">
          {/* Active Festival/Flash Offer Pill */}
          {activeOffer && (
            <span className="absolute left-4 top-4 z-10 rounded-full bg-gradient-to-r from-[#E000C8] to-[#6D28D9] px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow-sm">
              +{activeOffer.discountPercent}% OFFER
            </span>
          )}
          {/* Top-right Minimal Heart */}
          <button
            onClick={() => toggleWishlist(product.id)}
            className={`absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full transition-all ${
              wishlisted
                ? 'bg-white dark:bg-[#1E1833] text-[#6D28D9] dark:text-[#C4B5FD] shadow-sm scale-105'
                : 'bg-white/80 dark:bg-[#1A152C]/90 text-[#0D0A13]/70 dark:text-[#D8D0EC] hover:bg-white dark:hover:bg-[#261E40] hover:text-[#6D28D9]'
            }`}
            aria-label="Toggle Wishlist"
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>

          {/* Product Image */}
          <Link
            to={`/product/${product.id}`}
            className={`flex w-full items-center justify-center overflow-hidden rounded-2xl bg-[#F4EEF6] ${
              largeImage ? 'h-64 p-2' : 'h-56 p-3'
            }`}
          >
            <img
              src={product.imageUrl}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-contain object-center mix-blend-multiply brightness-[1.06] contrast-[1.03] transition-transform duration-300 ${
                largeImage ? 'scale-[1.16] group-hover:scale-[1.22]' : 'group-hover:scale-105'
              }`}
            />
          </Link>

          {/* Bottom Info & Compact Purple Cart Button */}
          <div className="mt-4 px-1">
            <Link
              to={`/product/${product.id}`}
              className="line-clamp-2 min-h-[42px] font-display text-[15px] font-bold leading-snug text-[#0D0A13] transition-colors group-hover:text-[#6C2BD9]"
            >
              {product.name}
            </Link>

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-display text-base font-extrabold text-[#0D0A13]">
                  {formatINR(product.price)}
                </span>
                {product.originalPrice > product.price && (
                  <span className="text-xs font-medium text-[#B19CAA] line-through">
                    {formatINR(product.originalPrice)}
                  </span>
                )}
              </div>

              <button
                disabled={!inStock}
                onClick={() => addToCart(product.id, 1)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6D28D9] text-white shadow-sm transition-all hover:bg-[#5B21B6] hover:scale-105 disabled:opacity-50"
                aria-label={`Add ${product.name} to cart`}
                title={inStock ? 'Add to Cart' : 'Out of Stock'}
              >
                <ShoppingCart className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === 'list') {
    return (
      <div className="playx-card flex flex-col sm:flex-row gap-5 p-4 hover:shadow-card-hover">
        <Link
          to={`/product/${product.id}`}
          className="relative flex h-52 sm:h-44 sm:w-56 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#F4EEF6] p-2.5"
        >
          {product.discountPercent > 0 && (
            <span className="absolute left-3 top-3 z-10 rounded-full bg-[#6D28D9] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
              {product.discountPercent}% OFF
            </span>
          )}
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-contain object-center transition-transform duration-300 hover:scale-105"
          />
        </Link>

        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#6C2BD9]">
                  {product.brandName || product.brand?.name}
                </p>
                <Link
                  to={`/product/${product.id}`}
                  className="mt-0.5 block font-display text-lg font-bold text-[#0D0A13] hover:text-[#6C2BD9] transition-colors"
                >
                  {product.name}
                </Link>
              </div>
              <button
                onClick={() => toggleWishlist(product.id)}
                className={`rounded-xl border p-2 transition-colors ${
                  wishlisted
                    ? 'border-[#6C2BD9] bg-[#F6EFEE] text-[#6C2BD9]'
                    : 'border-[#E1D6DA] bg-white text-[#6B5F6B] hover:text-[#6C2BD9] hover:border-[#6C2BD9]'
                }`}
                aria-label="Toggle wishlist"
              >
                <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <p className="mt-2 line-clamp-2 text-sm text-[#6B5F6B]">{product.description}</p>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold text-[#0D0A13]">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(product.rating || 4.5).toFixed(1)}
                <span className="font-normal text-[#6B5F6B]">
                  ({product.reviewCount || 0} reviews)
                </span>
              </span>
              {product.connectivity && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F6EFEE] px-2.5 py-0.5 font-medium text-[#0D0A13]">
                  <ConnectivityIcon type={product.connectivity} />
                  {product.connectivity}
                </span>
              )}
              <span
                className={`rounded-full px-2.5 py-0.5 font-medium ${
                  inStock ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                }`}
              >
                {inStock ? 'In Stock' : 'Out of Stock'}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E1D6DA] pt-3">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-xl font-extrabold text-[#6C2BD9]">
                {formatINR(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-sm text-[#B19CAA] line-through">
                  {formatINR(product.originalPrice)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Link to={`/product/${product.id}`} className="btn-ghost py-2 px-3.5 text-xs">
                View Details
              </Link>
              <button
                disabled={!inStock}
                onClick={() => addToCart(product.id, 1)}
                className="btn-primary py-2 px-4 text-xs"
              >
                <ShoppingCart className="h-3.5 w-3.5" />
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="playx-card group flex flex-col overflow-hidden hover:border-[#6C2BD9]/50 hover:shadow-card-hover hover:-translate-y-1">
      <div className="relative h-56 w-full overflow-hidden bg-[#F4EEF6]">
        {activeOffer ? (
          <span className="absolute left-3 top-3 z-10 rounded-full bg-gradient-to-r from-[#E000C8] to-[#6D28D9] px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow-sm">
            {activeOffer.discountPercent}% OFF &bull; Offer
          </span>
        ) : product.discountPercent > 0 ? (
          <span className="absolute left-3 top-3 z-10 rounded-full bg-[#6D28D9] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
            {product.discountPercent}% OFF
          </span>
        ) : null}
        <button
          onClick={() => toggleWishlist(product.id)}
          className={`absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition-all ${
            wishlisted
              ? 'text-[#6C2BD9] scale-105'
              : 'text-[#6B5F6B] hover:text-[#6C2BD9] hover:scale-105'
          }`}
          aria-label="Toggle Wishlist"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>

        <Link to={`/product/${product.id}`} className="flex h-full w-full items-center justify-center p-3">
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain object-center transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="rounded-md bg-[#F6EFEE] px-2 py-0.5 font-semibold text-[#6C2BD9]">
            {product.brandName || product.brand?.name}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#0D0A13]">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {Number(product.rating || 4.5).toFixed(1)}
          </span>
        </div>

        <Link
          to={`/product/${product.id}`}
          className="mt-2 line-clamp-1 font-display text-[15px] font-bold text-[#0D0A13] transition-colors group-hover:text-[#6C2BD9]"
        >
          {product.name}
        </Link>

        <p className="mt-0.5 text-xs text-[#6B5F6B]">
          {product.categoryName || product.category?.name}
          {product.connectivity ? ` • ${product.connectivity}` : ''}
        </p>

        <div className="mt-auto pt-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-lg font-extrabold text-[#6C2BD9]">
                {formatINR(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-xs text-[#B19CAA] line-through">
                  {formatINR(product.originalPrice)}
                </span>
              )}
            </div>
            <span
              className={`text-[11px] font-semibold ${
                inStock ? 'text-emerald-600' : 'text-rose-500'
              }`}
            >
              {inStock ? 'In Stock' : 'Sold Out'}
            </span>
          </div>

          <button
            disabled={!inStock}
            onClick={() => addToCart(product.id, 1)}
            className="btn-primary mt-3 w-full py-2.5 text-xs"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            {inStock ? 'Add to Cart' : 'Out of Stock'}
          </button>
        </div>
      </div>
    </div>
  );
}
