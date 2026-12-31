import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { KIN_LOGO, FALLBACK_BANNERS } from '../constants/brand';
import { Banniere, getBannieres, getLogoUrl } from '../services/medias';
import { readString, writeString } from '../services/storage';

export type ThemeName = 'clair' | 'sombre';

type AppContextValue = {
  ready: boolean;
  theme: ThemeName;
  isDark: boolean;
  setTheme: (theme: ThemeName) => void;
  logoUrl: string;
  bannieres: Banniere[];
  fallbackBanners: string[];
  refreshMedias: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [theme, setThemeState] = useState<ThemeName>('clair');
  const [logoUrl, setLogoUrl] = useState<string>(KIN_LOGO);
  const [bannieres, setBannieres] = useState<Banniere[]>([]);

  useEffect(() => {
    const stored = readString('kin-friperie:theme');
    const initial: ThemeName = stored === 'sombre' ? 'sombre' : 'clair';
    setThemeState(initial);
    document.documentElement.dataset.theme = initial;
    setReady(true);
  }, []);

  const refreshMedias = useCallback(async () => {
    const [logo, affiches] = await Promise.all([getLogoUrl(), getBannieres()]);
    if (logo) setLogoUrl(logo);
    setBannieres(affiches);
  }, []);

  useEffect(() => {
    refreshMedias();
  }, [refreshMedias]);

  const setTheme = useCallback((next: ThemeName) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    writeString('kin-friperie:theme', next);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      theme,
      isDark: theme === 'sombre',
      setTheme,
      logoUrl,
      bannieres,
      fallbackBanners: FALLBACK_BANNERS,
      refreshMedias,
    }),
    [ready, theme, setTheme, logoUrl, bannieres, refreshMedias],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp doit être utilisé dans <AppProvider>.");
  return context;
}
