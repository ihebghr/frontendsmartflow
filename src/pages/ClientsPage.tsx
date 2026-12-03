import React, { useState, useEffect } from 'react';
import { api, exportToCsv } from '../services/api';

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 0 }).format(v);

export default function ClientsPage() {
  const [clients, setClients] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDetail, setShowDetail] = useState<any>(null);
  const [editClient, setEditClient] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { loadClients(); }, [search]);

  const loadClients = async () => {
    try {
      const data = await api.getClients(search || undefined);
      setClients(data);
    } finally { setLoading(false); }
  };

  const openDetail = async (client: any) => {
    const detail = await api.getClient(client.id);
    setShowDetail(detail);
  };

  const openCreate = () => {
    setEditClient(null);
    setForm({});
    setError('');
    setShowModal(true);
  };

  const openEdit = (c: any) => {
    setEditClient(c);
    setForm({ name: c.name, email: c.email, phone: c.phone, address: c.address });
    setError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      if (editClient) {
        await api.updateClient(editClient.id, form);
      } else {
        await api.createClient(form);
      }
      setShowModal(false);
      loadClients();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Supprimer ce client ?')) return;
    await api.deleteClient(id);
    loadClients();
  };

  const getTotalRevenue = (client: any) => {
    return client.sales?.reduce((sum: number, s: any) => sum + Number(s.totalAmount), 0) || 0;
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Nom', 'Email', 'Téléphone', 'Adresse', 'Total Commandes (TND)'];
    const rows = clients.map(c => [
      c.id,
      c.name,
      c.email || '',
      c.phone || '',
      c.address || '',
      getTotalRevenue(c),
    ]);
    exportToCsv('clients_bi_platform', headers, rows);
  };

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2>👥 Gestion des Clients & CRM</h2>
          <p>{clients.length} client(s) enregistré(s)</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleExportCsv}
            className="btn btn-ghost"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            title="Exporter les clients en CSV"
          >
            📥 Exporter CSV
          </button>
          <button id="add-client-btn" className="btn btn-primary" onClick={openCreate}>
            ➕ Nouveau client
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
                placeholder="Rechercher par nom ou email..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <div className="loading-dots"><span/><span/><span/></div>
            </div>
          ) : clients.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">👥</div>
              <h3>Aucun client trouvé</h3>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Contact</th>
                  <th>Ventes</th>
                  <th>CA Total</th>
                  <th>Inscrit le</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {clients.map((c: any) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 34, height: 34, borderRadius: '50%',
                          background: 'var(--gradient-primary)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          fontSize: 14, fontWeight: 700, flexShrink: 0, color: '#ffffff',
                        }}>
                          {c.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.name}</div>
                          {c.address && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.address}</div>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: 13 }}>{c.email || '—'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.phone || '—'}</div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{c._count?.sales || 0}</td>
                    <td style={{ fontWeight: 600, color: 'var(--accent-success)' }}>
                      {formatCurrency(getTotalRevenue(c))}
                    </td>
                    <td style={{ fontSize: 12 }}>{new Date(c.createdAt).toLocaleDateString('fr-FR')}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button id={`view-client-${c.id}`} className="btn btn-ghost btn-sm" onClick={() => openDetail(c)} title="Voir l'historique">👁️</button>
                        <button id={`edit-client-${c.id}`} className="btn btn-ghost btn-sm" onClick={() => openEdit(c)}>✏️</button>
                        <button id={`delete-client-${c.id}`} className="btn btn-ghost btn-sm" onClick={() => handleDelete(c.id)} style={{ color: 'var(--accent-danger)' }}>🗑️</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">{editClient ? '✏️ Modifier le client' : '➕ Nouveau client'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            {error && <div className="alert alert-danger" style={{ marginBottom: 16 }}>⚠️ {error}</div>}
            <div className="form-group">
              <label className="form-label">Nom *</label>
              <input className="form-control" value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} placeholder="Société ABC" />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-control" value={form.email || ''} onChange={e => setForm({...form, email: e.target.value})} placeholder="contact@abc.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Téléphone</label>
                <input className="form-control" value={form.phone || ''} onChange={e => setForm({...form, phone: e.target.value})} placeholder="+216 71 234 567" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Adresse</label>
              <input className="form-control" value={form.address || ''} onChange={e => setForm({...form, address: e.target.value})} placeholder="12 Rue de la République, Tunis" />
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Annuler</button>
              <button id="save-client-btn" className="btn btn-primary" onClick={handleSave} disabled={saving || !form.name}>
                {saving ? '⏳' : '💾 Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Client Detail Modal */}
      {showDetail && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowDetail(null)}>
          <div className="modal" style={{ maxWidth: 680 }}>
            <div className="modal-header">
              <h3 className="modal-title">👤 {showDetail.name}</h3>
              <button className="modal-close" onClick={() => setShowDetail(null)}>✕</button>
            </div>
            <div className="grid-2" style={{ marginBottom: 20 }}>
              <div style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: 14 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>TOTAL ACHATS</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-success)' }}>
                  {formatCurrency(showDetail.sales?.reduce((s: number, v: any) => s + Number(v.totalAmount), 0) || 0)}
                </div>
              </div>
              <div style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: 14 }}>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>COMMANDES</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--accent-primary)' }}>{showDetail.sales?.length || 0}</div>
              </div>
            </div>
            <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: 'var(--text-secondary)' }}>Historique des commandes</h4>
            <div style={{ maxHeight: 300, overflowY: 'auto' }}>
              {showDetail.sales?.map((sale: any) => (
                <div key={sale.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border-light)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13 }}>
                      Commande #{sale.id}
                    </span>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span style={{ color: 'var(--accent-success)', fontWeight: 700 }}>{formatCurrency(sale.totalAmount)}</span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(sale.createdAt).toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {sale.items?.map((item: any) => `${item.product?.name} ×${item.quantity}`).join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
