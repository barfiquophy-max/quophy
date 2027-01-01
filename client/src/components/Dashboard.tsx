import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Command,
  DollarSign,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  adjustProductStockApi,
  createProductApi,
  createSessionApi,
  fetchDashboardSummary,
  fetchSettingsApi,
  updateCurrencyApi,
  type AuthUser,
  type DashboardSummary,
} from '../api';
import {
  DEFAULT_CURRENCY,
  FALLBACK_CURRENCIES,
  formatMoney,
  type CurrencyConfig,
} from '../currency';
import { StockTakingView } from './StockTakingView';
import { ProductsView } from './ProductsView';
import { ReportsView } from './ReportsView';
import { UsersView } from './UsersView';
import { AuditTrailView } from './AuditTrailView';
import '../styles/dashboard.css';

interface DashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

type NavTab = 'dashboard' | 'products' | 'sessions' | 'reports' | 'users' | 'audit';

interface Toast {
  id: number;
  message: string;
  type?: 'info' | 'error';
}

function useCountUp(target: number, duration = 650): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const initial = 0;

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(initial + (target - initial) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return value;
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso.endsWith('Z') ? iso : `${iso}Z`).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function formatActionLabel(action: string): string {
  const map: Record<string, string> = {
    USER_LOGIN: 'signed in',
    USER_REGISTER: 'registered a new account',
    PRODUCT_CREATE: 'added a new product',
    PRODUCT_UPDATE: 'updated product details',
    PRODUCT_DELETE: 'removed a product',
    STOCK_ADJUST: 'adjusted stock quantity',
    SESSION_START: 'started a stock-taking session',
    SESSION_COMPLETE: 'completed a stock-taking session',
    COUNT_RECORD: 'recorded a physical count',
    SETTINGS_UPDATE: 'updated workspace settings',
  };
  return map[action] || action.toLowerCase().replace(/_/g, ' ');
}

