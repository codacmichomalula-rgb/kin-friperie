import { readString, writeString } from './storage';

export type CurrencyCode = 'USD' | 'FC';

export const CURRENCIES: { code: CurrencyCode; symbol: string; label: string }[] = [
  { code: 'FC', symbol: 'FC', label: 'Franc congolais (FC)' },
  { code: 'USD', symbol: '$', label: 'Dollar américain (USD)' },
];

export const RATES: Record<CurrencyCode, number> = {
  USD: 1,
  FC: 2300,
};

export function toBaseUSD(amount: number, origin: 'USD' | 'FC' = 'USD'): number {
  const value = Number(amount) || 0;
  return origin === 'FC' ? value / RATES.FC : value;
}

export function fromBaseUSD(amount: number, target: CurrencyCode): number {
  return (Number(amount) || 0) * RATES[target];
}

export function formatMontant(
  amount: number,
  target: CurrencyCode,
  origin: 'USD' | 'FC' = 'USD',
): string {
  const usd = toBaseUSD(amount, origin);
  const value = usd * RATES[target];

  if (target === 'FC') {
    return `${new Intl.NumberFormat('fr-FR').format(Math.round(value))} FC`;
  }

  return `${value.toLocaleString('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} $`;
}

const STORAGE_KEY = 'kin-friperie:monnaie';

export const monnaieStorage = {
  get(): CurrencyCode {
    const raw = readString(STORAGE_KEY);
    return raw === 'USD' || raw === 'FC' ? raw : 'FC';
  },
  set(code: CurrencyCode) {
    writeString(STORAGE_KEY, code);
  },
};
