import { supabase, supabasePublic } from './supabase';

export interface Commune {
  id: string;
  nom: string;
  frais_livraison: number;
}

export const communeService = {
  async getCommunes(): Promise<Commune[]> {
    try {
      const { data, error } = await supabasePublic
        .from('communes')
        .select('id, nom, frais_livraison')
        .order('nom');
      if (error) throw error;
      return (data || []).map((commune: any) => ({
        ...commune,
        frais_livraison: Number(commune.frais_livraison) || 0,
      }));
    } catch (error: any) {
      console.error('getCommunes:', error.message);
      return [];
    }
  },

  async getCommunesGestion(): Promise<Commune[]> {
    const { data, error } = await supabase
      .from('communes')
      .select('id, nom, frais_livraison')
      .order('nom');
    if (error) throw error;
    return (data || []).map((commune: any) => ({
      ...commune,
      frais_livraison: Number(commune.frais_livraison) || 0,
    }));
  },

  async updateFraisLivraison(communeId: string, frais: number): Promise<boolean> {
    if (!Number.isFinite(frais) || frais < 0) {
      throw new Error('Le prix de livraison doit être un nombre positif ou zéro.');
    }
    const { error } = await supabase
      .from('communes')
      .update({ frais_livraison: frais })
      .eq('id', communeId);
    if (error) throw error;
    return true;
  },
};
