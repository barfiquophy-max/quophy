export type UserRole = 'admin' | 'manager' | 'counter' | 'viewer';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface DashboardSummary {
  kpis: {
    totalSkus: number;
    totalUnits: number;
    totalValue: number;
    lowStockCount: number;
    outOfStockCount: number;
    activeSessions: number;
    completedSessions: number;
    accuracyRate: number;
    netVarianceValue: number;
  };
  categoryBreakdown: Array<{
    category: string;
    skuCount: number;
    units: number;
    value: number;
  }>;
  lowStockItems: Array<{
    id: number;
    sku: string;
    name: string;
    category: string;
    unit: string;
    quantity_on_hand: number;
    low_stock_threshold: number;
    unit_cost: number;
    location: string;
  }>;
  recentSessions: Array<{
    id: number;
    code: string;
    title: string;
    category_filter: string | null;
    status: 'draft' | 'in_progress' | 'completed' | 'cancelled';
    started_at: string;
    completed_at: string | null;
    created_by_name: string;
    total_items: number;
    counted_items: number;
    variance_value: number;
  }>;
  recentActivity: Array<{
    id: number;
    user_name: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    details: string | null;
    created_at: string;
  }>;
}

export interface ProductPayload {
  sku: string;
  name: string;
  category: string;
  unit: string;
  unit_cost: number;
  quantity_on_hand: number;
  low_stock_threshold: number;
  location: string;
}

const TOKEN_KEY = 'stocktake_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data as T;
}

export async function fetchSetupStatusApi(): Promise<{ needsSetup: boolean }> {
  return apiRequest('/api/auth/setup-status');
}

export async function loginApi(identifier: string, password: string): Promise<{ token: string; user: AuthUser }> {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
}

export async function registerApi(
  name: string,
  email: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export async function fetchMeApi(): Promise<{ user: AuthUser }> {
  return apiRequest('/api/auth/me');
}

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiRequest('/api/dashboard/summary');
}

