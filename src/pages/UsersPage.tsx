import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [form, setForm] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    try {
      const data = await api.getUsers();
      setUsers(data);
    } finally { setLoading(false); }
  };

  const openEdit = (u: any) => {
    setEditUser(u);
    setForm({ name: u.name, email: u.email, role: u.role });
    setError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await api.updateUser(editUser.id, form);
      setShowModal(false);
      loadUsers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const getRoleBadge = (role: string) => {
    if (role === 'ADMIN') return { cls: 'badge-default', label: 'Admin' };
    if (role === 'MANAGER') return { cls: 'badge-default', label: 'Manager' };
    return { cls: 'badge-default', label: 'Vendeur' };
  };

  if (currentUser?.role !== 'ADMIN') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 48 }}>🔒</div>
        <h3 style={{ color: 'var(--text-secondary)' }}>Accès réservé aux administrateurs</h3>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h2>👤 Gestion des Utilisateurs</h2>
          <p>{users.length} utilisateur(s) enregistré(s)</p>
        </div>
      </div>

      <div className="page-content">
        <div className="card">
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <div className="loading-dots"><span/><span/><span/></div>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Utilisateur</th>
                  <th>Email</th>
                  <th>Rôle</th>
                  <th>Inscrit le</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const roleBadge = getRoleBadge(u.role);
                  return (
                    <tr key={u.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{
                            width: 34, height: 34, borderRadius: '50%',
                            background: u.id === currentUser?.id ? 'var(--gradient-primary)' : 'var(--bg-input)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 14, fontWeight: 700, color: '#ffffff',
                          }}>
                            {u.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                              {u.name} {u.id === currentUser?.id && <span style={{ fontSize: 11, color: 'var(--accent-primary)' }}>(vous)</span>}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: 13 }}>{u.email}</td>
                      <td><span className={`badge ${roleBadge.cls}`}>{roleBadge.label}</span></td>
                      <td style={{ fontSize: 12 }}>{new Date(u.createdAt).toLocaleDateString('fr-FR')}</td>
                      <td>
                        <button id={`edit-user-${u.id}`} className="btn btn-ghost btn-sm" onClick={() => openEdit(u)}>✏️ Modifier</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">✏️ Modifier l'utilisateur</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            {error && <div className="alert alert-danger" style={{ marginBottom: 16 }}>⚠️ {error}</div>}
            <div className="form-group">
              <label className="form-label">Nom</label>
              <input className="form-control" value={form.name || ''} onChange={e => setForm({...form, name: e.target.value})} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" className="form-control" value={form.email || ''} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
            <div className="form-group">
              <label className="form-label">Rôle</label>
              <select className="form-control" value={form.role || ''} onChange={e => setForm({...form, role: e.target.value})}>
                <option value="ADMIN">👑 Administrateur</option>
                <option value="MANAGER">📊 Manager</option>
                <option value="SELLER">🛒 Vendeur</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Nouveau mot de passe (laisser vide pour ne pas changer)</label>
              <input type="password" className="form-control" value={form.password || ''} onChange={e => setForm({...form, password: e.target.value})} placeholder="••••••••" />
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Annuler</button>
              <button id="save-user-btn" className="btn btn-primary" onClick={handleSave} disabled={saving}>
                {saving ? '⏳' : '💾 Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
