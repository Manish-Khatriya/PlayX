import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const OfferContext = createContext({
  offers: [],
  refreshOffers: () => {},
  getBestOfferForProduct: () => null,
});

export function OfferProvider({ children }) {
  const [offers, setOffers] = useState([]);

  const refreshOffers = useCallback(async () => {
    try {
      const res = await api.get('/offers/active');
      const now = Date.now();
      const valid = (res.data || []).filter((o) => {
        const endMs = o.endTime ? new Date(o.endTime).getTime() : 0;
        return o.active && endMs > now;
      });
      setOffers(valid);
    } catch {
      // ignore silently if backend is booting
    }
  }, []);

  useEffect(() => {
    refreshOffers();
    const interval = setInterval(refreshOffers, 60 * 1000);
    const onFocus = () => refreshOffers();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refreshOffers();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [refreshOffers]);

  // Returns the highest-discount active offer matching a given product
  const getBestOfferForProduct = useCallback(
    (product) => {
      if (!product || offers.length === 0) return null;
      const now = Date.now();
      const matching = offers.filter((o) => {
        if (!o.active) return false;
        if (o.endTime && new Date(o.endTime).getTime() <= now) return false;
        if (o.scopeType === 'PRODUCT') {
          return Number(o.targetProductId) === Number(product.id);
        }
        if (o.scopeType === 'CATEGORY') {
          const prodCatId = product.categoryId || product.category?.id;
          const prodCatName = (product.categoryName || product.category?.name || '').toLowerCase();
          return (
            (prodCatId && Number(o.targetCategoryId) === Number(prodCatId)) ||
            (o.targetCategoryName && o.targetCategoryName.toLowerCase() === prodCatName)
          );
        }
        return o.scopeType === 'ALL';
      });
      if (matching.length === 0) return null;
      return matching.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0))[0];
    },
    [offers]
  );

  return (
    <OfferContext.Provider value={{ offers, refreshOffers, getBestOfferForProduct }}>
      {children}
    </OfferContext.Provider>
  );
}

export function useOffers() {
  return useContext(OfferContext);
}
