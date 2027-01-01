import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { fetchAuditLogsApi, type AuditLogRow } from '../api';

interface AuditTrailViewProps {
  onToast: (message: string, type?: 'info' | 'error') => void;
}

export function AuditTrailView({ onToast }: AuditTrailViewProps) {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setLoading(true);
    fetchAuditLogsApi(150, actionFilter)
      .then((res) => setLogs(res.logs))
      .catch((err) => onToast(err instanceof Error ? err.message : 'Failed to load audit trail', 'error'))
      .finally(() => setLoading(false));
  }, [actionFilter]);

  const filtered = useMemo(() => {
    if (!query.trim()) return logs;
    const q = query.toLowerCase();
    return logs.filter(
      (l) =>
        l.user_name.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        (l.details ?? '').toLowerCase().includes(q)
    );
  }, [logs, query]);

  return (
    <>
      <div className="sessions-toolbar">
        <div className="sessions-filters">
          <div className="search-input-wrap">
            <Search size={15} />
            <input
              type="text"
              placeholder="Filter by user, action, or details..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: 12,
              border: '1.5px solid var(--border-subtle)',
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: 13.5,
            }}
          >
            <option value="">All Actions</option>
            <option value="USER_LOGIN">User Login</option>
            <option value="USER_REGISTER">User Register</option>
            <option value="USER_CREATE">User Create</option>
            <option value="USER_UPDATE">User Update</option>
            <option value="PRODUCT_CREATE">Product Create</option>
            <option value="PRODUCT_UPDATE">Product Update</option>
            <option value="PRODUCT_IMPORT">Product Import</option>
            <option value="STOCK_ADJUST">Stock Adjust</option>
            <option value="SESSION_START">Session Start</option>
            <option value="COUNT_RECORD">Count Record</option>
            <option value="SESSION_COMPLETE">Session Complete</option>
          </select>
        </div>
      </div>

      <section className="dash-card">
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading audit logs...</p>
        ) : filtered.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No audit entries match your filter.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="sessions-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td style={{ fontSize: 12.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {new Date(l.created_at.endsWith('Z') ? l.created_at : `${l.created_at}Z`).toLocaleString()}
                    </td>
                    <td>
                      <strong>{l.user_name}</strong>
                    </td>
                    <td>
                      <span className="status-pill in_progress">{l.action}</span>
                    </td>
                    <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {l.entity_type}
                      {l.entity_id ? ` #${l.entity_id}` : ''}
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 340, wordBreak: 'break-word' }}>
                      {l.details || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
