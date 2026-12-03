import React, { useState, useEffect } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { api, exportToCsv } from '../services/api';
import InvoiceModal from '../components/InvoiceModal';
import AiReportModal from '../components/AiReportModal';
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

// Calm, restrained neutral-slate palette for charts
const CHART_COLORS = ['#111827', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#4b5563'];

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
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month');

  const [selectedSaleForInvoice, setSelectedSaleForInvoice] = useState<any>(null);
  const [aiReportModalOpen, setAiReportModalOpen] = useState(false);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [aiReportLoading, setAiReportLoading] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (data) loadPeriodData();
  }, [period]);

  const loadDashboard = async () => {
    try {
      const result = await api.getDashboard();
      setData(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadPeriodData = async () => {
    const periodData = await api.getSalesByPeriod(period);
    setData((d: any) => ({ ...d, salesByPeriod: periodData }));
  };

  const handleGenerateAiReport = async () => {
    setAiReportModalOpen(true);
    setAiReportLoading(true);
    try {
      const res = await api.getExecutiveAiSummary();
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
      type: 'primary',
    },
    {
      label: 'Catalogue',
      value: `${kpis.totalProducts || 0} prod. / ${kpis.totalClients || 0} clients`,
      Icon: Package,
      type: 'primary',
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
          <p>Vue d'ensemble des ventes, marges et niveaux de stock</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
            onClick={loadDashboard}
            title="Actualiser"
          >
            <RefreshCw style={{ width: 14, height: 14 }} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      <div className="page-content">
        {/* KPI Cards */}
        <div className="kpi-grid">
          {kpiCards.map((kpi, i) => {
            const Icon = kpi.Icon;
            return (
              <div key={i} className={`kpi-card ${kpi.type}`}>
                <div className="kpi-icon">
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
                    <stop offset="5%" stopColor="#111827" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#111827" stopOpacity={0.0} />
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
                  stroke="#111827"
                  strokeWidth={2}
                  fill="url(#colorRevenue)"
                  dot={{ fill: '#111827', r: 3 }}
                  activeDot={{ fill: '#111827', r: 5 }}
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
                    <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} stroke="#ffffff" strokeWidth={2} />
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
                <Bar dataKey="CA" fill="#1f2937" radius={[4, 4, 0, 0]} />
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
