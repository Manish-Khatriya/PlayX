import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  subtotal: 0,
  shippingCharge: 0,
  discount: 0,
  grandTotal: 0,
  couponCode: null,
  totalItems: 0,
};

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart(EMPTY_CART);
      return;
    }
    try {
      setLoading(true);
      const res = await api.get('/cart');
      setCart(res.data || EMPTY_CART);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (productId, quantity = 1, selectedColor = null) => {
    if (!isAuthenticated) {
      showToast('Please login to add items to your cart', 'info');
      return false;
    }
    try {
      const res = await api.post('/cart/items', { productId, quantity, selectedColor });
      setCart(res.data);
      showToast('Added to cart', 'success');
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add item to cart', 'error');
      return false;
    }
  };

  const updateQuantity = async (cartItemId, quantity) => {
    try {
      const res = await api.put(`/cart/items/${cartItemId}`, { quantity });
      setCart(res.data);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update quantity', 'error');
    }
  };

  const removeItem = async (cartItemId) => {
    try {
      const res = await api.delete(`/cart/items/${cartItemId}`);
      setCart(res.data);
      showToast('Item removed from cart', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove item', 'error');
    }
  };

  const applyCoupon = async (code) => {
    try {
      const res = await api.post('/cart/coupon', { code });
      setCart(res.data);
      showToast(`Coupon ${code.toUpperCase()} applied!`, 'success');
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid or expired coupon code', 'error');
      return false;
    }
  };

  const removeCoupon = async () => {
    try {
      const res = await api.delete('/cart/coupon');
      setCart(res.data);
      showToast('Coupon removed', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not remove coupon', 'error');
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        itemCount: cart.totalItems || 0,
        fetchCart,
        addToCart,
        updateQuantity,
        removeItem,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
