import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import { api } from '../services/api';
import toast, { Toaster } from 'react-hot-toast';
import AnalyticsSourceSelector, {
  getSavedAnalyticsSource,
  saveAnalyticsSource,
} from '../components/AnalyticsSourceSelector';

export interface DemandProduct {
  productId: number;
  productName: string;
  sku: string;
  category: string;
  currentStock: number;
  minQuantity: number;
  costPrice: number;
  sellingPrice: number;
  soldLast30Days: number;
  soldLast7Days: number;
  dailyVelocity: number;
  daysOfSupply: number;
  riskLevel: 'OUT_OF_STOCK' | 'CRITICAL' | 'HIGH_RISK' | 'MODERATE' | 'OPTIMAL' | 'OVERSTOCK';
  urgencyScore: number;
  forecastNext7Days: number;
  forecastNext30Days: number;
  recommendedReorderQuantity: number;
  estimatedReorderCost: number;
  estimatedStockoutDate: string | null;
  smartInsight: string;
  suggestedSupplier?: { id: number; name: string; email?: string | null } | null;
}

export interface DemandData {
  totalAnalyzed: number;
  outOfStockCount: number;
  criticalCount: number;
  highRiskCount: number;
  optimalCount: number;
  totalEstimatedReplenishmentBudget: number;
  fastestMovingProduct: string | null;
  executiveStrategy: string;
  products: DemandProduct[];
}

