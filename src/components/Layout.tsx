import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../services/api';
import NotificationDrawer from './NotificationDrawer';
import CompanyChatModal from './CompanyChatModal';
import {
  LayoutDashboard,
  Bot,
  TrendingUp,
  Package,
  Layers,
  Truck,
  Users,
  FileText,
  Receipt,
  UserCheck,
  Database,
  Settings,
  LogOut,
  Search,
  MessageSquare,
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  path: string;
  roles?: string[];
  badgeKey?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Principal',
    items: [
      { id: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard, path: '/' },
      { id: 'ai', label: 'Assistant IA', icon: Bot, path: '/ai' },
      { id: 'demand-sensing', label: 'Prévisions', icon: TrendingUp, path: '/demand-sensing' },
    ],
  },
  {
    title: 'Gestion commerciale',
    items: [
      { id: 'products', label: 'Produits', icon: Package, path: '/products' },
      { id: 'stock', label: 'Stock', icon: Layers, path: '/stock', badgeKey: 'lowStock' },
      { id: 'suppliers', label: 'Fournisseurs', icon: Truck, path: '/suppliers' },
      { id: 'clients', label: 'Clients', icon: Users, path: '/clients' },
      { id: 'quotes', label: 'Devis', icon: FileText, path: '/quotes' },
      { id: 'sales', label: 'Ventes & Factures', icon: Receipt, path: '/sales' },
    ],
  },
  {
    title: 'Administration',
    items: [
      { id: 'users', label: 'Utilisateurs', icon: UserCheck, path: '/users', roles: ['ADMIN'] },
      { id: 'database-connections', label: 'Bases de données', icon: Database, path: '/database-connections', roles: ['ADMIN', 'MANAGER'] },
      { id: 'settings', label: 'Paramètres', icon: Settings, path: '/settings' },
    ],
  },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [lowStockCount, setLowStockCount] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    api.getLowStock()
      .then((data: any[]) => setLowStockCount(data.length))
      .catch(() => {});
  }, []);

  const handleNav = (path: string) => navigate(path);
  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const initial = user?.name?.charAt(0).toUpperCase() || 'A';
  const roleLabel =
    user?.role === 'ADMIN'
      ? 'Administrateur'
      : user?.role === 'MANAGER'
      ? 'Manager'
      : 'Vendeur';

  return (
    <div className="app-layout">
      {/* Clean Minimal Sidebar */}
      <aside className="sidebar">
        {/* Brand Header */}
        <div
          className="sidebar-logo"
          onClick={() => navigate('/')}
          style={{ cursor: 'pointer' }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: '#111827',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 14,
              flexShrink: 0,
            }}
          >
            SF
          </div>
          <div>
            <h1 style={{ fontSize: 15, fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: 0, lineHeight: 1.2 }}>
              SmartFlow
            </h1>
            <p style={{ fontSize: 11, color: '#6b7280', margin: 0 }}>
              Gestion & BI
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {NAV_SECTIONS.map((section) => {
            const visibleItems = section.items.filter(
              (item) => !item.roles || (user && item.roles.includes(user.role))
            );
            if (visibleItems.length === 0) return null;
            return (
              <div key={section.title} className="nav-section-group">
                <div className="nav-section-title">{section.title}</div>
                {visibleItems.map((item) => {
                  const active = isActive(item.path);
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      id={`nav-${item.id}`}
                      onClick={() => handleNav(item.path)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderRadius: 8,
                        color: active ? '#111827' : '#4b5563',
                        background: active ? '#f3f4f6' : 'transparent',
                        fontWeight: active ? 600 : 500,
                        fontSize: 13.5,
                        border: 'none',
                        cursor: 'pointer',
                        width: '100%',
                        textAlign: 'left',
                        marginBottom: 2,
                        transition: 'background-color 0.15s ease, color 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (!active) {
                          e.currentTarget.style.background = '#f9fafb';
                          e.currentTarget.style.color = '#111827';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!active) {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = '#4b5563';
                        }
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, overflow: 'hidden' }}>
                        <Icon style={{ width: 16, height: 16, color: active ? '#111827' : '#6b7280', flexShrink: 0 }} />
                        <span style={{ whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                          {item.label}
                        </span>
                      </div>

                      {item.badgeKey === 'lowStock' && lowStockCount > 0 && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            padding: '1px 7px',
                            borderRadius: 9999,
                            background: '#fef2f2',
                            color: '#dc2626',
                            border: '1px solid #fee2e2',
                          }}
                        >
                          {lowStockCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom User Profile */}
        <div
          style={{
            borderTop: '1px solid #e5e7eb',
            padding: '14px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            background: '#ffffff',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: '#f3f4f6',
                border: '1px solid #e5e7eb',
                color: '#111827',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 600,
                fontSize: 13,
                flexShrink: 0,
              }}
            >
              {initial}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.name || 'Administrateur'}
              </div>
              <div style={{ fontSize: 11, color: '#6b7280' }}>
                {roleLabel}
              </div>
            </div>
          </div>

          <button
            id="logout-btn"
            onClick={logout}
            title="Déconnexion"
            style={{
              background: 'transparent',
              border: '1px solid transparent',
              color: '#6b7280',
              cursor: 'pointer',
              padding: 6,
              display: 'flex',
              alignItems: 'center',
              borderRadius: 6,
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#111827';
              e.currentTarget.style.background = '#f3f4f6';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#6b7280';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <LogOut style={{ width: 15, height: 15 }} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        {/* Minimal Top Header */}
        <header
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 28px',
            background: '#ffffff',
            borderBottom: '1px solid #e5e7eb',
            position: 'sticky',
            top: 0,
            zIndex: 90,
          }}
        >
          {/* Search Input */}
          <div style={{ display: 'flex', alignItems: 'center', width: '100%', maxWidth: 340 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                width: '100%',
                background: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: 8,
                padding: '6px 12px',
                gap: 8,
              }}
            >
              <Search style={{ width: 15, height: 15, color: '#9ca3af' }} />
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  outline: 'none',
                  fontSize: 13,
                  color: '#111827',
                  width: '100%',
                }}
              />
            </div>
          </div>

          {/* Right Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                color: '#4b5563',
                padding: '5px 10px',
                borderRadius: 9999,
                background: '#f9fafb',
                border: '1px solid #e5e7eb',
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#10b981',
                }}
              />
              <span>En ligne</span>
            </div>

            <button
              onClick={() => setChatOpen(true)}
              className="btn btn-secondary btn-sm"
              title="Chat d'équipe"
            >
              <MessageSquare style={{ width: 14, height: 14 }} />
              <span>Chat</span>
            </button>

            <NotificationDrawer />
          </div>
        </header>

        {/* Page Content */}
        <div style={{ padding: '24px 28px', flex: 1 }}>
          {children}
        </div>
      </main>

      <CompanyChatModal isOpen={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  );
}
