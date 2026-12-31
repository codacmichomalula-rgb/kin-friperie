import { supabase, supabasePublic } from './supabase';

export type CibleSignalement = 'utilisateur' | 'produit' | 'message';

export const MOTIFS_SIGNALEMENT = [
  'Contenu haineux ou discriminant',
  'Harcèlement ou intimidation',
  'Contenu sexuel ou nudité',
  'Violence ou danger',
  'Arnaque, spam ou fraude',
  'Produit interdit ou illégal',
  'Autre',
] as const;

export interface OptionsSignalement {
  signalePar: string;
  cibleType: CibleSignalement;
  cibleId: string;
  motif: string;
  details?: string;
}

export const moderationService = {
  async signaler(options: OptionsSignalement): Promise<boolean> {
    try {
      const { error } = await supabase.from('signalements').insert({
        signale_par: options.signalePar,
        cible_type: options.cibleType,
        cible_id: options.cibleId,
        motif: options.motif,
        details: options.details?.trim() ? options.details.trim() : null,
      });
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('signaler:', error.message);
      return false;
    }
  },

  async bloquer(bloqueurId: string, bloqueId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('blocages')
        .upsert(
          { bloqueur_id: bloqueurId, bloque_id: bloqueId },
          { onConflict: 'bloqueur_id,bloque_id', ignoreDuplicates: true },
        );
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('bloquer:', error.message);
      return false;
    }
  },

  async debloquer(bloqueurId: string, bloqueId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('blocages')
        .delete()
        .eq('bloqueur_id', bloqueurId)
        .eq('bloque_id', bloqueId);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('debloquer:', error.message);
      return false;
    }
  },

  async getIdsBloques(bloqueurId: string): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('blocages')
        .select('bloque_id')
        .eq('bloqueur_id', bloqueurId);
      if (error) throw error;
      return (data || []).map((row: any) => row.bloque_id);
    } catch (error: any) {
      console.error('getIdsBloques:', error.message);
      return [];
    }
  },

  async estBloque(bloqueurId: string, bloqueId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('blocages')
        .select('id')
        .eq('bloqueur_id', bloqueurId)
        .eq('bloque_id', bloqueId)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    } catch (error: any) {
      console.error('estBloque:', error.message);
      return false;
    }
  },

  async getFournisseurUserId(fournisseurId: string): Promise<string | null> {
    try {
      const { data, error } = await supabasePublic
        .from('fournisseurs')
        .select('user_id')
        .eq('id', fournisseurId)
        .maybeSingle();
      if (error) throw error;
      return data?.user_id ?? null;
    } catch (error: any) {
      console.error('getFournisseurUserId:', error.message);
      return null;
    }
  },
};
