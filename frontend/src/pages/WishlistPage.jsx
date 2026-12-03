import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, ArrowRight } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../utils/formatters';

export default function WishlistPage() {
  const { items, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();

  const handleMoveAllToCart = async () => {
    for (const item of items) {
      await addToCart(item.product.id, 1);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="playx-card p-10">
          <Heart className="mx-auto h-12 w-12 text-playx-primary" />
          <h1 className="mt-4 font-display text-2xl font-bold text-playx-text">
            Login to view your Wishlist
          </h1>
          <Link to="/login" className="btn-primary mt-6">
            Login Now <ArrowRight className="h-4 w-4" />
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
            My Wishlist{' '}
            <span className="text-base font-medium text-playx-muted">
              ({items.length} {items.length === 1 ? 'Item' : 'Items'})
            </span>
          </h1>
        </div>
        {items.length > 0 && (
          <button
            onClick={handleMoveAllToCart}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-playx-primary hover:underline"
          >
            Move All to Cart <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="playx-card p-14 text-center">
          <Heart className="mx-auto h-14 w-14 text-playx-pale" />
          <h2 className="mt-4 font-display text-xl font-bold text-playx-text">
            Your wishlist is empty
          </h2>
          <p className="mt-1 text-sm text-playx-muted">
            Tap the heart icon on any gaming accessory to save it for later.
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const p = item.product;
            return (
              <div
                key={item.id}
                className="playx-card flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  <Link
                    to={`/product/${p.id}`}
                    className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-playx-ice p-2"
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="max-h-full w-auto object-contain"
                    />
                  </Link>
                  <div>
                    <span className="text-xs font-semibold text-playx-primary">{p.brandName}</span>
                    <Link
                      to={`/product/${p.id}`}
                      className="block font-display text-base font-bold text-playx-text hover:text-playx-primary"
                    >
                      {p.name}
                    </Link>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-display text-base font-bold text-playx-text">
                        {formatINR(p.price)}
                      </span>
                      {p.originalPrice > p.price && (
                        <span className="text-xs text-playx-muted line-through">
                          {formatINR(p.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex w-full items-center gap-2.5 sm:w-auto">
                  <button
                    onClick={() => addToCart(p.id, 1)}
                    className="btn-primary flex-1 py-2.5 text-xs sm:flex-none"
                  >
                    <ShoppingCart className="h-4 w-4" /> Add to Cart
                  </button>
                  <button
                    onClick={() => removeFromWishlist(p.id)}
                    className="rounded-xl border border-playx-border p-2.5 text-playx-muted hover:border-rose-200 hover:bg-rose-50 hover:text-rose-500"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
