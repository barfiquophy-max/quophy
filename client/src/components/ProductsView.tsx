import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  adjustProductStockApi,
  deleteProductApi,
  downloadFileApi,
  fetchProductsApi,
  importProductsApi,
  updateProductApi,
  type AuthUser,
  type ProductItem,
} from '../api';
import { formatMoney, type CurrencyConfig } from '../currency';

interface ProductsViewProps {
  user: AuthUser;
  currency: CurrencyConfig;
  refreshKey: number;
  onOpenNewProductModal: () => void;
  onDataChanged: () => void;
  onToast: (message: string, type?: 'info' | 'error') => void;
}

export function ProductsView({
  user,
  currency,
  refreshKey,
  onOpenNewProductModal,
  onDataChanged,
  onToast,
}: ProductsViewProps) {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [editing, setEditing] = useState<ProductItem | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canManage = user.role === 'admin' || user.role === 'manager';
  const canAdjust = user.role !== 'viewer';

  async function loadProducts() {
    setLoading(true);
    try {
      const res = await fetchProductsApi({ q: query, category, lowStock: lowStockOnly });
      setProducts(res.products);
      setCategories(res.categories);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load products', 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, [query, category, lowStockOnly, refreshKey]);

  async function handleImportFile(file: File | undefined) {
    if (!file) return;
    setImporting(true);
    try {
      const res = await importProductsApi(file);
      onToast(`Imported ${res.imported} new, updated ${res.updated} SKUs (${res.skipped} skipped)`);
      await loadProducts();
      onDataChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Import failed', 'error');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    try {
      await updateProductApi(editing.id, {
        sku: editing.sku,
        name: editing.name,
        category: editing.category,
        unit: editing.unit,
        unit_cost: Number(editing.unit_cost) || 0,
        quantity_on_hand: Number(editing.quantity_on_hand) || 0,
        low_stock_threshold: Number(editing.low_stock_threshold) || 0,
        location: editing.location,
      });
      onToast(`Updated ${editing.sku}`);
      setEditing(null);
      await loadProducts();
      onDataChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed', 'error');
    }
  }

  async function handleDelete(item: ProductItem) {
    try {
      await deleteProductApi(item.id);
      onToast(`Deleted ${item.sku} (${item.name})`);
      await loadProducts();
      onDataChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  }

  async function handleQuickDelta(item: ProductItem, delta: number) {
    try {
      await adjustProductStockApi(item.id, delta, 'Catalog quick adjustment');
      await loadProducts();
      onDataChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Adjustment failed', 'error');
    }
  }

  return (
    <>
      <div className="sessions-toolbar">
        <div className="sessions-filters">
          <div className="search-input-wrap">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search SKU, product name, barcode, location..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: 12,
              border: '1.5px solid var(--border-subtle)',
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: 13.5,
            }}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn-outline-action"
            style={
              lowStockOnly
                ? { borderColor: '#f59e0b', color: '#d97706', background: 'rgba(245, 158, 11, 0.1)' }
                : undefined
            }
            onClick={() => setLowStockOnly((v) => !v)}
          >
            <AlertTriangle size={15} />
            Low Stock Only
          </button>
        </div>

        <div className="sheet-actions">
          {canManage && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx"
                style={{ display: 'none' }}
                onChange={(e) => handleImportFile(e.target.files?.[0])}
              />
              <button
                type="button"
                className="btn-outline-action"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={15} />
                {importing ? 'Importing...' : 'Import CSV / Excel'}
              </button>
            </>
          )}
          <button
            type="button"
            className="btn-outline-action"
            onClick={() =>
              downloadFileApi('/api/products/export.csv', 'product-catalog.csv').then(() =>
                onToast('Exported product-catalog.csv')
              )
            }
          >
            <Download size={15} />
            CSV
          </button>
          <button
            type="button"
            className="btn-outline-action"
            onClick={() =>
              downloadFileApi('/api/products/export.xlsx', 'quophy-inventory-catalog.xlsx').then(() =>
                onToast('Exported quophy-inventory-catalog.xlsx')
              )
            }
          >
            <FileSpreadsheet size={15} />
            Excel
          </button>
          {canManage && (
            <button type="button" className="btn-primary-glow" onClick={onOpenNewProductModal}>
              <Plus size={16} />
              Add Product
            </button>
          )}
        </div>
      </div>

      <section className="dash-card">
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading product catalog...</p>
        ) : products.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No products match your current filter.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="counting-table">
              <thead>
                <tr>
                  <th>SKU &amp; Product</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Unit Cost</th>
                  <th>On Hand</th>
                  <th>Valuation</th>
                  <th>Status</th>
                  {canManage && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  const isOut = p.quantity_on_hand <= 0;
                  const isLow = !isOut && p.quantity_on_hand <= p.low_stock_threshold;
                  return (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {p.sku}
                          {p.barcode ? ` • ${p.barcode}` : ''}
                        </div>
                      </td>
                      <td>{p.category}</td>
                      <td style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>{p.location || '—'}</td>
                      <td>{formatMoney(p.unit_cost, currency)}</td>
                      <td>
                        <div className="qty-stepper">
                          {canAdjust && (
                            <button type="button" className="step-btn" onClick={() => handleQuickDelta(p, -1)}>
                              -
                            </button>
                          )}
                          <span style={{ minWidth: 48, textAlign: 'center', fontWeight: 700 }}>
                            {p.quantity_on_hand} {p.unit}
                          </span>
                          {canAdjust && (
                            <button type="button" className="step-btn" onClick={() => handleQuickDelta(p, 1)}>
                              +
                            </button>
                          )}
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{formatMoney(p.quantity_on_hand * p.unit_cost, currency)}</td>
                      <td>
                        <span
                          className={`status-pill ${isOut ? 'cancelled' : isLow ? 'in_progress' : 'completed'}`}
                          style={isLow ? { background: 'rgba(245, 158, 11, 0.16)', color: '#d97706' } : undefined}
                        >
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'Healthy'}
                        </span>
                      </td>
                      {canManage && (
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 32, height: 32 }}
                              title="Edit product"
                              onClick={() => setEditing(p)}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 32, height: 32, color: '#ef4444' }}
                              title="Delete product"
                              onClick={() => handleDelete(p)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Edit {editing.sku}</h3>
              <button type="button" className="icon-btn" onClick={() => setEditing(null)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="form-grid">
                <div className="field">
                  <label>SKU</label>
                  <input
                    type="text"
                    required
                    value={editing.sku}
                    onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Category</label>
                  <input
                    type="text"
                    required
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>Product Name</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Unit Cost ({currency.symbol})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editing.unit_cost}
                    onChange={(e) => setEditing({ ...editing, unit_cost: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Quantity On Hand</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editing.quantity_on_hand}
                    onChange={(e) => setEditing({ ...editing, quantity_on_hand: Number(e.target.value) })}
                  />
                </div>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Low-Stock Threshold</label>
                  <input
                    type="number"
                    min="0"
                    value={editing.low_stock_threshold}
                    onChange={(e) => setEditing({ ...editing, low_stock_threshold: Number(e.target.value) })}
                  />
                </div>
                <div className="field">
                  <label>Location</label>
                  <input
                    type="text"
                    value={editing.location}
                    onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-teal">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
