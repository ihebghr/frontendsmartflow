import React from 'react';
import { formatCurrency, formatDate } from '../utils/format';
import { printDocument } from '../utils/printDocument';

interface InvoiceModalProps {
  sale: any;
  onClose: () => void;
}

export default function InvoiceModal({ sale, onClose }: InvoiceModalProps) {
  if (!sale) return null;

  const totalTTC = Number(sale.totalAmount || 0);
  // Calculate HT and TVA assuming 19% TVA
  const totalHT = totalTTC / 1.19;
  const tva = totalTTC - totalHT;
  const timbre = 1.0;
  const netAPayer = totalTTC + timbre;

  const handlePrint = () => {
    const invoiceNum = sale.invoiceNumber || `FAC-2026-${String(sale.id).padStart(4, '0')}`;
    printDocument('printable-invoice', `Facture ${invoiceNum} — SmartFlow`);
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="modal-content invoice-modal-container"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: 820,
          width: '95%',
          background: 'var(--bg-card)',
          color: 'var(--text-primary)',
          borderRadius: 16,
          boxShadow: '0 25px 60px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '92vh',
        }}
      >
        {/* Header Action Bar */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 24px',
            background: 'var(--bg-secondary)',
            borderBottom: '1px solid var(--border-light)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 20 }}>🧾</span>
            <span style={{ fontWeight: 600, fontSize: 16 }}>
              Facture {sale.invoiceNumber || `FAC-2026-${String(sale.id).padStart(4, '0')}`}
            </span>
            <span
              style={{
                fontSize: 11,
                padding: '2px 8px',
                borderRadius: 12,
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#10b981',
                fontWeight: 600,
              }}
            >
              PAYÉE
            </span>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={handlePrint}
              className="btn btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, padding: '8px 16px' }}
            >
              🖨️ Imprimer / PDF
            </button>
            <button
              onClick={onClose}
              className="btn btn-ghost"
              style={{ padding: '8px 14px', fontSize: 13 }}
            >
              ✕ Fermer
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div
          id="printable-invoice"
          className="printable-invoice-body"
          style={{
            padding: 36,
            overflowY: 'auto',
            background: '#ffffff',
            color: '#0f172a',
            fontFamily: 'Inter, system-ui, sans-serif',
          }}
        >
          {/* Company Brand Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid #e2e8f0', paddingBottom: 24, marginBottom: 28 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <img
                  src="/android-chrome-192x192.png"
                  alt="SmartFlow Logo"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    objectFit: 'contain',
                    border: '1px solid #e2e8f0',
                  }}
                />
                <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#09090b', letterSpacing: '-0.5px' }}>
                  SMARTFLOW S.A.R.L
                </h2>
              </div>
              <p style={{ margin: 0, fontSize: 12, color: '#475569', lineHeight: 1.5 }}>
                Solutions d'Intelligence Décisionnelle & Supply Chain<br />
                Centre Urbain Nord, Immeuble Horizon, 1082 Tunis<br />
                Tél : +216 71 800 900 • Email : contact@smartflow.io<br />
                Matricule Fiscal : <strong>1489201/A/M/000</strong> • R.C : B01982024
              </p>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{
                background: '#f1f5f9',
                padding: '10px 18px',
                borderRadius: 8,
                border: '1px solid #cbd5e1',
                display: 'inline-block',
                marginBottom: 8,
              }}>
                <div style={{ fontSize: 11, textTransform: 'uppercase', color: '#64748b', fontWeight: 700, letterSpacing: '0.5px' }}>
                  Facture N°
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#4338ca' }}>
                  {sale.invoiceNumber || `FAC-2026-${String(sale.id).padStart(4, '0')}`}
                </div>
              </div>
              <div style={{ fontSize: 12, color: '#64748b' }}>
                Date d'émission : <strong>{formatDate(sale.createdAt)}</strong><br />
                Mode de règlement : <strong>{sale.paymentMethod || 'Espèces'}</strong>
              </div>
            </div>
          </div>

          {/* Client & Transaction Info Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 28 }}>
            <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', color: '#64748b', fontWeight: 700, marginBottom: 6 }}>
                Facturé à (Client)
              </div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                {sale.client?.name || 'Client au comptoir'}
              </div>
              {sale.client?.email && (
                <div style={{ fontSize: 12, color: '#475569' }}>📧 {sale.client.email}</div>
              )}
              {sale.client?.phone && (
                <div style={{ fontSize: 12, color: '#475569' }}>📞 {sale.client.phone}</div>
              )}
              {sale.client?.address && (
                <div style={{ fontSize: 12, color: '#475569' }}>📍 {sale.client.address}</div>
              )}
            </div>

            <div style={{ background: '#f8fafc', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 11, textTransform: 'uppercase', color: '#64748b', fontWeight: 700, marginBottom: 6 }}>
                Informations Opérationnelles
              </div>
              <div style={{ fontSize: 12, color: '#475569', lineHeight: 1.6 }}>
                Conseiller commercial : <strong>{sale.user?.name || 'Administrateur'}</strong><br />
                Statut : <span style={{ color: '#16a34a', fontWeight: 700 }}>Complétée & Encaissée</span><br />
                {sale.notes && <span>Notes : <em>{sale.notes}</em></span>}
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24 }}>
            <thead>
              <tr style={{ background: '#f1f5f9', borderBottom: '2px solid #cbd5e1' }}>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#334155', fontWeight: 700 }}>Réf. / SKU</th>
                <th style={{ textAlign: 'left', padding: '10px 12px', fontSize: 12, color: '#334155', fontWeight: 700 }}>Description de l'article</th>
                <th style={{ textAlign: 'center', padding: '10px 12px', fontSize: 12, color: '#334155', fontWeight: 700 }}>Qté</th>
                <th style={{ textAlign: 'right', padding: '10px 12px', fontSize: 12, color: '#334155', fontWeight: 700 }}>P.U HT (TND)</th>
                <th style={{ textAlign: 'right', padding: '10px 12px', fontSize: 12, color: '#334155', fontWeight: 700 }}>Total HT (TND)</th>
              </tr>
            </thead>
            <tbody>
              {(sale.items || []).map((item: any, idx: number) => {
                const puHT = Number(item.unitPrice || 0) / 1.19;
                const totHT = puHT * item.quantity;
                return (
                  <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '10px 12px', fontSize: 12, color: '#64748b', fontFamily: 'monospace' }}>
                      {item.product?.sku || `ART-${item.productId}`}
                    </td>
                    <td style={{ padding: '10px 12px', fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                      {item.product?.name || `Produit #${item.productId}`}
                    </td>
                    <td style={{ textAlign: 'center', padding: '10px 12px', fontSize: 13, color: '#0f172a', fontWeight: 600 }}>
                      {item.quantity}
                    </td>
                    <td style={{ textAlign: 'right', padding: '10px 12px', fontSize: 13, color: '#334155' }}>
                      {puHT.toFixed(2)}
                    </td>
                    <td style={{ textAlign: 'right', padding: '10px 12px', fontSize: 13, fontWeight: 700, color: '#0f172a' }}>
                      {totHT.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Summary / Tax Breakdown */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 28 }}>
            <div style={{ width: 280 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, color: '#475569' }}>
                <span>Total Brut HT :</span>
                <span>{formatCurrency(totalHT)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, color: '#475569' }}>
                <span>TVA (19%) :</span>
                <span>{formatCurrency(tva)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 13, color: '#475569' }}>
                <span>Droit de timbre fiscal :</span>
                <span>{formatCurrency(timbre)}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '12px 0',
                borderTop: '2px solid #0f172a',
                fontSize: 16,
                fontWeight: 800,
                color: '#4338ca',
                marginTop: 6,
              }}>
                <span>Total Net TTC :</span>
                <span>{formatCurrency(netAPayer)}</span>
              </div>
            </div>
          </div>

          {/* Legal Footnote & Stamp */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #e2e8f0', paddingTop: 20 }}>
            <div style={{ fontSize: 11, color: '#64748b', maxWidth: 400, lineHeight: 1.5 }}>
              En votre aimable règlement. Aucun escompte accordé pour paiement anticipé.
              Tout retard donnera lieu à des pénalités au taux légal en vigueur.<br />
              <em>Document généré automatiquement par la Plateforme SmartFlow.</em>
            </div>
            <div style={{ textAlign: 'center', border: '1px dashed #cbd5e1', padding: '12px 24px', borderRadius: 8 }}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 20 }}>Signature & Cachet Société</div>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>[SMARTFLOW - Direction Commerciale]</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
