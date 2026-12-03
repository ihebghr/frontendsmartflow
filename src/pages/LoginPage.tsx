import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('user@smartflow.com');
  const [password, setPassword] = useState('user123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.message || 'Identifiants incorrects');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { label: 'Admin', email: 'user@smartflow.com', password: 'user123' },
    { label: 'Manager', email: 'manager@biplatform.com', password: 'manager123' },
    { label: 'Vendeur', email: 'vendeur@biplatform.com', password: 'seller123' },
  ];

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: '#111827',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 16,
              margin: '0 auto 14px',
            }}
          >
            SF
          </div>
          <h1>SmartFlow</h1>
          <p>Connectez-vous à votre espace de gestion</p>
        </div>

        {error && (
          <div className="alert alert-danger" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              Adresse email
            </label>
            <input
              id="login-email"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="votre@email.com"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">
              Mot de passe
            </label>
            <input
              id="login-password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button
            id="login-submit"
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', height: 42, marginTop: 6 }}
            disabled={loading}
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <div style={{ marginTop: 24, borderTop: '1px solid #e5e7eb', paddingTop: 18 }}>
          <p style={{ fontSize: 12, color: '#6b7280', textAlign: 'center', marginBottom: 10 }}>
            Comptes de démonstration
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
            {demoAccounts.map((acc) => {
              const selected = email === acc.email;
              return (
                <button
                  key={acc.label}
                  id={`demo-${acc.label.toLowerCase()}`}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                    setError('');
                  }}
                  className={selected ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
                >
                  {acc.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
