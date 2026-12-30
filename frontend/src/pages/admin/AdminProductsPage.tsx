import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Edit2, Loader2, Plus, Power, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews';
import {
  adminCreateProduct,
  adminDeleteProduct,
  adminGetProducts,
  adminUpdateProduct,
  adminUploadImage,
} from '../../lib/adminApi';
import { formatCurrency } from '../../lib/format';
import type { AdminProduct } from '../../types/admin';
import styles from './Admin.module.css';

interface ProductFormState {
  name: string;
  category: string;
  brand: string;
  sku: string;
  description: string;
  price: string;
  mrp: string;
  stock_qty: string;
  low_stock_threshold: string;
  image_url: string;
  image_urls: string[];
  is_featured: boolean;
  is_active: boolean;
}

const emptyForm: ProductFormState = {
  name: '',
  category: 'Chargers & Adapters',
  brand: '',
  sku: '',
  description: '',
  price: '',
  mrp: '',
  stock_qty: '10',
  low_stock_threshold: '5',
  image_url: '',
  image_urls: [],
  is_featured: false,
  is_active: true,
};

export function AdminProductsPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminProduct | null>(null);
  const [form, setForm] = useState<ProductFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const mainFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminGetProducts({ search, lowStock: lowStockOnly });
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [search, lowStockOnly]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadProducts(), 200);
    return () => window.clearTimeout(t);
  }, [loadProducts]);

  const openCreateModal = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: AdminProduct) => {
    setEditing(product);
    setForm({
      name: product.name,
      category: product.category,
      brand: product.brand,
      sku: product.sku,
      description: product.description,
      price: String(product.price),
      mrp: String(product.mrp),
      stock_qty: String(product.stock_qty),
      low_stock_threshold: String(product.low_stock_threshold),
      image_url: product.image_url,
      image_urls: (product.image_urls ?? []).filter((u) => u && u !== product.image_url),
      is_featured: product.is_featured,
      is_active: product.is_active,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleMainImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    setUploadingMain(true);
    try {
      const url = await adminUploadImage(file);
      setForm((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to upload main image.');
    } finally {
      setUploadingMain(false);
    }
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setFormError(null);
    setUploadingGallery(true);
    try {
      const uploaded: string[] = [];
      for (const file of files.slice(0, 10)) {
        const url = await adminUploadImage(file);
        uploaded.push(url);
      }
      setForm((prev) => ({
        ...prev,
        image_urls: [...prev.image_urls, ...uploaded].slice(0, 10),
      }));
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to upload gallery photos.');
    } finally {
      setUploadingGallery(false);
    }
  };

  const removeGalleryImage = (index: number) => {
    setForm((prev) => ({
      ...prev,
      image_urls: prev.image_urls.filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.image_url.trim()) {
      setFormError('Please upload a main product photo.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category.trim(),
        brand: form.brand.trim(),
        sku: form.sku.trim(),
        description: form.description.trim(),
        specs: editing?.specs ?? {},
        price: Number(form.price),
        mrp: Number(form.mrp),
        stock_qty: Number(form.stock_qty),
        low_stock_threshold: Number(form.low_stock_threshold),
        image_url: form.image_url.trim(),
        image_urls: form.image_urls,
        is_featured: form.is_featured,
        is_active: form.is_active,
      };

      if (editing) {
        await adminUpdateProduct(editing.id, payload);
      } else {
        await adminCreateProduct(payload);
      }
      setModalOpen(false);
      await loadProducts();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickRestock = async (product: AdminProduct, addQty = 5) => {
    try {
      await adminUpdateProduct(product.id, { stock_qty: product.stock_qty + addQty });
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restock failed.');
    }
  };

  const handleToggleActive = async (product: AdminProduct) => {
    try {
      await adminUpdateProduct(product.id, { is_active: !product.is_active });
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update product visibility.');
    }
  };

  const handleSoftDelete = async (product: AdminProduct) => {
    if (!window.confirm(`Soft-delete "${product.name}"? It will be hidden from the storefront.`)) {
      return;
    }
    try {
      await adminDeleteProduct(product.id);
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>Products &amp; Stock Management</h2>
        <button type="button" onClick={openCreateModal} className={styles.primaryBtn}>
          <Plus size={16} />
          <span>Add Product</span>
        </button>
      </div>

      <div className={styles.toolbar}>
        <input
          type="search"
          placeholder="Search name, SKU, brand…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.input}
          style={{ minWidth: '240px' }}
        />
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.875rem' }}>
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => setLowStockOnly(e.target.checked)}
          />
          <span>Low / Out of stock only</span>
        </label>
        <button type="button" onClick={() => void loadProducts()} className={styles.smallBtn}>
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <LoadingState label="Loading inventory…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadProducts()} />
      ) : products.length === 0 ? (
        <EmptyState title="No products found" message="Try clearing filters or add a new product." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Price / MRP</th>
                <th>Stock</th>
                <th>State</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const isLow = p.stock_qty <= p.low_stock_threshold;
                return (
                  <tr
                    key={p.id}
                    className={`${!p.is_active ? styles.rowInactive : isLow ? styles.rowLowStock : ''}`}
                  >
                    <td>
                      <strong>{p.name}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        {p.brand} · {p.category}
                      </div>
                    </td>
                    <td className={styles.mono}>{p.sku}</td>
                    <td>
                      <strong>{formatCurrency(p.price)}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                        MRP {formatCurrency(p.mrp)}
                      </div>
                    </td>
                    <td>
                      <strong>{p.stock_qty}</strong>{' '}
                      <span
                        className={`${styles.badge} ${
                          p.stock_qty <= 0
                            ? styles.badgeDanger
                            : isLow
                              ? styles.badgeWarning
                              : styles.badgeSuccess
                        }`}
                      >
                        {p.stock_qty <= 0 ? 'OUT' : isLow ? 'LOW' : 'OK'}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`${styles.badge} ${
                          p.is_active ? styles.badgeSuccess : styles.badgeDanger
                        }`}
                      >
                        {p.is_active ? 'Active' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <div className={styles.actionsCell}>
                        <button
                          type="button"
                          onClick={() => openEditModal(p)}
                          className={styles.smallBtn}
                        >
                          <Edit2 size={12} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQuickRestock(p, 5)}
                          className={styles.smallBtn}
                        >
                          +5 Stock
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleActive(p)}
                          className={styles.smallBtn}
                          title={p.is_active ? 'Hide from store' : 'Restore to store'}
                        >
                          <Power size={12} />
                        </button>
                        {p.is_active && (
                          <button
                            type="button"
                            onClick={() => void handleSoftDelete(p)}
                            className={`${styles.smallBtn} ${styles.dangerBtn}`}
                            title="Soft delete product"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className={styles.backdrop} role="dialog" aria-modal="true">
          <div className={styles.modal}>
            <div className={styles.modalHeader}>
              <h3 className={styles.panelTitle}>
                {editing ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button type="button" className={styles.smallBtn} onClick={() => setModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            {formError && <div className={styles.errorBox}>{formError}</div>}

            <form onSubmit={(e) => void handleSave(e)}>
              <div className={styles.modalGrid}>
                <div className={`${styles.field} ${styles.spanFull}`}>
                  <label className={styles.fieldLabel}>Product Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>Category *</label>
                  <input
                    required
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>Brand *</label>
                  <input
                    required
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>SKU *</label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>Main Product Photo *</label>
                  <input
                    ref={mainFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    style={{ display: 'none' }}
                    onChange={(e) => void handleMainImageUpload(e)}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    {form.image_url ? (
                      <img
                        src={form.image_url}
                        alt="Main product preview"
                        style={{
                          width: 56,
                          height: 56,
                          objectFit: 'cover',
                          borderRadius: 10,
                          border: '1px solid rgba(15, 23, 42, 0.14)',
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: 56,
                          height: 56,
                          borderRadius: 10,
                          border: '1px dashed rgba(15, 23, 42, 0.25)',
                          background: '#f8fafc',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.7rem',
                          color: '#64748b',
                        }}
                      >
                        No photo
                      </div>
                    )}
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={uploadingMain}
                      onClick={() => mainFileRef.current?.click()}
                      style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                    >
                      {uploadingMain ? <Loader2 size={14} /> : <Upload size={14} />}
                      <span>
                        {uploadingMain
                          ? 'Uploading…'
                          : form.image_url
                            ? 'Change Photo'
                            : 'Upload Photo'}
                      </span>
                    </button>
                  </div>
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>Selling Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>MRP (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>Stock Qty *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.stock_qty}
                    onChange={(e) => setForm({ ...form, stock_qty: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>Low Stock Threshold *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.low_stock_threshold}
                    onChange={(e) => setForm({ ...form, low_stock_threshold: e.target.value })}
                    className={styles.input}
                  />
                </div>
                <div className={`${styles.field} ${styles.spanFull}`}>
                  <label className={styles.fieldLabel}>
                    Gallery Photos (extra angles, optional)
                  </label>
                  <input
                    ref={galleryFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    style={{ display: 'none' }}
                    onChange={(e) => void handleGalleryUpload(e)}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={uploadingGallery || form.image_urls.length >= 10}
                      onClick={() => galleryFileRef.current?.click()}
                      style={{ padding: '8px 14px', fontSize: '0.82rem' }}
                    >
                      {uploadingGallery ? <Loader2 size={14} /> : <Upload size={14} />}
                      <span>
                        {uploadingGallery ? 'Uploading…' : 'Upload Gallery Photos'}
                      </span>
                    </button>
                    <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      {form.image_urls.length}/10 photos · JPG, PNG, WebP (max 5 MB each)
                    </span>
                  </div>
                  {form.image_urls.length > 0 && (
                    <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                      {form.image_urls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          style={{ position: 'relative', width: 62, height: 62 }}
                        >
                          <img
                            src={url}
                            alt={`Gallery angle ${idx + 1}`}
                            style={{
                              width: 62,
                              height: 62,
                              objectFit: 'cover',
                              borderRadius: 8,
                              border: '1px solid rgba(15, 23, 42, 0.14)',
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(idx)}
                            title="Remove photo"
                            aria-label={`Remove photo ${idx + 1}`}
                            style={{
                              position: 'absolute',
                              top: -6,
                              right: -6,
                              width: 20,
                              height: 20,
                              borderRadius: '50%',
                              border: 'none',
                              background: '#dc2626',
                              color: '#fff',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className={`${styles.field} ${styles.spanFull}`}>
                  <label className={styles.fieldLabel}>Description *</label>
                  <textarea
                    required
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className={styles.textarea}
                  />
                </div>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                  />
                  <span>Featured on Home Page</span>
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                  />
                  <span>Active (visible in store)</span>
                </label>
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className={styles.smallBtn}
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={styles.primaryBtn}>
                  {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
