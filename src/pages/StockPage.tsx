import React, { useState, useEffect } from 'react';
import { api, exportToCsv } from '../services/api';


export default function StockPage() {
  const [stock, setStock] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'movements' | 'alerts'>('overview');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<any>({ type: 'IN', quantity: 1, reason: '' });
  const [products, setProducts] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [s, m, a, p] = await Promise.all([
        api.getStock(),
        api.getStockMovements(),
        api.getLowStock(),
        api.getProducts(),
      ]);
      setStock(s);
      setMovements(m);
      setAlerts(a);
      setProducts(p);
    } finally { setLoading(false); }
  };

  const handleExportCsv = () => {
    if (activeTab === 'movements') {
      const headers = ['ID', 'Produit', 'Type', 'Quantité', 'Motif', 'Date'];
      const rows = movements.map(m => [
        m.id,
        m.product?.name || '',
        m.type,
        m.quantity,
        m.reason || '',
        new Date(m.createdAt).toLocaleDateString('fr-FR'),
      ]);
      exportToCsv('mouvements_stock', headers, rows);
    } else {
      const headers = ['Produit', 'SKU', 'Catégorie', 'Quantité en Stock', 'Seuil Alerte', 'Statut'];
      const rows = stock.map(s => [
        s.product?.name || '',
        s.product?.sku || '',
        s.product?.category?.name || '',
        s.quantity,
        s.minQuantity,
        s.quantity <= s.minQuantity ? 'ALERTE FAIBLE' : 'OK',
      ]);
      exportToCsv('etat_stock_bi_platform', headers, rows);
    }
  };

  const handleMovement = async () => {
    setSaving(true);
    setError('');
    try {
      await api.addStockMovement({ ...form, productId: Number(form.productId), quantity: Number(form.quantity) });
      setShowModal(false);
      setForm({ type: 'IN', quantity: 1, reason: '' });
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const getStockPct = (qty: number, min: number) => Math.min(100, (qty / Math.max(min * 3, 1)) * 100);

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2>🏭 Gestion du Stock & Entrepôt</h2>
          <p>{alerts.length} alerte(s) de rupture imminente</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleExportCsv}
            className="btn btn-ghost"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            title="Exporter l'état du stock en CSV"
          >
            📥 Exporter CSV
          </button>
          <button id="add-movement-btn" className="btn btn-primary" onClick={() => setShowModal(true)}>
            📦 Nouveau mouvement
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Alert banner */}
        {alerts.length > 0 && (
          <div className="alert alert-danger" style={{ marginBottom: 20 }}>
            ⚠️ {alerts.length} produit(s) proche(s) de la rupture de stock — Action requise !
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {[
            { id: 'overview', label: '📋 Vue globale' },
            { id: 'movements', label: '🔄 Mouvements' },
            { id: 'alerts', label: `⚠️ Alertes (${alerts.length})` },
          ].map(tab => (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveTab(tab.id as any)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}>
            <div className="loading-dots"><span/><span/><span/></div>
          </div>
        ) : activeTab === 'overview' ? (
          <div className="card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Catégorie</th>
                  <th>Quantité</th>
                  <th>Seuil min.</th>
                  <th>État</th>
                  <th>Barre de stock</th>
                </tr>
              </thead>
              <tbody>
                {stock.map(s => {
                  const pct = getStockPct(s.quantity, s.minQuantity);
                  const isLow = s.quantity <= s.minQuantity;
                  const isEmpty = s.quantity === 0;
                  return (
                    <tr key={s.id}>
                      <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{s.product?.name}</td>
                      <td><span className="badge badge-purple">{s.product?.category?.name}</span></td>
                      <td style={{ fontWeight: 700, color: isEmpty ? 'var(--accent-danger)' : isLow ? 'var(--accent-warning)' : 'var(--accent-success)' }}>
                        {s.quantity}
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{s.minQuantity}</td>
                      <td>
                        <span className={`badge ${isEmpty ? 'badge-danger' : isLow ? 'badge-warning' : 'badge-success'}`}>
                          {isEmpty ? '🔴 Rupture' : isLow ? '🟡 Faible' : '🟢 OK'}
                        </span>
                      </td>
                      <td style={{ width: 150 }}>
                        <div className="stock-bar">
                          <div className="stock-bar-fill" style={{
                            width: `${pct}%`,
                            background: isEmpty ? 'var(--accent-danger)' : isLow ? 'var(--accent-warning)' : 'var(--accent-success)',
                          }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : activeTab === 'movements' ? (
          <div className="card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Produit</th>
                  <th>Type</th>
                  <th>Quantité</th>
                  <th>Raison</th>
                </tr>
              </thead>
              <tbody>
                {movements.map(m => (
                  <tr key={m.id}>
                    <td style={{ fontSize: 12 }}>{new Date(m.createdAt).toLocaleDateString('fr-FR')}</td>
                    <td style={{ color: 'var(--text-primary)' }}>{m.product?.name}</td>
                    <td>
                      <span className={`badge ${m.type === 'IN' ? 'badge-success' : m.type === 'OUT' ? 'badge-danger' : 'badge-info'}`}>
                        {m.type === 'IN' ? '📥 Entrée' : m.type === 'OUT' ? '📤 Sortie' : '🔄 Ajustement'}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: m.type === 'IN' ? 'var(--accent-success)' : 'var(--accent-danger)' }}>
                      {m.type === 'IN' ? '+' : '-'}{m.quantity}
                    </td>
                    <td style={{ fontSize: 13, color: 'var(--text-muted)' }}>{m.reason || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            {alerts.length === 0 ? (
              <div className="empty-state" style={{ gridColumn: '1/-1' }}>
                <div className="empty-state-icon">✅</div>
                <h3>Aucune alerte</h3>
                <p>Tous les stocks sont au-dessus du seuil minimum</p>
              </div>
            ) : alerts.map((s: any) => (
              <div key={s.id} className="card" style={{ border: '1px solid rgba(239,68,68,0.3)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>{s.product?.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{s.product?.category?.name}</div>
                  </div>
                  <span className="badge badge-danger">{s.quantity === 0 ? 'Rupture' : 'Critique'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>En stock:</span>
                  <span style={{ fontWeight: 700, color: 'var(--accent-danger)' }}>{s.quantity} unités</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 4 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Seuil minimum:</span>
                  <span style={{ color: 'var(--text-muted)' }}>{s.minQuantity} unités</span>
                </div>
                <div className="stock-bar" style={{ marginTop: 12 }}>
                  <div className="stock-bar-fill" style={{
                    width: `${Math.min(100, (s.quantity / s.minQuantity) * 100)}%`,
                    background: 'var(--accent-danger)',
                  }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">📦 Mouvement de stock</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            {error && <div className="alert alert-danger" style={{ marginBottom: 16 }}>⚠️ {error}</div>}
            <div className="form-group">
              <label className="form-label">Produit *</label>
              <select className="form-control" value={form.productId || ''} onChange={e => setForm({...form, productId: e.target.value})}>
                <option value="">Sélectionner un produit...</option>
                {products.map(p => <option key={p.id} value={p.id}>{p.name} (stock: {p.stock?.quantity || 0})</option>)}
              </select>
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Type *</label>
                <select className="form-control" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                  <option value="IN">📥 Entrée (réapprovisionnement)</option>
                  <option value="OUT">📤 Sortie (perte/retour)</option>
                  <option value="ADJUSTMENT">🔄 Ajustement</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Quantité *</label>
                <input type="number" className="form-control" value={form.quantity} onChange={e => setForm({...form, quantity: Number(e.target.value)})} min={1} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Raison / Note</label>
              <input className="form-control" value={form.reason || ''} onChange={e => setForm({...form, reason: e.target.value})} placeholder="Ex: Réapprovisionnement fournisseur" />
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Annuler</button>
              <button id="save-movement-btn" className="btn btn-primary" onClick={handleMovement} disabled={saving || !form.productId}>
                {saving ? '⏳' : '💾 Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
