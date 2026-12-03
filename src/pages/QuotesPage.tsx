import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { printDocument } from '../utils/printDocument';
import toast, { Toaster } from 'react-hot-toast';

export interface QuoteItem {
  id?: number;
  productId?: number;
  description: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  total: number;
  product?: any;
}

export interface Quote {
  id: number;
  quoteNumber: string;
  clientId?: number;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  totalAmount: number;
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'CONVERTED';
  validUntil?: string;
  notes?: string;
  aiSuggested?: boolean;
  createdAt: string;
  items: QuoteItem[];
  client?: any;
}

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // AI Copilot Modal
  const [copilotModalOpen, setCopilotModalOpen] = useState(false);
  const [promptInput, setPromptInput] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<number | ''>('');
  const [generatingQuote, setGeneratingQuote] = useState(false);

  // Manual / Edit Modal
  const [previewQuote, setPreviewQuote] = useState<Quote | null>(null);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [convertingId, setConvertingId] = useState<number | null>(null);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [quotesRes, clientsRes] = await Promise.all([
        api.getQuotes(),
        api.getClients(),
      ]);
      setQuotes(quotesRes || []);
      setClients(clientsRes || []);
    } catch (err: any) {
      toast.error('Erreur chargement données: ' + (err.message || ''));
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAiQuote = async (samplePrompt?: string) => {
    const text = samplePrompt || promptInput.trim();
    if (!text) {
      toast.error('Veuillez décrire le besoin du devis.');
      return;
    }

    setGeneratingQuote(true);
    try {
      const res = await api.draftQuoteWithAi({
        prompt: text,
        clientId: selectedClientId ? Number(selectedClientId) : undefined,
        saveAsQuote: true,
      });

      toast.success(`Devis ${res.quoteNumber} généré avec succès par le Copilote IA !`);
      setCopilotModalOpen(false);
      setPromptInput('');
      setSelectedClientId('');
      await loadAllData();

      if (res.quote) {
        setPreviewQuote(res.quote);
        setPreviewModalOpen(true);
      }
    } catch (err: any) {
      toast.error('Erreur lors de la génération du devis: ' + err.message);
    } finally {
      setGeneratingQuote(false);
    }
  };

  const handleConvertToSale = async (quote: Quote) => {
    if (!window.confirm(`Confirmez-vous la conversion du devis ${quote.quoteNumber} en Facture de Vente ? Les stocks seront automatiquement déduits.`)) {
      return;
    }

    setConvertingId(quote.id);
    try {
      const res = await api.convertQuoteToSale(quote.id);
      toast.success(res.message || 'Devis converti avec succès en Facture de Vente !');
      loadAllData();
    } catch (err: any) {
      toast.error('Erreur lors de la conversion: ' + err.message);
    } finally {
      setConvertingId(null);
    }
  };

  const handleUpdateStatus = async (quoteId: number, newStatus: string) => {
    try {
      await api.updateQuote(quoteId, { status: newStatus });
      toast.success(`Statut mis à jour : ${newStatus}`);
      loadAllData();
    } catch (err: any) {
      toast.error('Erreur mise à jour statut: ' + err.message);
    }
  };

  const handleDeleteQuote = async (quoteId: number) => {
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer ce devis ?')) return;
    try {
      await api.deleteQuote(quoteId);
      toast.success('Devis supprimé');
      loadAllData();
    } catch (err: any) {
      toast.error('Erreur suppression: ' + err.message);
    }
  };

  // KPIs
  const totalQuotesCount = quotes.length;
  const pendingQuotesCount = quotes.filter((q) => q.status === 'DRAFT' || q.status === 'SENT').length;
  const convertedQuotesCount = quotes.filter((q) => q.status === 'CONVERTED' || q.status === 'ACCEPTED').length;
  const totalQuotesAmount = quotes.reduce((acc, q) => acc + Number(q.totalAmount), 0);

  // Filter quotes
  const filteredQuotes = quotes.filter((q) => {
    const matchSearch =
      q.quoteNumber.toLowerCase().includes(search.toLowerCase()) ||
      (q.clientName && q.clientName.toLowerCase().includes(search.toLowerCase())) ||
      (q.client?.name && q.client.name.toLowerCase().includes(search.toLowerCase()));

    if (!matchSearch) return false;
    if (filterStatus === 'ALL') return true;
    return q.status === filterStatus;
  });

  const getStatusBadge = (status: Quote['status']) => {
    switch (status) {
      case 'CONVERTED':
        return <span className="badge badge-success">⚡ Converti en Vente</span>;
      case 'ACCEPTED':
        return <span className="badge badge-success">✅ Accepté</span>;
      case 'SENT':
        return <span className="badge badge-warning">📬 Envoyé</span>;
      case 'REJECTED':
        return <span className="badge badge-danger">❌ Refusé</span>;
      default:
        return <span className="badge badge-default">📝 Brouillon</span>;
    }
  };

  return (
    <div className="page-container">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 26 }}>📑</span>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>Devis & Copilote Commercial IA</h2>
          </div>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
            Création intelligente de propositions commerciales, vérification instantanée des stocks, et conversion directe en factures de vente.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            className="btn btn-ai"
            onClick={() => setCopilotModalOpen(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <span>✨</span>
            <span>Nouveau Devis avec Copilote IA</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card primary">
          <div className="kpi-label">📋 Total Devis Émis</div>
          <div className="kpi-value">{totalQuotesCount}</div>
          <div className="body-sm" style={{ marginTop: 4 }}>Tous statuts confondus</div>
        </div>

        <div className="kpi-card warning">
          <div className="kpi-label">⏳ Devis en Cours / Attente</div>
          <div className="kpi-value" style={{ color: 'var(--tertiary)' }}>{pendingQuotesCount}</div>
          <div className="body-sm" style={{ marginTop: 4 }}>Brouillons ou envoyés aux clients</div>
        </div>

        <div className="kpi-card success">
          <div className="kpi-label">⚡ Devis Gagnés & Convertis</div>
          <div className="kpi-value" style={{ color: 'var(--secondary)' }}>{convertedQuotesCount}</div>
          <div className="body-sm" style={{ marginTop: 4 }}>Transformés directement en ventes</div>
        </div>

        <div className="kpi-card info">
          <div className="kpi-label">💰 Volume d'Affaires Devisé</div>
          <div className="kpi-value">
            {totalQuotesAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TND
          </div>
          <div className="body-sm" style={{ marginTop: 4 }}>Total des propositions</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 18px', display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="input"
            placeholder="🔍 Rechercher par n° de devis ou client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 300 }}
          />

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: 'Tous' },
              { id: 'DRAFT', label: 'Brouillons' },
              { id: 'SENT', label: 'Envoyés' },
              { id: 'ACCEPTED', label: 'Acceptés' },
              { id: 'CONVERTED', label: '⚡ Convertis' },
            ].map((f) => (
              <button
                key={f.id}
                className={`btn btn-sm ${filterStatus === f.id ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setFilterStatus(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {filteredQuotes.length} devis affiché(s)
        </div>
      </div>

      {/* Quotes Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)', textAlign: 'left', borderBottom: '1px solid var(--border-light)' }}>
                <th style={{ padding: '12px 16px' }}>N° Devis</th>
                <th style={{ padding: '12px 16px' }}>Client</th>
                <th style={{ padding: '12px 16px' }}>Date Émission</th>
                <th style={{ padding: '12px 16px' }}>Articles</th>
                <th style={{ padding: '12px 16px' }}>Montant Total TTC</th>
                <th style={{ padding: '12px 16px' }}>Statut</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredQuotes.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    {loading ? 'Chargement des devis...' : 'Aucun devis trouvé. Créez-en un avec le Copilote IA !'}
                  </td>
                </tr>
              ) : (
                filteredQuotes.map((q) => (
                  <tr key={q.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{q.quoteNumber}</span>
                        {q.aiSuggested && (
                          <span title="Généré par Copilote IA" style={{ fontSize: 14 }}>🤖</span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600 }}>{q.clientName || q.client?.name || 'Client Comptant'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{q.clientEmail || q.client?.email || ''}</div>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13, color: 'var(--text-secondary)' }}>
                      {new Date(q.createdAt).toLocaleDateString('fr-FR')}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className="badge" style={{ background: 'var(--bg-input)' }}>
                        {q.items?.length || 0} article(s)
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>
                        {Number(q.totalAmount).toLocaleString('fr-FR', { minimumFractionDigits: 2 })} TND
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                        {getStatusBadge(q.status)}
                        {q.status !== 'CONVERTED' && (
                          <select
                            value={q.status}
                            onChange={(e) => handleUpdateStatus(q.id, e.target.value)}
                            style={{
                              background: 'var(--bg-input)',
                              border: '1px solid var(--border-light)',
                              color: 'var(--text-secondary)',
                              fontSize: 11,
                              borderRadius: 6,
                              padding: '2px 4px',
                            }}
                          >
                            <option value="DRAFT">Brouillon</option>
                            <option value="SENT">Envoyé</option>
                            <option value="ACCEPTED">Accepté</option>
                            <option value="REJECTED">Refusé</option>
                          </select>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}>
                        <button
                          className="btn btn-sm btn-ghost"
                          title="Visualiser et imprimer"
                          onClick={() => {
                            setPreviewQuote(q);
                            setPreviewModalOpen(true);
                          }}
                        >
                          👁️ Voir
                        </button>

                        {q.status !== 'CONVERTED' && (
                          <button
                            className="btn btn-sm btn-primary"
                            title="Convertir en Facture de Vente et déduire le stock"
                            onClick={() => handleConvertToSale(q)}
                            disabled={convertingId === q.id}
                            style={{ background: 'var(--gradient-success)', color: '#fff' }}
                          >
                            <span>⚡</span>
                            <span>{convertingId === q.id ? 'Conversion...' : 'Convertir en Vente'}</span>
                          </button>
                        )}

                        <button
                          className="btn btn-sm btn-ghost"
                          style={{ color: '#ef4444' }}
                          title="Supprimer le devis"
                          onClick={() => handleDeleteQuote(q.id)}
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI Copilot Quote Generator Modal */}
      {copilotModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20,
          }}
        >
          <div
            className="card"
            style={{
              width: '100%',
              maxWidth: 680,
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid var(--border-light)', paddingBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>✨</span>
                  <span>Copilote IA : Génération Instantanée de Devis</span>
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                  Décrivez votre proposition en langage naturel ou choisissez un client. L'IA extrait les articles, vérifie les stocks et applique les remises.
                </p>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setCopilotModalOpen(false)}>✕</button>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                Client existant (optionnel)
              </label>
              <select
                className="input"
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value ? Number(e.target.value) : '')}
                style={{ width: '100%' }}
              >
                <option value="">Sélectionner un client dans la base...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.email ? `(${c.email})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                Instruction commerciale en langage naturel (Prompt)
              </label>
              <textarea
                className="input"
                rows={4}
                placeholder="Exemple : Devis pour Clinique Les Oliviers : 3x MacBook Pro M3 et 5x AirPods Pro 2 avec une remise de 10% sur l'ensemble et livraison offerte sous 48h."
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                style={{ width: '100%', fontSize: 14 }}
              />
            </div>

            {/* Quick Prompt Chips */}
            <div style={{ marginBottom: 20 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 8 }}>
                Exemples rapides de requêtes :
              </span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {[
                  'Devis pour Société TechPro : 2x MacBook Pro M3 et 4x Samsung Galaxy S24 avec 5% remise',
                  'Devis pour Clinique Atlas : 10x AirPods Pro 2 avec 8% de remise de fidélité',
                  'Devis 3x Dell XPS 15 et 3x Logitech MX Master 3 pour Bureau d\'études Alpha',
                ].map((chip, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: 11, textAlign: 'left', background: 'rgba(255,255,255,0.04)' }}
                    onClick={() => setPromptInput(chip)}
                  >
                    💡 {chip}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-light)', paddingTop: 16 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setCopilotModalOpen(false)}>
                Annuler
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleGenerateAiQuote()}
                disabled={generatingQuote || !promptInput.trim()}
                style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--gradient-primary)' }}
              >
                <span>{generatingQuote ? '⏳' : '🚀'}</span>
                <span>{generatingQuote ? 'Analyse & Génération par l\'IA...' : 'Générer le Devis Complet'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quote Document Preview Modal */}
      {previewModalOpen && previewQuote && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: 20,
          }}
        >
          <div
            className="card"
            style={{
              width: '100%',
              maxWidth: 760,
              maxHeight: '92vh',
              overflowY: 'auto',
              background: '#ffffff',
              border: '1px solid #e5e7eb',
              padding: 32,
              borderRadius: 12,
            }}
          >
            {/* Action Bar */}
            <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24, borderBottom: '1px solid var(--border-light)', paddingBottom: 16 }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => printDocument('printable-quote', `Devis ${previewQuote.quoteNumber} — SmartFlow`)}
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <span>🖨️</span>
                  <span>Imprimer / Sauvegarder PDF</span>
                </button>

                {previewQuote.status !== 'CONVERTED' && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      handleConvertToSale(previewQuote);
                      setPreviewModalOpen(false);
                    }}
                    style={{ background: 'var(--gradient-success)', color: '#fff' }}
                  >
                    <span>⚡ Convertir en Vente</span>
                  </button>
                )}
              </div>

              <button className="btn btn-ghost btn-sm" onClick={() => setPreviewModalOpen(false)}>
                ✕ Fermer
              </button>
            </div>

            {/* Printable Quote Document */}
            <div id="printable-quote">
            {/* Document Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 30 }}>
              <div>
                <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: 'var(--accent-primary)' }}>
                  DEVIS COMMERCIAL
                </h1>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)', marginTop: 4 }}>
                  N° {previewQuote.quoteNumber}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  Date d'émission : {new Date(previewQuote.createdAt).toLocaleDateString('fr-FR')}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Validité : 30 jours (jusqu'au {previewQuote.validUntil ? new Date(previewQuote.validUntil).toLocaleDateString('fr-FR') : '—'})
                </div>
              </div>

              <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <img src="/android-chrome-192x192.png" alt="SmartFlow Logo" style={{ width: 24, height: 24, borderRadius: 6, objectFit: 'contain' }} />
                  <span style={{ fontWeight: 800, fontSize: 18, color: 'var(--text-primary)' }}>SMARTFLOW ERP</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Direction Commerciale</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>contact@smartflow.io</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tunis, Tunisie</div>
              </div>
            </div>

            {/* Client Info Box */}
            <div
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid var(--border-light)',
                borderRadius: 12,
                padding: 16,
                marginBottom: 24,
              }}
            >
              <span style={{ fontSize: 11, textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: 0.5 }}>
                Destinataire / Client :
              </span>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                {previewQuote.clientName || previewQuote.client?.name || 'Client'}
              </div>
              {previewQuote.clientEmail && (
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>E-mail : {previewQuote.clientEmail}</div>
              )}
              {previewQuote.clientPhone && (
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Tél : {previewQuote.clientPhone}</div>
              )}
            </div>

            {/* Items Table */}
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left', fontSize: 13, color: 'var(--text-muted)' }}>
                  <th style={{ padding: '8px 4px' }}>Désignation de la prestation / article</th>
                  <th style={{ padding: '8px 4px', textAlign: 'center' }}>Qté</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Prix Unitaire HT</th>
                  <th style={{ padding: '8px 4px', textAlign: 'center' }}>Remise</th>
                  <th style={{ padding: '8px 4px', textAlign: 'right' }}>Total HT</th>
                </tr>
              </thead>
              <tbody>
                {(previewQuote.items || []).map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)', fontSize: 14 }}>
                    <td style={{ padding: '12px 4px', fontWeight: 600 }}>{item.description}</td>
                    <td style={{ padding: '12px 4px', textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ padding: '12px 4px', textAlign: 'right' }}>
                      {Number(item.unitPrice).toFixed(2)} TND
                    </td>
                    <td style={{ padding: '12px 4px', textAlign: 'center' }}>
                      {Number(item.discount || 0) > 0 ? `${Number(item.discount)}%` : '—'}
                    </td>
                    <td style={{ padding: '12px 4px', textAlign: 'right', fontWeight: 700 }}>
                      {Number(item.total).toFixed(2)} TND
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals Summary */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
              <div style={{ width: 280, borderTop: '2px solid var(--border)', paddingTop: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 16, fontWeight: 800 }}>
                  <span>Montant Net Total :</span>
                  <span style={{ color: '#818cf8' }}>
                    {Number(previewQuote.totalAmount).toFixed(2)} TND
                  </span>
                </div>
              </div>
            </div>

            {/* Notes / Cover Letter */}
            {previewQuote.notes && (
              <div
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  borderLeft: '3px solid #09090b',
                  padding: 14,
                  borderRadius: 8,
                  fontSize: 13,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.6,
                  whiteSpace: 'pre-line',
                }}
              >
                <strong>Accompagnement commercial :</strong>
                <p style={{ margin: '4px 0 0' }}>{previewQuote.notes}</p>
              </div>
            )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