export default function DemandSensingPage() {
  const [data, setData] = useState<DemandData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [analyticsSource, setAnalyticsSource] = useState<string>(() => getSavedAnalyticsSource());
  const [search, setSearch] = useState('');
  const [filterRisk, setFilterRisk] = useState<string>('ALL');

  // Supplier Email Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<DemandProduct | null>(null);
  const [draftQuantity, setDraftQuantity] = useState(20);
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailContent, setEmailContent] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierEmail, setSupplierEmail] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState<number | ''>('');
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [applyingRestock, setApplyingRestock] = useState(false);

  useEffect(() => {
    loadDemandData(analyticsSource);
    loadSuppliers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analyticsSource]);

  const loadSuppliers = async () => {
    try {
      const res = await api.getSuppliers();
      setSuppliers(res || []);
    } catch (err) {
      console.error('Failed to load suppliers:', err);
    }
  };

  const loadDemandData = async (src = analyticsSource) => {
    setLoading(true);
    setSourceError(null);
    try {
      const res = await api.getDemandSensing(src);
      setData(res);
    } catch (err: any) {
      const msg = err.message || 'Erreur chargement Demand Sensing';
      setSourceError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenRestockModal = async (product: DemandProduct) => {
    setSelectedProduct(product);
    const qty = product.recommendedReorderQuantity || 20;
    setDraftQuantity(qty);
    setModalOpen(true);
    setGeneratingDraft(true);

    // Auto-detect best supplier based on product suggestion or category
    let initialSupplier = suppliers.find((s) => s.id === product.suggestedSupplier?.id);
    if (!initialSupplier && suppliers.length > 0) {
      initialSupplier = suppliers.find((s) =>
        (product.category && s.category && s.category.toLowerCase().includes(product.category.toLowerCase())) ||
        (s.company && product.productName.toLowerCase().includes(s.company.toLowerCase()))
      ) || suppliers[0];
    }

    const suppId = initialSupplier?.id;
    if (initialSupplier) {
      setSelectedSupplierId(initialSupplier.id);
      setSupplierName(initialSupplier.company || initialSupplier.name);
      setSupplierEmail(initialSupplier.email || '');
      setSupplierPhone(initialSupplier.phone || '');
    }

    try {
      const draft = await api.draftRestockEmail({
        productId: product.productId,
        quantity: qty,
        supplierId: suppId,
        notes: product.riskLevel === 'CRITICAL' ? 'Priorité urgente : stock proche de la rupture.' : undefined,
      });

      setEmailSubject(draft.subject);
      setEmailContent(draft.content);
      if (draft.supplierName) setSupplierName(draft.supplierName);
      if (draft.supplierEmail) setSupplierEmail(draft.supplierEmail);
      if (draft.supplierPhone) setSupplierPhone(draft.supplierPhone);
    } catch (err: any) {
      toast.error('Erreur génération commande IA: ' + err.message);
      setEmailSubject(`Bon de commande réassort - ${product.productName} (${qty} unités)`);
      setEmailContent(`Madame, Monsieur,\n\nNous souhaitons passer commande pour ${qty} unités de ${product.productName} (Réf : ${product.sku}).\n\nMerci de bien vouloir nous confirmer la prise en charge et le délai de livraison.`);
    } finally {
      setGeneratingDraft(false);
    }
  };

  const handleSupplierSelect = async (suppId: number) => {
    setSelectedSupplierId(suppId);
    const supp = suppliers.find((s) => s.id === suppId);
    if (supp) {
      setSupplierName(supp.company || supp.name);
      setSupplierEmail(supp.email || '');
      setSupplierPhone(supp.phone || '');
    }

    if (selectedProduct) {
      setGeneratingDraft(true);
      try {
        const draft = await api.draftRestockEmail({
          productId: selectedProduct.productId,
          quantity: draftQuantity,
          supplierId: suppId,
          notes: selectedProduct.riskLevel === 'CRITICAL' ? 'Priorité urgente : stock proche de la rupture.' : undefined,
        });

        setEmailSubject(draft.subject);
        setEmailContent(draft.content);
        if (draft.supplierEmail) setSupplierEmail(draft.supplierEmail);
        toast.success(`E-mail actualisé pour ${supp?.company || supp?.name}`);
      } catch (err: any) {
        toast.error('Erreur actualisation IA: ' + err.message);
      } finally {
        setGeneratingDraft(false);
      }
    }
  };

  const handleRegenerateDraft = async () => {
    if (!selectedProduct) return;
    setGeneratingDraft(true);
    try {
      const draft = await api.draftRestockEmail({
        productId: selectedProduct.productId,
        quantity: draftQuantity,
        supplierId: selectedSupplierId ? Number(selectedSupplierId) : undefined,
        notes: selectedProduct.riskLevel === 'CRITICAL' ? 'Priorité urgente : stock proche de la rupture.' : undefined,
      });

      setEmailSubject(draft.subject);
      setEmailContent(draft.content);
      toast.success('Bon de commande régénéré avec succès !');
    } catch (err: any) {
      toast.error('Erreur régénération IA: ' + err.message);
    } finally {
      setGeneratingDraft(false);
    }
  };

  const handleSendEmail = () => {
    if (!supplierEmail) {
      toast.error('Veuillez renseigner l\'adresse e-mail du fournisseur.');
      return;
    }
    const mailto = `mailto:${encodeURIComponent(supplierEmail)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailContent)}`;
    window.open(mailto, '_blank');
    toast.success(`Client de messagerie ouvert pour ${supplierEmail}`);
  };

  const handleApplyRestockNow = async () => {
    if (!selectedProduct) return;
    setApplyingRestock(true);
    try {
      const res = await api.applyRestock({
        productId: selectedProduct.productId,
        quantity: draftQuantity,
        reason: 'Réception commande réassort validée par Demand Sensing',
      });
      toast.success(res.message || 'Stock mis à jour avec succès !');
      setModalOpen(false);
      loadDemandData();
    } catch (err: any) {
      toast.error('Erreur mise à jour stock: ' + err.message);
    } finally {
      setApplyingRestock(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(`OBJET: ${emailSubject}\n\n${emailContent}`);
    toast.success('Texte de la commande copié dans le presse-papier !');
  };

  // Filter products
  const filteredProducts = (data?.products || []).filter((p) => {
    const matchSearch =
      p.productName.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());

    if (!matchSearch) return false;
    if (filterRisk === 'ALL') return true;
    if (filterRisk === 'URGENT') return p.riskLevel === 'OUT_OF_STOCK' || p.riskLevel === 'CRITICAL';
    return p.riskLevel === filterRisk;
  });

  const getRiskBadge = (risk: DemandProduct['riskLevel']) => {
    switch (risk) {
      case 'OUT_OF_STOCK':
        return <span className="badge badge-danger">🚨 Rupture Immédiate</span>;
      case 'CRITICAL':
        return <span className="badge badge-danger">⚠️ Critique (≤7j)</span>;
      case 'HIGH_RISK':
        return <span className="badge badge-warning">⚡ Risque sous 15j</span>;
      case 'MODERATE':
        return <span className="badge badge-info">🔹 Modéré (15-30j)</span>;
      case 'OVERSTOCK':
        return <span className="badge badge-purple">📦 Surstock (&gt;90j)</span>;
      default:
        return <span className="badge badge-success">✅ Optimal</span>;
    }
  };

  // Top 6 products for chart
  const chartData = (data?.products || [])
    .slice(0, 6)
    .map((p) => ({
      name: p.productName.length > 12 ? p.productName.substring(0, 12) + '...' : p.productName,
      stock: p.currentStock,
      prev30j: p.forecastNext30Days,
      reassort: p.recommendedReorderQuantity,
    }));

  return (
    <div className="page-container">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 26 }}>📈</span>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700 }}>Demand Sensing & Prévisions de Réapprovisionnement</h2>
          </div>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: 14 }}>
            Intelligence Artificielle prédictive : détection anticipée des ruptures de stock, vélocité des ventes et automatisation des commandes fournisseurs.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <AnalyticsSourceSelector
            value={analyticsSource}
            onChange={(next) => setAnalyticsSource(next)}
            disabled={loading}
          />
          <button
            className="btn btn-primary btn-sm"
            onClick={() => loadDemandData(analyticsSource)}
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <span>🔄</span>
            <span>{loading ? 'Calcul en cours...' : 'Recalculer'}</span>
          </button>
        </div>
      </div>

      {sourceError && (
        <div className="alert alert-danger" style={{ justifyContent: 'space-between', marginBottom: 18 }}>
          <span>{sourceError}</span>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => {
              saveAnalyticsSource('internal');
              setAnalyticsSource('internal');
            }}
          >
            Revenir à la Base Interne
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card danger">
          <div className="kpi-label">🚨 Alertes Ruptures & Risque Critique</div>
          <div className="kpi-value" style={{ color: 'var(--error)' }}>
            {(data?.outOfStockCount || 0) + (data?.criticalCount || 0)}
          </div>
          <div className="body-sm" style={{ marginTop: 4 }}>
            {data?.outOfStockCount || 0} en rupture immédiate, {data?.criticalCount || 0} sous 7 jours
          </div>
        </div>

        <div className="kpi-card warning">
          <div className="kpi-label">⚡ Risque sous 15 Jours</div>
          <div className="kpi-value" style={{ color: 'var(--tertiary)' }}>
            {data?.highRiskCount || 0}
          </div>
          <div className="body-sm" style={{ marginTop: 4 }}>
            Produits nécessitant une commande fournisseur sous peu
          </div>
        </div>

        <div className="kpi-card primary">
          <div className="kpi-label">💰 Budget Réappro Suggéré (45j)</div>
          <div className="kpi-value">
            {data?.totalEstimatedReplenishmentBudget ? `${data.totalEstimatedReplenishmentBudget.toLocaleString('fr-FR')} TND` : '0 TND'}
          </div>
          <div className="body-sm" style={{ marginTop: 4 }}>
            Investissement optimal calculé par EOQ & Safety Stock
          </div>
        </div>

        <div className="kpi-card success">
          <div className="kpi-label">🏆 Produit le Plus Dynamique</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 4 }}>
            {data?.fastestMovingProduct || 'Analyse en cours'}
          </div>
          <div className="body-sm" style={{ marginTop: 4 }}>
            Plus forte vélocité de rotation des ventes récentes
          </div>
        </div>
      </div>

      {/* AI Executive Strategy Banner */}
      {data?.executiveStrategy && (
        <div
          className="card"
          style={{
            marginBottom: 24,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <span style={{ fontSize: 20 }}>🧠</span>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
              Synthèse Stratégique du Copilote Supply Chain (IA Groq)
            </h3>
            <span className="badge" style={{ background: '#000000', color: '#fff', fontSize: 11, padding: '2px 8px' }}>
              En direct
            </span>
          </div>

          <div style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
            {data.executiveStrategy}
          </div>
        </div>
      )}

      {/* Demand Chart vs Forecast */}
      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ margin: '0 0 16px', fontSize: 16, fontWeight: 600 }}>
          📊 Comparatif Stock Actuel vs Prévision de Demande (30j) & Réassort Recommandé
        </h3>
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 12 }} />
              <YAxis tick={{ fill: '#71717a', fontSize: 12 }} />
              <Tooltip
                contentStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)', boxShadow: 'var(--shadow-md)' }}
              />
              <Legend wrapperStyle={{ paddingTop: 10 }} />
              <Bar dataKey="stock" name="Stock Actuel" fill="#4f46e5" radius={[5, 5, 0, 0]} />
              <Bar dataKey="prev30j" name="Demande Prévue (30j)" fill="#0ea5e9" radius={[5, 5, 0, 0]} />
              <Bar dataKey="reassort" name="Réassort Suggéré" fill="#f59e0b" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ marginBottom: 20, padding: '14px 18px', display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="input"
            placeholder="🔍 Filtrer par produit, SKU ou catégorie..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 280 }}
          />

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: 'Tous' },
              { id: 'URGENT', label: '🚨 Critiques & Ruptures' },
              { id: 'HIGH_RISK', label: '⚡ Risque sous 15j' },
              { id: 'OPTIMAL', label: '✅ Optimaux' },
              { id: 'OVERSTOCK', label: '📦 Surstock' },
            ].map((f) => (
              <button
                key={f.id}
                className={`btn btn-sm ${filterRisk === f.id ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setFilterRisk(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {filteredProducts.length} produit(s) affiché(s)
        </div>
      </div>

      {/* Products Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-responsive">
          <table className="table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'rgba(255,255,255,0.02)', textAlign: 'left', borderBottom: '1px solid var(--border-light)' }}>
                <th style={{ padding: '12px 16px' }}>Produit</th>
                <th style={{ padding: '12px 16px' }}>Stock Actuel</th>
                <th style={{ padding: '12px 16px' }}>Vélocité (Ventes/j)</th>
                <th style={{ padding: '12px 16px' }}>Runway (Jours)</th>
                <th style={{ padding: '12px 16px' }}>Niveau de Risque</th>
                <th style={{ padding: '12px 16px' }}>Date Rupture</th>
                <th style={{ padding: '12px 16px' }}>Réassort Conseillé</th>
                <th style={{ padding: '12px 16px' }}>Diagnostic IA</th>
                <th style={{ padding: '12px 16px', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => (
                <tr key={p.productId} style={{ borderBottom: '1px solid var(--border-light)', transition: 'background 0.2s' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{p.productName}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.sku} • {p.category}</div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontWeight: 700, fontSize: 15, color: p.currentStock <= p.minQuantity ? '#ef4444' : 'var(--text-primary)' }}>
                      {p.currentStock}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}> / seuil {p.minQuantity}</span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontWeight: 600 }}>{p.dailyVelocity}</span>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{p.soldLast30Days} vendus / 30j</div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontWeight: 700, color: p.daysOfSupply <= 7 ? '#ef4444' : p.daysOfSupply <= 15 ? '#f59e0b' : '#10b981' }}>
                      {p.daysOfSupply > 180 ? '> 180 j' : `${p.daysOfSupply} jours`}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>{getRiskBadge(p.riskLevel)}</td>
                  <td style={{ padding: '14px 16px', fontSize: 13, color: p.daysOfSupply <= 7 ? '#ef4444' : 'var(--text-secondary)' }}>
                    {p.estimatedStockoutDate || 'Sécurisé'}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    {p.recommendedReorderQuantity > 0 ? (
                      <div>
                        <span style={{ fontWeight: 700, color: '#818cf8' }}>+{p.recommendedReorderQuantity} u.</span>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>~{p.estimatedReorderCost.toLocaleString('fr-FR')} TND</div>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Stock suffisant</span>
                    )}
                  </td>
                  <td style={{ padding: '14px 16px', maxWidth: 260 }}>
                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                      {p.smartInsight}
                    </p>
                  </td>
                  <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleOpenRestockModal(p)}
                      style={{ whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      <span>🚀</span>
                      <span>Commander</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Supplier Restock Modal */}
      {modalOpen && selectedProduct && (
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
              maxWidth: 720,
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
                  <span>✉️</span>
                  <span>Bon de Commande Fournisseur Intelligent (IA)</span>
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                  Génération assistée par IA pour <strong>{selectedProduct.productName}</strong> ({selectedProduct.sku}){supplierName ? ` • Destinataire : ${supplierName}` : ''}
                </p>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setModalOpen(false)}
                style={{ fontSize: 18 }}
              >
                ✕
              </button>
            </div>

            {/* Supplier Selector & Quantity */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 14, marginBottom: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                  🏢 Sélectionner le Fournisseur Destinataire *
                </label>
                <select
                  className="input"
                  value={selectedSupplierId}
                  onChange={(e) => handleSupplierSelect(Number(e.target.value))}
                  style={{ width: '100%', height: 42, background: 'var(--bg-secondary)', fontWeight: 600, fontSize: 13 }}
                >
                  <option value="" disabled>-- Choisir un fournisseur partenaire --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.company || s.name} ({s.category || 'Matériel & IT'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                  📦 Quantité à commander (unités) *
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="number"
                    className="input"
                    value={draftQuantity}
                    onChange={(e) => setDraftQuantity(Number(e.target.value))}
                    min={1}
                    style={{ flex: 1, height: 42 }}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleRegenerateDraft}
                    disabled={generatingDraft}
                    title="Régénérer le texte avec cette quantité"
                    style={{ whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 4 }}
                  >
                    <span>🔄</span>
                    <span>Actualiser</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Recipient Coordinates (Email & Phone) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 14, marginBottom: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                  📧 Adresse E-mail du Destinataire *
                </label>
                <input
                  type="email"
                  className="input"
                  value={supplierEmail}
                  onChange={(e) => setSupplierEmail(e.target.value)}
                  placeholder="ex: emea-orders@apple.com"
                  style={{ width: '100%', height: 40 }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
                  📞 Téléphone Direct
                </label>
                <input
                  type="text"
                  className="input"
                  value={supplierPhone}
                  onChange={(e) => setSupplierPhone(e.target.value)}
                  placeholder="+216 ... / +33 ..."
                  style={{ width: '100%', height: 40, background: '#f8fafc' }}
                />
              </div>
            </div>

            {/* Email Subject */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                Objet de l'E-mail
              </label>
              <input
                type="text"
                className="input"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                style={{ width: '100%', height: 40, fontWeight: 600 }}
              />
            </div>

            {/* Email Content Body */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                  Corps du message (Rédigé formellement par le Copilote IA)
                </label>
                {generatingDraft ? (
                  <span style={{ fontSize: 12, color: 'var(--accent-primary)', fontWeight: 600 }}>
                    ⏳ Rédaction assistée en cours...
                  </span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={copyToClipboard}
                    style={{ fontSize: 12 }}
                  >
                    📋 Copier le texte
                  </button>
                )}
              </div>
              <textarea
                className="input"
                rows={11}
                value={emailContent}
                onChange={(e) => setEmailContent(e.target.value)}
                style={{
                  width: '100%',
                  fontFamily: 'monospace',
                  fontSize: 12.5,
                  lineHeight: 1.6,
                  padding: 12,
                  borderRadius: 8,
                  background: '#ffffff',
                }}
                disabled={generatingDraft}
              />
            </div>

            {/* Actions Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-light)', paddingTop: 16, flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setModalOpen(false)}
              >
                Fermer
              </button>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={copyToClipboard}
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <span>📋</span>
                  <span>Copier</span>
                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleSendEmail}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#0284c7' }}
                  title="Ouvrir votre logiciel e-mail prérempli vers ce fournisseur"
                >
                  <span>✉️</span>
                  <span>Envoyer au Fournisseur</span>
                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleApplyRestockNow}
                  disabled={applyingRestock}
                  style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                >
                  <span>⚡</span>
                  <span>{applyingRestock ? 'Validation...' : 'Valider & Entrer en Stock'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
