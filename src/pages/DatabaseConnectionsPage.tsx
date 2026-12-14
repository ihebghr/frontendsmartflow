import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { formatDate } from '../utils/format';
import {
  Database,
  Plus,
  RefreshCw,
  Zap,
  Table2,
  DownloadCloud,
  Pencil,
  Trash2,
  Search,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
} from 'lucide-react';

interface DiscoveredColumn {
  name: string;
  type: string;
}

interface DiscoveredTable {
  name: string;
  schema?: string;
  count: number;
  engine: string;
  status: string;
  columns?: DiscoveredColumn[];
}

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
  discoveredTables?: DiscoveredTable[];
  createdAt: string;
}

interface TablePreview {
  tableName: string;
  schema: string;
  totalCount: number;
  columns: string[];
  rows: Record<string, any>[];
}

interface ImportSummary {
  suppliers: { created: number; updated: number };
  clients: { created: number; updated: number };
  categories: { created: number };
  products: { created: number; updated: number };
  stocks: { updated: number };
  sales: { created: number; skipped: number };
  saleItems: { created: number };
  stockMovements: { created: number; skipped: number };
}

function formatCellValue(val: any): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'boolean') return val ? 'Oui' : 'Non';
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val)) {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    }
  }
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

export default function DatabaseConnectionsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [connections, setConnections] = useState<DbConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [importingId, setImportingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [importResult, setImportResult] = useState<{
    connName: string;
    summary: ImportSummary;
    matchedTables: string[];
  } | null>(null);

  // Live Table Explorer state (shown directly underneath!)
  const [selectedConnId, setSelectedConnId] = useState<number | null>(null);
  const [explorerTables, setExplorerTables] = useState<DiscoveredTable[]>([]);
  const [loadingTables, setLoadingTables] = useState(false);
  const [explorerError, setExplorerError] = useState<string | null>(null);

  const [activeTableName, setActiveTableName] = useState<string | null>(null);
  const [tablePreview, setTablePreview] = useState<TablePreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewLimit, setPreviewLimit] = useState(50);
  const [rowFilter, setRowFilter] = useState('');

  // Modal Add / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingConn, setEditingConn] = useState<DbConnection | null>(null);
  const [connectionStringInput, setConnectionStringInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    type: 'AZURE_SQL',
    host: '',
    port: 1433,
    database: '',
    username: '',
    password: '',
    ssl: true,
  });

  const handleParseConnectionString = (raw: string) => {
    setConnectionStringInput(raw);
    const trimmed = raw.trim().replace(/^psql\s+['"]?|['"]$/g, '').trim();
    try {
      const parsed = new URL(trimmed);
      const proto = parsed.protocol.toLowerCase();
      let type = formData.type;
      let defaultPort = 5432;
      if (proto.startsWith('postgres')) {
        type = 'POSTGRESQL';
        defaultPort = 5432;
      } else if (proto.startsWith('mysql')) {
        type = 'MYSQL';
        defaultPort = 3306;
      } else if (proto.startsWith('mssql') || proto.startsWith('sqlserver')) {
        type = 'AZURE_SQL';
        defaultPort = 1433;
      }
      const host = parsed.hostname;
      const port = parsed.port ? Number(parsed.port) : defaultPort;
      const database = parsed.pathname.replace(/^\//, '');
      const username = decodeURIComponent(parsed.username || '');
      const password = decodeURIComponent(parsed.password || '');
      const ssl =
        parsed.searchParams.get('sslmode') !== 'disable' &&
        host !== 'localhost' &&
        host !== '127.0.0.1';

      if (host) {
        setFormData((prev) => ({
          ...prev,
          name: prev.name || (host.includes('neon.tech') ? 'Neon Cloud PostgreSQL' : host.includes('supabase') ? 'Supabase Cloud' : `Cloud ${database || type}`),
          type,
          host,
          port,
          database: database || prev.database,
          username: username || prev.username,
          password: password || prev.password,
          ssl,
        }));
      }
    } catch {
      // ignore incomplete URL while typing
    }
  };

  const canManage = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const selectedConn = connections.find((c) => c.id === selectedConnId) || null;

  const loadTablePreview = useCallback(async (connId: number, tableName: string, limit: number) => {
    setActiveTableName(tableName);
    setLoadingPreview(true);
    setExplorerError(null);
    setRowFilter('');
    try {
      const preview: TablePreview = await api.previewDatabaseTable(connId, tableName, limit);
      setTablePreview(preview);
    } catch (err: any) {
      setTablePreview(null);
      setExplorerError(err.message || `Impossible de lire la table "${tableName}"`);
    } finally {
      setLoadingPreview(false);
    }
  }, []);

  const openExplorerForConnection = useCallback(
    async (conn: DbConnection) => {
      setSelectedConnId(conn.id);
      setExplorerError(null);
      setTablePreview(null);
      setActiveTableName(null);
      setLoadingTables(true);

      try {
        const res = await api.getDatabaseTables(conn.id);
        const tables: DiscoveredTable[] = res.tables || [];
        setExplorerTables(tables);

        // Update the connection entry in state with fresh tables/status
        if (res.connection) {
          setConnections((prev) => prev.map((c) => (c.id === conn.id ? res.connection : c)));
        }

        if (tables.length > 0) {
          await loadTablePreview(conn.id, tables[0].name, previewLimit);
        }
      } catch (err: any) {
        setExplorerTables([]);
        setExplorerError(
          err.message || 'Impossible de récupérer les tables en direct depuis cette base.',
        );
      } finally {
        setLoadingTables(false);
      }
    },
    [loadTablePreview, previewLimit],
  );

  const loadConnections = useCallback(async (autoSelect = false) => {
    try {
      setLoading(true);
      const data: DbConnection[] = await api.getDatabaseConnections();
      setConnections(data);
      if (autoSelect && data.length > 0) {
        // Prefer an active external cloud DB first, otherwise first connected DB
        const preferred =
          data.find((c) => c.status === 'CONNECTED' && c.host !== 'localhost' && c.host !== '127.0.0.1') ||
          data.find((c) => c.status === 'CONNECTED') ||
          data[0];
        if (preferred) {
          openExplorerForConnection(preferred);
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Erreur lors du chargement des connexions' });
    } finally {
      setLoading(false);
    }
  }, [openExplorerForConnection]);

  useEffect(() => {
    loadConnections(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenModal = (conn?: DbConnection) => {
    setConnectionStringInput('');
    setShowPassword(false);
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
        type: 'AZURE_SQL',
        host: '',
        port: 1433,
        database: '',
        username: '',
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
    setFormData((prev) => ({ ...prev, type, port }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let saved: DbConnection;
      if (editingConn) {
        saved = await api.updateDatabaseConnection(editingConn.id, formData);
        setFeedback({ type: 'success', message: `Source "${formData.name}" mise à jour avec succès` });
      } else {
        saved = await api.createDatabaseConnection(formData);
        setFeedback({ type: 'success', message: `Nouvelle source "${formData.name}" configurée avec succès` });
      }
      setModalOpen(false);
      await loadConnections(false);
      if (saved?.id) {
        openExplorerForConnection(saved);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Erreur lors de la sauvegarde' });
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Supprimer la source de données "${name}" ?`)) return;
    try {
      await api.deleteDatabaseConnection(id);
      setFeedback({ type: 'success', message: `Source "${name}" supprimée` });
      if (selectedConnId === id) {
        setSelectedConnId(null);
        setExplorerTables([]);
        setTablePreview(null);
      }
      loadConnections(false);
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
          message: res.message || `Connecté à ${conn.name} (${res.latencyMs || 25} ms)`,
        });
        await loadConnections(false);
        openExplorerForConnection(conn);
      } else {
        setFeedback({
          type: 'error',
          message: res.message || 'Impossible de joindre le serveur de base de données',
        });
        await loadConnections(false);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Échec du test de connexion' });
    } finally {
      setTestingId(null);
    }
  };

  const handleSyncSchema = async (conn: DbConnection) => {
    setSyncingId(conn.id);
    setFeedback(null);
    try {
      const res = await api.syncDatabaseSchema(conn.id);
      setFeedback({
        type: 'success',
        message: res.message || `Schéma synchronisé (${res.tables?.length || 0} tables)`,
      });
      await loadConnections(false);
      setSelectedConnId(conn.id);
      setExplorerTables(res.tables || []);
      setExplorerError(null);
      if (res.tables?.length > 0) {
        await loadTablePreview(conn.id, res.tables[0].name, previewLimit);
      }
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Erreur lors de la synchronisation' });
    } finally {
      setSyncingId(null);
    }
  };

  const handleImportData = async (conn: DbConnection) => {
    setImportingId(conn.id);
    setFeedback(null);
    setImportResult(null);
    try {
      const res = await api.importDatabaseData(conn.id);
      setFeedback({
        type: 'success',
        message: res.message || 'Données importées avec succès dans SmartFlow',
      });
      setImportResult({
        connName: conn.name,
        summary: res.summary,
        matchedTables: res.matchedTables || [],
      });
      await loadConnections(false);
      setSelectedConnId(conn.id);
      setExplorerTables(res.tables || []);
      setExplorerError(null);
      if (res.tables?.length > 0 && !activeTableName) {
        await loadTablePreview(conn.id, res.tables[0].name, previewLimit);
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        message: err.message || "Erreur lors de l'importation des données",
      });
    } finally {
      setImportingId(null);
    }
  };

  const filteredRows = (tablePreview?.rows || []).filter((row) => {
    if (!rowFilter.trim()) return true;
    const q = rowFilter.toLowerCase();
    return Object.values(row).some((val) => String(val ?? '').toLowerCase().includes(q));
  });

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h2>Sources & Connexions de Bases de Données</h2>
          <p>
            Connectez votre base Azure SQL, PostgreSQL ou MySQL, explorez ses tables en direct et
            importez ses données dans le tableau de bord, les prévisions IA et l'ERP.
          </p>
        </div>

        {canManage && (
          <button onClick={() => handleOpenModal()} className="btn btn-primary btn-sm">
            <Plus style={{ width: 15, height: 15 }} />
            <span>Nouvelle connexion</span>
          </button>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-danger'}`}
          style={{ justifyContent: 'space-between', marginBottom: 0 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {feedback.type === 'success' ? (
              <CheckCircle2 style={{ width: 16, height: 16, flexShrink: 0 }} />
            ) : (
              <AlertCircle style={{ width: 16, height: 16, flexShrink: 0 }} />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontWeight: 600 }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Import Success Summary Card */}
      {importResult && (
        <div className="card" style={{ borderColor: '#bbf7d0', background: '#f0fdf4' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, color: '#166534', marginBottom: 6 }}>
                Données de « {importResult.connName} » intégrées dans tout le site SmartFlow
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 12.5, color: '#15803d' }}>
                <span>
                  <strong>Produits :</strong> +{importResult.summary.products.created} créés, {importResult.summary.products.updated} MAJ
                </span>
                <span>•</span>
                <span>
                  <strong>Clients :</strong> +{importResult.summary.clients.created} créés, {importResult.summary.clients.updated} MAJ
                </span>
                <span>•</span>
                <span>
                  <strong>Fournisseurs :</strong> +{importResult.summary.suppliers.created} créés
                </span>
                <span>•</span>
                <span>
                  <strong>Ventes :</strong> +{importResult.summary.sales.created} factures ({importResult.summary.saleItems.created} lignes)
                </span>
                <span>•</span>
                <span>
                  <strong>Mouvements stock :</strong> +{importResult.summary.stockMovements.created}
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button onClick={() => navigate('/')} className="btn btn-primary btn-sm">
                <span>Tableau de bord</span>
                <ArrowRight style={{ width: 13, height: 13 }} />
              </button>
              <button onClick={() => navigate('/demand-sensing')} className="btn btn-secondary btn-sm">
                <span>Prévisions IA</span>
              </button>
              <button onClick={() => navigate('/ai')} className="btn btn-secondary btn-sm">
                <span>Assistant IA</span>
              </button>
              <button onClick={() => navigate('/products')} className="btn btn-secondary btn-sm">
                <span>Produits</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="kpi-grid" style={{ marginBottom: 0 }}>
        <div className="kpi-card">
          <div className="kpi-label">Sources connectées</div>
          <div className="kpi-value" style={{ marginTop: 6 }}>
            {connections.filter((c) => c.status === 'CONNECTED').length} / {connections.length}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Tables découvertes</div>
          <div className="kpi-value" style={{ marginTop: 6 }}>
            {connections.reduce((acc, c) => acc + (c.tablesCount || 0), 0)}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Moteurs supportés</div>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: '#111827', marginTop: 10 }}>
            Azure SQL • PostgreSQL • MySQL
          </div>
        </div>
      </div>

      {/* Configured Databases Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontWeight: 600, fontSize: 14 }}>Bases de données configurées</span>
          <span style={{ fontSize: 12, color: '#6b7280' }}>
            Cliquez sur une base pour explorer ses tables ci-dessous • Chiffrement AES-256-GCM
          </span>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}>
            <div className="loading-dots"><span /><span /><span /></div>
          </div>
        ) : connections.length === 0 ? (
          <div className="empty-state">
            <p>Aucune source externe configurée pour le moment.</p>
            <p style={{ fontSize: 12.5, marginTop: 4 }}>
              Ajoutez votre base Azure SQL ou PostgreSQL pour voir ses tables et synchroniser vos données.
            </p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nom & Moteur</th>
                  <th>Hôte & Port</th>
                  <th>Base</th>
                  <th>Statut</th>
                  <th>Latence</th>
                  <th>Tables</th>
                  <th>Dernier test</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {connections.map((conn) => {
                  const isConnected = conn.status === 'CONNECTED';
                  const isError = conn.status === 'ERROR';
                  const isSelected = selectedConnId === conn.id;

                  return (
                    <tr
                      key={conn.id}
                      onClick={() => openExplorerForConnection(conn)}
                      style={{
                        cursor: 'pointer',
                        background: isSelected ? '#f3f4f6' : undefined,
                      }}
                    >
                      <td>
                        <div style={{ fontWeight: 600, color: '#111827' }}>{conn.name}</div>
                        <span className="badge" style={{ fontSize: 10, marginTop: 3 }}>
                          {conn.type}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12, color: '#4b5563' }}>
                        {conn.host}:{conn.port}
                      </td>
                      <td style={{ fontWeight: 500 }}>{conn.database}</td>
                      <td>
                        <span
                          className={`badge rounded-pill ${
                            isConnected ? 'badge-success' : isError ? 'badge-danger' : 'badge-default'
                          }`}
                        >
                          {conn.status}
                        </span>
                      </td>
                      <td style={{ fontSize: 12.5, color: '#6b7280' }}>
                        {conn.latencyMs ? `${conn.latencyMs} ms` : '—'}
                      </td>
                      <td>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openExplorerForConnection(conn);
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{ height: 28, fontSize: 12 }}
                        >
                          <Eye style={{ width: 13, height: 13 }} />
                          <span>{conn.tablesCount || 0} tables</span>
                        </button>
                      </td>
                      <td style={{ fontSize: 12, color: '#6b7280' }}>
                        {conn.lastTested ? formatDate(conn.lastTested) : 'Jamais'}
                      </td>
                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button
                            onClick={() => handleTest(conn)}
                            disabled={testingId === conn.id}
                            className="btn btn-secondary btn-sm"
                            title="Tester la connexion réelle"
                          >
                            <Zap style={{ width: 13, height: 13 }} />
                            <span>{testingId === conn.id ? '...' : 'Tester'}</span>
                          </button>

                          <button
                            onClick={() => handleImportData(conn)}
                            disabled={importingId === conn.id}
                            className="btn btn-primary btn-sm"
                            title="Importer toutes les données dans le tableau de bord, les prévisions IA et l'ERP"
                          >
                            <DownloadCloud style={{ width: 13, height: 13 }} />
                            <span>
                              {importingId === conn.id ? 'Import...' : 'Importer vers SmartFlow'}
                            </span>
                          </button>

                          {canManage && (
                            <>
                              <button
                                onClick={() => handleOpenModal(conn)}
                                className="btn btn-ghost btn-sm"
                                title="Modifier"
                              >
                                <Pencil style={{ width: 13, height: 13 }} />
                              </button>
                              <button
                                onClick={() => handleDelete(conn.id, conn.name)}
                                className="btn btn-ghost btn-sm"
                                style={{ color: '#dc2626' }}
                                title="Supprimer"
                              >
                                <Trash2 style={{ width: 13, height: 13 }} />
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

      {/* ==========================================================
          LIVE TABLE EXPLORER UNDERNEATH ("LES TABLEAUX MELOUTA")
         ========================================================== */}
      {selectedConn && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {/* Explorer Top Bar */}
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid #e5e7eb',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              background: '#f9fafb',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Database style={{ width: 18, height: 18, color: '#111827' }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 15, color: '#111827' }}>
                  Explorateur des tables : {selectedConn.name}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', fontFamily: 'monospace' }}>
                  {selectedConn.type} • {selectedConn.host}:{selectedConn.port} / {selectedConn.database}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                onClick={() => handleSyncSchema(selectedConn)}
                disabled={syncingId === selectedConn.id || loadingTables}
                className="btn btn-secondary btn-sm"
              >
                <RefreshCw
                  style={{ width: 13, height: 13 }}
                  className={syncingId === selectedConn.id || loadingTables ? 'animate-spin' : ''}
                />
                <span>Actualiser les tables</span>
              </button>

              <button
                onClick={() => handleImportData(selectedConn)}
                disabled={importingId === selectedConn.id}
                className="btn btn-primary btn-sm"
              >
                <DownloadCloud style={{ width: 14, height: 14 }} />
                <span>
                  {importingId === selectedConn.id
                    ? 'Synchronisation en cours...'
                    : 'Importer toutes les données dans SmartFlow'}
                </span>
              </button>
            </div>
          </div>

          {/* Explorer Error */}
          {explorerError && (
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb' }}>
              <div className="alert alert-danger" style={{ marginBottom: 0, justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertCircle style={{ width: 16, height: 16, flexShrink: 0 }} />
                  <span>{explorerError}</span>
                </div>
                {canManage && (
                  <button
                    onClick={() => handleOpenModal(selectedConn)}
                    className="btn btn-secondary btn-sm"
                  >
                    Modifier identifiants
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Discovered Tables Selector Pills */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Tables de la base ({explorerTables.length})
            </div>

            {loadingTables ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', color: '#6b7280', fontSize: 13 }}>
                <div className="loading-dots"><span /><span /><span /></div>
                <span>Interrogation du schéma de {selectedConn.database}...</span>
              </div>
            ) : explorerTables.length === 0 ? (
              <div style={{ fontSize: 13, color: '#6b7280', padding: '8px 0' }}>
                Aucune table affichée. Vérifiez la connexion ou cliquez sur <strong>Actualiser les tables</strong>.
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {explorerTables.map((t) => {
                  const isActive = activeTableName === t.name;
                  return (
                    <button
                      key={t.name}
                      onClick={() => loadTablePreview(selectedConn.id, t.name, previewLimit)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '7px 12px',
                        borderRadius: 8,
                        cursor: 'pointer',
                        fontSize: 13,
                        fontWeight: isActive ? 600 : 500,
                        background: isActive ? '#111827' : '#ffffff',
                        color: isActive ? '#ffffff' : '#111827',
                        border: isActive ? '1px solid #111827' : '1px solid #d1d5db',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <Table2 style={{ width: 14, height: 14, opacity: 0.8 }} />
                      <span style={{ fontFamily: 'monospace' }}>{t.name}</span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '1px 7px',
                          borderRadius: 9999,
                          background: isActive ? 'rgba(255,255,255,0.2)' : '#f3f4f6',
                          color: isActive ? '#ffffff' : '#4b5563',
                        }}
                      >
                        {t.count.toLocaleString('fr-FR')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Live Rows Data Table Preview */}
          <div style={{ padding: '16px 20px' }}>
            {loadingPreview ? (
              <div style={{ padding: 36, textAlign: 'center', color: '#6b7280' }}>
                <div className="loading-dots"><span /><span /><span /></div>
                <p style={{ marginTop: 10, fontSize: 13 }}>
                  Chargement des lignes de <strong>{activeTableName}</strong>...
                </p>
              </div>
            ) : tablePreview ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                    marginBottom: 14,
                  }}
                >
                  <div>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 14, color: '#111827' }}>
                      {tablePreview.schema}.{tablePreview.tableName}
                    </span>
                    <span style={{ fontSize: 12.5, color: '#6b7280', marginLeft: 10 }}>
                      Affichage de {filteredRows.length} sur {tablePreview.totalCount.toLocaleString('fr-FR')} ligne(s) •{' '}
                      {tablePreview.columns.length} colonne(s)
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="search-wrapper">
                      <Search className="search-icon" style={{ width: 14, height: 14 }} />
                      <input
                        type="text"
                        className="search-input"
                        style={{ height: 34, minWidth: 180, fontSize: 12.5 }}
                        placeholder="Filtrer dans cette table..."
                        value={rowFilter}
                        onChange={(e) => setRowFilter(e.target.value)}
                      />
                    </div>
                    <select
                      className="form-control"
                      style={{ width: 110, height: 34, fontSize: 12.5 }}
                      value={previewLimit}
                      onChange={(e) => {
                        const newLim = Number(e.target.value);
                        setPreviewLimit(newLim);
                        if (activeTableName) {
                          loadTablePreview(selectedConn.id, activeTableName, newLim);
                        }
                      }}
                    >
                      <option value={25}>25 lignes</option>
                      <option value={50}>50 lignes</option>
                      <option value={100}>100 lignes</option>
                    </select>
                  </div>
                </div>

                {filteredRows.length === 0 ? (
                  <div className="empty-state" style={{ padding: '28px 16px' }}>
                    Aucune ligne à afficher dans cette table.
                  </div>
                ) : (
                  <div
                    className="table-responsive"
                    style={{
                      maxHeight: 420,
                      overflowY: 'auto',
                      border: '1px solid #e5e7eb',
                      borderRadius: 8,
                    }}
                  >
                    <table className="data-table">
                      <thead>
                        <tr>
                          {tablePreview.columns.map((col) => (
                            <th key={col} style={{ whiteSpace: 'nowrap', position: 'sticky', top: 0, zIndex: 2 }}>
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredRows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {tablePreview.columns.map((col) => (
                              <td
                                key={col}
                                style={{
                                  whiteSpace: 'nowrap',
                                  maxWidth: 260,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  fontSize: 12.5,
                                }}
                                title={formatCellValue(row[col])}
                              >
                                {formatCellValue(row[col])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div style={{ padding: 24, textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
                Sélectionnez une table ci-dessus pour visualiser son contenu en direct.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Add / Edit */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingConn ? 'Modifier la connexion' : 'Nouvelle connexion de base de données'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="modal-close">
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="form-label">
                  Coller une Connection String (optionnel — remplit automatiquement les champs)
                </label>
                <input
                  type="text"
                  className="form-control"
                  style={{ fontFamily: 'monospace', fontSize: 12 }}
                  placeholder="postgresql://user:password@ep-xxx.aws.neon.tech/neondb?sslmode=require"
                  value={connectionStringInput}
                  onChange={(e) => handleParseConnectionString(e.target.value)}
                />
              </div>

              <div>
                <label className="form-label">Nom de la connexion *</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ex: Azure SQL Production"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Moteur *</label>
                  <select
                    className="form-control"
                    value={formData.type}
                    onChange={(e) => handleTypeChange(e.target.value)}
                  >
                    <option value="AZURE_SQL">Azure SQL Database</option>
                    <option value="POSTGRESQL">PostgreSQL (Cloud / Local)</option>
                    <option value="MYSQL">MySQL / MariaDB</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Port *</label>
                  <input
                    type="number"
                    required
                    className="form-control"
                    value={formData.port}
                    onChange={(e) => setFormData({ ...formData, port: Number(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Hôte / Serveur *</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ex: smartflowsrv.database.windows.net"
                  value={formData.host}
                  onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                />
              </div>

              <div>
                <label className="form-label">Base de données *</label>
                <input
                  type="text"
                  required
                  className="form-control"
                  placeholder="Ex: sma"
                  value={formData.database}
                  onChange={(e) => setFormData({ ...formData, database: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="form-label">Utilisateur *</label>
                  <input
                    type="text"
                    required
                    className="form-control"
                    placeholder="admin"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  />
                </div>
                <div>
                  <label className="form-label">
                    Mot de passe {editingConn && editingConn.hasPassword ? '(inchangé si vide)' : '*'}
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required={!editingConn || !editingConn.hasPassword}
                      className="form-control"
                      style={{ paddingRight: 36 }}
                      placeholder="••••••••••••"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      title={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                      style={{
                        position: 'absolute',
                        right: 8,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#6b7280',
                        display: 'flex',
                        alignItems: 'center',
                        padding: 4,
                      }}
                    >
                      {showPassword ? <EyeOff style={{ width: 15, height: 15 }} /> : <Eye style={{ width: 15, height: 15 }} />}
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <input
                  type="checkbox"
                  id="ssl-toggle"
                  checked={formData.ssl}
                  onChange={(e) => setFormData({ ...formData, ssl: e.target.checked })}
                />
                <label htmlFor="ssl-toggle" style={{ fontSize: 12.5, color: '#4b5563', cursor: 'pointer' }}>
                  Activer le chiffrement SSL/TLS (obligatoire pour Azure SQL)
                </label>
              </div>

              <div className="modal-footer" style={{ marginTop: 8 }}>
                <button type="button" onClick={() => setModalOpen(false)} className="btn btn-secondary">
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingConn ? 'Enregistrer' : 'Créer la connexion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
