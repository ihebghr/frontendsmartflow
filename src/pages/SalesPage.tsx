import React, { useState, useEffect } from 'react';
import { api, exportToCsv } from '../services/api';
import InvoiceModal from '../components/InvoiceModal';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 0 }).format(v);

interface SaleItem {
  productId: number;
  quantity: number;
}

export default function SalesPage() {
  const [sales, setSales] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [selectedSaleForInvoice, setSelectedSaleForInvoice] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [items, setItems] = useState<SaleItem[]>([{ productId: 0, quantity: 1 }]);
  const [selectedClient, setSelectedClient] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('ESPECES');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [filterDate, setFilterDate] = useState('');

  useEffect(() => { loadData(); }, []);
  useEffect(() => { loadSales(); }, [filterDate]);

  const loadData = async () => {
    try {
      const [s, p, c] = await Promise.all([api.getSales(), api.getProducts(), api.getClients()]);
      setSales(s);
      setProducts(p);
      setClients(c);
    } finally { setLoading(false); }
  };

  const loadSales = async () => {
    const params = filterDate ? `startDate=${filterDate}&endDate=${filterDate}` : '';
    const s = await api.getSales(params);
    setSales(s);
  };

  const openDetail = async (sale: any) => {
    const detail = await api.getSale(sale.id);
    setShowDetail(detail);
  };

  const addItem = () => setItems([...items, { productId: 0, quantity: 1 }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i: number, key: string, val: any) => {
    const updated = [...items];
    updated[i] = { ...updated[i], [key]: val };
    setItems(updated);
  };

  const getTotal = () => {
    return items.reduce((sum, item) => {
      const p = products.find(p => p.id === Number(item.productId));
      return sum + (p ? Number(p.price) * item.quantity : 0);
    }, 0);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const validItems = items.filter(i => i.productId && i.quantity > 0);
      if (validItems.length === 0) { setError('Ajoutez au moins un produit'); setSaving(false); return; }
      await api.createSale({
        clientId: selectedClient ? Number(selectedClient) : undefined,
        paymentMethod,
        items: validItems.map(i => ({ productId: Number(i.productId), quantity: Number(i.quantity) })),
        notes: notes || undefined,
      });
      setShowModal(false);
      setItems([{ productId: 0, quantity: 1 }]);
      setSelectedClient('');
      setPaymentMethod('ESPECES');
      setNotes('');
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Facture N°', 'Client', 'Articles', 'Montant TTC (TND)', 'Mode Règlement', 'Conseiller', 'Date'];
    const rows = sales.map(s => [
      s.invoiceNumber || `FAC-${String(s.id).padStart(4, '0')}`,
      s.client?.name || 'Comptoir',
      (s.items || []).map((i: any) => `${i.product?.name || 'Article'} (x${i.quantity})`).join(', '),
      s.totalAmount,
      s.paymentMethod || 'ESPECES',
      s.user?.name || '',
      new Date(s.createdAt).toLocaleDateString('fr-FR'),
    ]);
    exportToCsv('ventes_bi_platform', headers, rows);
  };

  const todaySales = sales.filter(s => {
    const today = new Date().toDateString();
    return new Date(s.createdAt).toDateString() === today;
  });
  const todayRevenue = todaySales.reduce((sum, s) => sum + Number(s.totalAmount), 0);
  const totalRevenue = sales.reduce((sum, s) => sum + Number(s.totalAmount), 0);

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2>💰 Gestion des Ventes & Facturation</h2>
          <p>{sales.length} transaction(s) — Chiffre d'Affaires : {formatCurrency(totalRevenue)}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleExportCsv}
            className="btn btn-ghost"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            title="Exporter l'historique complet en CSV"
          >
            📥 Exporter CSV
          </button>
          <button id="new-sale-btn" className="btn btn-success" onClick={() => setShowModal(true)}>
            ➕ Nouvelle vente
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 20 }}>
          <div className="kpi-card success">
            <div className="kpi-icon" style={{ background: 'rgba(16,185,129,0.15)', color: 'var(--accent-success)' }}>📅</div>
            <div className="kpi-value">{formatCurrency(todayRevenue)}</div>
            <div className="kpi-label">CA aujourd'hui ({todaySales.length} ventes)</div>
          </div>
          <div className="kpi-card primary">
            <div className="kpi-icon" style={{ background: 'rgba(99,102,241,0.15)', color: 'var(--accent-primary)' }}>📊</div>
            <div className="kpi-value">{formatCurrency(totalRevenue)}</div>
            <div className="kpi-label">CA total historique</div>
          </div>
          <div className="kpi-card info">
            <div className="kpi-icon" style={{ background: 'rgba(59,130,246,0.15)', color: 'var(--accent-info)' }}>🧾</div>
            <div className="kpi-value">{sales.length}</div>
            <div className="kpi-label">Factures émises</div>
          </div>
        </div>

        <div className="card">
          <div className="toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Filtrer par date :</label>
              <input
                type="date"
                className="form-control"
                style={{ width: 180 }}
                value={filterDate}
                onChange={e => setFilterDate(e.target.value)}
              />
              {filterDate && <button className="btn btn-ghost btn-sm" onClick={() => setFilterDate('')}>✕ Effacer</button>}
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <div className="loading-dots"><span/><span/><span/></div>
            </div>
          ) : sales.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">💰</div>
              <h3>Aucune vente enregistrée</h3>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Facture N°</th>
                  <th>Client</th>
                  <th>Articles</th>
                  <th>Montant TTC</th>
                  <th>Règlement</th>
                  <th>Vendeur</th>
                  <th>Date</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sales.map(sale => (
                  <tr key={sale.id}>
                    <td>
                      <span style={{ fontWeight: 700, color: 'var(--color-primary)', fontSize: 13 }}>
                        {sale.invoiceNumber || `FAC-${String(sale.id).padStart(4, '0')}`}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                      {sale.client?.name || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Comptoir</span>}
                    </td>
                    <td>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {sale.items?.slice(0, 2).map((i: any) => i.product?.name).join(', ')}
                        {sale.items?.length > 2 && ` +${sale.items.length - 2}`}
                      </div>
                    </td>
                    <td style={{ fontWeight: 700, color: 'var(--accent-success)' }}>
                      {formatCurrency(sale.totalAmount)}
                    </td>
                    <td>
                      <span
                        className="badge badge-default"
                        style={{
                          fontSize: 10,
                          padding: '2px 8px',
                          textTransform: 'uppercase',
                        }}
                      >
                        {sale.paymentMethod || 'ESPECES'}
                      </span>
                    </td>
                    <td style={{ fontSize: 12 }}>{sale.user?.name}</td>
                    <td style={{ fontSize: 12 }}>{new Date(sale.createdAt).toLocaleDateString('fr-FR')}</td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          id={`view-sale-${sale.id}`}
                          className="btn btn-ghost btn-sm"
                          onClick={() => openDetail(sale)}
                          title="Détail de la commande"
                        >
                          👁️
                        </button>
                        <button
                          className="btn btn-primary btn-sm"
                          style={{ fontSize: 11, padding: '4px 8px' }}
                          onClick={() => setSelectedSaleForInvoice(sale)}
                          title="Générer / Imprimer la Facture"
                        >
                          🧾 Facture
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* New Sale Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h3 className="modal-title">🛒 Nouvelle vente</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            {error && <div className="alert alert-danger" style={{ marginBottom: 16 }}>⚠️ {error}</div>}

            <div className="form-group">
              <label className="form-label">Client (optionnel)</label>
              <select className="form-control" value={selectedClient} onChange={e => setSelectedClient(e.target.value)}>
                <option value="">Vente anonyme</option>
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <label className="form-label" style={{ marginBottom: 0 }}>Articles *</label>
                <button className="btn btn-ghost btn-sm" onClick={addItem}>➕ Ajouter</button>
              </div>
              {items.map((item, idx) => {
                const p = products.find(p => p.id === Number(item.productId));
                return (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 100px 90px 32px', gap: 8, marginBottom: 8, alignItems: 'center' }}>
                    <select className="form-control" value={item.productId} onChange={e => updateItem(idx, 'productId', Number(e.target.value))}>
                      <option value={0}>Sélectionner...</option>
                      {products.map(p => <option key={p.id} value={p.id}>{p.name} — {formatCurrency(Number(p.price))}</option>)}
                    </select>
                    <input type="number" className="form-control" value={item.quantity} min={1} onChange={e => updateItem(idx, 'quantity', Number(e.target.value))} />
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-success)', textAlign: 'right' }}>
                      {p ? formatCurrency(Number(p.price) * item.quantity) : '—'}
                    </div>
                    {items.length > 1 && (
                      <button className="btn btn-ghost btn-sm" onClick={() => removeItem(idx)} style={{ color: 'var(--accent-danger)', padding: '4px 8px' }}>✕</button>
                    )}
                  </div>
                );
              })}
              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Total</span>
                <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-success)' }}>{formatCurrency(getTotal())}</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Mode de Règlement</label>
                <select className="form-control" value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)}>
                  <option value="ESPECES">💵 Espèces</option>
                  <option value="CARTE">💳 Carte Bancaire</option>
                  <option value="VIREMENT">🏦 Virement Bancaire</option>
                  <option value="CHEQUE">📝 Chèque</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Notes</label>
                <input className="form-control" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes optionnelles..." />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Annuler</button>
              <button id="confirm-sale-btn" className="btn btn-success" onClick={handleSave} disabled={saving}>
                {saving ? '⏳' : `💾 Confirmer — ${formatCurrency(getTotal())}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sale Detail Modal */}
      {showDetail && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowDetail(null)}>
          <div className="modal" style={{ maxWidth: 560 }}>
            <div className="modal-header">
              <h3 className="modal-title">🧾 {showDetail.invoiceNumber || `Vente #${showDetail.id}`}</h3>
              <button className="modal-close" onClick={() => setShowDetail(null)}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>CLIENT</div>
                <div style={{ fontWeight: 600 }}>{showDetail.client?.name || 'Comptoir'}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>DATE</div>
                <div style={{ fontWeight: 600 }}>{new Date(showDetail.createdAt).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>RÈGLEMENT & VENDEUR</div>
                <div style={{ fontWeight: 600 }}>{showDetail.paymentMethod || 'ESPECES'} • {showDetail.user?.name}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>TOTAL TTC</div>
                <div style={{ fontWeight: 800, color: 'var(--accent-success)', fontSize: 18 }}>{formatCurrency(showDetail.totalAmount)}</div>
              </div>
            </div>
            <table className="data-table">
              <thead>
                <tr><th>Produit</th><th>Qté</th><th>P.U.</th><th>Total</th></tr>
              </thead>
              <tbody>
                {showDetail.items?.map((item: any) => (
                  <tr key={item.id}>
                    <td style={{ color: 'var(--text-primary)' }}>{item.product?.name}</td>
                    <td>{item.quantity}</td>
                    <td>{formatCurrency(item.unitPrice)}</td>
                    <td style={{ fontWeight: 600, color: 'var(--accent-success)' }}>{formatCurrency(item.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                className="btn btn-primary"
                onClick={() => {
                  const saleToPrint = showDetail;
                  setShowDetail(null);
                  setSelectedSaleForInvoice(saleToPrint);
                }}
              >
                🧾 Imprimer la Facture Officielle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {selectedSaleForInvoice && (
        <InvoiceModal
          sale={selectedSaleForInvoice}
          onClose={() => setSelectedSaleForInvoice(null)}
        />
      )}
    </>
  );
}
