import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import {
  downloadFileApi,
  downloadSessionCsvApi,
  downloadSessionXlsxApi,
  fetchProductsApi,
  fetchSessionsApi,
  type ProductItem,
  type StockSessionSummary,
} from '../api';
import { type CurrencyConfig } from '../currency';
import { ClientStockSheet } from './ClientStockSheet';

interface ReportsViewProps {
  currency: CurrencyConfig;
  onToast: (message: string, type?: 'info' | 'error') => void;
}

export function ReportsView({ currency, onToast }: ReportsViewProps) {
  const [sessions, setSessions] = useState<StockSessionSummary[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);

  useEffect(() => {
    fetchSessionsApi()
      .then((res) => setSessions(res.sessions))
      .catch(() => {});
    fetchProductsApi()
      .then((res) => setProducts(res.products))
      .catch(() => {});
  }, []);

  return (
    <>
      <section
        className="kpi-grid no-print"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}
      >
        <div className="dash-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <FileSpreadsheet size={28} color="#00c4df" />
          <h3 style={{ fontSize: 16.5 }}>Client Stock Sheet (Excel)</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', flex: 1 }}>
            4-column client stock sheet (Product, Quantity, Unit Price in {currency.symbol}, Expected Total + highlighted Expected Amount) plus a Full Catalog tab.
          </p>
          <button
            type="button"
            className="btn-teal"
            onClick={() =>
              downloadFileApi('/api/products/export.xlsx', 'quophy-inventory-catalog.xlsx')
                .then(() => onToast('Downloaded Excel client stock sheet'))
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
          <h3 style={{ fontSize: 16.5 }}>Printable Client Stock Sheet</h3>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', flex: 1 }}>
            Prints the clean 4-column bordered client sheet below with the highlighted Expected Amount total row.
          </p>
          <button type="button" className="btn-outline-action" onClick={() => window.print()}>
            <Printer size={14} />
            Print / Save as PDF
          </button>
        </div>
      </section>

      <section className="dash-card no-print">
        <div className="card-header">
          <div className="card-title">
            <h2>Stock-Taking Session Reports</h2>
            <p>Download per-session Client Stock Sheets (.XLSX) or Variance Reports (.CSV)</p>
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
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-outline-action"
                        onClick={() =>
                          downloadSessionXlsxApi(s.id, s.code)
                            .then(() => onToast(`Exported ${s.code} client stock sheet (.xlsx)`))
                            .catch((e) => onToast(e.message, 'error'))
                        }
                      >
                        <FileSpreadsheet size={14} />
                        Excel (.XLSX)
                      </button>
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
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ClientStockSheet
        title="Client Stock Sheet Preview"
        subtitle={`Current inventory valuation in ${currency.label} (${products.length} products)`}
        currency={currency}
        rows={products.map((p) => ({
          id: p.id,
          name: p.name,
          quantity: p.quantity_on_hand,
          unitPrice: p.unit_cost,
        }))}
      />
    </>
  );
}
