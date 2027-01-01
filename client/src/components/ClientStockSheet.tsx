import { formatMoney, type CurrencyConfig } from '../currency';

export interface ClientStockSheetRow {
  id: string | number;
  name: string;
  quantity: number;
  unitPrice: number;
}

interface ClientStockSheetProps {
  title: string;
  subtitle?: string;
  rows: ClientStockSheetRow[];
  currency: CurrencyConfig;
  printOnly?: boolean;
}

function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0);
}

export function ClientStockSheet({
  title,
  subtitle,
  rows,
  currency,
  printOnly = false,
}: ClientStockSheetProps) {
  const grandTotal = rows.reduce((sum, r) => sum + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0);

  return (
    <section className={`client-sheet-wrap${printOnly ? ' print-only-sheet' : ''}`}>
      <div className="client-sheet-header">
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table className="client-sheet-table">
          <thead>
            <tr>
              <th>Product</th>
              <th className="col-center">Quantity</th>
              <th className="col-right">Unit Price</th>
              <th className="col-right">Expected Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const qty = Number(row.quantity) || 0;
              const price = Number(row.unitPrice) || 0;
              const lineTotal = qty * price;
              return (
                <tr key={row.id}>
                  <td className="col-name">{row.name}</td>
                  <td className="col-center">{qty}</td>
                  <td className="col-right">{formatMoney(price, currency)}</td>
                  <td className="col-right">{formatNumber(lineTotal)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="client-sheet-total-row">
              <td className="total-label">Expected Amount</td>
              <td className="total-spacer" colSpan={2} />
              <td className="total-highlight">{formatMoney(grandTotal, currency)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  );
}