export function Dashboard({ user, onLogout }: DashboardProps) {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem('stocktake_theme') === 'dark' ? 'dark' : 'light'
  );

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chartMetric, setChartMetric] = useState<'value' | 'units'>('value');
  const [restockingId, setRestockingId] = useState<number | null>(null);

  const [showNewSessionModal, setShowNewSessionModal] = useState(false);
  const [showNewProductModal, setShowNewProductModal] = useState(false);
  const [showCmdPalette, setShowCmdPalette] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const [sessionsRefreshKey, setSessionsRefreshKey] = useState(0);
  const [productsRefreshKey, setProductsRefreshKey] = useState(0);
  const [currency, setCurrency] = useState<CurrencyConfig>(DEFAULT_CURRENCY);
  const [supportedCurrencies, setSupportedCurrencies] = useState<CurrencyConfig[]>(FALLBACK_CURRENCIES);
  const [savingCurrency, setSavingCurrency] = useState(false);

  const canChangeCurrency = user.role === 'admin' || user.role === 'manager';
  const formatCurrency = (n: number) => formatMoney(n, currency);

  // New session form
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionCategory, setSessionCategory] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');

  // New product form
  const [prodSku, setProdSku] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('Electronics');
  const [prodUnit, setProdUnit] = useState('pcs');
  const [prodCost, setProdCost] = useState('25');
  const [prodQty, setProdQty] = useState('20');
  const [prodThreshold, setProdThreshold] = useState('8');
  const [prodLocation, setProdLocation] = useState('Aisle A - Bin 1');

  function pushToast(message: string, type: 'info' | 'error' = 'info') {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }

  async function loadSummary(isManual = false) {
    if (isManual) setRefreshing(true);
    try {
      const data = await fetchDashboardSummary();
      setSummary(data);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadSummary();
    fetchSettingsApi()
      .then((res) => {
        setCurrency(res.currency);
        if (res.supportedCurrencies?.length) {
          setSupportedCurrencies(res.supportedCurrencies);
        }
      })
      .catch(() => {});
  }, []);

  async function handleCurrencyChange(nextCode: string) {
    if (!canChangeCurrency) return;
    setSavingCurrency(true);
    try {
      const res = await updateCurrencyApi(nextCode);
      setCurrency(res.currency);
      pushToast(`Currency updated to ${res.currency.label}`);
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to update currency', 'error');
    } finally {
      setSavingCurrency(false);
    }
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('stocktake_theme', theme);
  }, [theme]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCmdPalette((prev) => !prev);
      } else if (e.key === 'Escape') {
        setShowCmdPalette(false);
        setShowNewSessionModal(false);
        setShowNewProductModal(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const animatedValue = useCountUp(summary?.kpis.totalValue ?? 0);
  const animatedAccuracy = useCountUp(summary?.kpis.accuracyRate ?? 100);
  const animatedActive = useCountUp(summary?.kpis.activeSessions ?? 0, 450);
  const animatedLowStock = useCountUp(summary?.kpis.lowStockCount ?? 0, 450);

  const maxCategoryMetric = useMemo(() => {
    if (!summary || summary.categoryBreakdown.length === 0) return 1;
    return Math.max(
      1,
      ...summary.categoryBreakdown.map((c) => (chartMetric === 'value' ? c.value : c.units))
    );
  }, [summary, chartMetric]);

  async function handleQuickRestock(id: number, name: string, amount = 10) {
    setRestockingId(id);
    try {
      await adjustProductStockApi(id, amount, 'Quick restock from dashboard');
      pushToast(`Restocked +${amount} units for ${name}`);
      await loadSummary();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Restock failed', 'error');
    } finally {
      setRestockingId(null);
    }
  }

  async function handleCreateSession(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await createSessionApi({
        title: sessionTitle,
        category_filter: sessionCategory || null,
        notes: sessionNotes,
      });
      pushToast(`Started session ${res.session.code}: ${res.session.title}`);
      setSessionTitle('');
      setSessionCategory('');
      setSessionNotes('');
      setShowNewSessionModal(false);
      setSelectedSessionId(res.session.id);
      setSessionsRefreshKey((k) => k + 1);
      setActiveTab('sessions');
      await loadSummary();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not start session', 'error');
    }
  }

  async function handleCreateProduct(e: FormEvent) {
    e.preventDefault();
    try {
      await createProductApi({
        sku: prodSku,
        name: prodName,
        category: prodCategory,
        unit: prodUnit,
        unit_cost: Number(prodCost) || 0,
        quantity_on_hand: Number(prodQty) || 0,
        low_stock_threshold: Number(prodThreshold) || 0,
        location: prodLocation,
      });
      pushToast(`Added SKU ${prodSku.toUpperCase()} (${prodName})`);
      setProdSku('');
      setProdName('');
      setShowNewProductModal(false);
      setProductsRefreshKey((k) => k + 1);
      await loadSummary();
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not create product', 'error');
    }
  }

  const navItems: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard; badge?: number; warn?: boolean }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Product Catalog', icon: Package, badge: summary?.kpis.totalSkus },
    { id: 'sessions', label: 'Stock Taking', icon: ClipboardCheck, badge: summary?.kpis.activeSessions },
    { id: 'reports', label: 'Reports & Export', icon: FileSpreadsheet },
    { id: 'users', label: 'Users & Roles', icon: Users },
    { id: 'audit', label: 'Audit Trail', icon: Activity },
  ];

  const healthyCount = Math.max(
    0,
    (summary?.kpis.totalSkus ?? 0) - (summary?.kpis.lowStockCount ?? 0)
  );
  const lowOnlyCount = Math.max(
    0,
    (summary?.kpis.lowStockCount ?? 0) - (summary?.kpis.outOfStockCount ?? 0)
  );
  const outCount = summary?.kpis.outOfStockCount ?? 0;
  const totalForDonut = Math.max(1, healthyCount + lowOnlyCount + outCount);
  const circumference = 2 * Math.PI * 56;
  const healthyLen = (healthyCount / totalForDonut) * circumference;
  const lowLen = (lowOnlyCount / totalForDonut) * circumference;
  const outLen = (outCount / totalForDonut) * circumference;

  const canManageProducts = user.role === 'admin' || user.role === 'manager';
  const canCount = user.role !== 'viewer';

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="dash-layout">
      {/* Sidebar */}
      <aside className={`dash-sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="sidebar-logo">
              <PackageCheck size={20} />
            </div>
            {!collapsed && (
              <div className="sidebar-brand-text">
                <strong>Quophy</strong>
                <span>StockTake Pro</span>
              </div>
            )}
          </div>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
          >
            {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item${activeTab === item.id ? ' active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileOpen(false);
                }}
                title={collapsed ? item.label : undefined}
              >
                <Icon size={19} style={{ flexShrink: 0 }} />
                {!collapsed && <span>{item.label}</span>}
                {!collapsed && item.badge !== undefined && item.badge > 0 && (
                  <span className={`nav-badge${item.warn ? ' warn' : ''}`}>{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initials}</div>
            {!collapsed && (
              <div className="sidebar-user-meta">
                <strong>{user.name}</strong>
                <span>{user.role}</span>
              </div>
            )}
          </div>
          <button type="button" className="nav-item" onClick={onLogout} title="Sign Out">
            <LogOut size={18} style={{ flexShrink: 0 }} />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="dash-main">
        <header className="dash-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <button type="button" className="cmd-search-btn" onClick={() => setShowCmdPalette(true)}>
              <Search size={16} />
              <span>Quick jump or search actions...</span>
              <span className="cmd-kbd">Ctrl K</span>
            </button>
          </div>

          <div className="topbar-actions">
            <select
              aria-label="Currency setting"
              className="currency-select"
              value={currency.code}
              disabled={!canChangeCurrency || savingCurrency}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              title={
                canChangeCurrency
                  ? 'Select display & export currency'
                  : `Workspace currency: ${currency.label}`
              }
            >
              {supportedCurrencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} {c.code}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={`icon-btn${refreshing ? ' spinning' : ''}`}
              onClick={() => loadSummary(true)}
              title="Refresh live data"
            >
              <RefreshCw size={17} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Toggle Dark / Light Mode"
            >
              {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                setActiveTab('dashboard');
                pushToast(
                  summary && summary.kpis.lowStockCount > 0
                    ? `${summary.kpis.lowStockCount} SKUs are at or below threshold`
                    : 'All inventory levels look healthy'
                );
              }}
              title="Low stock alerts"
            >
              <Bell size={17} />
              {summary && summary.kpis.lowStockCount > 0 && (
                <span className="notif-dot">{summary.kpis.lowStockCount}</span>
              )}
            </button>
          </div>
        </header>

        <main className="dash-content">
          {activeTab === 'products' ? (
            <ProductsView
              user={user}
              currency={currency}
              refreshKey={productsRefreshKey}
              onOpenNewProductModal={() => setShowNewProductModal(true)}
              onDataChanged={() => loadSummary()}
              onToast={pushToast}
            />
          ) : activeTab === 'sessions' ? (
            <StockTakingView
              user={user}
              currency={currency}
              initialSessionId={selectedSessionId}
              onOpenNewSessionModal={() => setShowNewSessionModal(true)}
              onDataChanged={() => loadSummary()}
              onToast={pushToast}
              refreshKey={sessionsRefreshKey}
            />
          ) : activeTab === 'reports' ? (
            <ReportsView currency={currency} onToast={pushToast} />
          ) : activeTab === 'users' ? (
            <UsersView user={user} onToast={pushToast} />
          ) : activeTab === 'audit' ? (
            <AuditTrailView onToast={pushToast} />
          ) : (
            <>
              {/* Hero Banner */}
              <section className="hero-banner">
                <div className="hero-copy">
                  <div className="live-pill">
                    <span className="pulse-dot" />
                    <span>Live Inventory • SQLite Synced</span>
                  </div>
                  <h1>Welcome back, {user.name.split(' ')[0]}</h1>
                  <p>
                    Tracking <strong>{summary?.kpis.totalSkus ?? 0} SKUs</strong> ({summary?.kpis.totalUnits ?? 0} units) across{' '}
                    {summary?.categoryBreakdown.length ?? 0} categories.
                  </p>
                </div>

                <div className="hero-actions">
                  {canCount && (
                    <button
                      type="button"
                      className="btn-primary-glow"
                      onClick={() => setShowNewSessionModal(true)}
                    >
                      <Plus size={17} />
                      Start Stock Take
                    </button>
                  )}
                  {canManageProducts && (
                    <button
                      type="button"
                      className="btn-glass"
                      onClick={() => setShowNewProductModal(true)}
                    >
                      <Package size={16} />
                      Quick Add Product
                    </button>
                  )}
                </div>
              </section>

              {/* KPI Cards */}
              <section className="kpi-grid">
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span className="kpi-label">Inventory Valuation</span>
                    <div className="kpi-icon cyan">
                      <DollarSign size={20} />
                    </div>
                  </div>
                  <div className="kpi-value-row">
                    <span className="kpi-value">{loading ? '—' : formatCurrency(animatedValue)}</span>
                  </div>
                  <div className="kpi-sub">
                    <span>{summary?.kpis.totalSkus ?? 0} SKUs</span>
                    <span>•</span>
                    <span>{summary?.kpis.totalUnits ?? 0} total units</span>
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-top">
                    <span className="kpi-label">Count Accuracy</span>
                    <div className="kpi-icon green">
                      <CheckCircle2 size={20} />
                    </div>
                  </div>
                  <div className="kpi-value-row">
                    <span className="kpi-value">{loading ? '—' : `${animatedAccuracy.toFixed(1)}%`}</span>
                  </div>
                  <div className="kpi-sub">
                    <span>Net variance:</span>
                    <strong>{formatCurrency(summary?.kpis.netVarianceValue ?? 0)}</strong>
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-top">
                    <span className="kpi-label">Active Stock Takes</span>
                    <div className="kpi-icon indigo">
                      <ClipboardCheck size={20} />
                    </div>
                  </div>
                  <div className="kpi-value-row">
                    <span className="kpi-value">{loading ? '—' : Math.round(animatedActive)}</span>
                  </div>
                  <div className="kpi-sub">
                    <span>{summary?.kpis.completedSessions ?? 0} completed audits</span>
                  </div>
                </div>

                <div className="kpi-card">
                  <div className="kpi-top">
                    <span className="kpi-label">Low Stock Alerts</span>
                    <div className="kpi-icon amber">
                      <AlertTriangle size={20} />
                    </div>
                  </div>
                  <div className="kpi-value-row">
                    <span className="kpi-value">{loading ? '—' : Math.round(animatedLowStock)}</span>
                  </div>
                  <div className="kpi-sub">
                    <span>{summary?.kpis.outOfStockCount ?? 0} out of stock</span>
                  </div>
                </div>
              </section>

              {/* Charts Row */}
              <section className="panels-grid-2">
                <div className="dash-card">
                  <div className="card-header">
                    <div className="card-title">
                      <h2>Inventory by Category</h2>
                      <p>Compare stock valuation or unit volume across categories</p>
                    </div>
                    <div className="segmented-toggle">
                      <button
                        type="button"
                        className={`segmented-btn${chartMetric === 'value' ? ' active' : ''}`}
                        onClick={() => setChartMetric('value')}
                      >
                        Value ({currency.symbol})
                      </button>
                      <button
                        type="button"
                        className={`segmented-btn${chartMetric === 'units' ? ' active' : ''}`}
                        onClick={() => setChartMetric('units')}
                      >
                        Units
                      </button>
                    </div>
                  </div>

                  <div className="bar-chart-list">
                    {(summary?.categoryBreakdown ?? []).map((cat) => {
                      const metric = chartMetric === 'value' ? cat.value : cat.units;
                      const pct = Math.max(6, (metric / maxCategoryMetric) * 100);
                      return (
                        <div className="bar-row" key={cat.category}>
                          <div className="bar-meta">
                            <strong>
                              {cat.category} <span style={{ fontWeight: 400 }}>({cat.skuCount} SKUs)</span>
                            </strong>
                            <span>
                              {chartMetric === 'value' ? formatCurrency(cat.value) : `${cat.units} units`}
                            </span>
                          </div>
                          <div className="bar-track">
                            <div className="bar-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="dash-card">
                  <div className="card-header">
                    <div className="card-title">
                      <h2>Stock Health</h2>
                      <p>Real-time threshold status across all SKUs</p>
                    </div>
                  </div>

                  <div className="donut-wrap">
                    <div style={{ position: 'relative', width: 156, height: 156 }}>
                      <svg className="donut-svg" viewBox="0 0 140 140">
                        <circle
                          cx="70"
                          cy="70"
                          r="56"
                          fill="none"
                          stroke="var(--bg-surface-elevated)"
                          strokeWidth="16"
                        />
                        <circle
                          cx="70"
                          cy="70"
                          r="56"
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="16"
                          strokeDasharray={`${healthyLen} ${circumference}`}
                          strokeLinecap="round"
                        />
                        {lowLen > 0 && (
                          <circle
                            cx="70"
                            cy="70"
                            r="56"
                            fill="none"
                            stroke="#f59e0b"
                            strokeWidth="16"
                            strokeDasharray={`${lowLen} ${circumference}`}
                            strokeDashoffset={-healthyLen}
                          />
                        )}
                        {outLen > 0 && (
                          <circle
                            cx="70"
                            cy="70"
                            r="56"
                            fill="none"
                            stroke="#ef4444"
                            strokeWidth="16"
                            strokeDasharray={`${outLen} ${circumference}`}
                            strokeDashoffset={-(healthyLen + lowLen)}
                          />
                        )}
                      </svg>
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <strong style={{ fontSize: 24 }}>{summary?.kpis.totalSkus ?? 0}</strong>
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Total SKUs</span>
                      </div>
                    </div>

                    <div className="donut-legend">
                      <div className="legend-item">
                        <div className="legend-left">
                          <span className="legend-dot" style={{ background: '#10b981' }} />
                          <span>Healthy</span>
                        </div>
                        <strong>{healthyCount}</strong>
                      </div>
                      <div className="legend-item">
                        <div className="legend-left">
                          <span className="legend-dot" style={{ background: '#f59e0b' }} />
                          <span>Low Stock</span>
                        </div>
                        <strong>{lowOnlyCount}</strong>
                      </div>
                      <div className="legend-item">
                        <div className="legend-left">
                          <span className="legend-dot" style={{ background: '#ef4444' }} />
                          <span>Out of Stock</span>
                        </div>
                        <strong>{outCount}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Low Stock & Sessions / Activity Row */}
              <section className="panels-grid-2">
                <div className="dash-card">
                  <div className="card-header">
                    <div className="card-title">
                      <h2>Recent Stock-Taking Sessions</h2>
                      <p>Live cycle-count progress and valuation variance</p>
                    </div>
                  </div>

                  <div style={{ overflowX: 'auto' }}>
                    <table className="sessions-table">
                      <thead>
                        <tr>
                          <th>Session</th>
                          <th>Status</th>
                          <th>Progress</th>
                          <th>Variance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(summary?.recentSessions ?? []).map((s) => {
                          const pct = s.total_items > 0 ? Math.round((s.counted_items / s.total_items) * 100) : 0;
                          const varClass = s.variance_value < 0 ? 'neg' : s.variance_value > 0 ? 'pos' : 'zero';
                          return (
                            <tr
                              key={s.id}
                              style={{ cursor: 'pointer' }}
                              onClick={() => {
                                setSelectedSessionId(s.id);
                                setActiveTab('sessions');
                              }}
                            >
                              <td>
                                <strong>{s.code}</strong>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.title}</div>
                              </td>
                              <td>
                                <span className={`status-pill ${s.status}`}>
                                  {s.status === 'in_progress' ? 'In Progress' : 'Completed'}
                                </span>
                              </td>
                              <td>
                                <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                                  {s.counted_items}/{s.total_items} ({pct}%)
                                </div>
                                <div className="bar-track" style={{ height: 6, marginTop: 4, width: 96 }}>
                                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                                </div>
                              </td>
                              <td>
                                <span className={`variance-chip ${varClass}`}>
                                  {s.variance_value > 0 ? '+' : ''}
                                  {formatCurrency(s.variance_value)}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="dash-card">
                  <div className="card-header">
                    <div className="card-title">
                      <h2>Low Stock Action Queue</h2>
                      <p>Items below reorder threshold — restock with one click</p>
                    </div>
                  </div>

                  {summary && summary.lowStockItems.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>
                      All items are currently above their low-stock threshold.
                    </p>
                  ) : (
                    <div className="low-stock-list">
                      {(summary?.lowStockItems ?? []).map((item) => {
                        const ratio = Math.min(
                          100,
                          Math.round((item.quantity_on_hand / Math.max(1, item.low_stock_threshold)) * 100)
                        );
                        return (
                          <div className="low-stock-item" key={item.id}>
                            <div className="low-stock-info">
                              <strong>{item.name}</strong>
                              <span>
                                {item.sku} • {item.quantity_on_hand} / {item.low_stock_threshold} {item.unit}
                              </span>
                              <div className="mini-progress">
                                <div className="mini-progress-fill" style={{ width: `${ratio}%` }} />
                              </div>
                            </div>
                            {canCount && (
                              <button
                                type="button"
                                className="btn-restock"
                                disabled={restockingId === item.id}
                                onClick={() => handleQuickRestock(item.id, item.name, 10)}
                              >
                                <ArrowUpRight size={14} />
                                {restockingId === item.id ? '...' : '+10'}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              {/* Live Audit Activity */}
              <section className="dash-card">
                <div className="card-header">
                  <div className="card-title">
                    <h2>Live Audit Activity</h2>
                    <p>Recent inventory and user actions recorded in the audit trail</p>
                  </div>
                </div>
                <div className="activity-list">
                  {(summary?.recentActivity ?? []).slice(0, 6).map((act) => (
                    <div className="activity-item" key={act.id}>
                      <span className="activity-dot" />
                      <div className="activity-body">
                        <p>
                          <strong>{act.user_name}</strong> {formatActionLabel(act.action)}
                        </p>
                        <span>{formatRelativeTime(act.created_at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* Start Stock Take Modal */}
      {showNewSessionModal && (
        <div className="modal-backdrop" onClick={() => setShowNewSessionModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Start Stock-Taking Session</h3>
              <button type="button" className="icon-btn" onClick={() => setShowNewSessionModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateSession}>
              <div className="field">
                <label>Session Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Q1 Full Warehouse Count"
                  value={sessionTitle}
                  onChange={(e) => setSessionTitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label>Category Scope</label>
                <select value={sessionCategory} onChange={(e) => setSessionCategory(e.target.value)}>
                  <option value="">All Categories</option>
                  {(summary?.categoryBreakdown ?? []).map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.category} ({c.skuCount} SKUs)
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Notes (optional)</label>
                <textarea
                  rows={2}
                  placeholder="Shift instructions or location focus..."
                  value={sessionNotes}
                  onChange={(e) => setSessionNotes(e.target.value)}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowNewSessionModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-teal">
                  Launch Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Add Product Modal */}
      {showNewProductModal && (
        <div className="modal-backdrop" onClick={() => setShowNewProductModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Quick Add Product</h3>
              <button type="button" className="icon-btn" onClick={() => setShowNewProductModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleCreateProduct}>
              <div className="form-grid">
                <div className="field">
                  <label>SKU</label>
                  <input
                    type="text"
                    required
                    placeholder="ELC-1099"
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Category</label>
                  <input
                    type="text"
                    required
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                  />
                </div>
              </div>
              <div className="field">
                <label>Product Name</label>
                <input
                  type="text"
                  required
                  placeholder="Portable Thermal Printer"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                />
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Unit Cost ({currency.symbol})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={prodCost}
                    onChange={(e) => setProdCost(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Opening Qty</label>
                  <input type="number" min="0" value={prodQty} onChange={(e) => setProdQty(e.target.value)} />
                </div>
              </div>
              <div className="form-grid">
                <div className="field">
                  <label>Low-Stock Threshold</label>
                  <input
                    type="number"
                    min="0"
                    value={prodThreshold}
                    onChange={(e) => setProdThreshold(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Unit / Location</label>
                  <input
                    type="text"
                    value={prodLocation}
                    onChange={(e) => setProdLocation(e.target.value)}
                    placeholder="Aisle A - Bin 3"
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowNewProductModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-teal">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Command Palette (Ctrl+K) */}
      {showCmdPalette && (
        <div className="modal-backdrop" onClick={() => setShowCmdPalette(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header" style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Command size={17} color="#00c4df" />
                <h3>Quick Commands</h3>
              </div>
              <button type="button" className="icon-btn" onClick={() => setShowCmdPalette(false)}>
                <X size={16} />
              </button>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <input
                type="text"
                autoFocus
                placeholder="Type an action or page..."
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
              />
            </div>
            <div className="cmd-list">
              {[
                {
                  label: 'Start a new Stock-Taking Session',
                  icon: Plus,
                  run: () => setShowNewSessionModal(true),
                },
                {
                  label: 'Quick Add a Product SKU',
                  icon: Package,
                  run: () => setShowNewProductModal(true),
                },
                {
                  label: `Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`,
                  icon: theme === 'light' ? Moon : Sun,
                  run: () => setTheme((t) => (t === 'light' ? 'dark' : 'light')),
                },
                {
                  label: 'Refresh Dashboard Metrics',
                  icon: RefreshCw,
                  run: () => loadSummary(true),
                },
              ]
                .filter((c) => c.label.toLowerCase().includes(cmdQuery.toLowerCase()))
                .map((cmd) => {
                  const Icon = cmd.icon;
                  return (
                    <button
                      key={cmd.label}
                      type="button"
                      className="cmd-item"
                      onClick={() => {
                        setShowCmdPalette(false);
                        setCmdQuery('');
                        cmd.run();
                      }}
                    >
                      <Icon size={16} />
                      <span>{cmd.label}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item${t.type === 'error' ? ' error' : ''}`}>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
