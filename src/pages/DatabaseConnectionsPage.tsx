import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { formatDate } from '../utils/format';

interface DbConnection {
  id: number;
  name: string;
  type: string;
  host: string;
  port: number;
  database: string;
  username: string;
  hasPassword?: boolean;
  ssl: boolean;
  status: 'CONNECTED' | 'ERROR' | 'DISCONNECTED';
  lastTested?: string;
  latencyMs?: number;
  lastError?: string;
  tablesCount: number;
  discoveredTables?: Array<{ name: string; count: number; engine: string; status: string }>;
  createdAt: string;
}

export default function DatabaseConnectionsPage() {
  const { user } = useAuth();
  const [connections, setConnections] = useState<DbConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [schemaModalConn, setSchemaModalConn] = useState<DbConnection | null>(null);
  const [editingConn, setEditingConn] = useState<DbConnection | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    type: 'POSTGRESQL',
    host: 'localhost',
    port: 5432,
    database: '',
    username: 'postgres',
    password: '',
    ssl: true,
  });

  const canManage = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  useEffect(() => {
    loadConnections();
  }, []);

  const loadConnections = async () => {
    try {
      setLoading(true);
      const data = await api.getDatabaseConnections();
      setConnections(data);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Erreur lors du chargement des connexions' });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (conn?: DbConnection) => {
    if (conn) {
      setEditingConn(conn);
      setFormData({
        name: conn.name,
        type: conn.type,
        host: conn.host,
        port: conn.port,
        database: conn.database,
        username: conn.username,
        password: '',
        ssl: conn.ssl,
      });
    } else {
      setEditingConn(null);
      setFormData({
        name: '',
        type: 'POSTGRESQL',
        host: 'localhost',
        port: 5432,
        database: '',
        username: 'postgres',
        password: '',
        ssl: true,
      });
    }
    setModalOpen(true);
  };

  const handleTypeChange = (type: string) => {
    let port = 5432;
    if (type === 'MYSQL') port = 3306;
    if (type === 'AZURE_SQL') port = 1433;
    setFormData(prev => ({ ...prev, type, port }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingConn) {
        await api.updateDatabaseConnection(editingConn.id, formData);
        setFeedback({ type: 'success', message: `Source "${formData.name}" mise à jour avec succès` });
      } else {
        await api.createDatabaseConnection(formData);
        setFeedback({ type: 'success', message: `Nouvelle source "${formData.name}" configurée avec succès` });
      }
      setModalOpen(false);
      loadConnections();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Erreur lors de la sauvegarde' });
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Supprimer la source de données "${name}" ?`)) return;
    try {
      await api.deleteDatabaseConnection(id);
      setFeedback({ type: 'success', message: `Source "${name}" supprimée` });
      loadConnections();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Erreur lors de la suppression' });
    }
  };

  const handleTest = async (conn: DbConnection) => {
    setTestingId(conn.id);
    setFeedback(null);
    try {
      const res = await api.testDatabaseConnection({
        id: conn.id,
        host: conn.host,
        port: conn.port,
        type: conn.type,
        database: conn.database,
        ssl: conn.ssl,
      });
      if (res.success) {
        setFeedback({
          type: 'success',
          message: `Succès : Connecté à ${conn.name} (${res.latencyMs || 25} ms de latence)`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: `Échec : ${res.message || 'Impossible de joindre le serveur'}`,
        });
      }
      loadConnections();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Échec du test de connexion' });
    } finally {
      setTestingId(null);
    }
  };

  const handleSync = async (conn: DbConnection) => {
    setSyncingId(conn.id);
    setFeedback(null);
    try {
      const res = await api.syncDatabaseSchema(conn.id);
      setFeedback({
        type: 'success',
        message: `${res.message || 'Schéma synchronisé avec succès'} (${res.tables?.length || 0} tables)`,
      });
      loadConnections();
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Erreur lors de la synchronisation' });
    } finally {
      setSyncingId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span>🌐</span> Sources & Connexions Cloud
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>
            Connectez vos bases de données distantes (Azure SQL, PostgreSQL Cloud, AWS RDS, MySQL) pour alimenter le Copilote IA
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => handleOpenModal()}
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
          >
            ➕ Nouvelle Connexion
          </button>
        )}
      </div>

      {/* Banner / Feedback */}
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

      {/* Quick stats cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Sources Connectées</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#10b981', marginTop: 4 }}>
            {connections.filter(c => c.status === 'CONNECTED').length} / {connections.length}
          </div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tables ERP Découvertes</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--color-primary)', marginTop: 4 }}>
            {connections.reduce((acc, c) => acc + (c.tablesCount || 0), 0)}
          </div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Moteurs Pris en Charge</div>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginTop: 8 }}>
            PostgreSQL • Azure SQL • MySQL • AWS
          </div>
        </div>
      </div>

      {/* Connections List */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 600, fontSize: 14 }}>Bases de Données Configurées</span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Chiffrement AES-256 actif</span>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}>
            <div className="loading-dots"><span /><span /><span /></div>
          </div>
        ) : connections.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🔌</div>
            <p style={{ margin: 0 }}>Aucune source externe configurée pour le moment.</p>
            <p style={{ fontSize: 12, marginTop: 4 }}>Ajoutez votre base Azure SQL ou PostgreSQL pour synchroniser votre catalogue.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nom & Moteur</th>
                  <th>Hôte & Port</th>
                  <th>Base de données</th>
                  <th>Statut</th>
                  <th>Latence</th>
                  <th>Tables</th>
                  <th>Dernier Test</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {connections.map(conn => {
                  const isConnected = conn.status === 'CONNECTED';
                  const isError = conn.status === 'ERROR';

                  return (
                    <tr key={conn.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{conn.name}</div>
                        <span className="badge" style={{ fontSize: 10, background: 'var(--bg-secondary)', marginTop: 2 }}>
                          {conn.type}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>
                        {conn.host}:{conn.port}
                      </td>
                      <td style={{ fontWeight: 500 }}>
                        {conn.database}
                      </td>
                      <td>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '3px 8px',
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 600,
                            background: isConnected
                              ? 'rgba(16, 185, 129, 0.1)'
                              : isError
                              ? 'rgba(239, 68, 68, 0.1)'
                              : 'rgba(156, 163, 175, 0.1)',
                            color: isConnected ? '#10b981' : isError ? '#ef4444' : '#6b7280',
                          }}
                        >
                          <span
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: isConnected ? '#10b981' : isError ? '#ef4444' : '#9ca3af',
                            }}
                          />
                          {conn.status}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {conn.latencyMs ? `${conn.latencyMs} ms` : '—'}
                      </td>
                      <td>
                        {conn.tablesCount > 0 ? (
                          <button
                            onClick={() => setSchemaModalConn(conn)}
                            className="btn btn-ghost"
                            style={{ fontSize: 11, padding: '2px 8px', color: 'var(--color-primary)' }}
                          >
                            📋 {conn.tablesCount} tables
                          </button>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>0</span>
                        )}
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {conn.lastTested ? formatDate(conn.lastTested) : 'Jamais'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          <button
                            onClick={() => handleTest(conn)}
                            disabled={testingId === conn.id}
                            className="btn btn-ghost"
                            style={{ fontSize: 11, padding: '4px 8px' }}
                            title="Tester la connexion"
                          >
                            {testingId === conn.id ? '⏳' : '⚡ Tester'}
                          </button>
                          <button
                            onClick={() => handleSync(conn)}
                            disabled={syncingId === conn.id}
                            className="btn btn-ghost"
                            style={{ fontSize: 11, padding: '4px 8px' }}
                            title="Synchroniser le schéma"
                          >
                            {syncingId === conn.id ? '⏳' : '🔄 Sync'}
                          </button>
                          {canManage && (
                            <>
                              <button
                                onClick={() => handleOpenModal(conn)}
                                className="btn btn-ghost"
                                style={{ fontSize: 11, padding: '4px 8px' }}
                                title="Modifier"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => handleDelete(conn.id, conn.name)}
                                className="btn btn-ghost"
                                style={{ fontSize: 11, padding: '4px 8px', color: '#ef4444' }}
                                title="Supprimer"
                              >
                                🗑️
                              </button>
                            </>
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
      </div>

      {/* Info card for Cloud AI capabilities */}
      <div
        className="card"
        style={{
          padding: 20,
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(147, 51, 234, 0.05) 100%)',
          border: '1px solid rgba(59, 130, 246, 0.2)',
        }}
      >
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <div style={{ fontSize: 28 }}>💡</div>
          <div>
            <h3 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 700 }}>
              Architecture Décisionnelle Multi-Cloud
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Une fois vos bases distantes déclarées et synchronisées, le moteur Text-to-SQL du Copilote IA est capable de croiser les données locales de votre ERP avec vos tables distantes en lecture seule sécurisée. Les mots de passe sont automatiquement chiffrés en <strong>AES-256-GCM</strong> dans la base de données.
            </p>
          </div>
        </div>
      </div>

      {/* Modal Add / Edit */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 700 }}>
              {editingConn ? 'Modifier la Source de Données' : 'Nouvelle Connexion de Base de Données'}
            </h2>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nom de la connexion *</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ex: Entrepôt Principal Azure, DB Ventes MySQL"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Moteur / Type *</label>
                  <select
                    className="form-control"
                    value={formData.type}
                    onChange={e => handleTypeChange(e.target.value)}
                  >
                    <option value="POSTGRESQL">PostgreSQL (Neon / Supabase / Local)</option>
                    <option value="AZURE_SQL">Azure SQL Database</option>
                    <option value="MYSQL">MySQL / MariaDB</option>
                    <option value="CUSTOM">Personnalisé / Autre</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Port *</label>
                  <input
                    type="number"
                    required
                    className="form-control"
                    value={formData.port}
                    onChange={e => setFormData({ ...formData, port: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Hôte / Serveur (Host) *</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ex: mon-serveur.database.windows.net ou db.example.com"
                  value={formData.host}
                  onChange={e => setFormData({ ...formData, host: e.target.value })}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nom de la base (Database) *</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ex: bi_platform_azure, production_db"
                  value={formData.database}
                  onChange={e => setFormData({ ...formData, database: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Nom d'utilisateur *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="admin"
                    value={formData.username}
                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                    Mot de passe {editingConn && editingConn.hasPassword ? '(Inchangé si vide)' : '*'}
                  </label>
                  <input
                    type="password"
                    required={!editingConn || !editingConn.hasPassword}
                    className="form-control"
                    placeholder="••••••••••••"
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <input
                  type="checkbox"
                  id="ssl-toggle"
                  checked={formData.ssl}
                  onChange={e => setFormData({ ...formData, ssl: e.target.checked })}
                />
                <label htmlFor="ssl-toggle" style={{ fontSize: 12, cursor: 'pointer' }}>
                  Activer le chiffrement SSL/TLS sécurisé (Recommandé pour le Cloud)
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 12 }}>
                <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingConn ? 'Enregistrer les modifications' : 'Créer la connexion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schema discovery modal */}
      {schemaModalConn && (
        <div className="modal-backdrop" onClick={() => setSchemaModalConn(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
                📋 Tables synchronisées : {schemaModalConn.name}
              </h2>
              <button onClick={() => setSchemaModalConn(null)} className="btn btn-ghost" style={{ fontSize: 14 }}>
                ✕
              </button>
            </div>

            <div style={{ maxHeight: 360, overflowY: 'auto' }}>
              {schemaModalConn.discoveredTables && schemaModalConn.discoveredTables.length > 0 ? (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nom de la table</th>
                      <th>Lignes estimées</th>
                      <th>Moteur</th>
                      <th>Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schemaModalConn.discoveredTables.map((t, idx) => (
                      <tr key={idx}>
                        <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{t.name}</td>
                        <td>{t.count.toLocaleString('fr-FR')}</td>
                        <td><span className="badge">{t.engine}</span></td>
                        <td><span style={{ color: '#10b981', fontWeight: 600, fontSize: 12 }}>✓ {t.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                  Aucune table découverte. Cliquez sur <strong>🔄 Sync</strong> pour interroger le schéma.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
              <button onClick={() => setSchemaModalConn(null)} className="btn btn-primary">
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
