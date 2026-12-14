import React, { useState, useEffect } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { api, exportToCsv } from '../services/api';
import InvoiceModal from '../components/InvoiceModal';
import AiReportModal from '../components/AiReportModal';
import AnalyticsSourceSelector, {
  getSavedAnalyticsSource,
  saveAnalyticsSource,
} from '../components/AnalyticsSourceSelector';
import {
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  DollarSign,
  TrendingUp,
  ShoppingBag,
  Package,
  AlertTriangle,
  BarChart3,
  Download,
  FileText,
} from 'lucide-react';

// Clean, harmonious chart colors on top of the minimal white UI
const CATEGORY_COLORS = ['#4f46e5', '#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'];
const PRODUCT_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#14b8a6'];

const KPI_ICON_STYLES: Record<string, { bg: string; color: string }> = {
  primary: { bg: '#eef2ff', color: '#4f46e5' },
  success: { bg: '#ecfdf5', color: '#059669' },
  info: { bg: '#e0f2fe', color: '#0284c7' },
  purple: { bg: '#f5f3ff', color: '#7c3aed' },
  warning: { bg: '#fffbeb', color: '#d97706' },
  danger: { bg: '#fef2f2', color: '#dc2626' },
};

const formatCurrency = (v: number) =>
  new Intl.NumberFormat('fr-TN', { style: 'currency', currency: 'TND', maximumFractionDigits: 0 }).format(v);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          background: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          padding: '10px 14px',
          fontSize: 12.5,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {label && <p style={{ color: '#6b7280', marginBottom: 4, fontWeight: 500 }}>{label}</p>}
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: '#111827', fontWeight: 600, margin: '2px 0' }}>
            {p.name}:{' '}
            {typeof p.value === 'number' &&
            (p.name?.toLowerCase().includes('revenue') || p.name?.toLowerCase().includes('ca'))
              ? formatCurrency(p.value)
              : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month');
  const [analyticsSource, setAnalyticsSource] = useState<string>(() => getSavedAnalyticsSource());

  const [selectedSaleForInvoice, setSelectedSaleForInvoice] = useState<any>(null);
  const [aiReportModalOpen, setAiReportModalOpen] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [aiReportLoading, setAiReportLoading] = useState(false);

  useEffect(() => {
    loadDashboard(analyticsSource);
  }, [analyticsSource]);

  useEffect(() => {
    if (data && !sourceError) loadPeriodData(analyticsSource);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const loadDashboard = async (src = analyticsSource) => {
    setLoading(true);
    setSourceError(null);
    try {
      const result = await api.getDashboard(src);
      setData(result);
    } catch (err: any) {
      console.error(err);
      setSourceError(err.message || 'Impossible de charger les analyses pour cette source.');
    } finally {
      setLoading(false);
    }
  };

  const loadPeriodData = async (src = analyticsSource) => {
    try {
      const periodData = await api.getSalesByPeriod(period, src);
      setData((d: any) => ({ ...d, salesByPeriod: periodData }));
    } catch {
      // keep previous chart data
    }
  };

  const handleGenerateAiReport = async () => {
    setAiReportModalOpen(true);
    setAiReportLoading(true);
    try {
      const res = await api.getExecutiveAiSummary(analyticsSource);
      setAiReport(res.answer);
    } catch (err: any) {
      setAiReport("Erreur lors de la génération de l'audit: " + (err.message || 'Serveur indisponible'));
    } finally {
      setAiReportLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '70vh', flexDirection: 'column', gap: 12 }}>
        <div className="loading-dots"><span /><span /><span /></div>
        <p style={{ color: '#6b7280', fontSize: 13 }}>Chargement du tableau de bord...</p>
      </div>
    );
  }

  const kpis = data?.kpis || {};

  const kpiCards = [
    {
      label: "Chiffre d'affaires",
      value: formatCurrency(kpis.totalRevenue || 0),
      Icon: DollarSign,
      type: 'primary',
      change: kpis.revenueGrowth,
      changeLabel: 'vs mois dernier',
    },
    {
      label: 'Marge brute',
      value: formatCurrency(kpis.grossProfit || 0),
      Icon: TrendingUp,
      type: 'success',
      change: kpis.marginRate,
      changeLabel: `taux (${kpis.marginRate || 0}%)`,
    },
    {
      label: 'CA ce mois',
      value: formatCurrency(kpis.monthRevenue || 0),
      Icon: BarChart3,
      type: 'info',
      change: kpis.monthSales,
      changeLabel: 'ventes ce mois',
    },
    {
      label: 'Ventes totales',
      value: kpis.totalSales?.toLocaleString() || '0',
      Icon: ShoppingBag,
      type: 'purple',
    },
    {
      label: 'Catalogue',
      value: `${kpis.totalProducts || 0} prod. / ${kpis.totalClients || 0} clients`,
      Icon: Package,
      type: 'warning',
    },
    {
      label: 'Alertes stock',
      value: kpis.lowStockCount?.toString() || '0',
      Icon: AlertTriangle,
      type: kpis.lowStockCount > 0 ? 'danger' : 'primary',
    },
  ];

  return (
    <div className="page-container">
      {/* Clean Simple Header */}
      <div className="page-header">
        <div>
          <h2>Tableau de bord</h2>
          <p>
            {data?.source?.label
              ? `Source active : ${data.source.label}`
              : "Vue d'ensemble des ventes, marges et niveaux de stock"}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <AnalyticsSourceSelector
            value={analyticsSource}
            onChange={(next) => setAnalyticsSource(next)}
            disabled={loading}
          />
          <button
            id="btn-generate-ai-audit"
            className="btn btn-primary btn-sm"
            onClick={handleGenerateAiReport}
          >
            <Sparkles style={{ width: 14, height: 14 }} />
            <span>Audit IA</span>
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => loadDashboard(analyticsSource)}
            title="Actualiser"
          >
            <RefreshCw style={{ width: 14, height: 14 }} />
            <span>Actualiser</span>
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

      <div className="page-content">
        {/* KPI Cards */}
        <div className="kpi-grid">
          {kpiCards.map((kpi, i) => {
            const Icon = kpi.Icon;
            const iconStyle = KPI_ICON_STYLES[kpi.type] || KPI_ICON_STYLES.primary;
            return (
              <div key={i} className={`kpi-card ${kpi.type}`}>
                <div className="kpi-icon" style={{ background: iconStyle.bg, color: iconStyle.color }}>
                  <Icon style={{ width: 17, height: 17 }} />
                </div>
                <div className="kpi-value">{kpi.value}</div>
                <div className="kpi-label">{kpi.label}</div>
                {kpi.change !== undefined && (
                  <div className={`kpi-change ${kpi.change >= 0 ? 'positive' : 'negative'}`}>
                    {kpi.change >= 0 ? (
                      <ArrowUpRight style={{ width: 14, height: 14 }} />
                    ) : (
                      <ArrowDownRight style={{ width: 14, height: 14 }} />
                    )}
                    <span>
                      {Math.abs(Number(kpi.change))}% {kpi.changeLabel}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Revenue Chart + Category Breakdown */}
        <div className="charts-grid">
          <div className="card">
            <div className="card-header">
              <span className="card-title">Évolution du chiffre d'affaires</span>
              <div style={{ display: 'flex', gap: 4 }}>
                {(['day', 'week', 'month'] as const).map((p) => (
                  <button
                    key={p}
                    className={`btn btn-sm ${period === p ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setPeriod(p)}
                  >
                    {p === 'day' ? 'Jour' : p === 'week' ? 'Semaine' : 'Mois'}
                  </button>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={data?.salesByPeriod || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="period" tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="CA"
                  stroke="#4f46e5"
                  strokeWidth={2.5}
                  fill="url(#colorRevenue)"
                  dot={{ fill: '#4f46e5', r: 3.5 }}
                  activeDot={{ fill: '#4f46e5', r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Ventes par catégorie</span>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={data?.salesByCategory || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={3}
                  dataKey="revenue"
                  nameKey="name"
                >
                  {(data?.salesByCategory || []).map((_: any, index: number) => (
                    <Cell key={index} fill={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} stroke="#ffffff" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: '#4b5563' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products + Recent Sales */}
        <div className="charts-grid">
          <div className="card">
            <div className="card-header">
              <span className="card-title">Top produits</span>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart
                data={(data?.topProducts || []).map((p: any) => ({
                  name: p.product?.name?.split(' ').slice(0, 2).join(' '),
                  CA: p.totalRevenue,
                  Quantité: p.totalQuantity,
                }))}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="CA" radius={[6, 6, 0, 0]} maxBarSize={54}>
                  {(data?.topProducts || []).map((_: any, index: number) => (
                    <Cell key={index} fill={PRODUCT_COLORS[index % PRODUCT_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="card-title">Dernières ventes</span>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const headers = ['Facture', 'Client', 'Montant TTC (TND)', 'Date'];
                  const rows = (data?.recentSales || []).map((s: any) => [
                    s.invoiceNumber || `FAC-${s.id}`,
                    s.client?.name || 'Comptoir',
                    s.totalAmount,
                    new Date(s.createdAt).toLocaleDateString('fr-FR'),
                  ]);
                  exportToCsv('ventes_recentes', headers, rows);
                }}
              >
                <Download style={{ width: 13, height: 13 }} />
                <span>CSV</span>
              </button>
            </div>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Facture</th>
                    <th>Client</th>
                    <th className="numeric">Montant</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.recentSales || []).map((sale: any) => (
                    <tr key={sale.id}>
                      <td style={{ fontWeight: 600 }}>
                        {sale.invoiceNumber || `FAC-${String(sale.id).padStart(4, '0')}`}
                      </td>
                      <td>{sale.client?.name || 'Client anonyme'}</td>
                      <td className="numeric" style={{ fontWeight: 600 }}>
                        {formatCurrency(sale.totalAmount)}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setSelectedSaleForInvoice(sale)}
                          title="Voir la facture"
                        >
                          <FileText style={{ width: 13, height: 13 }} />
                          <span>Facture</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Low Stock Alerts */}
        {data?.lowStock?.length > 0 && (
          <div className="card">
            <div className="card-header">
              <span className="card-title">Alertes stock faible</span>
              <span className="badge badge-danger">{data.lowStock.length} produit(s)</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 12 }}>
              {data.lowStock.map((s: any) => {
                const pct = Math.min(100, (s.quantity / Math.max(s.minQuantity * 2, 1)) * 100);
                return (
                  <div
                    key={s.id}
                    style={{
                      padding: 14,
                      background: '#f9fafb',
                      borderRadius: 10,
                      border: '1px solid #e5e7eb',
                    }}
                  >
                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2, color: '#111827' }}>
                      {s.product.name}
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 10 }}>
                      {s.product.category?.name}
                    </div>
                    <div className="stock-bar">
                      <div
                        className="stock-bar-fill"
                        style={{
                          width: `${pct}%`,
                          background: pct < 25 ? '#dc2626' : '#6b7280',
                        }}
                      />
                    </div>
                    <div style={{ fontSize: 12, color: '#dc2626', marginTop: 6, fontWeight: 600 }}>
                      {s.quantity} / {s.minQuantity} min.
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {selectedSaleForInvoice && (
        <InvoiceModal
          sale={selectedSaleForInvoice}
          onClose={() => setSelectedSaleForInvoice(null)}
        />
      )}

      {aiReportModalOpen && (
        <AiReportModal
          report={aiReport}
          loading={aiReportLoading}
          onClose={() => setAiReportModalOpen(false)}
          onRefresh={handleGenerateAiReport}
        />
      )}
    </div>
  );
}
