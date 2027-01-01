import type Database from 'better-sqlite3';

export interface CurrencyConfig {
  code: string;
  symbol: string;
  label: string;
  excelNumFmt: string;
}

export const SUPPORTED_CURRENCIES: CurrencyConfig[] = [
  { code: 'GHS', symbol: 'GH₵', label: 'Ghana Cedi (GH₵)', excelNumFmt: '"GH₵ "#,##0.00' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)', excelNumFmt: '"$"#,##0.00' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)', excelNumFmt: '"€"#,##0.00' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)', excelNumFmt: '"£"#,##0.00' },
  { code: 'NGN', symbol: '₦', label: 'Nigerian Naira (₦)', excelNumFmt: '"₦"#,##0.00' },
  { code: 'KES', symbol: 'KSh', label: 'Kenyan Shilling (KSh)', excelNumFmt: '"KSh "#,##0.00' },
  { code: 'ZAR', symbol: 'R', label: 'South African Rand (R)', excelNumFmt: '"R "#,##0.00' },
];

export const DEFAULT_CURRENCY_CODE = 'GHS';

export function getCurrencyByCode(code?: string | null): CurrencyConfig {
  const normalized = (code || DEFAULT_CURRENCY_CODE).toUpperCase();
  return SUPPORTED_CURRENCIES.find((c) => c.code === normalized) ?? SUPPORTED_CURRENCIES[0];
}

export function getActiveCurrency(db: Database.Database): CurrencyConfig {
  const row = db.prepare(`SELECT value FROM app_settings WHERE key = 'currency_code'`).get() as
    | { value: string }
    | undefined;
  return getCurrencyByCode(row?.value);
}
