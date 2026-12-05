import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, X, Search } from 'lucide-react';
import api from '../../services/api';
import { formatINR } from '../../utils/formatters';
import { useToast } from '../../context/ToastContext';

const INITIAL_FORM = {
  name: '',
  description: '',
  specifications: '',
  brandId: '',
  categoryId: '',
  price: '',
  originalPrice: '',
  stockQuantity: 20,
  rating: 4.5,
  imageUrl: '',
  colors: 'Black,White',
  connectivity: 'Wireless',
  featured: false,
};

export default function AdminProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const { showToast } = useToast();

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null) setSearch(q);
  }, [searchParams]);

  useEffect(() => {
    if (searchParams.get('add') === 'true' && brands.length > 0 && categories.length > 0) {
      setEditingId(null);
      setForm({
        ...INITIAL_FORM,
        brandId: brands[0]?.id || '',
        categoryId: categories[0]?.id || '',
      });
      setModalOpen(true);
      setSearchParams({});
    }
  }, [searchParams, brands, categories, setSearchParams]);

  const loadData = async () => {
    try {
      const [prodRes, catRes, brandRes] = await Promise.all([
        api.get('/products', { params: { size: 50, search: search || undefined } }),
        api.get('/categories'),
        api.get('/brands'),
      ]);
      setProducts(prodRes.data?.content || []);
      setCategories(catRes.data || []);
      setBrands(brandRes.data || []);
    } catch {
      showToast('Failed to load products', 'error');
    }
  };

  useEffect(() => {
    loadData();
  }, [search]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...INITIAL_FORM,
      brandId: brands[0]?.id || '',
      categoryId: categories[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      description: p.description || '',
      specifications: p.specifications || '',
      brandId: p.brandId,
      categoryId: p.categoryId,
      price: p.price,
      originalPrice: p.originalPrice,
      stockQuantity: p.stockQuantity,
      rating: p.rating,
      imageUrl: p.imageUrl || '',
      colors: p.colors || '',
      connectivity: p.connectivity || 'Wireless',
      featured: Boolean(p.featured),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        brandId: Number(form.brandId),
        categoryId: Number(form.categoryId),
        price: Number(form.price),
        originalPrice: Number(form.originalPrice),
        stockQuantity: Number(form.stockQuantity),
        rating: Number(form.rating),
      };
      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Product updated successfully', 'success');
      } else {
        await api.post('/products', payload);
        showToast('Product created successfully', 'success');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save product', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product permanently?')) return;
    try {
      await api.delete(`/products/${id}`);
      showToast('Product deleted', 'info');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Delete failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-playx-text">Product Management</h1>
          <p className="text-sm text-playx-muted">Add, edit, and manage your gaming inventory</p>
        </div>
        <button onClick={openAddModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      <div className="playx-card p-4 sm:p-5">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-playx-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="playx-input pl-10"
          />
        </div>

        {/* Mobile Product Cards (< md) */}
        <div className="mt-4 space-y-3 md:hidden">
          {products.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border border-playx-border bg-[#FAF7FF] dark:bg-[#181428] p-3.5 space-y-3"
            >
              <div className="flex items-start gap-3">
                <img
                  src={p.imageUrl}
                  alt={p.name}
                  className="h-14 w-14 shrink-0 rounded-xl bg-[#F4EEF6] object-contain p-1"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-sm font-bold text-playx-text line-clamp-2">
                    {p.name}
                  </p>
                  <p className="mt-0.5 text-xs text-playx-muted">
                    {p.brandName} &bull; {p.categoryName}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-playx-border/60 pt-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-sm font-extrabold text-playx-text">
                    {formatINR(p.price)}
                  </span>
                  <span className="rounded-full bg-[#EFE6FA] dark:bg-[#271F45] px-2.5 py-0.5 text-[11px] font-bold text-[#6D28D9] dark:text-[#C4B5FD]">
                    Stock: {p.stockQuantity}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(p)}
                    className="rounded-lg border border-playx-border bg-white px-2.5 py-1.5 text-xs font-semibold text-playx-primary"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(p.id)}
                    className="rounded-lg border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-playx-border text-xs uppercase text-playx-muted">
                <th className="py-3">Product</th>
                <th className="py-3">Category</th>
                <th className="py-3">Connectivity</th>
                <th className="py-3">Price</th>
                <th className="py-3">Stock</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-playx-border/60">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        className="h-11 w-11 rounded-lg bg-playx-ice object-contain p-1"
                      />
                      <div>
                        <p className="font-semibold text-playx-text">{p.name}</p>
                        <p className="text-xs text-playx-muted">{p.brandName}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-playx-muted">{p.categoryName}</td>
                  <td className="py-3 text-playx-muted">{p.connectivity}</td>
                  <td className="py-3 font-bold text-playx-text">{formatINR(p.price)}</td>
                  <td className="py-3 font-semibold text-playx-deep">{p.stockQuantity}</td>
                  <td className="py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => openEditModal(p)}
                        className="rounded-lg border border-playx-border p-1.5 text-playx-primary hover:bg-playx-ice"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="rounded-lg border border-playx-border p-1.5 text-rose-500 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Centered Modal (Portal, clean transparent blur, sticky header & footer) */}
      {modalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Clean Transparent Neutral Blur Backdrop (Zero color tint) */}
            <div
              className="fixed inset-0 bg-black/35 backdrop-blur-md transition-opacity"
              onClick={() => setModalOpen(false)}
            />

            {/* Centered Modal */}
            <div className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E5ECF6] dark:border-[#2A2242] bg-white dark:bg-[#13101E] shadow-2xl">
              {/* Sticky Header */}
              <div className="flex items-center justify-between border-b border-[#E5ECF6] dark:border-[#26203A] px-6 py-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-playx-text dark:text-white">
                    {editingId ? 'Edit Product' : 'Add New Product'}
                  </h2>
                  <p className="text-xs text-playx-muted dark:text-[#A89EC0]">
                    {editingId
                      ? 'Update product pricing, inventory, and details.'
                      : 'Fill in details to publish new gaming gear to PlayX.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl p-2 text-playx-muted hover:bg-[#F5F8FC] dark:hover:bg-[#221B38] dark:text-[#A89EC0] dark:hover:text-white transition-colors"
                  aria-label="Close drawer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form
                id="admin-product-form"
                onSubmit={handleSubmit}
                className="flex-1 overflow-y-auto px-6 py-5"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Product Name *
                    </label>
                    <input
                      required
                      placeholder="e.g., Razer BlackShark V2 Pro"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="playx-input"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Brand *
                    </label>
                    <select
                      required
                      value={form.brandId}
                      onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                      className="playx-input"
                    >
                      {brands.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Category *
                    </label>
                    <select
                      required
                      value={form.categoryId}
                      onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                      className="playx-input"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Selling Price (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="4999"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className="playx-input"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Original Price (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="6999"
                      value={form.originalPrice}
                      onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                      className="playx-input"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Stock Quantity *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={form.stockQuantity}
                      onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                      className="playx-input"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Connectivity
                    </label>
                    <select
                      value={form.connectivity}
                      onChange={(e) => setForm({ ...form, connectivity: e.target.value })}
                      className="playx-input"
                    >
                      {['Wired', 'Wireless', 'Bluetooth', 'USB'].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Image URL
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        value={form.imageUrl}
                        onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                        placeholder="/images/products/... or https://..."
                        className="playx-input flex-1"
                      />
                      {form.imageUrl && (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5ECF6] dark:border-[#2A2242] bg-[#F4EEF6] p-1">
                          <img
                            src={form.imageUrl}
                            alt="Preview"
                            className="h-full w-full object-contain"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Description
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Write key product highlights..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="playx-input"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold text-playx-text dark:text-[#E9E4F5]">
                      Specifications (separate with | )
                    </label>
                    <input
                      value={form.specifications}
                      onChange={(e) => setForm({ ...form, specifications: e.target.value })}
                      placeholder="Drivers: 53mm|Battery: 40 Hours"
                      className="playx-input"
                    />
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5ECF6] dark:border-[#2A2242] bg-[#F8FAFC] dark:bg-[#19152B] px-3.5 py-2.5 text-sm font-medium text-playx-text dark:text-[#E9E4F5] sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      className="h-4 w-4 rounded border-playx-border text-playx-primary"
                    />
                    Feature this product on Home Page
                  </label>
                </div>
              </form>

              {/* Sticky Action Footer */}
              <div className="flex items-center justify-end gap-2.5 border-t border-[#E5ECF6] dark:border-[#26203A] bg-[#F8FAFC] dark:bg-[#161224] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-ghost px-5 py-2.5"
                >
                  Cancel
                </button>
                <button type="submit" form="admin-product-form" className="btn-primary px-6 py-2.5">
                  {editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
