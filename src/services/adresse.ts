import { supabase } from './supabase';

export interface AdresseLivraison {
  id: string;
  client_id: string;
  intitule: string;
  avenue: string;
  numero: string;
  quartier: string;
  commune: string;
  reference: string;
  telephone?: string;
  est_principale: boolean;
  created_at?: string;
}

export type AdresseLivraisonInput = Omit<
  AdresseLivraison,
  'id' | 'client_id' | 'est_principale' | 'created_at'
>;

export const adresseService = {
  async getAdresses(clientId: string): Promise<AdresseLivraison[]> {
    try {
      const { data, error } = await supabase
        .from('adresses_livraison')
        .select('*')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((adresse: any) => ({
        ...adresse,
        est_principale: Boolean(adresse.est_principale),
      }));
    } catch (error: any) {
      console.error('getAdresses:', error.message);
      return [];
    }
  },

  async ajouterAdresse(
    clientId: string,
    input: AdresseLivraisonInput,
  ): Promise<AdresseLivraison | null> {
    try {
      const { count, error: countError } = await supabase
        .from('adresses_livraison')
        .select('id', { count: 'exact', head: true })
        .eq('client_id', clientId);
      if (countError) throw countError;

      const premiere = (count || 0) === 0;
      const { data, error } = await supabase
        .from('adresses_livraison')
        .insert({
          client_id: clientId,
          ...input,
          est_principale: premiere,
        })
        .select()
        .single();
      if (error) throw error;
      return data as AdresseLivraison;
    } catch (error: any) {
      console.error('ajouterAdresse:', error.message);
      return null;
    }
  },

  async modifierAdresse(id: string, input: AdresseLivraisonInput): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('adresses_livraison')
        .update(input)
        .eq('id', id);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('modifierAdresse:', error.message);
      return false;
    }
  },

  async supprimerAdresse(id: string): Promise<boolean> {
    try {
      const { error } = await supabase.from('adresses_livraison').delete().eq('id', id);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('supprimerAdresse:', error.message);
      return false;
    }
  },

  async definirPrincipale(id: string, clientId: string): Promise<boolean> {
    try {
      await supabase
        .from('adresses_livraison')
        .update({ est_principale: false })
        .eq('client_id', clientId);
      const { error } = await supabase
        .from('adresses_livraison')
        .update({ est_principale: true })
        .eq('id', id);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('definirPrincipale:', error.message);
      return false;
    }
  },
};
