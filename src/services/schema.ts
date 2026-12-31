import { supabase } from './supabase';

type TableVariante = 'panier_items' | 'commande_items';

function messageIndiqueColonneAbsente(message: string | undefined, code: string | undefined) {
  const texte = `${message || ''} ${code || ''}`.toLowerCase();
  if (!texte.includes('variante')) return false;
  return (
    texte.includes('does not exist') ||
    texte.includes('could not find') ||
    texte.includes('42703') ||
    texte.includes('pgrst204')
  );
}

async function detecterVariante(table: TableVariante): Promise<boolean> {
  const { error } = await supabase.from(table).select('variante').limit(1);
  if (!error) return true;
  if (messageIndiqueColonneAbsente(error.message, error.code)) return false;
  return true;
}

let variantePanier: Promise<boolean> | null = null;
let varianteCommande: Promise<boolean> | null = null;

export const schemaCapabilities = {
  panierVariante(): Promise<boolean> {
    if (!variantePanier) variantePanier = detecterVariante('panier_items');
    return variantePanier;
  },
  commandeVariante(): Promise<boolean> {
    if (!varianteCommande) varianteCommande = detecterVariante('commande_items');
    return varianteCommande;
  },
  reset() {
    variantePanier = null;
    varianteCommande = null;
  },
};
