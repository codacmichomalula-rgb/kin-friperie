import { supabase } from './supabase';

export interface Favori {
  id: string;
  produit_id: string;
  date_ajout: string;
  produit: {
    id: string;
    nom: string;
    prix: number;
    image_principale: string | null;
    stock: number;
    description: string | null;
    tailles?: string[];
    pointures?: string[];
  } | null;
}

export const favorisService = {
  async getFavoris(clientId: string): Promise<Favori[]> {
    const { data, error } = await supabase
      .from('favoris')
      .select(`
        id,
        produit_id,
        date_ajout,
        produits: produit_id (id, nom, prix, image_principale, stock, description, tailles, pointures)
      `)
      .eq('client_id', clientId)
      .order('date_ajout', { ascending: false });

    if (error) {
      console.error('getFavoris:', error.message);
      return [];
    }

    return (data || [])
      .map((row: any) => {
        const produit = Array.isArray(row.produits) ? row.produits[0] : row.produits;
        return {
          id: row.id,
          produit_id: row.produit_id,
          date_ajout: row.date_ajout,
          produit: produit || null,
        };
      })
      .filter((favori: Favori) => favori.produit);
  },

  async isFavori(clientId: string, produitId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from('favoris')
      .select('id')
      .eq('client_id', clientId)
      .eq('produit_id', produitId)
      .maybeSingle();

    if (error) {
      console.error('isFavori:', error.message);
      return false;
    }
    return Boolean(data);
  },

  async toggleFavori(clientId: string, produitId: string): Promise<boolean> {
    const exists = await this.isFavori(clientId, produitId);

    if (exists) {
      const { error } = await supabase
        .from('favoris')
        .delete()
        .eq('client_id', clientId)
        .eq('produit_id', produitId);
      if (error) {
        console.error('toggleFavori delete:', error.message);
        return exists;
      }
      return false;
    }

    const { error } = await supabase
      .from('favoris')
      .insert({ client_id: clientId, produit_id: produitId });
    if (error) {
      console.error('toggleFavori insert:', error.message);
      return exists;
    }
    return true;
  },

  async removeFavori(clientId: string, produitId: string) {
    const { error } = await supabase
      .from('favoris')
      .delete()
      .eq('client_id', clientId)
      .eq('produit_id', produitId);
    if (error) console.error('removeFavori:', error.message);
  },
};
