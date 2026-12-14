import React, { useState, useMemo } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Code,
  Check,
  Copy,
  Table as TableIcon,
  BarChart3,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  TrendingUp,
  Clock,
  Layers,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';

export interface ChartSeries {
  key: string;
  label: string;
  color?: string;
}

export interface AnalyticsVisualization {
  type: 'BAR' | 'LINE' | 'AREA' | 'PIE' | 'RADAR' | 'TABLE' | 'NONE';
  title: string;
  xAxisKey?: string;
  series: ChartSeries[];
  data: any[];
}

export interface KpiCard {
  label: string;
  value: string | number;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
}

interface DynamicAiChartProps {
  visualization?: AnalyticsVisualization | null;
  kpis?: KpiCard[];
  generatedSql?: string;
  executionTimeMs?: number;
  rowCount?: number;
}

const DEFAULT_PALETTE = [
  '#4f46e5', // Indigo
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#06b6d4', // Cyan
  '#ec4899', // Pink
  '#8b5cf6', // Purple
  '#f97316', // Orange
];

export const DynamicAiChart: React.FC<DynamicAiChartProps> = ({
  visualization,
  kpis,
  generatedSql,
  executionTimeMs,
  rowCount,
}) => {
  const [showSql, setShowSql] = useState(false);
  const [copied, setCopied] = useState(false);

  // Normalize data and parse numeric strings
  const processedData = useMemo(() => {
    if (!visualization?.data || !Array.isArray(visualization.data) || visualization.data.length === 0) {
      return [];
    }

    return visualization.data.map((item: any) => {
      const row: any = { ...item };
      Object.keys(row).forEach((key) => {
        const val = row[key];
        // Handle Decimal or numeric strings (e.g. "11995" or "43183.00")
        if (typeof val === 'string' && val.trim() !== '' && !isNaN(Number(val)) && !val.startsWith('00')) {
          row[key] = Number(val);
        } else if (val && typeof val === 'object' && val.d && Array.isArray(val.d)) {
          row[key] = Number(val);
        }
      });
      return row;
    });
  }, [visualization?.data]);

  const hasData = processedData.length > 0;

  // Find optimal X-axis key (first string column or label)
  const xAxisKey = useMemo(() => {
    if (!hasData) return 'name';
    if (visualization?.xAxisKey && visualization.xAxisKey in processedData[0]) {
      return visualization.xAxisKey;
    }
    const firstRow = processedData[0];
    const stringKey = Object.keys(firstRow).find(
      (k) => typeof firstRow[k] === 'string' && isNaN(Number(firstRow[k]))
    );
    return stringKey || Object.keys(firstRow)[0];
  }, [hasData, visualization?.xAxisKey, processedData]);

  // Find all numeric columns for series (defensively supports both {key, label} and {dataKey, name})
  const series = useMemo(() => {
    if (!hasData) return [];
    const firstRow = processedData[0];
    if (visualization?.series && visualization.series.length > 0) {
      const normalized = visualization.series
        .map((s: any, i: number) => {
          const k = s.key || s.dataKey;
          const lbl = s.label || s.name || k;
          return k && k in firstRow
            ? {
                key: k,
                label: lbl,
                color: s.color && s.color !== '#111827' ? s.color : DEFAULT_PALETTE[i % DEFAULT_PALETTE.length],
              }
            : null;
        })
        .filter(Boolean) as ChartSeries[];
      if (normalized.length > 0) return normalized;
    }
    const numericKeys = Object.keys(firstRow).filter(
      (k) => k !== xAxisKey && typeof firstRow[k] === 'number'
    );

    if (numericKeys.length === 0) {
      const secondKey = Object.keys(firstRow)[1];
      if (secondKey) numericKeys.push(secondKey);
    }

    return numericKeys.map((k, i) => ({
      key: k,
      label: k.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, (str) => str.toUpperCase()),
      color: DEFAULT_PALETTE[i % DEFAULT_PALETTE.length],
    }));
  }, [hasData, visualization?.series, processedData, xAxisKey]);

  // Default initial tab
  const initialType = (visualization?.type || 'BAR').toUpperCase();
  const [selectedView, setSelectedView] = useState<'BAR' | 'LINE' | 'PIE' | 'TABLE'>(
    initialType === 'PIE' ? 'PIE' : initialType === 'LINE' || initialType === 'AREA' ? 'LINE' : initialType === 'TABLE' ? 'TABLE' : 'BAR'
  );

  if (!visualization && (!kpis || kpis.length === 0) && !generatedSql) {
    return null;
  }

  const handleCopySql = () => {
    if (generatedSql) {
      navigator.clipboard.writeText(generatedSql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const columns = hasData ? Object.keys(processedData[0]) : [];

  return (
    <div
      style={{
        marginTop: 14,
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        boxShadow: 'var(--shadow-md)',
        overflow: 'hidden',
      }}
    >
      {/* Header Bar */}
      <div
        style={{
          padding: '8px 14px',
          background: '#f8fafc',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles style={{ width: 15, height: 15, color: '#4f46e5' }} />
          <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
            {visualization?.title || 'Visualisation Analytique'}
          </h4>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {rowCount !== undefined && (
            <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Layers style={{ width: 14, height: 14 }} />
              {rowCount} ligne{rowCount > 1 ? 's' : ''}
            </span>
          )}

          {executionTimeMs !== undefined && (
            <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Clock style={{ width: 14, height: 14 }} />
              {executionTimeMs} ms
            </span>
          )}

          {/* Interactive View Switcher Tabs */}
          {hasData && (
            <div
              style={{
                display: 'inline-flex',
                background: '#e2e8f0',
                padding: 3,
                borderRadius: 8,
                gap: 4,
              }}
            >
              <button
                type="button"
                onClick={() => setSelectedView('BAR')}
                style={{
                  background: selectedView === 'BAR' ? 'var(--accent-primary)' : 'transparent',
                  color: selectedView === 'BAR' ? '#ffffff' : 'var(--text-secondary)',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  transition: 'all 0.15s ease',
                }}
              >
                <BarChart3 style={{ width: 13, height: 13 }} />
                Graphe
              </button>

              <button
                type="button"
                onClick={() => setSelectedView('LINE')}
                style={{
                  background: selectedView === 'LINE' ? 'var(--accent-primary)' : 'transparent',
                  color: selectedView === 'LINE' ? '#ffffff' : 'var(--text-secondary)',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  transition: 'all 0.15s ease',
                }}
              >
                <LineChartIcon style={{ width: 13, height: 13 }} />
                Courbe
              </button>

              <button
                type="button"
                onClick={() => setSelectedView('PIE')}
                style={{
                  background: selectedView === 'PIE' ? 'var(--accent-primary)' : 'transparent',
                  color: selectedView === 'PIE' ? '#ffffff' : 'var(--text-secondary)',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  transition: 'all 0.15s ease',
                }}
              >
                <PieChartIcon style={{ width: 13, height: 13 }} />
                Camembert
              </button>

              <button
                type="button"
                onClick={() => setSelectedView('TABLE')}
                style={{
                  background: selectedView === 'TABLE' ? 'var(--accent-primary)' : 'transparent',
                  color: selectedView === 'TABLE' ? '#ffffff' : 'var(--text-secondary)',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  transition: 'all 0.15s ease',
                }}
              >
                <TableIcon style={{ width: 13, height: 13 }} />
                Table
              </button>
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards Row (Compact for chat) */}
      {kpis && kpis.length > 0 && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
            gap: 8,
            padding: '10px 14px',
            background: 'rgba(248, 250, 252, 0.7)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          {kpis.map((kpi, idx) => (
            <div
              key={idx}
              style={{
                background: '#ffffff',
                border: '1px solid var(--border)',
                borderLeft: `3px solid ${DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}`,
                borderRadius: 8,
                padding: '8px 11px',
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                  letterSpacing: '0.3px',
                  display: 'block',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {kpi.label}
              </span>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 2 }}>
                <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{kpi.value}</span>
                {kpi.change && (
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      color: kpi.trend === 'up' ? 'var(--accent-success)' : 'var(--accent-danger)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    <TrendingUp style={{ width: 11, height: 11 }} />
                    {kpi.change}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Chart / Table Content Area (Compact height to fit nicely inside chat) */}
      {hasData && (
        <div style={{ padding: '12px 14px' }}>
          {/* BAR CHART VIEW */}
          {selectedView === 'BAR' && (
            <div style={{ width: '100%', height: 215, minHeight: 215 }}>
              <ResponsiveContainer width="100%" height={215}>
                <BarChart data={processedData} margin={{ top: 8, right: 16, left: 0, bottom: 26 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey={xAxisKey}
                    tick={{ fill: '#475569', fontSize: 10.5 }}
                    stroke="#cbd5e1"
                    angle={-15}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis tick={{ fill: '#475569', fontSize: 10.5 }} stroke="#cbd5e1" width={54} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: 8,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      fontSize: 12,
                      color: '#0f172a',
                    }}
                    formatter={(val: any, name: any) => [
                      typeof val === 'number' ? Number(val).toLocaleString('fr-FR') : val,
                      name,
                    ]}
                  />
                  {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />}
                  {series.map((s, idx) => (
                    <Bar
                      key={s.key}
                      dataKey={s.key}
                      name={s.label}
                      fill={s.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
                      radius={[5, 5, 0, 0]}
                      maxBarSize={42}
                    >
                      {series.length === 1 &&
                        processedData.map((_, barIdx) => (
                          <Cell
                            key={`bar-${barIdx}`}
                            fill={DEFAULT_PALETTE[barIdx % DEFAULT_PALETTE.length]}
                          />
                        ))}
                    </Bar>
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* LINE CHART VIEW */}
          {selectedView === 'LINE' && (
            <div style={{ width: '100%', height: 215, minHeight: 215 }}>
              <ResponsiveContainer width="100%" height={215}>
                <LineChart data={processedData} margin={{ top: 8, right: 16, left: 0, bottom: 26 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey={xAxisKey}
                    tick={{ fill: '#475569', fontSize: 10.5 }}
                    stroke="#cbd5e1"
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fill: '#475569', fontSize: 10.5 }} stroke="#cbd5e1" width={54} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: 8,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      fontSize: 12,
                      color: '#0f172a',
                    }}
                  />
                  {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />}
                  {series.map((s, idx) => (
                    <Line
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#ffffff', strokeWidth: 2 }}
                      activeDot={{ r: 6 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* PIE CHART VIEW */}
          {selectedView === 'PIE' && (
            <div style={{ width: '100%', height: 215, minHeight: 215 }}>
              <ResponsiveContainer width="100%" height={215}>
                <PieChart>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #cbd5e1',
                      borderRadius: 8,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                      fontSize: 12,
                    }}
                    formatter={(val: any, name: any) => [
                      typeof val === 'number' ? Number(val).toLocaleString('fr-FR') : val,
                      name,
                    ]}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} iconSize={8} />
                  <Pie
                    data={processedData}
                    dataKey={series[0]?.key || Object.keys(processedData[0])[1]}
                    nameKey={xAxisKey}
                    cx="50%"
                    cy="48%"
                    outerRadius={72}
                    innerRadius={34}
                    paddingAngle={3}
                  >
                    {processedData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={DEFAULT_PALETTE[index % DEFAULT_PALETTE.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* TABLE VIEW */}
          {selectedView === 'TABLE' && (
            <div
              style={{
                borderRadius: 8,
                border: '1px solid var(--border)',
                overflowX: 'auto',
                maxHeight: 340,
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 2 }}>
                  <tr>
                    {columns.map((col) => (
                      <th
                        key={col}
                        style={{
                          background: '#f1f5f9',
                          padding: '10px 14px',
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          color: '#475569',
                          borderBottom: '1px solid var(--border)',
                          letterSpacing: '0.4px',
                        }}
                      >
                        {col.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ').replace(/^./, (s) => s.toUpperCase())}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {processedData.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      style={{
                        background: rIdx % 2 === 0 ? '#ffffff' : '#f8fafc',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      {columns.map((col, cIdx) => {
                        const val = row[col];
                        const isNum = typeof val === 'number';
                        return (
                          <td
                            key={cIdx}
                            style={{
                              padding: '10px 14px',
                              fontSize: 13,
                              color: isNum ? 'var(--accent-primary)' : 'var(--text-primary)',
                              fontWeight: isNum ? 600 : 400,
                              fontFamily: isNum ? 'monospace' : 'inherit',
                              borderBottom: '1px solid var(--border)',
                            }}
                          >
                            {isNum ? Number(val).toLocaleString('fr-FR') : String(val ?? '')}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SQL Query Collapsible Accordion */}
      {generatedSql && (
        <div style={{ borderTop: '1px solid var(--border)', background: '#f8fafc' }}>
          <button
            type="button"
            onClick={() => setShowSql(!showSql)}
            style={{
              width: '100%',
              padding: '10px 18px',
              fontSize: 12,
              background: 'transparent',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Code style={{ width: 14, height: 14, color: 'var(--accent-primary)' }} />
              Requête SQL PostgreSQL exécutée (Lecture Seule)
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {showSql ? <ChevronUp style={{ width: 14, height: 14 }} /> : <ChevronDown style={{ width: 14, height: 14 }} />}
            </div>
          </button>

          {showSql && (
            <div style={{ padding: '0 18px 16px' }}>
              <div
                style={{
                  position: 'relative',
                  background: '#09090b',
                  borderRadius: 8,
                  padding: '14px 16px',
                  fontFamily: 'monospace',
                  fontSize: 12,
                  color: '#10b981',
                  overflowX: 'auto',
                  border: '1px solid #27272a',
                }}
              >
                <button
                  type="button"
                  onClick={handleCopySql}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: 8,
                    background: '#27272a',
                    border: 'none',
                    borderRadius: 6,
                    padding: '6px 10px',
                    color: '#e4e4e7',
                    cursor: 'pointer',
                    fontSize: 11,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                  title="Copier la requête SQL"
                >
                  {copied ? <Check style={{ width: 12, height: 12, color: '#10b981' }} /> : <Copy style={{ width: 12, height: 12 }} />}
                  {copied ? 'Copié' : 'Copier'}
                </button>
                <pre style={{ margin: 0, paddingRight: 60, whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                  {generatedSql}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
