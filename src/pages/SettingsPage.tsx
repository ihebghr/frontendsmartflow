import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { formatDate } from '../utils/format';

export default function SettingsPage() {
  const { user } = useAuth();
  const [company, setCompany] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    domain: '',
    industry: '',
  });

  const canEdit = user?.role === 'ADMIN';

  useEffect(() => {
    loadCompany();
  }, []);

  const loadCompany = async () => {
    try {
      setLoading(true);
      const data = await api.getCompanyCurrent();
      setCompany(data);
      setFormData({
        name: data.name || '',
        domain: data.domain || '',
        industry: data.industry || 'Distribution & Commerce',
      });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Impossible de charger les paramètres' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;

    try {
      setSaving(true);
      const updated = await api.updateCompanyCurrent(formData);
      setCompany((prev: any) => ({ ...prev, ...updated }));
      setFeedback({ type: 'success', message: 'Paramètres de l\'entreprise mis à jour avec succès' });
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Erreur lors de la mise à jour' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 960 }}>
      {/* Header */}
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span>⚙️</span> Paramètres de l'Entreprise
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>
          Configuration du tenant, profil de l'organisation, devise et infrastructure
        </p>
      </div>

      {feedback && (
        <div
          style={{
            padding: '12px 18px',
            borderRadius: 8,
            fontSize: 13,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: feedback.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            border: `1px solid ${feedback.type === 'success' ? '#10b981' : '#ef4444'}`,
            color: feedback.type === 'success' ? '#059669' : '#dc2626',
          }}
        >
          <span>{feedback.message}</span>
          <button
            onClick={() => setFeedback(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: 'inherit' }}
          >
            ✕
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center' }}>
          <div className="loading-dots"><span /><span /><span /></div>
        </div>
      ) : (
        <>
          {/* Quick stats on tenant assets */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <div className="card" style={{ padding: 18 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Collaborateurs</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--primary-container)', marginTop: 4 }}>
                {company?._count?.users || 0}
              </div>
            </div>
            <div className="card" style={{ padding: 18 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Produits au Catalogue</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
                {company?._count?.products || 0}
              </div>
            </div>
            <div className="card" style={{ padding: 18 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Portefeuille Clients</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#f59e0b', marginTop: 4 }}>
                {company?._count?.clients || 0}
              </div>
            </div>
            <div className="card" style={{ padding: 18 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Sources Externes</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: '#8b5cf6', marginTop: 4 }}>
                {company?._count?.dbConnections || 0}
              </div>
            </div>
          </div>

          {/* Company Details Form */}
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 700 }}>
              🏢 Informations Générales
            </h2>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Raison Sociale *</label>
                  <input
                    type="text"
                    required
                    disabled={!canEdit}
                    className="form-control"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Identifiant / Code Entreprise</label>
                  <input
                    type="text"
                    disabled
                    className="form-control"
                    value={company?.code || ''}
                    style={{ background: 'var(--bg-secondary)', cursor: 'not-allowed' }}
                  />
                  <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Clé unique d'isolation multi-tenant</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Secteur d'Activité</label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    className="form-control"
                    placeholder="Ex: Retail, Agroalimentaire, High-Tech..."
                    value={formData.industry}
                    onChange={e => setFormData({ ...formData, industry: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Domaine Web / Site</label>
                  <input
                    type="text"
                    disabled={!canEdit}
                    className="form-control"
                    placeholder="Ex: entreprise.com"
                    value={formData.domain}
                    onChange={e => setFormData({ ...formData, domain: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Devise Principale</label>
                  <input
                    type="text"
                    disabled
                    className="form-control"
                    value={`${company?.currency || 'TND'} (Dinar Tunisien)`}
                    style={{ background: 'var(--bg-secondary)', cursor: 'not-allowed' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Abonnement / Plan</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 38 }}>
                    <span className="badge" style={{ background: '#10b981', color: '#fff', fontWeight: 700, padding: '4px 10px' }}>
                      {company?.plan || 'ENTERPRISE'}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Accès illimité au Copilote IA</span>
                  </div>
                </div>
              </div>

              {canEdit && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                  <button type="submit" disabled={saving} className="btn btn-primary" style={{ padding: '8px 24px' }}>
                    {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* User Session Profile Card */}
          <div className="card" style={{ padding: 24 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 700 }}>
              👤 Votre Compte Utilisateur
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Nom complet</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>{user?.name}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Email professionnel</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>{user?.email}</div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Rôle système</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>
                  <span className="badge" style={{ background: 'var(--bg-secondary)' }}>{user?.role}</span>
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Date de création</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>
                  {company?.createdAt ? formatDate(company.createdAt) : 'Actif'}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
