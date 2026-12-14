import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import { DynamicAiChart, AnalyticsVisualization, KpiCard } from '../components/DynamicAiChart';
import { ShieldCheck } from 'lucide-react';
import AnalyticsSourceSelector, { getSavedAnalyticsSource } from '../components/AnalyticsSourceSelector';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  suggestedGraphType?: string | null;
  visualization?: AnalyticsVisualization | null;
  kpis?: KpiCard[];
  generatedSql?: string;
  executionTimeMs?: number;
  rowCount?: number;
}

const SUGGESTED_QUESTIONS = [
  'Quels sont mes produits les plus vendus et quel est leur CA ?',
  'Quels sont nos 3 produits les plus chers en stock ?',
  'Quel est mon chiffre d\'affaires total ?',
  'Quel est mon meilleur client en volume d\'achats ?',
  'Quelle est la marge brute globale de mes ventes ?',
  'Quels produits risquent une rupture imminente ?',
];

export default function AiPage() {
  const [activeTab, setActiveTab] = useState<'chat' | 'reminder' | 'quoteQuick' | 'audit'>('chat');
  const [analyticsSource, setAnalyticsSource] = useState<string>(() => getSavedAnalyticsSource());
  const [sourceLabel, setSourceLabel] = useState<string>(() => {
    const saved = getSavedAnalyticsSource();
    if (saved === 'internal') return 'Base Interne uniquement';
    if (saved.startsWith('external:')) return 'Base Cloud / Azure en direct';
    return 'Toutes les sources (Interne + Cloud)';
  });

  // Chat State
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `Bonjour ! 👋 Je suis votre **Assistant Décisionnel IA & Copilote ERP**.\n\nJe suis connecté en direct à votre base PostgreSQL via un **moteur Text-to-SQL sécurisé en lecture seule**.\n\n• 📊 **Analyses & Graphiques dynamiques :** Chiffre d'affaires, marges réelles, top produits, clients VIP\n• 🛡️ **Sécurité absolue :** SELECT déterministe uniquement avec guardrails PostgreSQL\n• 📑 **Copilote Devis & Relances :** Rédaction de devis et courriers de relance\n\nPosez une question en langage naturel pour visualiser vos indicateurs en direct !`,
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Audit Logs State
  const [queryLogs, setQueryLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Copilot Payment Reminder State
  const [clients, setClients] = useState<any[]>([]);
  const [sales, setSales] = useState<any[]>([]);
  const [selectedClientId, setSelectedClientId] = useState<number | ''>('');
  const [selectedSaleId, setSelectedSaleId] = useState<number | ''>('');
  const [reminderTone, setReminderTone] = useState<'courtois' | 'ferme' | 'mise_en_demeure'>('courtois');
  const [customNotes, setCustomNotes] = useState('');
  const [generatingReminder, setGeneratingReminder] = useState(false);
  const [reminderResult, setReminderResult] = useState<any | null>(null);

  // Quick Quote Prompt
  const [quickQuotePrompt, setQuickQuotePrompt] = useState('');
  const [generatingQuickQuote, setGeneratingQuickQuote] = useState(false);
  const [quickQuoteResult, setQuickQuoteResult] = useState<any | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Load clients & sales for reminder tool
    Promise.all([api.getClients(), api.getSales()])
      .then(([cls, sls]) => {
        setClients(cls || []);
        setSales(sls || []);
      })
      .catch(() => {});
  }, []);

  const loadAuditLogs = async () => {
    setLoadingLogs(true);
    try {
      const logs = await api.getAiQueryLogs(50);
      setQueryLogs(logs || []);
    } catch (err: any) {
      toast.error('Impossible de charger les logs SQL: ' + err.message);
    } finally {
      setLoadingLogs(false);
    }
  };

  const sendMessage = async (question?: string) => {
    const q = question || input.trim();
    if (!q || loading) return;
    setInput('');

    const userMsg: Message = { role: 'user', content: q, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    const history = messages.map((m) => ({ role: m.role, content: m.content }));

    try {
      const result = await api.askAi(q, history, analyticsSource);
      const assistantMsg: Message = {
        role: 'assistant',
        content: result.answer,
        timestamp: new Date(),
        suggestedGraphType: result.suggestedGraphType,
        visualization: result.visualization,
        kpis: result.kpis,
        generatedSql: result.generatedSql,
        executionTimeMs: result.executionTimeMs,
        rowCount: result.rowCount,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `❌ Erreur: ${err.message || 'Impossible de contacter l\'assistant IA.'}`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([messages[0]]);
    api.clearAiHistory().catch(() => {});
  };

  // Generate Payment Reminder
  const handleGenerateReminder = async () => {
    if (!selectedClientId && !selectedSaleId) {
      toast.error('Veuillez sélectionner un client ou une facture.');
      return;
    }

    setGeneratingReminder(true);
    try {
      const res = await api.draftPaymentReminder({
        clientId: selectedClientId ? Number(selectedClientId) : undefined,
        saleId: selectedSaleId ? Number(selectedSaleId) : undefined,
        tone: reminderTone,
        customNotes: customNotes.trim() || undefined,
      });

      setReminderResult(res);
      toast.success('Courrier de relance généré avec succès !');
    } catch (err: any) {
      toast.error('Erreur génération relance: ' + err.message);
    } finally {
      setGeneratingReminder(false);
    }
  };

  const copyReminderText = () => {
    if (!reminderResult) return;
    navigator.clipboard.writeText(`OBJET: ${reminderResult.subject}\n\n${reminderResult.content}`);
    toast.success('Texte copié dans le presse-papier !');
  };

  // Quick Quote Draft
  const handleGenerateQuickQuote = async () => {
    if (!quickQuotePrompt.trim()) {
      toast.error('Veuillez formuler votre demande de devis.');
      return;
    }

    setGeneratingQuickQuote(true);
    try {
      const res = await api.draftQuoteWithAi({
        prompt: quickQuotePrompt,
        saveAsQuote: true,
      });
      setQuickQuoteResult(res);
      toast.success(`Devis ${res.quoteNumber} généré et enregistré !`);
    } catch (err: any) {
      toast.error('Erreur génération devis: ' + err.message);
    } finally {
      setGeneratingQuickQuote(false);
    }
  };


  return (
    <>
      <Toaster position="top-right" />

      {/* Header with Navigation Hub */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 26 }}>🤖</span>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>Copilote IA & Intelligence Opérationnelle</h2>
          </div>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
            Requêtage décisionnel en langage naturel, génération assistée de devis, et rédaction de courriers de relance
          </p>
        </div>

        {/* Quick shortcut + Analytics Source Switcher */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <AnalyticsSourceSelector
            value={analyticsSource}
            onChange={(next, label) => {
              setAnalyticsSource(next);
              setSourceLabel(label);
            }}
            disabled={loading}
          />
          <Link to="/demand-sensing" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>📈</span>
            <span>Prévisions</span>
          </Link>
          <Link to="/quotes" className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>📑</span>
            <span>Devis</span>
          </Link>
        </div>
      </div>

      {/* Mode Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, borderBottom: '1px solid var(--border-light)', paddingBottom: 10 }}>
        <button
          className={`btn btn-sm ${activeTab === 'chat' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('chat')}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <span>💬</span>
          <span>Assistant Smart Query</span>
        </button>

        <button
          className={`btn btn-sm ${activeTab === 'reminder' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('reminder')}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <span>⚖️</span>
          <span>Copilote Relances Impayés</span>
        </button>

        <button
          className={`btn btn-sm ${activeTab === 'quoteQuick' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('quoteQuick')}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <span>✨</span>
          <span>Générateur Devis Rapide</span>
        </button>

        <button
          className={`btn btn-sm ${activeTab === 'audit' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => {
            setActiveTab('audit');
            loadAuditLogs();
          }}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <span>🛡️</span>
          <span>Audit SQL & Sécurité</span>
        </button>
      </div>

      {/* TAB 1: Conversational Chat */}
      {activeTab === 'chat' && (
        <div className="card" style={{ padding: 0, display: 'flex', flexDirection: 'column', height: 'calc(100vh - 185px)', minHeight: 540, overflow: 'hidden' }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} />
              Source analysée par le Copilote IA : <strong>{sourceLabel}</strong>
            </span>
            <button className="btn btn-ghost btn-sm" onClick={clearChat} title="Effacer la conversation">
              🗑️ Effacer
            </button>
          </div>

          {/* Messages */}
          <div className="chat-messages" style={{ flex: 1, overflowY: 'auto', padding: '18px 24px' }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: 16 }}>
                {msg.role === 'assistant' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <div style={{ width: 26, height: 26, background: 'var(--gradient-primary)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>
                      🤖
                    </div>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Copilote ERP</span>
                  </div>
                )}
                <div
                  className={`chat-bubble ${msg.role}`}
                  style={{
                    maxWidth: msg.role === 'assistant' ? (msg.visualization || msg.generatedSql ? '98%' : '82%') : '65%',
                    width: msg.role === 'assistant' && (msg.visualization || msg.generatedSql) ? '98%' : undefined,
                    lineHeight: 1.6,
                    whiteSpace: 'normal',
                  }}
                >
                  <div style={{ whiteSpace: 'pre-wrap', marginBottom: (msg.visualization || msg.generatedSql) ? 14 : 0 }}>
                    {msg.content.split('**').map((part, j) =>
                      j % 2 === 1 ? <strong key={j}>{part}</strong> : <span key={j}>{part}</span>
                    )}
                  </div>
                  {(msg.visualization || msg.suggestedGraphType || msg.generatedSql) && (
                    <DynamicAiChart
                      visualization={msg.visualization}
                      kpis={msg.kpis}
                      generatedSql={msg.generatedSql}
                      executionTimeMs={msg.executionTimeMs}
                      rowCount={msg.rowCount}
                    />
                  )}
                </div>
                <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                  {msg.timestamp.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}

            {loading && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <div style={{ width: 26, height: 26, background: 'var(--gradient-primary)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>🤖</div>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Analyse contextuelle en cours...</span>
                </div>
                <div className="chat-bubble assistant loading">
                  <div className="loading-dots"><span /><span /><span /></div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggested chips */}
          <div className="suggested-questions" style={{ padding: '8px 20px', background: 'rgba(255,255,255,0.01)' }}>
            {SUGGESTED_QUESTIONS.map((q, i) => (
              <button key={i} className="suggested-chip" onClick={() => sendMessage(q)}>
                {q}
              </button>
            ))}
          </div>

          {/* Input Area */}
          <div className="chat-input-area" style={{ padding: '12px 20px', borderTop: '1px solid var(--border-light)' }}>
            <textarea
              className="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Posez votre question (ex: Quels articles ont la plus forte marge et sont en stock ?)"
              rows={2}
              disabled={loading}
            />
            <button
              id="ai-send-btn"
              className="btn btn-primary"
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              style={{ alignSelf: 'flex-end', padding: '10px 22px' }}
            >
              {loading ? '⏳' : '📤 Envoyer'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: Payment Reminder Generator */}
      {activeTab === 'reminder' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 420px) 1fr', gap: 20 }}>
          {/* Controls */}
          <div className="card">
            <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>⚖️</span>
              <span>Paramètres de Relance</span>
            </h3>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                Client Débiteur
              </label>
              <select
                className="input"
                value={selectedClientId}
                onChange={(e) => {
                  setSelectedClientId(e.target.value ? Number(e.target.value) : '');
                  setSelectedSaleId('');
                }}
                style={{ width: '100%' }}
              >
                <option value="">Sélectionner un client...</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.email ? `(${c.email})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                Ou Facture de Vente spécifique
              </label>
              <select
                className="input"
                value={selectedSaleId}
                onChange={(e) => {
                  setSelectedSaleId(e.target.value ? Number(e.target.value) : '');
                  if (e.target.value) setSelectedClientId('');
                }}
                style={{ width: '100%' }}
              >
                <option value="">Sélectionner une facture...</option>
                {sales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.invoiceNumber || `FAC-${s.id}`} • {s.client?.name || 'Client'} • {Number(s.totalAmount).toFixed(2)} TND
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                Niveau & Ton de la Relance
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { id: 'courtois', title: '🕊️ Niveau 1 : Rappel Courtois', desc: 'Rappel amical et bienveillant d\'une échéance dépassée' },
                  { id: 'ferme', title: '⚖️ Niveau 2 : Relance Commerciale Ferme', desc: 'Délai impératif 8 jours avec mention des intérêts légaux' },
                  { id: 'mise_en_demeure', title: '🚨 Niveau 3 : Mise en Demeure', desc: 'Courrier formel préalable aux poursuites judiciaires' },
                ].map((t) => (
                  <label
                    key={t.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: '10px 12px',
                      background: reminderTone === t.id ? 'var(--bg-card-hover)' : 'var(--bg-input)',
                      border: reminderTone === t.id ? '1px solid #09090b' : '1px solid var(--border)',
                      borderRadius: 8,
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="reminderTone"
                      value={t.id}
                      checked={reminderTone === t.id}
                      onChange={() => setReminderTone(t.id as any)}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{t.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t.desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 18 }}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
                Notes spécifiques pour l'IA (optionnel)
              </label>
              <textarea
                className="input"
                rows={3}
                placeholder="Ex: Le client avait promis un virement le 25. Mentionner nos coordonnées bancaires..."
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                style={{ width: '100%', fontSize: 13 }}
              />
            </div>

            <button
              className="btn btn-primary"
              onClick={handleGenerateReminder}
              disabled={generatingReminder || (!selectedClientId && !selectedSaleId)}
              style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}
            >
              <span>{generatingReminder ? '⏳' : '⚡'}</span>
              <span>{generatingReminder ? 'Rédaction IA en cours...' : 'Générer le Courrier de Relance'}</span>
            </button>
          </div>

          {/* Generated Result */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid var(--border-light)', paddingBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                📄 Proposition de Courrier Prêt à l'Envoi
              </h3>
              {reminderResult && (
                <button className="btn btn-secondary btn-sm" onClick={copyReminderText} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>📋</span>
                  <span>Copier le texte</span>
                </button>
              )}
            </div>

            {!reminderResult ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', color: 'var(--text-muted)', padding: 40, textAlign: 'center' }}>
                <span style={{ fontSize: 40, marginBottom: 12 }}>✍️</span>
                <p style={{ margin: 0, fontSize: 14 }}>
                  Sélectionnez un client et un niveau de fermeté à gauche, puis cliquez sur <strong>Générer le Courrier</strong>.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ background: 'var(--bg-input)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border-light)' }}>
                  <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Objet de l'e-mail</span>
                  <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>{reminderResult.subject}</strong>
                </div>

                <div
                  style={{
                    background: '#090d16',
                    border: '1px solid var(--border-light)',
                    borderRadius: 10,
                    padding: 18,
                    fontSize: 14,
                    lineHeight: 1.7,
                    whiteSpace: 'pre-wrap',
                    fontFamily: 'system-ui, sans-serif',
                  }}
                >
                  {reminderResult.content}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Quick Quote Generator */}
      {activeTab === 'quoteQuick' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 460px) 1fr', gap: 20 }}>
          <div className="card">
            <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>✨</span>
              <span>Générateur Express de Devis</span>
            </h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
              Exprimez le besoin en langage naturel. Le Copilote IA recherche les références exactes dans votre base, vérifie les stocks et calcule la tarification.
            </p>

            <textarea
              className="input"
              rows={5}
              placeholder="Exemple : Établir un devis pour Clinique Atlas : 4x MacBook Pro M3 et 8x AirPods Pro 2 avec 8% de remise et livraison sous 48h."
              value={quickQuotePrompt}
              onChange={(e) => setQuickQuotePrompt(e.target.value)}
              style={{ width: '100%', marginBottom: 16, fontSize: 14 }}
            />

            <button
              className="btn btn-primary"
              onClick={handleGenerateQuickQuote}
              disabled={generatingQuickQuote || !quickQuotePrompt.trim()}
              style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}
            >
              <span>{generatingQuickQuote ? '⏳' : '🚀'}</span>
              <span>{generatingQuickQuote ? 'Chiffrage & Enregistrement...' : 'Générer & Enregistrer le Devis'}</span>
            </button>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700 }}>
              📋 Aperçu du Devis Généré
            </h3>

            {!quickQuoteResult ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                <span style={{ fontSize: 40, display: 'block', marginBottom: 12 }}>🧾</span>
                Saisissez votre commande à gauche pour obtenir un devis chiffré instantané.
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingBottom: 10, borderBottom: '1px solid var(--border-light)' }}>
                  <div>
                    <strong style={{ fontSize: 16, color: '#818cf8' }}>{quickQuoteResult.quoteNumber}</strong>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Client : {quickQuoteResult.clientName}</div>
                  </div>
                  <Link to="/quotes" className="btn btn-secondary btn-sm">
                    Voir dans le module Devis ➔
                  </Link>
                </div>

                <div style={{ marginBottom: 16 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                      <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-light)', color: 'var(--text-muted)' }}>
                        <th style={{ padding: '6px 0' }}>Article</th>
                        <th style={{ padding: '6px 0', textAlign: 'center' }}>Qté</th>
                        <th style={{ padding: '6px 0', textAlign: 'right' }}>Prix U.</th>
                        <th style={{ padding: '6px 0', textAlign: 'right' }}>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(quickQuoteResult.items || []).map((it: any, idx: number) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--border-light)' }}>
                          <td style={{ padding: '8px 0', fontWeight: 600 }}>{it.description}</td>
                          <td style={{ padding: '8px 0', textAlign: 'center' }}>{it.quantity}</td>
                          <td style={{ padding: '8px 0', textAlign: 'right' }}>{Number(it.unitPrice).toFixed(2)} TND</td>
                          <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: 700 }}>{Number(it.total).toFixed(2)} TND</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ textAlign: 'right', marginBottom: 14 }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)' }}>
                    Total TTC : {Number(quickQuoteResult.totalAmount).toFixed(2)} TND
                  </div>
                </div>

                {quickQuoteResult.coverLetter && (
                  <div style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 8, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    <strong>Note commerciale :</strong> {quickQuoteResult.coverLetter}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SQL Audit & Security Logs */}
      {activeTab === 'audit' && (
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck style={{ color: '#10b981', width: 22, height: 22 }} />
                <span>Journal d'Audit des Requêtes Text-to-SQL</span>
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                Traçabilité 100% transparente des requêtes SQL de lecture seule générées et exécutées en base
              </p>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={loadAuditLogs}
              disabled={loadingLogs}
              style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            >
              <span>{loadingLogs ? '⏳' : '🔄'}</span>
              <span>Actualiser</span>
            </button>
          </div>

          {loadingLogs ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              Chargement du journal d'audit...
            </div>
          ) : queryLogs.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              Aucune requête SQL enregistrée pour le moment. Posez une question dans le chat pour voir les logs !
            </div>
          ) : (
            <div style={{ overflowX: 'auto', border: '1px solid var(--border-light)', borderRadius: 10 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                <thead>
                  <tr style={{ textAlign: 'left', background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-light)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '10px 14px' }}>Date</th>
                    <th style={{ padding: '10px 14px' }}>Question Utilisateur</th>
                    <th style={{ padding: '10px 14px' }}>Requête SQL Générée</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center' }}>Lignes</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center' }}>Latence</th>
                    <th style={{ padding: '10px 14px', textAlign: 'center' }}>Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {queryLogs.map((log: any) => (
                    <tr key={log.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                      <td style={{ padding: '10px 14px', whiteSpace: 'nowrap', color: 'var(--text-muted)' }}>
                        {new Date(log.createdAt).toLocaleString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                      <td style={{ padding: '10px 14px', fontWeight: 600, maxWidth: 220 }}>
                        {log.prompt}
                      </td>
                      <td style={{ padding: '10px 14px', fontFamily: 'monospace', fontSize: 11, color: '#38bdf8', maxWidth: 360 }}>
                        <div style={{ maxHeight: 60, overflowY: 'auto', whiteSpace: 'pre-wrap' }}>
                          {log.generatedSql || <span style={{ color: 'var(--text-muted)' }}>N/A</span>}
                        </div>
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'center', fontWeight: 700 }}>
                        {log.rowCount ?? '-'}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                        {log.executionTimeMs ? `${log.executionTimeMs} ms` : '-'}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 8px',
                            borderRadius: 12,
                            fontSize: 10,
                            fontWeight: 700,
                            background:
                              log.status === 'SUCCESS'
                                ? 'rgba(16, 185, 129, 0.15)'
                                : log.status === 'SECURITY_BLOCKED'
                                ? 'rgba(239, 68, 68, 0.15)'
                                : 'rgba(245, 158, 11, 0.15)',
                            color:
                              log.status === 'SUCCESS'
                                ? '#10b981'
                                : log.status === 'SECURITY_BLOCKED'
                                ? '#ef4444'
                                : '#f59e0b',
                          }}
                        >
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </>
  );
}
