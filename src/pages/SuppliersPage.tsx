import React, { useState, useEffect } from 'react';
import { api, exportToCsv } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { formatDate } from '../utils/format';

export default function SuppliersPage() {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    category: '',
    taxId: '',
  });

  const canEdit = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const canDelete = user?.role === 'ADMIN';

  useEffect(() => {
    loadSuppliers();
  }, [search]);

  const loadSuppliers = async () => {
    try {
      setLoading(true);
      const data = await api.getSuppliers(search);
      setSuppliers(data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (supplier?: any) => {
    if (supplier) {
      setEditingSupplier(supplier);
      setFormData({
        name: supplier.name,
        company: supplier.company || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || '',
        city: supplier.city || '',
        category: supplier.category || '',
        taxId: supplier.taxId || '',
      });
    } else {
      setEditingSupplier(null);
      setFormData({
        name: '',
        company: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        category: '',
        taxId: '',
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSupplier) {
        await api.updateSupplier(editingSupplier.id, formData);
      } else {
        await api.createSupplier(formData);
      }
      setModalOpen(false);
      loadSuppliers();
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la sauvegarde');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Voulez-vous vraiment supprimer ce fournisseur ?')) return;
    try {
      await api.deleteSupplier(id);
      loadSuppliers();
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la suppression');
    }
  };

  const handleExportCsv = () => {
    const headers = ['ID', 'Nom', 'Entreprise', 'Catégorie', 'Téléphone', 'Email', 'Ville', 'Matricule Fiscal', 'Date Ajout'];
    const rows = suppliers.map(s => [
      s.id,
      s.name,
      s.company || '',
      s.category || '',
      s.phone || '',
      s.email || '',
      s.city || '',
      s.taxId || '',
      formatDate(s.createdAt),
    ]);
    exportToCsv('fournisseurs_bi_platform', headers, rows);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
            🤝 Gestion des Fournisseurs
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>
            Gestion de la chaîne d'approvisionnement, coordonnées partenaires et conditions d'achat
          </p>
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
          {canEdit && (
            <button
              onClick={() => handleOpenModal()}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            >
              ➕ Nouveau Fournisseur
            </button>
          )}
        </div>
      </div>

      {/* KPI stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total Partenaires</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--color-primary)', marginTop: 4 }}>
            {suppliers.length}
          </div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Catégories Fournies</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
            {new Set(suppliers.map(s => s.category).filter(Boolean)).size}
          </div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Villes & Pôles</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#f59e0b', marginTop: 4 }}>
            {new Set(suppliers.map(s => s.city).filter(Boolean)).size}
          </div>
        </div>
      </div>

      {/* Search & Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', gap: 12 }}>
          <input
            type="text"
            className="form-control"
            placeholder="🔍 Rechercher par nom, entreprise, catégorie, ville..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ maxWidth: 400 }}
          />
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}>
            <div className="loading-dots"><span /><span /><span /></div>
          </div>
        ) : suppliers.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            Aucun fournisseur trouvé.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Fournisseur / Société</th>
                  <th>Catégorie Fournie</th>
                  <th>Contact Direct</th>
                  <th>Localisation</th>
                  <th>Matricule Fiscal</th>
                  {canEdit && <th style={{ textAlign: 'right' }}>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {suppliers.map(supplier => (
                  <tr key={supplier.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{supplier.name}</div>
                      {supplier.company && (
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{supplier.company}</div>
                      )}
                    </td>
                    <td>
                      <span
                        className="badge badge-default"
                        style={{
                          fontSize: 11,
                          padding: '3px 8px',
                        }}
                      >
                        {supplier.category || 'Général'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 12 }}>
                        {supplier.phone && (
                          <a
                            href={`tel:${supplier.phone}`}
                            style={{ color: 'var(--text-secondary)', textDecoration: 'none' }}
                          >
                            📞 {supplier.phone}
                          </a>
                        )}
                        {supplier.email && (
                          <a
                            href={`mailto:${supplier.email}`}
                            style={{ color: 'var(--color-primary)', textDecoration: 'none' }}
                          >
                            📧 {supplier.email}
                          </a>
                        )}
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                      {supplier.city ? `📍 ${supplier.city}` : '-'}
                    </td>
                    <td style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--text-muted)' }}>
                      {supplier.taxId || '-'}
                    </td>
                    {canEdit && (
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            onClick={() => handleOpenModal(supplier)}
                            className="btn btn-ghost"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                            title="Modifier"
                          >
                            ✏️
                          </button>
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(supplier.id)}
                              className="btn btn-ghost"
                              style={{ padding: '4px 8px', fontSize: 12, color: '#ef4444' }}
                              title="Supprimer"
                            >
                              🗑️
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="modal-overlay" onClick={() => setModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540 }}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingSupplier ? 'Modifier le Fournisseur' : 'Nouveau Fournisseur'}
              </h3>
              <button onClick={() => setModalOpen(false)} className="btn btn-ghost">✕</button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: 20 }}>
              <div className="form-group">
                <label className="form-label">Nom du contact / Responsable *</label>
                <input
                  type="text"
                  className="form-control"
                  required
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Apple Distribution EMEA"
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Raison Sociale / Société</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.company}
                    onChange={e => setFormData({ ...formData, company: e.target.value })}
                    placeholder="Ex: Apple Inc."
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Catégorie</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.category}
                    onChange={e => setFormData({ ...formData, category: e.target.value })}
                    placeholder="Ex: Téléphonie & IT"
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-control"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="contact@fournisseur.com"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Téléphone</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+216 71 000 000"
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Ville</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.city}
                    onChange={e => setFormData({ ...formData, city: e.target.value })}
                    placeholder="Ex: Tunis"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Matricule Fiscal</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.taxId}
                    onChange={e => setFormData({ ...formData, taxId: e.target.value })}
                    placeholder="Ex: 1234567/A/M/000"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Adresse Complète</label>
                <input
                  type="text"
                  className="form-control"
                  value={formData.address}
                  onChange={e => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Zone Industrielle, Rue ..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
                <button type="button" onClick={() => setModalOpen(false)} className="btn btn-ghost">
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingSupplier ? 'Enregistrer les modifications' : 'Créer le fournisseur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
