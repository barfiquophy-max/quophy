export interface CurrencyConfig {
  code: string;
  symbol: string;
  label: string;
  excelNumFmt?: string;
}

export const DEFAULT_CURRENCY: CurrencyConfig = {
  code: 'GHS',
  symbol: 'GH₵',
  label: 'Ghana Cedi (GH₵)',
};

export const FALLBACK_CURRENCIES: CurrencyConfig[] = [
  DEFAULT_CURRENCY,
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
  { code: 'NGN', symbol: '₦', label: 'Nigerian Naira (₦)' },
  { code: 'KES', symbol: 'KSh', label: 'Kenyan Shilling (KSh)' },
  { code: 'ZAR', symbol: 'R', label: 'South African Rand (R)' },
];

export function formatMoney(amount: number, currency: CurrencyConfig = DEFAULT_CURRENCY): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const isNeg = safe < 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));
  const spacer = currency.symbol.length > 1 ? ' ' : '';
  return `${isNeg ? '-' : ''}${currency.symbol}${spacer}${formatted}`;
}
