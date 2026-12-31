import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { supabase } from '../services/supabase';
import { authService } from '../services/auth';
import { panierService } from '../services/panier';

interface PanierContextValue {
  cartCount: number;
  isClient: boolean;
  addToCart: (produit: any, quantite?: number, variante?: string) => Promise<boolean>;
  refreshCart: (utilisateur?: any) => Promise<void>;
}

const PanierContext = createContext<PanierContextValue>({
  cartCount: 0,
  isClient: false,
  addToCart: async () => false,
  refreshCart: async () => {},
});

export function PanierProvider({ children }: { children: React.ReactNode }) {
  const [cartCount, setCartCount] = useState(0);
  const [isClient, setIsClient] = useState(false);

  const refreshCart = useCallback(async (utilisateur?: any) => {
    const user = utilisateur ?? (await authService.getCurrentUser());
    if (user && user.role === 'client') {
      setIsClient(true);
      const count = await panierService.getPanierCount(user.id);
      setCartCount(count);
    } else {
      setIsClient(false);
      const local = panierService.getLocalCart();
      setCartCount(local.reduce((sum, item) => sum + item.quantite, 0));
    }
  }, []);

  useEffect(() => {
    let actif = true;

    void (async () => {
      const user = await authService.getCurrentUser();
      if (!actif) return;
      if (user && user.role === 'client') {
        await panierService.mergeLocalCart(user.id);
      }
      await refreshCart(user ?? undefined);
    })();

    const { data } = supabase.auth.onAuthStateChange(() => {
      void (async () => {
        const user = await authService.getCurrentUser();
        if (user && user.role === 'client') {
          await panierService.mergeLocalCart(user.id);
        }
        await refreshCart(user ?? undefined);
      })();
    });

    return () => {
      actif = false;
      data.subscription.unsubscribe();
    };
  }, [refreshCart]);

  const addToCart = useCallback(
    async (produit: any, quantite = 1, variante = '') => {
      const enLocal = {
        id: produit.id,
        nom: produit.nom || 'Produit',
        prix: Number(produit.prix || 0),
        image: produit.image_principale || '',
        quantite,
        variante,
      };
      try {
        const user = await authService.getCurrentUser();
        if (user && user.role === 'client') {
          const ok = await panierService.addToPanier(
            user.id,
            produit.id,
            Number(produit.prix || 0),
            quantite,
            variante,
          );
          await refreshCart();
          if (ok) return true;

          panierService.addLocalItem(enLocal);
          await refreshCart();
          return false;
        }

        panierService.addLocalItem(enLocal);
        await refreshCart();
        return true;
      } catch (error) {
        console.warn('addToCart', error);
        return false;
      }
    },
    [refreshCart],
  );

  const value = useMemo(
    () => ({ cartCount, isClient, addToCart, refreshCart }),
    [cartCount, isClient, addToCart, refreshCart],
  );

  return <PanierContext.Provider value={value}>{children}</PanierContext.Provider>;
}

export function usePanier() {
  return useContext(PanierContext);
}
