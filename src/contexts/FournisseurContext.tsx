import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import { fournisseurService, FournisseurProfil } from '../services/fournisseur';

type FournisseurContextValue = {
  fournisseur: FournisseurProfil | null;
  loading: boolean;
  refresh: () => Promise<FournisseurProfil | null>;
};

const FournisseurContext = createContext<FournisseurContextValue | null>(null);

export function FournisseurProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [fournisseur, setFournisseur] = useState<FournisseurProfil | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setFournisseur(null);
      setLoading(false);
      return null;
    }
    setLoading(true);
    const profil = await fournisseurService.getFournisseurProfile(user.id);
    setFournisseur(profil);
    setLoading(false);
    return profil;
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const surMiseAJour = (event: Event) => {
      const detail = (event as CustomEvent<FournisseurProfil>).detail;
      if (detail?.id) setFournisseur(detail);
    };
    window.addEventListener('fournisseur:updated', surMiseAJour);
    return () => window.removeEventListener('fournisseur:updated', surMiseAJour);
  }, []);

  const value = useMemo(() => ({ fournisseur, loading, refresh }), [fournisseur, loading, refresh]);

  return <FournisseurContext.Provider value={value}>{children}</FournisseurContext.Provider>;
}

export function useFournisseur() {
  const context = useContext(FournisseurContext);
  if (!context) throw new Error('useFournisseur doit être utilisé dans <FournisseurProvider>.');
  return context;
}
