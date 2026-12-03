import React, { useState } from 'react';
import { printDocument } from '../utils/printDocument';

interface AiReportModalProps {
  report: string | null;
  loading: boolean;
  onClose: () => void;
  onRefresh: () => void;
}

export default function AiReportModal({ report, loading, onClose, onRefresh }: AiReportModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (report) {
      navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePrint = () => {
    printDocument('printable-ai-report', "Rapport d'Audit Stratégique IA — SmartFlow");
  };

  // Clean Markdown formatter
  const renderFormattedReport = (content: string) => {
    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];
    let tableRows: string[][] = [];
    let inTable = false;

    const flushTable = (key: string) => {
      if (tableRows.length > 0) {
        const header = tableRows[0];
        const body = tableRows.slice(1).filter(r => !r.every(c => c.trim().match(/^:?-+:?$/)));
        elements.push(
          <div key={key} style={{ overflowX: 'auto', margin: '16px 0' }}>
            <table className="data-table" style={{ width: '100%' }}>
              <thead>
                <tr>
                  {header.map((col, idx) => (
                    <th key={idx} style={{ textAlign: idx === 0 ? 'left' : 'right' }}>
                      {renderInline(col.trim())}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} style={{ textAlign: cIdx === 0 ? 'left' : 'right' }}>
                        {renderInline(cell.trim())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        tableRows = [];
        inTable = false;
      }
    };

    const renderInline = (text: string): React.ReactNode => {
      const parts = text.split(/(\*\*[^*]+\*\*)/g);
      return parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i} style={{ color: 'var(--text-primary)' }}>{part.slice(2, -2)}</strong>;
        }
        return part;
      });
    };

    lines.forEach((line, index) => {
      const trimmed = line.trim();

      // Check table
      if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
        inTable = true;
        const cols = trimmed.slice(1, -1).split('|');
        tableRows.push(cols);
        return;
      } else if (inTable) {
        flushTable(`table-${index}`);
      }

      // Headers
      if (trimmed.startsWith('### ')) {
        elements.push(
          <h3 key={index} style={{ fontSize: 16, fontWeight: 700, color: '#818cf8', marginTop: 20, marginBottom: 8 }}>
            {renderInline(trimmed.replace('### ', ''))}
          </h3>
        );
      } else if (trimmed.startsWith('## ')) {
        elements.push(
          <h2 key={index} style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', marginTop: 24, marginBottom: 12, borderBottom: '1px solid var(--border-light)', paddingBottom: 6 }}>
            {renderInline(trimmed.replace('## ', ''))}
          </h2>
        );
      } else if (trimmed.startsWith('# ')) {
        elements.push(
          <h1 key={index} style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', marginTop: 24, marginBottom: 12 }}>
            {renderInline(trimmed.replace('# ', ''))}
          </h1>
        );
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        elements.push(
          <li key={index} style={{ marginLeft: 20, marginBottom: 6, color: 'var(--text-secondary)' }}>
            {renderInline(trimmed.slice(2))}
          </li>
        );
      } else if (trimmed.match(/^\d+\.\s/)) {
        elements.push(
          <div key={index} style={{ marginLeft: 16, marginBottom: 6, color: 'var(--text-secondary)' }}>
            {renderInline(trimmed)}
          </div>
        );
      } else if (trimmed.startsWith('> ')) {
        elements.push(
          <blockquote key={index} style={{ borderLeft: '3px solid var(--color-primary)', background: 'var(--bg-secondary)', padding: '10px 16px', borderRadius: 6, margin: '12px 0', color: 'var(--text-muted)' }}>
            {renderInline(trimmed.slice(2))}
          </blockquote>
        );
      } else if (trimmed === '---') {
        elements.push(<hr key={index} style={{ border: 'none', borderTop: '1px solid var(--border-light)', margin: '20px 0' }} />);
      } else if (trimmed.length > 0) {
        elements.push(
          <p key={index} style={{ marginBottom: 10, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {renderInline(trimmed)}
          </p>
        );
      }
    });

    if (inTable) {
      flushTable('table-end');
    }

    return elements;
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: 880,
          width: '95%',
          background: 'var(--bg-card)',
          borderRadius: 16,
          boxShadow: '0 25px 60px rgba(0,0,0,0.6)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '92vh',
        }}
      >
        {/* Header */}
        <div
          className="no-print"
          style={{
            padding: '20px 28px',
            background: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: '#09090b',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
              }}
            >
              ⚡
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                Rapport d'Audit Stratégique & Décisionnel IA
              </h2>
              <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                Synthèse exécutive générée en direct à partir de la base de données
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={onRefresh}
              className="btn btn-ghost"
              disabled={loading}
              title="Régénérer l'audit"
              style={{ padding: '8px 12px', fontSize: 13 }}
            >
              🔄 Actualiser
            </button>
            <button
              onClick={handleCopy}
              className="btn btn-ghost"
              disabled={loading || !report}
              style={{ padding: '8px 12px', fontSize: 13 }}
            >
              {copied ? '✅ Copié !' : '📋 Copier'}
            </button>
            <button
              onClick={handlePrint}
              className="btn btn-primary"
              disabled={loading || !report}
              style={{ padding: '8px 14px', fontSize: 13 }}
            >
              🖨️ Imprimer
            </button>
            <button
              onClick={onClose}
              className="btn btn-ghost"
              style={{ padding: '8px 12px', fontSize: 14 }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div id="printable-ai-report" style={{ padding: '28px', overflowY: 'auto', flex: 1 }}>
          {!loading && report && (
            <div style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: 14, marginBottom: 20 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: '#111827' }}>
                Rapport d'Audit Stratégique & Décisionnel IA
              </div>
              <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
                SmartFlow • Généré le {new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
              </div>
            </div>
          )}
          {loading ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '60px 0',
                gap: 20,
              }}
            >
              <div className="loading-dots">
                <span />
                <span />
                <span />
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                Analyse stratégique des données en cours par l'intelligence artificielle...
              </p>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Diagnostic financier, ratios de marge, scoring de vulnérabilité et projections
              </div>
            </div>
          ) : report ? (
            <div className="ai-report-content">
              {renderFormattedReport(report)}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
              Aucun rapport généré pour le moment.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
