// Set REACT_APP_API_URL at build time (e.g. https://api.example.com/api). Defaults to local dev.
const API_BASE = (process.env.REACT_APP_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '');

const getHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
});

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...getHeaders(), ...(options.headers || {}) },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Erreur réseau' }));
    throw new Error(err.message || `Erreur ${res.status}`);
  }
  return res.json();
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (data: any) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  getProfile: () => request('/auth/profile'),

  // Dashboard
  getDashboard: (source?: string) =>
    request(`/dashboard${source && source !== 'all' ? '?source=' + encodeURIComponent(source) : ''}`),
  getKpis: (source?: string) =>
    request(`/dashboard/kpis${source && source !== 'all' ? '?source=' + encodeURIComponent(source) : ''}`),
  getTopProducts: (params?: string) => request(`/dashboard/top-products${params ? '?' + params : ''}`),
  getSalesByPeriod: (period?: string, source?: string) => {
    const p = new URLSearchParams();
    if (period) p.set('period', period);
    if (source && source !== 'all') p.set('source', source);
    const qs = p.toString();
    return request(`/dashboard/sales-by-period${qs ? '?' + qs : ''}`);
  },
  getSalesByCategory: (source?: string) =>
    request(`/dashboard/sales-by-category${source && source !== 'all' ? '?source=' + encodeURIComponent(source) : ''}`),
  getExecutiveAiSummary: (source?: string) =>
    request(`/dashboard/ai-summary${source && source !== 'all' ? '?source=' + encodeURIComponent(source) : ''}`),

  // Products
  getProducts: (params?: string) => request(`/products${params ? '?' + params : ''}`),
  getProduct: (id: number) => request(`/products/${id}`),
  createProduct: (data: any) => request('/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: number, data: any) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProduct: (id: number) => request(`/products/${id}`, { method: 'DELETE' }),
  getCategories: () => request('/products/categories'),
  createCategory: (data: any) => request('/products/categories', { method: 'POST', body: JSON.stringify(data) }),

  // Stock
  getStock: () => request('/stock'),
  getLowStock: () => request('/stock/alerts'),
  getStockMovements: (productId?: number) => request(`/stock/movements${productId ? '?productId=' + productId : ''}`),
  addStockMovement: (data: any) => request('/stock/movements', { method: 'POST', body: JSON.stringify(data) }),

  // Suppliers (Fournisseurs)
  getSuppliers: (search?: string) => request(`/suppliers${search ? '?search=' + encodeURIComponent(search) : ''}`),
  getSupplier: (id: number) => request(`/suppliers/${id}`),
  createSupplier: (data: any) => request('/suppliers', { method: 'POST', body: JSON.stringify(data) }),
  updateSupplier: (id: number, data: any) => request(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteSupplier: (id: number) => request(`/suppliers/${id}`, { method: 'DELETE' }),

  // Clients
  getClients: (search?: string) => request(`/clients${search ? '?search=' + search : ''}`),
  getClient: (id: number) => request(`/clients/${id}`),
  createClient: (data: any) => request('/clients', { method: 'POST', body: JSON.stringify(data) }),
  updateClient: (id: number, data: any) => request(`/clients/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteClient: (id: number) => request(`/clients/${id}`, { method: 'DELETE' }),
  getTopClients: () => request('/clients/top'),

  // Sales
  getSales: (params?: string) => request(`/sales${params ? '?' + params : ''}`),
  getSale: (id: number) => request(`/sales/${id}`),
  createSale: (data: any) => request('/sales', { method: 'POST', body: JSON.stringify(data) }),
  getRevenueTrend: (days?: number) => request(`/sales/trend${days ? '?days=' + days : ''}`),

  // AI & Demand Sensing
  askAi: (question: string, history?: any[], source?: string) =>
    request('/ai/ask', {
      method: 'POST',
      body: JSON.stringify({ question, history, ...(source ? { source } : {}) }),
    }),
  askAiAnalytics: (question: string, history?: any[]) =>
    request('/ai/analytics', { method: 'POST', body: JSON.stringify({ question, history }) }),
  getAiQueryLogs: (take?: number) =>
    request(`/ai/analytics/logs${take ? '?take=' + take : ''}`),
  getAiHistory: () => request('/ai/history'),
  clearAiHistory: () => request('/ai/history', { method: 'DELETE' }),
  getDemandSensing: (source?: string) =>
    request(`/ai/demand-sensing${source && source !== 'all' ? '?source=' + encodeURIComponent(source) : ''}`),
  draftRestockEmail: (data: { productId: number; quantity: number; supplierId?: number; notes?: string }) =>
    request('/ai/copilot/draft-restock-email', { method: 'POST', body: JSON.stringify(data) }),
  applyRestock: (data: { productId: number; quantity: number; reason?: string }) =>
    request('/ai/copilot/apply-restock', { method: 'POST', body: JSON.stringify(data) }),
  draftQuoteWithAi: (data: { prompt?: string; clientId?: number; items?: any[]; notes?: string; saveAsQuote?: boolean }) =>
    request('/ai/copilot/draft-quote', { method: 'POST', body: JSON.stringify(data) }),
  draftPaymentReminder: (data: { saleId?: number; clientId?: number; tone?: 'courtois' | 'ferme' | 'mise_en_demeure'; customNotes?: string }) =>
    request('/ai/copilot/draft-reminder', { method: 'POST', body: JSON.stringify(data) }),
  getClient360Insight: (clientId: number) => request(`/ai/copilot/client-insight/${clientId}`),

  // Quotes (Devis)
  getQuotes: (status?: string, clientId?: number) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (clientId) params.append('clientId', String(clientId));
    const qs = params.toString();
    return request(`/quotes${qs ? '?' + qs : ''}`);
  },
  getQuote: (id: number) => request(`/quotes/${id}`),
  createQuote: (data: any) => request('/quotes', { method: 'POST', body: JSON.stringify(data) }),
  updateQuote: (id: number, data: any) => request(`/quotes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  convertQuoteToSale: (id: number) => request(`/quotes/${id}/convert-to-sale`, { method: 'POST' }),
  deleteQuote: (id: number) => request(`/quotes/${id}`, { method: 'DELETE' }),

  // Users & Staff
  getUsers: () => request('/users'),
  createUser: (data: any) => request('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: number, data: any) => request(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteUser: (id: number) => request(`/users/${id}`, { method: 'DELETE' }),

  // Companies / Multi-Tenant
  getCompanyCurrent: () => request('/companies/current'),
  updateCompanyCurrent: (data: any) => request('/companies/current', { method: 'PUT', body: JSON.stringify(data) }),
  registerCompany: (data: any) => request('/companies/register', { method: 'POST', body: JSON.stringify(data) }),

  // Database Connections (Azure, Local, Cloud)
  getAnalyticsSources: () => request('/database-connections/sources'),
  getDatabaseConnections: () => request('/database-connections'),
  getDatabaseConnection: (id: number) => request(`/database-connections/${id}`),
  createDatabaseConnection: (data: any) => request('/database-connections', { method: 'POST', body: JSON.stringify(data) }),
  updateDatabaseConnection: (id: number, data: any) => request(`/database-connections/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDatabaseConnection: (id: number) => request(`/database-connections/${id}`, { method: 'DELETE' }),
  testDatabaseConnection: (data: any) => request('/database-connections/test', { method: 'POST', body: JSON.stringify(data) }),
  syncDatabaseSchema: (id: number) => request(`/database-connections/${id}/sync`, { method: 'POST' }),
  getDatabaseTables: (id: number) => request(`/database-connections/${id}/tables`),
  previewDatabaseTable: (id: number, tableName: string, limit = 50) =>
    request(`/database-connections/${id}/tables/${encodeURIComponent(tableName)}/preview?limit=${limit}`),
  importDatabaseData: (id: number) => request(`/database-connections/${id}/import`, { method: 'POST' }),

  // Company Team Chat
  getCompanyChatMessages: () => request('/company-chat'),
  postCompanyChatMessage: (content: string, type = 'TEXT') =>
    request('/company-chat', { method: 'POST', body: JSON.stringify({ content, type }) }),
};

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csvContent =
    'data:text/csv;charset=utf-8,\uFEFF' +
    [headers.join(';'), ...rows.map(e => e.map(val => `"${String(val ?? '').replace(/"/g, '""')}"`).join(';'))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
