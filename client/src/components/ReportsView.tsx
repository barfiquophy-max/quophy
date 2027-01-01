import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import {
  downloadFileApi,
  downloadSessionCsvApi,
  fetchSessionsApi,
  type StockSessionSummary,
} from '../api';

interface ReportsViewProps {
  onToast: (message: string, type?: 'info' | 'error') => void;
}

export function ReportsView({ onToast }: ReportsViewProps) {
  const [sessions, setSessions] = useState<StockSessionSummary[]>([]);

  useEffect(() => {
    fetchSessionsApi()
      .then((res) => setSessions(res.sessions))
      .catch(() => {});
  }, []);

  return (
    <>
      <section className="kpi-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        <div className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <FileSpreadsheet size={28} color="#00c4df" />
          <h3 style={{ fontSize: 16.5 }}>Full Inventory Excel Workbook</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', flex: 1 }}>
            Formatted <code>.xlsx</code> report with SKUs, unit costs, on-hand quantities, and total valuation.
          </p>
          <button
            type="button"
            className="btn-teal"
            onClick={() =>
              downloadFileApi('/api/products/export.xlsx', 'quophy-inventory-catalog.xlsx')
                .then(() => onToast('Downloaded Excel catalog'))
                .catch((e) => onToast(e.message, 'error'))
            }
          >
            <Download size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
            Export .XLSX
          </button>
        </div>

        <div className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Download size={28} color="#10b981" />
          <h3 style={{ fontSize: 16.5 }}>Low-Stock Reorder Sheet (CSV)</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', flex: 1 }}>
            Ready-to-order CSV containing only products currently at or below their low-stock threshold.
          </p>
          <button
            type="button"
            className="btn-teal"
            onClick={() =>
              downloadFileApi('/api/products/export.csv?lowStock=true', 'low-stock-reorder.csv')
                .then(() => onToast('Downloaded low-stock reorder CSV'))
                .catch((e) => onToast(e.message, 'error'))
            }
          >
            <Download size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
            Export Reorder CSV
          </button>
        </div>

        <div className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Printer size={28} color="#6366f1" />
          <h3 style={{ fontSize: 16.5 }}>Printable Summary Report</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', flex: 1 }}>
            Print this reports page or any open Stock-Taking counting sheet cleanly to paper or PDF.
          </p>
          <button type="button" className="btn-outline-action" onClick={() => window.print()}>
            <Printer size={14} />
            Print / Save as PDF
          </button>
        </div>
      </section>

      <section className="dash-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Stock-Taking Variance Reports</h2>
            <p>Download per-session expected vs. counted variance reports as CSV</p>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="sessions-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Session Title</th>
                <th>Status</th>
                <th>Progress</th>
                <th>Export</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td>
                    <strong>{s.code}</strong>
                  </td>
                  <td>{s.title}</td>
                  <td>
                    <span className={`status-pill ${s.status}`}>
                      {s.status === 'in_progress'
                        ? 'In Progress'
                        : s.status === 'completed'
                          ? 'Completed'
                          : 'Cancelled'}
                    </span>
                  </td>
                  <td>
                    {s.counted_items} / {s.total_items} SKUs
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-outline-action"
                      onClick={() =>
                        downloadSessionCsvApi(s.id, s.code)
                          .then(() => onToast(`Exported ${s.code} variance CSV`))
                          .catch((e) => onToast(e.message, 'error'))
                      }
                    >
                      <Download size={14} />
                      Variance CSV
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
