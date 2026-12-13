import React, { useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { apiFetch, formatDateTime, formatINR } from '../../lib/api';
import type { Brand, Category, InventoryTransaction, Product } from '../../types';
import { ProductVisual } from '../../components/ProductVisual';

interface ProductsManagerProps {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  onRefresh: () => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export function AdminProductsTab({ products, categories, brands, onRefresh, notify }: ProductsManagerProps) {
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('name,sku,regular_price,selling_price,stock_qty,description\nDesk Cable Organizer,OSM-ACC-901,1299,899,30,Weighted magnetic silicone desk cable organizer');
  const [saving, setSaving] = useState(false);

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const openNew = () => {
    setEditing({
      name: '',
      sku: `OSM-${Math.floor(100 + Math.random() * 900)}`,
      barcode: '',
      description: '',
      categoryId: categories[0]?.id || '',
      brandId: brands[0]?.id || '',
      regularPrice: 2999,
      sellingPrice: 2499,
      stockQty: 20,
      lowStockThreshold: 5,
      images: ['svg:lamp'],
      variants: [{ name: 'Color', options: ['Obsidian', 'Slate'] }],
      specs: [{ label: 'Warranty', value: '1 Year OSMSKART Care' }],
      tags: [],
      isFeatured: false,
      isTrending: false,
      isBestSeller: false,
      isNewArrival: true,
      status: 'active',
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await apiFetch(`/api/admin/products/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
        notify('Product updated.', 'success');
      } else {
        await apiFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
        notify('Product created.', 'success');
      }
      setEditing(null);
      onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}" from catalog?`)) return;
    try {
      await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      notify('Product deleted.', 'info');
      onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete product.', 'error');
    }
  };

  const handleExportCsv = () => {
    const headers = ['id', 'sku', 'name', 'category', 'brand', 'regular_price', 'selling_price', 'stock_qty', 'status'];
    const rows = products.map((p) => [
      p.id,
      p.sku,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.categoryName || ''}"`,
      `"${p.brandName || ''}"`,
      p.regularPrice,
      p.sellingPrice,
      p.stockQty,
      p.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `osmskart-products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch<{ imported: number }>('/api/admin/products/import-csv', {
        method: 'POST',
        body: JSON.stringify({ csvText }),
      });
      notify(`Imported ${res.imported} products successfully.`, 'success');
      setCsvModalOpen(false);
      onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'CSV import failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name or SKU..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCsvModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
          >
            <Upload className="w-3.5 h-3.5" /> Import CSV
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-3.5 h-3.5" /> Add Product
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 text-left">
            <tr>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold">SKU</th>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold text-right">Regular</th>
              <th className="px-4 py-3 font-semibold text-right">Selling</th>
              <th className="px-4 py-3 font-semibold text-right">Stock</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 border border-slate-200 shrink-0">
                      <ProductVisual src={p.images[0] || ''} alt={p.name} />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-900">{p.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {p.isFeatured ? 'Featured · ' : ''}
                        {p.isBestSeller ? 'Best Seller' : p.brandName}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-slate-600">{p.sku}</td>
                <td className="px-4 py-3 text-slate-700">{p.categoryName}</td>
                <td className="px-4 py-3 font-mono text-right text-slate-400 tabular-nums">{formatINR(p.regularPrice)}</td>
                <td className="px-4 py-3 font-mono text-right font-semibold text-slate-900 tabular-nums">{formatINR(p.sellingPrice)}</td>
                <td className={`px-4 py-3 font-mono text-right font-semibold tabular-nums ${p.stockQty <= p.lowStockThreshold ? 'text-orange-600' : 'text-slate-900'}`}>
                  {p.stockQty}
                </td>
                <td className="px-4 py-3">
                  <span className={`font-semibold ${p.status === 'active' ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(p)}
                      className="p-1.5 text-slate-500 hover:text-blue-600"
                      aria-label={`Edit ${p.name}`}
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id, p.name)}
                      className="p-1.5 text-slate-500 hover:text-red-600"
                      aria-label={`Delete ${p.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editing.id ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SKU *</label>
                <input
                  type="text"
                  required
                  value={editing.sku || ''}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Barcode / EAN</label>
                <input
                  type="text"
                  value={editing.barcode || ''}
                  onChange={(e) => setEditing({ ...editing, barcode: e.target.value })}
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <select
                  value={editing.categoryId || ''}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Brand *</label>
                <select
                  value={editing.brandId || ''}
                  onChange={(e) => setEditing({ ...editing, brandId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Regular Price (INR) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editing.regularPrice || 0}
                  onChange={(e) => setEditing({ ...editing, regularPrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Selling Price (INR) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={editing.sellingPrice || 0}
                  onChange={(e) => setEditing({ ...editing, sellingPrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              {!editing.id && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Stock Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={editing.stockQty || 0}
                    onChange={(e) => setEditing({ ...editing, stockQty: Number(e.target.value) })}
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Low-Stock Alert Threshold</label>
                <input
                  type="number"
                  min={1}
                  value={editing.lowStockThreshold || 5}
                  onChange={(e) => setEditing({ ...editing, lowStockThreshold: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Image URLs / Studio Render Keys (comma-separated)</label>
                <input
                  type="text"
                  value={(editing.images || []).join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      images: e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="/src/assets/images/... or svg:lamp"
                  className="w-full px-3 py-2 font-mono text-xs border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={Boolean(editing.isFeatured)} onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })} />
                  Featured
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={Boolean(editing.isTrending)} onChange={(e) => setEditing({ ...editing, isTrending: e.target.checked })} />
                  Trending
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={Boolean(editing.isBestSeller)} onChange={(e) => setEditing({ ...editing, isBestSeller: e.target.checked })} />
                  Best Seller
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={Boolean(editing.isNewArrival)} onChange={(e) => setEditing({ ...editing, isNewArrival: e.target.checked })} />
                  New Arrival
                </label>
                <select
                  value={editing.status || 'active'}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as 'active' | 'inactive' })}
                  className="px-2.5 py-1 border border-slate-300 rounded bg-white"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Disabled</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg">
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleImportCsv} className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">Import Products via CSV</h3>
              <button type="button" onClick={() => setCsvModalOpen(false)} className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Columns: <span className="font-mono">name,sku,regular_price,selling_price,stock_qty,description</span>
            </p>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCsvModalOpen(false)} className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg">
                {saving ? 'Importing...' : 'Run Import'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export function AdminCategoriesTab({
  categories,
  brands,
  onRefresh,
  notify,
}: {
  categories: Category[];
  brands: Brand[];
  onRefresh: () => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('svg:lamp');
  const [brandName, setBrandName] = useState('');

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name, parentId: parentId || null, description, imageUrl }),
      });
      setName('');
      setDescription('');
      notify('Category added.', 'success');
      onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create category.', 'error');
    }
  };

  const toggleStatus = async (c: Category) => {
    await apiFetch(`/api/admin/categories/${c.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: c.status === 'active' ? 'inactive' : 'active' }),
    });
    onRefresh();
  };

  const deleteCat = async (c: Category) => {
    try {
      await apiFetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
      notify('Category deleted.', 'info');
      onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Cannot delete category.', 'error');
    }
  };

  const createBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    await apiFetch('/api/admin/brands', {
      method: 'POST',
      body: JSON.stringify({ name: brandName }),
    });
    setBrandName('');
    notify('Brand added.', 'success');
    onRefresh();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Category</th>
              <th className="px-4 py-3 font-semibold">Type</th>
              <th className="px-4 py-3 font-semibold text-right">Products</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3 font-semibold text-slate-900">
                  {c.parentId ? `↳ ${c.name}` : c.name}
                </td>
                <td className="px-4 py-3 text-slate-500">{c.parentId ? 'Subcategory' : 'Primary'}</td>
                <td className="px-4 py-3 font-mono text-right tabular-nums">{c.productCount || 0}</td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => void toggleStatus(c)}
                    className={`font-semibold ${c.status === 'active' ? 'text-emerald-700' : 'text-slate-400'}`}
                  >
                    {c.status}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button type="button" onClick={() => void deleteCat(c)} className="text-slate-400 hover:text-red-600 p-1">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="lg:col-span-4 space-y-5">
        <form onSubmit={createCategory} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
          <h3 className="font-display font-bold text-slate-900">Add Category / Subcategory</h3>
          <input type="text" required placeholder="Category Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <select value={parentId} onChange={(e) => setParentId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
            <option value="">Primary Category (No Parent)</option>
            {categories.filter((c) => !c.parentId).map((c) => (
              <option key={c.id} value={c.id}>Subcategory of {c.name}</option>
            ))}
          </select>
          <input type="text" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          <input type="text" placeholder="Image URL or svg:lamp" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="w-full px-3 py-2 font-mono text-xs border border-slate-300 rounded-lg" />
          <button type="submit" className="w-full py-2.5 text-xs font-semibold bg-blue-600 text-white rounded-lg">
            Create Category
          </button>
        </form>

        <form onSubmit={createBrand} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-sm">
          <h3 className="font-display font-bold text-slate-900">Brands ({brands.length})</h3>
          <div className="flex flex-wrap gap-2 text-xs text-slate-600">
            {brands.map((b) => (
              <span key={b.id} className="font-medium text-slate-800">{b.name}</span>
            ))}
          </div>
          <div className="flex gap-2">
            <input type="text" required placeholder="New Brand Name" value={brandName} onChange={(e) => setBrandName(e.target.value)} className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <button type="submit" className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg">Add</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminInventoryTab({
  products,
  transactions,
  onRefresh,
  notify,
}: {
  products: Product[];
  transactions: InventoryTransaction[];
  onRefresh: () => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all');
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [delta, setDelta] = useState<number>(10);
  const [reason, setReason] = useState('Supplier Restock');

  const filtered = products.filter((p) => {
    if (filter === 'low') return p.stockQty > 0 && p.stockQty <= p.lowStockThreshold;
    if (filter === 'out') return p.stockQty === 0;
    return true;
  });

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    try {
      await apiFetch('/api/admin/inventory/adjust', {
        method: 'POST',
        body: JSON.stringify({ productId: adjustTarget.id, changeQty: delta, reason }),
      });
      notify(`Adjusted stock for ${adjustTarget.sku}.`, 'success');
      setAdjustTarget(null);
      onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to adjust stock.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="inline-flex p-1 bg-slate-100 rounded-lg text-xs font-semibold">
          <button type="button" onClick={() => setFilter('all')} className={`px-3 py-1.5 rounded-md ${filter === 'all' ? 'bg-white shadow-sm' : 'text-slate-600'}`}>
            All SKUs ({products.length})
          </button>
          <button type="button" onClick={() => setFilter('low')} className={`px-3 py-1.5 rounded-md ${filter === 'low' ? 'bg-white shadow-sm text-orange-700' : 'text-slate-600'}`}>
            Low Stock ({products.filter((p) => p.stockQty > 0 && p.stockQty <= p.lowStockThreshold).length})
          </button>
          <button type="button" onClick={() => setFilter('out')} className={`px-3 py-1.5 rounded-md ${filter === 'out' ? 'bg-white shadow-sm text-red-700' : 'text-slate-600'}`}>
            Out of Stock ({products.filter((p) => p.stockQty === 0).length})
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">SKU</th>
              <th className="px-4 py-3 font-semibold">Product</th>
              <th className="px-4 py-3 font-semibold text-right">Available Stock</th>
              <th className="px-4 py-3 font-semibold text-right">Alert Threshold</th>
              <th className="px-4 py-3 font-semibold">Health</th>
              <th className="px-4 py-3 font-semibold text-right">Adjustment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3 font-mono text-slate-600">{p.sku}</td>
                <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                <td className="px-4 py-3 font-mono text-right font-bold tabular-nums">{p.stockQty}</td>
                <td className="px-4 py-3 font-mono text-right text-slate-500 tabular-nums">{p.lowStockThreshold}</td>
                <td className="px-4 py-3">
                  <span className={`font-semibold ${p.stockQty === 0 ? 'text-red-600' : p.stockQty <= p.lowStockThreshold ? 'text-orange-600' : 'text-emerald-700'}`}>
                    {p.stockQty === 0 ? 'Out of Stock' : p.stockQty <= p.lowStockThreshold ? 'Low Stock' : 'Healthy'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustTarget(p);
                      setDelta(10);
                      setReason('Supplier Restock');
                    }}
                    className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    Adjust Stock
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Stock Movement Ledger */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 className="font-display text-base font-bold text-slate-900">Inventory Movement History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-slate-200 text-left text-slate-500">
              <tr>
                <th className="py-2 font-semibold">Date</th>
                <th className="py-2 font-semibold">SKU</th>
                <th className="py-2 font-semibold">Product</th>
                <th className="py-2 font-semibold text-right">Delta</th>
                <th className="py-2 font-semibold text-right">New Qty</th>
                <th className="py-2 font-semibold">Reason / Ref</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td className="py-2 font-mono text-slate-500">{formatDateTime(t.createdAt)}</td>
                  <td className="py-2 font-mono text-slate-700">{t.sku}</td>
                  <td className="py-2 font-medium text-slate-900">{t.productName}</td>
                  <td className={`py-2 font-mono text-right font-bold tabular-nums ${t.changeQty >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                    {t.changeQty >= 0 ? `+${t.changeQty}` : t.changeQty}
                  </td>
                  <td className="py-2 font-mono text-right tabular-nums">{t.newQty}</td>
                  <td className="py-2 text-slate-600">
                    {t.reason} {t.referenceId ? `(${t.referenceId})` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleAdjust} className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 text-sm">
            <h3 className="font-display text-lg font-bold text-slate-900">Adjust Stock: {adjustTarget.name}</h3>
            <p className="text-xs text-slate-500 font-mono">
              Current Stock: {adjustTarget.stockQty} units · SKU {adjustTarget.sku}
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity Delta (+ to add, - to deduct)</label>
              <input
                type="number"
                required
                value={delta}
                onChange={(e) => setDelta(Number(e.target.value))}
                className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reason</label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAdjustTarget(null)} className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" className="px-5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg">Apply Adjustment</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
