import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { formatCurrency, formatDate } from '../utils/format';

export default function NotificationDrawer() {
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [recentSales, setRecentSales] = useState<any[]>([]);
  const navigate = useNavigate();
  const drawerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const loadData = async () => {
    try {
      const [lowStock, sales] = await Promise.all([
        api.getLowStock().catch(() => []),
        api.getSales('?limit=5').catch(() => []),
      ]);
      setAlerts(lowStock || []);
      setRecentSales(sales.slice(0, 3) || []);
    } catch {
      // silent
    }
  };

  const totalNotifications = alerts.length;

  return (
    <div style={{ position: 'relative' }} ref={drawerRef}>
      <button
        id="btn-notifications-bell"
        onClick={() => setOpen(!open)}
        className="btn btn-ghost"
        style={{
          position: 'relative',
          padding: '8px 12px',
          borderRadius: 10,
          background: open ? 'var(--bg-card-hover)' : 'transparent',
          fontSize: 16,
        }}
        title="Notifications et alertes"
      >
        🔔
        {totalNotifications > 0 && (
          <span
            style={{
              position: 'absolute',
              top: 2,
              right: 2,
              background: '#ef4444',
              color: '#ffffff',
              fontSize: 10,
              fontWeight: 800,
              borderRadius: '50%',
              minWidth: 18,
              height: 18,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid var(--bg-card)',
              animation: 'pulse 2s infinite',
            }}
          >
            {totalNotifications}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 'calc(100% + 10px)',
            width: 360,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            boxShadow: 'var(--shadow-lg)',
            zIndex: 1000,
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '14px 18px',
              borderBottom: '1px solid var(--border-light)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--bg-secondary)',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
              Notifications & Alertes
            </div>
            <span
              style={{
                fontSize: 11,
                padding: '2px 8px',
                borderRadius: 10,
                background: totalNotifications > 0 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                color: totalNotifications > 0 ? '#ef4444' : '#10b981',
                fontWeight: 600,
              }}
            >
              {totalNotifications} critique{totalNotifications > 1 ? 's' : ''}
            </span>
          </div>

          <div style={{ maxHeight: 380, overflowY: 'auto', padding: 8 }}>
            {/* Low stock alerts */}
            {alerts.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div
                  style={{
                    fontSize: 11,
                    textTransform: 'uppercase',
                    color: '#ef4444',
                    fontWeight: 700,
                    padding: '6px 10px',
                    letterSpacing: '0.5px',
                  }}
                >
                  ⚠️ Stocks Critiques
                </div>
                {alerts.map((item: any) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      setOpen(false);
                      navigate('/stock');
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 8,
                      marginBottom: 6,
                      background: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.2)',
                      cursor: 'pointer',
                      transition: 'background 0.2s',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {item.product?.name}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: '#ef4444',
                          background: 'rgba(239, 68, 68, 0.15)',
                          padding: '2px 6px',
                          borderRadius: 6,
                        }}
                      >
                        Reste : {item.quantity}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                      Seuil min. configuré : {item.minQuantity} unités • Cliquez pour réapprovisionner
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Recent sales */}
            <div>
              <div
                style={{
                  fontSize: 11,
                  textTransform: 'uppercase',
                  color: 'var(--text-secondary)',
                  fontWeight: 700,
                  padding: '6px 10px',
                  letterSpacing: '0.5px',
                }}
              >
                💰 Dernières Ventes
              </div>
              {recentSales.map((sale: any) => (
                <div
                  key={sale.id}
                  onClick={() => {
                    setOpen(false);
                    navigate('/sales');
                  }}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    marginBottom: 4,
                    background: 'var(--bg-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                      {sale.client?.name || 'Client comptoir'}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {sale.invoiceNumber || `FAC-${sale.id}`} • {formatDate(sale.createdAt)}
                    </div>
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#10b981' }}>
                    {formatCurrency(sale.totalAmount)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              padding: '10px 14px',
              borderTop: '1px solid var(--border-light)',
              textAlign: 'center',
              background: 'var(--bg-secondary)',
            }}
          >
            <button
              onClick={() => {
                setOpen(false);
                navigate('/stock');
              }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-primary)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Gérer tous les stocks & alertes →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
