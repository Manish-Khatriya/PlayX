import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      return;
    }
    try {
      setLoading(true);
      const res = await api.get('/wishlist');
      setItems(res.data || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const isWishlisted = useCallback(
    (productId) => items.some((item) => item.product?.id === productId || item.productId === productId),
    [items]
  );

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      showToast('Please login to save items to your wishlist', 'info');
      return false;
    }
    try {
      if (isWishlisted(productId)) {
        const res = await api.delete(`/wishlist/${productId}`);
        setItems(res.data || []);
        showToast('Removed from wishlist', 'info');
      } else {
        const res = await api.post('/wishlist', { productId });
        setItems(res.data || []);
        showToast('Saved to wishlist', 'success');
      }
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || 'Wishlist update failed', 'error');
      return false;
    }
  };

  const removeFromWishlist = async (productId) => {
    try {
      const res = await api.delete(`/wishlist/${productId}`);
      setItems(res.data || []);
      showToast('Removed from wishlist', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not remove item', 'error');
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        items,
        loading,
        count: items.length,
        isWishlisted,
        toggleWishlist,
        removeFromWishlist,
        fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => useContext(WishlistContext);
