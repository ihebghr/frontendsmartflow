import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { formatDate } from '../utils/format';

interface ChatMessage {
  id: number;
  companyId: number;
  userId: number;
  content: string;
  type: string;
  createdAt: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
}

export default function CompanyChatModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newText, setNewText] = useState('');
  const [msgType, setMsgType] = useState('TEXT');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      loadMessages();
      const interval = setInterval(loadMessages, 5000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadMessages = async () => {
    try {
      const data = await api.getCompanyChatMessages();
      setMessages(data);
    } catch {
      // silent
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;

    const content = newText.trim();
    const type = msgType;
    setNewText('');

    try {
      setLoading(true);
      await api.postCompanyChatMessage(content, type);
      await loadMessages();
    } catch {
      // error handling
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 1100 }}>
      <div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: 620,
          height: 650,
          display: 'flex',
          flexDirection: 'column',
          padding: 0,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-light)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'var(--bg-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 20 }}>💬</span>
            <div>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                Chat d'Équipe • {user?.company?.name || 'Entreprise'}
              </h2>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Messagerie collaborative interne & alertes d'activité
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="btn btn-ghost"
            style={{ fontSize: 16, padding: '4px 8px' }}
          >
            ✕
          </button>
        </div>

        {/* Message feed */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            background: 'var(--bg-main)',
          }}
        >
          {messages.length === 0 ? (
            <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>💭</div>
              <p style={{ margin: 0, fontSize: 13 }}>Aucun message pour l'instant.</p>
              <p style={{ fontSize: 12, marginTop: 4 }}>Lancez la discussion avec votre équipe !</p>
            </div>
          ) : (
            messages.map(msg => {
              const isMe = msg.userId === user?.id;
              const isAlert = msg.type === 'ALERT';
              const isStock = msg.type === 'STOCK';
              const isInvoice = msg.type === 'INVOICE';

              return (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isMe ? 'flex-end' : 'flex-start',
                  }}
                >
                  <div
                    style={{
                      fontSize: 11,
                      color: 'var(--text-muted)',
                      marginBottom: 3,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <strong>{msg.user?.name}</strong>
                    <span style={{ fontSize: 10, opacity: 0.7 }}>({msg.user?.role})</span>
                    <span>• {formatDate(msg.createdAt)}</span>
                  </div>

                  <div
                    style={{
                      maxWidth: '80%',
                      padding: '10px 14px',
                      borderRadius: 12,
                      fontSize: 13,
                      lineHeight: 1.45,
                      background: isAlert
                        ? 'rgba(239, 68, 68, 0.12)'
                        : isStock
                        ? 'rgba(245, 158, 11, 0.12)'
                        : isInvoice
                        ? 'rgba(16, 185, 129, 0.12)'
                        : isMe
                        ? 'var(--color-primary)'
                        : 'var(--bg-card)',
                      color: isMe && !isAlert && !isStock && !isInvoice ? '#ffffff' : 'var(--text-primary)',
                      border: isAlert
                        ? '1px solid rgba(239, 68, 68, 0.3)'
                        : isStock
                        ? '1px solid rgba(245, 158, 11, 0.3)'
                        : isInvoice
                        ? '1px solid rgba(16, 185, 129, 0.3)'
                        : '1px solid var(--border-light)',
                    }}
                  >
                    {isAlert && <span style={{ fontWeight: 700, marginRight: 6 }}>🚨 ALERTE :</span>}
                    {isStock && <span style={{ fontWeight: 700, marginRight: 6 }}>📦 STOCK :</span>}
                    {isInvoice && <span style={{ fontWeight: 700, marginRight: 6 }}>💰 FACTURATION :</span>}
                    {msg.content}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input bar */}
        <form
          onSubmit={handleSend}
          style={{
            padding: '12px 16px',
            borderTop: '1px solid var(--border-light)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            background: 'var(--bg-secondary)',
          }}
        >
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setMsgType('TEXT')}
              className={`btn ${msgType === 'TEXT' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12 }}
            >
              💬 Normal
            </button>
            <button
              type="button"
              onClick={() => setMsgType('ALERT')}
              className={`btn ${msgType === 'ALERT' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12 }}
            >
              🚨 Alerte
            </button>
            <button
              type="button"
              onClick={() => setMsgType('STOCK')}
              className={`btn ${msgType === 'STOCK' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12 }}
            >
              📦 Stock
            </button>
            <button
              type="button"
              onClick={() => setMsgType('INVOICE')}
              className={`btn ${msgType === 'INVOICE' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ fontSize: 11, padding: '2px 8px', borderRadius: 12 }}
            >
              💰 Vente
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Écrire un message d'équipe..."
              value={newText}
              onChange={e => setNewText(e.target.value)}
              disabled={loading}
              style={{ flex: 1, fontSize: 13 }}
            />
            <button
              type="submit"
              disabled={loading || !newText.trim()}
              className="btn btn-primary"
              style={{ fontSize: 13, padding: '8px 16px' }}
            >
              {loading ? '...' : 'Envoyer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
