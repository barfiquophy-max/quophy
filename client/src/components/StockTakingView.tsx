import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  XCircle,
} from 'lucide-react';
import {
  cancelSessionApi,
  completeSessionApi,
  downloadSessionCsvApi,
  downloadSessionXlsxApi,
  fetchSessionDetailApi,
  fetchSessionsApi,
  recordCountApi,
  type AuthUser,
  type StockCountItem,
  type StockSessionSummary,
} from '../api';
import { formatMoney, type CurrencyConfig } from '../currency';
import { ClientStockSheet } from './ClientStockSheet';
import '../styles/sessions.css';

interface StockTakingViewProps {
  user: AuthUser;
  currency: CurrencyConfig;
  initialSessionId?: number | null;
  onOpenNewSessionModal: () => void;
  onDataChanged: () => void;
  onToast: (message: string, type?: 'info' | 'error') => void;
  refreshKey: number;
}

export function StockTakingView({
  user,
  currency,
  initialSessionId,
  onOpenNewSessionModal,
  onDataChanged,
  onToast,
  refreshKey,
}: StockTakingViewProps) {
  const [sessions, setSessions] = useState<StockSessionSummary[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'completed' | 'cancelled'>('all');
  const [searchList, setSearchList] = useState('');

  const [selectedId, setSelectedId] = useState<number | null>(initialSessionId ?? null);
  const [detail, setDetail] = useState<StockSessionSummary | null>(null);
  const [items, setItems] = useState<StockCountItem[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [itemFilter, setItemFilter] = useState<'all' | 'uncounted' | 'variance'>('all');
  const [itemSearch, setItemSearch] = useState('');
  const [drafts, setDrafts] = useState<Record<number, { qty: string; reason: string }>>({});
  const [savingProductId, setSavingProductId] = useState<number | null>(null);
  const [savedFlashId, setSavedFlashId] = useState<number | null>(null);

  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [applyAdjustments, setApplyAdjustments] = useState(true);
  const [completing, setCompleting] = useState(false);

  const canCount = user.role !== 'viewer';
  const canApprove = user.role === 'admin' || user.role === 'manager';

  useEffect(() => {
    if (initialSessionId) {
      setSelectedId(initialSessionId);
    }
  }, [initialSessionId]);

  async function loadSessions() {
    setLoadingList(true);
    try {
      const res = await fetchSessionsApi();
      setSessions(res.sessions);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load sessions', 'error');
    } finally {
      setLoadingList(false);
    }
  }

  async function loadDetail(id: number) {
    setLoadingDetail(true);
    try {
      const res = await fetchSessionDetailApi(id);
      setDetail(res.session);
      setItems(res.items);
      const nextDrafts: Record<number, { qty: string; reason: string }> = {};
      for (const it of res.items) {
        nextDrafts[it.product_id] = {
          qty: it.counted_qty !== null ? String(it.counted_qty) : '',
          reason: it.reason || '',
        };
      }
      setDrafts(nextDrafts);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load counting sheet', 'error');
      setSelectedId(null);
    } finally {
      setLoadingDetail(false);
    }
  }

  useEffect(() => {
    loadSessions();
  }, [refreshKey]);

  useEffect(() => {
    if (selectedId !== null) {
      loadDetail(selectedId);
    }
  }, [selectedId]);

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (searchList.trim()) {
        const q = searchList.toLowerCase();
        return s.code.toLowerCase().includes(q) || s.title.toLowerCase().includes(q);
      }
      return true;
    });
  }, [sessions, statusFilter, searchList]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (itemFilter === 'uncounted' && it.counted_qty !== null) return false;
      if (itemFilter === 'variance' && (it.variance_qty === null || it.variance_qty === 0)) return false;
      if (itemSearch.trim()) {
        const q = itemSearch.toLowerCase();
        return (
          it.sku.toLowerCase().includes(q) ||
          it.product_name.toLowerCase().includes(q) ||
          (it.barcode ?? '').toLowerCase().includes(q) ||
          it.location.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, itemFilter, itemSearch]);

  const sheetStats = useMemo(() => {
    const total = items.length;
    const counted = items.filter((i) => i.counted_qty !== null).length;
    const exact = items.filter((i) => i.counted_qty !== null && i.variance_qty === 0).length;
    const withVariance = items.filter((i) => i.variance_qty !== null && i.variance_qty !== 0).length;
    const netVarianceVal = items.reduce((acc, i) => acc + (i.variance_value ?? 0), 0);
    return { total, counted, exact, withVariance, netVarianceVal };
  }, [items]);

  async function saveRow(productId: number, overrideQty?: number) {
    if (!detail || detail.status !== 'in_progress' || !canCount) return;
    const draft = drafts[productId];
    const rawQty = overrideQty !== undefined ? overrideQty : Number(draft?.qty);
    if (Number.isNaN(rawQty) || rawQty < 0) {
      onToast('Enter a valid non-negative quantity', 'error');
      return;
    }

    setSavingProductId(productId);
    try {
      const res = await recordCountApi(detail.id, productId, rawQty, draft?.reason ?? '');
      setItems((prev) =>
        prev.map((it) =>
          it.product_id === productId
            ? {
                ...it,
                counted_qty: res.item.counted_qty,
                variance_qty: res.item.variance_qty,
                variance_value: res.item.variance_value,
                reason: res.item.reason,
                counted_by_name: user.name,
              }
            : it
        )
      );
      setDrafts((prev) => ({
        ...prev,
        [productId]: { qty: String(rawQty), reason: draft?.reason ?? '' },
      }));
      setSavedFlashId(productId);
      window.setTimeout(() => {
        setSavedFlashId((curr) => (curr === productId ? null : curr));
      }, 1500);
      onDataChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save count', 'error');
    } finally {
      setSavingProductId(null);
    }
  }

  async function handleCompleteSession() {
    if (!detail) return;
    setCompleting(true);
    try {
      await completeSessionApi(detail.id, applyAdjustments);
      onToast(
        applyAdjustments
          ? `Session ${detail.code} approved & inventory quantities updated`
          : `Session ${detail.code} marked completed`
      );
      setShowCompleteModal(false);
      await loadDetail(detail.id);
      await loadSessions();
      onDataChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to complete session', 'error');
    } finally {
      setCompleting(false);
    }
  }

  async function handleCancelSession() {
    if (!detail) return;
    try {
      await cancelSessionApi(detail.id);
      onToast(`Session ${detail.code} cancelled`);
      await loadDetail(detail.id);
      await loadSessions();
      onDataChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to cancel session', 'error');
    }
  }

  async function handleExportCsv() {
    if (!detail) return;
    try {
      await downloadSessionCsvApi(detail.id, detail.code);
      onToast(`Exported ${detail.code}-variance-report.csv`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Export failed', 'error');
    }
  }

  async function handleExportXlsx() {
    if (!detail) return;
    try {
      await downloadSessionXlsxApi(detail.id, detail.code);
      onToast(`Exported ${detail.code}-client-stock-sheet.xlsx`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Export failed', 'error');
    }
  }

  /* ================= DETAIL: LIVE COUNTING SHEET ================= */
  if (selectedId !== null && detail) {
    const isOpen = detail.status === 'in_progress';
    const pct = sheetStats.total > 0 ? Math.round((sheetStats.counted / sheetStats.total) * 100) : 0;

    return (
      <>
        <div className="sheet-header no-print">
          <div className="sheet-title-group">
            <button
              type="button"
              className="back-btn"
              onClick={() => {
                setSelectedId(null);
                loadSessions();
              }}
            >
              <ArrowLeft size={15} />
              Sessions
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="session-code">{detail.code}</span>
                <span className={`status-pill ${detail.status}`}>
                  {detail.status === 'in_progress'
                    ? 'In Progress'
                    : detail.status === 'completed'
                      ? 'Completed'
                      : 'Cancelled'}
                </span>
              </div>
              <h2 style={{ fontSize: 21, fontWeight: 700, marginTop: 2 }}>{detail.title}</h2>
            </div>
          </div>

          <div className="sheet-actions">
            <button type="button" className="btn-outline-action" onClick={handleExportXlsx}>
              <FileSpreadsheet size={15} />
              Export Excel
            </button>
            <button type="button" className="btn-outline-action" onClick={handleExportCsv}>
              <Download size={15} />
              Export CSV
            </button>
            <button type="button" className="btn-outline-action" onClick={() => window.print()}>
              <Printer size={15} />
              Print Report
            </button>
            {isOpen && canApprove && (
              <>
                <button type="button" className="btn-danger-soft" onClick={handleCancelSession}>
                  <XCircle size={15} />
                  Cancel
                </button>
                <button type="button" className="btn-primary-glow" onClick={() => setShowCompleteModal(true)}>
                  <CheckCircle2 size={16} />
                  Approve &amp; Apply
                </button>
              </>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <section className="kpi-grid no-print">
          <div className="kpi-card">
            <span className="kpi-label">Counted Progress</span>
            <span className="kpi-value">
              {sheetStats.counted}/{sheetStats.total}
            </span>
            <div className="bar-track" style={{ height: 7 }}>
              <div className="bar-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Exact Matches</span>
            <span className="kpi-value">{sheetStats.exact}</span>
            <span className="kpi-sub">Zero discrepancy SKUs</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Items with Variance</span>
            <span className="kpi-value">{sheetStats.withVariance}</span>
            <span className="kpi-sub">Require review or reason</span>
          </div>
          <div className="kpi-card">
            <span className="kpi-label">Net Variance Value</span>
            <span
              className="kpi-value"
              style={{
                color:
                  sheetStats.netVarianceVal < 0
                    ? 'var(--danger)'
                    : sheetStats.netVarianceVal > 0
                      ? 'var(--success)'
                      : 'var(--text-primary)',
              }}
            >
              {sheetStats.netVarianceVal > 0 ? '+' : ''}
              {formatMoney(sheetStats.netVarianceVal, currency)}
            </span>
            <span className="kpi-sub">At unit cost valuation</span>
          </div>
        </section>

        {/* Filter & Counting Sheet Table */}
        <section className="dash-card no-print">
          <div className="sessions-toolbar" style={{ marginBottom: 16 }}>
            <div className="sessions-filters">
              <div className="search-input-wrap">
                <Search size={15} />
                <input
                  type="text"
                  placeholder="Search SKU, product, barcode, or location..."
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                />
              </div>
              <div className="segmented-toggle">
                <button
                  type="button"
                  className={`segmented-btn${itemFilter === 'all' ? ' active' : ''}`}
                  onClick={() => setItemFilter('all')}
                >
                  All ({items.length})
                </button>
                <button
                  type="button"
                  className={`segmented-btn${itemFilter === 'uncounted' ? ' active' : ''}`}
                  onClick={() => setItemFilter('uncounted')}
                >
                  Uncounted ({sheetStats.total - sheetStats.counted})
                </button>
                <button
                  type="button"
                  className={`segmented-btn${itemFilter === 'variance' ? ' active' : ''}`}
                  onClick={() => setItemFilter('variance')}
                >
                  Variances ({sheetStats.withVariance})
                </button>
              </div>
            </div>
          </div>

          {loadingDetail ? (
            <p style={{ color: 'var(--text-muted)' }}>Loading counting sheet...</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="counting-table">
                <thead>
                  <tr>
                    <th>SKU &amp; Product</th>
                    <th>Location</th>
                    <th>Expected</th>
                    <th>Counted Qty</th>
                    <th>Variance</th>
                    <th>Reason / Notes</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((it) => {
                    const draft = drafts[it.product_id] ?? { qty: '', reason: '' };
                    const numDraft = draft.qty === '' ? null : Number(draft.qty);
                    const liveVarQty = numDraft !== null && !Number.isNaN(numDraft) ? numDraft - it.expected_qty : null;
                    const liveVarVal = liveVarQty !== null ? liveVarQty * it.unit_cost : null;
                    const varClass =
                      liveVarQty === null || liveVarQty === 0 ? 'zero' : liveVarQty < 0 ? 'neg' : 'pos';
                    const isDirty =
                      draft.qty !== (it.counted_qty !== null ? String(it.counted_qty) : '') ||
                      draft.reason !== (it.reason || '');

                    return (
                      <tr key={it.product_id}>
                        <td>
                          <strong>{it.product_name}</strong>
                          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                            {it.sku} • {it.category}
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>{it.location || '—'}</td>
                        <td>
                          <strong>{it.expected_qty}</strong>{' '}
                          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{it.unit}</span>
                        </td>
                        <td>
                          <div className="qty-stepper">
                            <button
                              type="button"
                              className="step-btn"
                              disabled={!isOpen || !canCount}
                              onClick={() => {
                                const current = draft.qty === '' ? it.expected_qty : Number(draft.qty);
                                const next = Math.max(0, current - 1);
                                setDrafts((p) => ({ ...p, [it.product_id]: { ...draft, qty: String(next) } }));
                              }}
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min="0"
                              step="any"
                              className="qty-input"
                              disabled={!isOpen || !canCount}
                              placeholder="—"
                              value={draft.qty}
                              onChange={(e) =>
                                setDrafts((p) => ({ ...p, [it.product_id]: { ...draft, qty: e.target.value } }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveRow(it.product_id);
                              }}
                            />
                            <button
                              type="button"
                              className="step-btn"
                              disabled={!isOpen || !canCount}
                              onClick={() => {
                                const current = draft.qty === '' ? it.expected_qty : Number(draft.qty);
                                const next = current + 1;
                                setDrafts((p) => ({ ...p, [it.product_id]: { ...draft, qty: String(next) } }));
                              }}
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td>
                          {liveVarQty === null ? (
                            <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Pending</span>
                          ) : (
                            <span className={`variance-chip ${varClass}`}>
                              {liveVarQty > 0 ? '+' : ''}
                              {liveVarQty} ({liveVarVal !== null && liveVarVal > 0 ? '+' : ''}
                              {formatMoney(liveVarVal ?? 0, currency)})
                            </span>
                          )}
                        </td>
                        <td>
                          <input
                            type="text"
                            className="reason-input"
                            disabled={!isOpen || !canCount}
                            placeholder={liveVarQty && liveVarQty !== 0 ? 'Add variance reason...' : 'Optional note'}
                            value={draft.reason}
                            onChange={(e) =>
                              setDrafts((p) => ({ ...p, [it.product_id]: { ...draft, reason: e.target.value } }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveRow(it.product_id);
                            }}
                          />
                        </td>
                        <td>
                          {!isOpen || !canCount ? (
                            it.counted_qty !== null ? (
                              <span className="saved-tag">
                                <Check size={14} /> Counted
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Skipped</span>
                            )
                          ) : savedFlashId === it.product_id ? (
                            <span className="saved-tag">
                              <Check size={14} /> Saved
                            </span>
                          ) : isDirty && draft.qty !== '' ? (
                            <button
                              type="button"
                              className="btn-save-row"
                              disabled={savingProductId === it.product_id}
                              onClick={() => saveRow(it.product_id)}
                            >
                              {savingProductId === it.product_id ? '...' : 'Save'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn-match"
                              disabled={savingProductId === it.product_id}
                              onClick={() => saveRow(it.product_id, it.expected_qty)}
                            >
                              Match ({it.expected_qty})
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <ClientStockSheet
          printOnly
          title={`${detail.code} — ${detail.title}`}
          subtitle={`Stock-Taking Client Sheet (${currency.label})`}
          currency={currency}
          rows={items.map((it) => ({
            id: it.product_id,
            name: it.product_name,
            quantity: it.counted_qty ?? it.expected_qty,
            unitPrice: it.unit_cost,
          }))}
        />

        {/* Approve & Complete Confirmation Modal */}
        {showCompleteModal && (
          <div className="modal-backdrop" onClick={() => setShowCompleteModal(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>Approve &amp; Complete {detail.code}</h3>
              </div>
              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
                You have counted <strong>{sheetStats.counted}</strong> of <strong>{sheetStats.total}</strong> SKUs with
                a net variance of <strong>{formatMoney(sheetStats.netVarianceVal, currency)}</strong>.
              </p>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-surface-elevated)',
                  fontSize: 13.5,
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={applyAdjustments}
                  onChange={(e) => setApplyAdjustments(e.target.checked)}
                />
                <span>Apply counted quantities to live inventory stock</span>
              </label>
              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowCompleteModal(false)}>
                  Cancel
                </button>
                <button type="button" className="btn-teal" disabled={completing} onClick={handleCompleteSession}>
                  {completing ? 'Finalizing...' : 'Confirm & Complete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  /* ================= SESSIONS LIST VIEW ================= */
  return (
    <>
      <div className="sessions-toolbar">
        <div className="sessions-filters">
          <div className="search-input-wrap">
            <Search size={15} />
            <input
              type="text"
              placeholder="Search sessions by code or title..."
              value={searchList}
              onChange={(e) => setSearchList(e.target.value)}
            />
          </div>
          <div className="segmented-toggle">
            {(['all', 'in_progress', 'completed', 'cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                className={`segmented-btn${statusFilter === st ? ' active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'all'
                  ? 'All'
                  : st === 'in_progress'
                    ? 'In Progress'
                    : st === 'completed'
                      ? 'Completed'
                      : 'Cancelled'}
              </button>
            ))}
          </div>
        </div>

        {canCount && (
          <button type="button" className="btn-primary-glow" onClick={onOpenNewSessionModal}>
            <Plus size={16} />
            New Stock Take
          </button>
        )}
      </div>

      {loadingList ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading stock-taking sessions...</p>
      ) : filteredSessions.length === 0 ? (
        <div className="coming-next-card">
          <ClipboardCheck size={34} color="#00c4df" />
          <h2>No matching stock-taking sessions</h2>
          <p>Start a new cycle count to record expected vs. physical stock and generate variance reports.</p>
          {canCount && (
            <button type="button" className="btn-teal" onClick={onOpenNewSessionModal}>
              Start First Session
            </button>
          )}
        </div>
      ) : (
        <div className="session-cards-grid">
          {filteredSessions.map((s) => {
            const pct = s.total_items > 0 ? Math.round((s.counted_items / s.total_items) * 100) : 0;
            const varClass = s.variance_value < 0 ? 'neg' : s.variance_value > 0 ? 'pos' : 'zero';
            return (
              <div className="session-card" key={s.id} onClick={() => setSelectedId(s.id)}>
                <div className="session-card-head">
                  <div>
                    <div className="session-code">{s.code}</div>
                    <h3>{s.title}</h3>
                  </div>
                  <span className={`status-pill ${s.status}`}>
                    {s.status === 'in_progress'
                      ? 'In Progress'
                      : s.status === 'completed'
                        ? 'Completed'
                        : 'Cancelled'}
                  </span>
                </div>

                <div>
                  <div className="session-meta-row" style={{ marginBottom: 6 }}>
                    <span>
                      Progress: <strong>{s.counted_items}</strong> / {s.total_items} SKUs ({pct}%)
                    </span>
                    <span className={`variance-chip ${varClass}`}>
                      {s.variance_value > 0 ? '+' : ''}
                      {formatMoney(s.variance_value, currency)}
                    </span>
                  </div>
                  <div className="bar-track" style={{ height: 8 }}>
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="session-meta-row">
                  <span>Scope: {s.category_filter || 'All Categories'}</span>
                  <span>By {s.created_by_name}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
