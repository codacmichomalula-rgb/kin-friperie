import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  CurrencyCode,
  formatMontant,
  monnaieStorage,
} from '../services/monnaie';

interface MonnaieContextValue {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  format: (amount: number, origin?: 'USD' | 'FC') => string;
}

const MonnaieContext = createContext<MonnaieContextValue>({
  currency: 'FC',
  setCurrency: () => {},
  format: (value) => `${value}`,
});

export function MonnaieProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>('FC');

  useEffect(() => {
    setCurrencyState(monnaieStorage.get());
  }, []);

  const setCurrency = (code: CurrencyCode) => {
    setCurrencyState(code);
    monnaieStorage.set(code);
  };

  const format = (amount: number, origin: 'USD' | 'FC' = 'USD') =>
    formatMontant(amount, currency, origin);

  const value = useMemo(
    () => ({ currency, setCurrency, format }),
    [currency],
  );

  return <MonnaieContext.Provider value={value}>{children}</MonnaieContext.Provider>;
}

export function useMonnaie() {
  return useContext(MonnaieContext);
}
