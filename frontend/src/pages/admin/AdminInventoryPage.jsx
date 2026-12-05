import { useState, useEffect } from 'react';
import { Boxes, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import api from '../../services/api';
import { formatINR } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

export default function AdminInventoryPage() {
  const [products, setProducts] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [updatingId, setUpdatingId] = useState(null);
  const { showToast } = useToast();

  const loadProducts = async () => {
    try {
      const res = await api.get('/products', { params: { size: 50 } });
      setProducts(res.data?.content || []);
    } catch {
      showToast('Failed to load inventory', 'error');
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleQuickRestock = async (p, delta) => {
    const nextStock = Math.max(0, (p.stockQuantity || 0) + delta);
    setUpdatingId(p.id);
    try {
      await api.put(`/products/${p.id}`, {
        name: p.name,
        description: p.description,
        specifications: p.specifications,
        brandId: p.brandId,
        categoryId: p.categoryId,
        price: p.price,
        originalPrice: p.originalPrice,
        stockQuantity: nextStock,
        rating: p.rating,
        imageUrl: p.imageUrl,
        galleryImages: p.galleryImages,
        colors: p.colors,
        connectivity: p.connectivity,
        featured: p.featured,
      });
      showToast(`Stock updated for ${p.name} (${nextStock} units)`, 'success');
      loadProducts();
    } catch {
      showToast('Failed to update stock', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const lowStockCount = products.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= 15).length;
  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;
  const totalUnits = products.reduce((sum, p) => sum + Number(p.stockQuantity || 0), 0);

  const filtered = products.filter((p) => {
    if (filter === 'LOW') return p.stockQuantity > 0 && p.stockQuantity <= 15;
    if (filter === 'OUT') return p.stockQuantity === 0;
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1F3A5F]">Inventory Management</h1>
        <p className="text-sm text-[#6A789A]">
          Monitor real-time stock levels and restock gaming accessories
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#6A789A]">
            <span>Total Units in Stock</span>
            <Boxes className="h-5 w-5 text-[#1F3A5F]" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#1F3A5F]">{totalUnits}</p>
        </div>
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#6A789A]">
            <span>Low Stock (&le; 15)</span>
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-amber-600">{lowStockCount}</p>
        </div>
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-[#6A789A]">
            <span>Out of Stock</span>
            <CheckCircle2 className="h-5 w-5 text-rose-500" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-rose-600">{outOfStockCount}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5ECF6] bg-white p-4 sm:p-6 shadow-card">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ALL', label: `All (${products.length})` },
              { id: 'LOW', label: `Low Stock (${lowStockCount})` },
              { id: 'OUT', label: `Out of Stock (${outOfStockCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                  filter === tab.id
                    ? 'bg-[#1F3A5F] dark:bg-[#6D28D9] text-white'
                    : 'bg-[#F5F8FC] text-[#6A789A] hover:text-[#1F3A5F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            onClick={loadProducts}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE5F2] px-3 py-2 text-xs font-semibold text-[#1F3A5F] hover:bg-[#EAF4F4]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        {/* Mobile Inventory Cards (< md) */}
        <div className="space-y-3 md:hidden">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-[#E5ECF6] bg-[#F8FAFC] p-3.5 space-y-3"
            >
              <div className="flex items-start gap-3">
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  className="h-12 w-12 shrink-0 rounded-xl bg-[#F4EEF6] object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-[#222831] line-clamp-2">{p.name}</p>
                  <p className="text-xs text-[#6A789A]">
                    {p.brandName} &bull; {p.categoryName} &bull; {formatINR(p.price)}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-[#E5ECF6] pt-2.5">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    p.stockQuantity === 0
                      ? 'bg-rose-50 text-rose-600'
                      : p.stockQuantity <= 15
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-[#EAF4F4] text-[#1F3A5F]'
                  }`}
                >
                  {p.stockQuantity} units
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={updatingId === p.id}
                    onClick={() => handleQuickRestock(p, 10)}
                    className="rounded-lg bg-[#EAF4F4] px-3 py-1.5 text-xs font-bold text-[#1F3A5F] hover:bg-[#5AA9E6] hover:text-white transition-colors"
                  >
                    +10 Units
                  </button>
                  <button
                    disabled={updatingId === p.id || p.stockQuantity === 0}
                    onClick={() => handleQuickRestock(p, -1)}
                    className="rounded-lg border border-[#DCE5F2] px-2.5 py-1.5 text-xs font-semibold text-[#6A789A]"
                  >
                    -1
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5ECF6] text-[11px] font-bold uppercase text-[#6A789A]">
                <th className="py-3">Product</th>
                <th className="py-3">Category</th>
                <th className="py-3">Price</th>
                <th className="py-3">Stock Level</th>
                <th className="py-3 text-right">Quick Restock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5ECF6]">
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="py-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-11 w-11 rounded-xl bg-[#F5F8FC] object-cover"
                      />
                      <div>
                        <p className="font-semibold text-[#222831]">{p.name}</p>
                        <p className="text-xs text-[#6A789A]">{p.brandName}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 text-[#6A789A]">{p.categoryName}</td>
                  <td className="py-3.5 font-bold text-[#222831]">{formatINR(p.price)}</td>
                  <td className="py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        p.stockQuantity === 0
                          ? 'bg-rose-50 text-rose-600'
                          : p.stockQuantity <= 15
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-[#EAF4F4] text-[#1F3A5F]'
                      }`}
                    >
                      {p.stockQuantity} units
                    </span>
                  </td>
                  <td className="py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        disabled={updatingId === p.id}
                        onClick={() => handleQuickRestock(p, 10)}
                        className="rounded-lg bg-[#EAF4F4] px-3 py-1.5 text-xs font-bold text-[#1F3A5F] hover:bg-[#5AA9E6] hover:text-white transition-colors"
                      >
                        +10 Units
                      </button>
                      <button
                        disabled={updatingId === p.id || p.stockQuantity === 0}
                        onClick={() => handleQuickRestock(p, -1)}
                        className="rounded-lg border border-[#DCE5F2] px-2.5 py-1.5 text-xs font-semibold text-[#6A789A] hover:bg-[#F5F8FC]"
                      >
                        -1
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
