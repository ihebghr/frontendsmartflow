import React, { useState, useEffect } from 'react';
import { api, exportToCsv } from '../services/api';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 0 }).format(v);

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { loadData(); }, []);
  useEffect(() => { loadProducts(); }, [search, selectedCategory]);

  const loadData = async () => {
    try {
      const [prods, cats] = await Promise.all([api.getProducts(), api.getCategories()]);
      setProducts(prods);
      setCategories(cats);
    } finally { setLoading(false); }
  };

  const loadProducts = async () => {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (selectedCategory) params.append('categoryId', selectedCategory);
    const prods = await api.getProducts(params.toString());
    setProducts(prods);
  };

  const openCreate = () => {
    setEditProduct(null);
    setForm({ price: '', costPrice: '', initialStock: 0, minQuantity: 5 });
    setError('');
    setShowModal(true);
  };

  const openEdit = (p: any) => {
    setEditProduct(p);
    setForm({ name: p.name, description: p.description, price: p.price, costPrice: p.costPrice, sku: p.sku, categoryId: p.categoryId });
    setError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      if (editProduct) {
        await api.updateProduct(editProduct.id, form);
      } else {
        await api.createProduct(form);
      }
      setShowModal(false);
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Supprimer ce produit ?')) return;
    await api.deleteProduct(id);
    loadData();
  };

  const getStockStatus = (stock: any) => {
    if (!stock) return { label: 'N/A', cls: 'badge-default' };
    if (stock.quantity === 0) return { label: 'Rupture', cls: 'badge-danger' };
    if (stock.quantity <= stock.minQuantity) return { label: 'Faible', cls: 'badge-warning' };
    return { label: 'OK', cls: 'badge-success' };
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Nom', 'SKU', 'Catégorie', 'Prix Vente (TND)', 'Coût Achat (TND)', 'Stock Actuel', 'Stock Min'];
    const rows = products.map(p => [
      p.id,
      p.name,
      p.sku,
      p.category?.name || '',
      p.price,
      p.costPrice || '',
      p.stock?.quantity ?? 0,
      p.stock?.minQuantity ?? 5,
    ]);
    exportToCsv('catalogue_produits_bi_platform', headers, rows);
  };

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2>📦 Gestion des Produits</h2>
          <p>{products.length} produit(s) dans le catalogue</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleExportCsv}
            className="btn btn-ghost"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            title="Exporter en CSV"
          >
            📥 Exporter CSV
          </button>
          <button id="add-product-btn" className="btn btn-primary" onClick={openCreate}>
            ➕ Nouveau produit
          </button>
        </div>
      </div>

      <div className="page-content">
        <div className="card">
          <div className="toolbar">
            <div className="search-wrapper">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                className="search-input"
                placeholder="Rechercher un produit..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <select
              className="form-control"
              style={{ width: 200 }}
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
            >
              <option value="">Toutes les catégories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <div className="loading-dots"><span/><span/><span/></div>
            </div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📦</div>
              <h3>Aucun produit trouvé</h3>
              <p>Ajoutez votre premier produit pour commencer</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>SKU</th>
                  <th>Prix</th>
                  <th>Stock</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map(p => {
                  const status = getStockStatus(p.stock);
                  return (
                    <tr key={p.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.name}</div>
                        {p.description && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.description}</div>}
                      </td>
                      <td><span className="badge badge-purple">{p.category?.name}</span></td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.sku}</td>
                      <td style={{ fontWeight: 600, color: 'var(--accent-success)' }}>{formatCurrency(p.price)}</td>
                      <td>{p.stock?.quantity ?? '—'}</td>
                      <td><span className={`badge ${status.cls}`}>{status.label}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button id={`edit-product-${p.id}`} className="btn btn-ghost btn-sm" onClick={() => openEdit(p)}>✏️</button>
                          <button id={`delete-product-${p.id}`} className="btn btn-ghost btn-sm" onClick={() => handleDelete(p.id)} style={{ color: 'var(--accent-danger)' }}>🗑️</button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">{editProduct ? '✏️ Modifier le produit' : '➕ Nouveau produit'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            {error && <div className="alert alert-danger" style={{ marginBottom: 16 }}>⚠️ {error}</div>}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Nom *</label>
                <input className="form-control" value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} placeholder="iPhone 15 Pro" />
              </div>
              <div className="form-group">
                <label className="form-label">SKU *</label>
                <input className="form-control" value={form.sku || ''} onChange={e => setForm({...form, sku: e.target.value})} placeholder="IPH-15-PRO" disabled={!!editProduct} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input className="form-control" value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} placeholder="Description du produit..." />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Prix de vente (TND) *</label>
                <input type="number" className="form-control" value={form.price || ''} onChange={e => setForm({...form, price: Number(e.target.value)})} placeholder="0.00" />
              </div>
              <div className="form-group">
                <label className="form-label">Prix d'achat (TND)</label>
                <input type="number" className="form-control" value={form.costPrice || ''} onChange={e => setForm({...form, costPrice: Number(e.target.value)})} placeholder="0.00" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Catégorie *</label>
              <select className="form-control" value={form.categoryId || ''} onChange={e => setForm({...form, categoryId: Number(e.target.value)})}>
                <option value="">Sélectionner...</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            {!editProduct && (
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Stock initial</label>
                  <input type="number" className="form-control" value={form.initialStock || 0} onChange={e => setForm({...form, initialStock: Number(e.target.value)})} />
                </div>
                <div className="form-group">
                  <label className="form-label">Stock minimum</label>
                  <input type="number" className="form-control" value={form.minQuantity || 5} onChange={e => setForm({...form, minQuantity: Number(e.target.value)})} />
                </div>
              </div>
            )}
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Annuler</button>
              <button id="save-product-btn" className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? '⏳ Enregistrement...' : '💾 Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
