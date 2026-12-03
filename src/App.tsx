import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AiPage from './pages/AiPage';
import ProductsPage from './pages/ProductsPage';
import StockPage from './pages/StockPage';
import ClientsPage from './pages/ClientsPage';
import SalesPage from './pages/SalesPage';
import UsersPage from './pages/UsersPage';
import SuppliersPage from './pages/SuppliersPage';
import DemandSensingPage from './pages/DemandSensingPage';
import QuotesPage from './pages/QuotesPage';
import DatabaseConnectionsPage from './pages/DatabaseConnectionsPage';
import SettingsPage from './pages/SettingsPage';
import './index.css';

function ProtectedRoutes() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: 16 }}>
        <div className="loading-dots"><span/><span/><span/></div>
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>Chargement...</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/ai" element={<AiPage />} />
        <Route path="/demand-sensing" element={<DemandSensingPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/stock" element={<StockPage />} />
        <Route path="/suppliers" element={<SuppliersPage />} />
        <Route path="/clients" element={<ClientsPage />} />
        <Route path="/quotes" element={<QuotesPage />} />
        <Route path="/sales" element={<SalesPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/database-connections" element={<DatabaseConnectionsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

function AppRoutes() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/*" element={<ProtectedRoutes />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
