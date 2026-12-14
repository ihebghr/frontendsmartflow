import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Database, Cloud, Layers } from 'lucide-react';

export interface ExternalSourceOption {
  value: string; // e.g. 'external:4'
  id: number;
  name: string;
  type: string;
  host: string;
  database: string;
  status: string;
  tablesCount: number;
}

const STORAGE_KEY = 'smartflow_analytics_source';

export function getSavedAnalyticsSource(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || 'all';
  } catch {
    return 'all';
  }
}

export function saveAnalyticsSource(source: string) {
  try {
    localStorage.setItem(STORAGE_KEY, source);
  } catch {
    // ignore storage errors
  }
}

interface AnalyticsSourceSelectorProps {
  value: string;
  onChange: (nextSource: string, label: string) => void;
  disabled?: boolean;
}

export default function AnalyticsSourceSelector({
  value,
  onChange,
  disabled,
}: AnalyticsSourceSelectorProps) {
  const [externalSources, setExternalSources] = useState<ExternalSourceOption[]>([]);

  useEffect(() => {
    let mounted = true;
    api
      .getAnalyticsSources()
      .then((res: ExternalSourceOption[]) => {
        if (!mounted) return;
        setExternalSources(res || []);
        // If previously saved external source was deleted, fall back to 'all'
        if (value.startsWith('external:') && !(res || []).some((s) => s.value === value)) {
          saveAnalyticsSource('all');
          onChange('all', 'Toutes les sources');
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getLabelForValue = (val: string) => {
    if (val === 'internal') return 'Base Interne uniquement';
    if (val === 'all') return 'Toutes les sources (Interne + Cloud)';
    const found = externalSources.find((s) => s.value === val);
    return found ? `${found.name} (${found.type} en ligne)` : 'Base externe en ligne';
  };

  const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value;
    saveAnalyticsSource(next);
    onChange(next, getLabelForValue(next));
  };

  const isExternal = value.startsWith('external:');
  const isInternal = value === 'internal';

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '4px 10px',
        background: '#ffffff',
        border: '1px solid #d1d5db',
        borderRadius: 8,
        height: 32,
      }}
      title="Choisissez sur quelle base de données exécuter les analyses"
    >
      {isExternal ? (
        <Cloud style={{ width: 14, height: 14, color: '#111827', flexShrink: 0 }} />
      ) : isInternal ? (
        <Database style={{ width: 14, height: 14, color: '#111827', flexShrink: 0 }} />
      ) : (
        <Layers style={{ width: 14, height: 14, color: '#111827', flexShrink: 0 }} />
      )}
      <span style={{ fontSize: 12, fontWeight: 500, color: '#6b7280', whiteSpace: 'nowrap' }}>
        Source :
      </span>
      <select
        aria-label="Source de données pour les analyses"
        value={value}
        onChange={handleSelect}
        disabled={disabled}
        style={{
          border: 'none',
          background: 'transparent',
          outline: 'none',
          fontSize: 12.5,
          fontWeight: 600,
          color: '#111827',
          cursor: disabled ? 'not-allowed' : 'pointer',
          maxWidth: 230,
        }}
      >
        <option value="all">Toutes (Interne + Cloud)</option>
        <option value="internal">Base Interne uniquement</option>
        {externalSources.map((src) => (
          <option key={src.value} value={src.value}>
            {src.name} — {src.type} en ligne ({src.database})
          </option>
        ))}
      </select>
    </div>
  );
}
