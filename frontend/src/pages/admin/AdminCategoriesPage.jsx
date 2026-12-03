import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState(null);
  const { showToast } = useToast();

  const loadCategories = async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data || []);
    } catch {
      showToast('Failed to load categories', 'error');
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      if (editingId) {
        await api.put(`/categories/${editingId}`, { name, description });
        showToast('Category updated', 'success');
      } else {
        await api.post('/categories', { name, description });
        showToast('Category created', 'success');
      }
      setName('');
      setDescription('');
      setEditingId(null);
      loadCategories();
    } catch (err) {
      showToast(err.response?.data?.message || 'Operation failed', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await api.delete(`/categories/${id}`);
      showToast('Category deleted', 'info');
      loadCategories();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot delete category with linked products', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-playx-text">Category Management</h1>
        <p className="text-sm text-playx-muted">Organize gaming accessories into storefront categories</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="playx-card p-6 lg:col-span-4 h-fit">
          <h2 className="font-display text-base font-bold text-playx-text">
            {editingId ? 'Edit Category' : 'Add Category'}
          </h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold">Category Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Streaming Mics"
                className="playx-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short category description"
                className="playx-input"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1">
                <Plus className="h-4 w-4" />
                {editingId ? 'Update' : 'Add Category'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setName('');
                    setDescription('');
                  }}
                  className="btn-ghost"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="playx-card p-6 lg:col-span-8">
          <div className="divide-y divide-playx-border/60">
            {categories.map((cat) => (
              <div key={cat.id} className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="font-display text-sm font-bold text-playx-text">{cat.name}</p>
                  <p className="text-xs text-playx-muted">{cat.description || cat.slug}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setEditingId(cat.id);
                      setName(cat.name);
                      setDescription(cat.description || '');
                    }}
                    className="rounded-lg border border-playx-border p-1.5 text-playx-primary hover:bg-playx-ice"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    className="rounded-lg border border-playx-border p-1.5 text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