export async function createProductApi(payload: ProductPayload): Promise<{ product: unknown }> {
  return apiRequest('/api/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adjustProductStockApi(
  id: number,
  delta: number,
  reason?: string
): Promise<{ product: unknown }> {
  return apiRequest(`/api/products/${id}/adjust`, {
    method: 'POST',
    body: JSON.stringify({ delta, reason }),
  });
}

export interface StockSessionSummary {
  id: number;
  code: string;
  title: string;
  category_filter: string | null;
  status: 'draft' | 'in_progress' | 'completed' | 'cancelled';
  notes: string;
  started_at: string;
  completed_at: string | null;
  created_by_name: string;
  completed_by_name: string | null;
  total_items: number;
  counted_items: number;
  variance_value: number;
}

export interface StockCountItem {
  id: number;
  session_id: number;
  product_id: number;
  sku: string;
  barcode: string | null;
  product_name: string;
  category: string;
  unit: string;
  location: string;
  expected_qty: number;
  counted_qty: number | null;
  variance_qty: number | null;
  unit_cost: number;
  variance_value: number | null;
  reason: string;
  counted_by_name: string | null;
  counted_at: string | null;
}

export async function createSessionApi(payload: {
  title: string;
  category_filter?: string | null;
  notes?: string;
}): Promise<{ session: { id: number; code: string; title: string } }> {
  return apiRequest('/api/sessions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchSessionsApi(): Promise<{ sessions: StockSessionSummary[] }> {
  return apiRequest('/api/sessions');
}

export async function fetchSessionDetailApi(
  id: number
): Promise<{ session: StockSessionSummary; items: StockCountItem[] }> {
  return apiRequest(`/api/sessions/${id}`);
}

export async function recordCountApi(
  sessionId: number,
  productId: number,
  counted_qty: number,
  reason = ''
): Promise<{ item: StockCountItem }> {
  return apiRequest(`/api/sessions/${sessionId}/counts/${productId}`, {
    method: 'PATCH',
    body: JSON.stringify({ counted_qty, reason }),
  });
}

export async function completeSessionApi(
  sessionId: number,
  applyAdjustments = true
): Promise<{ session: StockSessionSummary }> {
  return apiRequest(`/api/sessions/${sessionId}/complete`, {
    method: 'POST',
    body: JSON.stringify({ applyAdjustments }),
  });
}

export async function cancelSessionApi(sessionId: number): Promise<{ session: StockSessionSummary }> {
  return apiRequest(`/api/sessions/${sessionId}/cancel`, {
    method: 'POST',
  });
}

export async function downloadSessionCsvApi(sessionId: number, code: string): Promise<void> {
  return downloadFileApi(`/api/sessions/${sessionId}/export.csv`, `${code}-variance-report.csv`);
}

export async function downloadSessionXlsxApi(sessionId: number, code: string): Promise<void> {
  return downloadFileApi(`/api/sessions/${sessionId}/export.xlsx`, `${code}-client-stock-sheet.xlsx`);
}

export interface CurrencySetting {
  code: string;
  symbol: string;
  label: string;
  excelNumFmt?: string;
}

export async function fetchSettingsApi(): Promise<{
  currency: CurrencySetting;
  supportedCurrencies: CurrencySetting[];
}> {
  return apiRequest('/api/settings');
}

export async function updateCurrencyApi(currency_code: string): Promise<{
  currency: CurrencySetting;
  supportedCurrencies: CurrencySetting[];
}> {
  return apiRequest('/api/settings', {
    method: 'PATCH',
    body: JSON.stringify({ currency_code }),
  });
}

export interface ProductItem {
  id: number;
  sku: string;
  barcode: string | null;
  name: string;
  category: string;
  unit: string;
  unit_cost: number;
  quantity_on_hand: number;
  low_stock_threshold: number;
  location: string;
  notes: string;
  updated_at: string;
}

export interface UserAccount {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  is_active: number;
  created_at: string;
}

export interface AuditLogRow {
  id: number;
  user_id: number | null;
  user_name: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: string | null;
  created_at: string;
}

export async function fetchProductsApi(params?: {
  q?: string;
  category?: string;
  lowStock?: boolean;
}): Promise<{ products: ProductItem[]; categories: string[] }> {
  const qs = new URLSearchParams();
  if (params?.q) qs.set('q', params.q);
  if (params?.category && params.category !== 'all') qs.set('category', params.category);
  if (params?.lowStock) qs.set('lowStock', 'true');
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/api/products${suffix}`);
}

export async function updateProductApi(id: number, payload: Partial<ProductPayload>): Promise<{ product: ProductItem }> {
  return apiRequest(`/api/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteProductApi(id: number): Promise<{ deleted: boolean }> {
  return apiRequest(`/api/products/${id}`, { method: 'DELETE' });
}

export async function importProductsApi(
  file: File
): Promise<{ imported: number; updated: number; skipped: number }> {
  const token = getToken();
  const form = new FormData();
  form.append('file', file);
  const res = await fetch('/api/products/import', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Import failed');
  }
  return data;
}

export async function downloadFileApi(urlPath: string, filename: string): Promise<void> {
  const token = getToken();
  const res = await fetch(urlPath, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error(`Export failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function fetchUsersApi(): Promise<{ users: UserAccount[] }> {
  return apiRequest('/api/users');
}

export async function createUserApi(payload: {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<{ user: UserAccount }> {
  return apiRequest('/api/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateUserApi(
  id: number,
  payload: { role?: UserRole; is_active?: boolean }
): Promise<{ user: UserAccount }> {
  return apiRequest(`/api/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchAuditLogsApi(limit = 150, action = ''): Promise<{ logs: AuditLogRow[] }> {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (action) qs.set('action', action);
  return apiRequest(`/api/audit-logs?${qs.toString()}`);
}
