import { supabase } from './supabase';

export interface NotificationItem {
  id: string;
  client_id?: string | null;
  fournisseur_id?: string | null;
  expediteur_id?: string | null;
  commande_id?: string | null;
  conversation_id?: string | null;
  titre: string;
  message: string;
  lu: boolean;
  date_creation: string;
  nombre_produits?: number | null;
}

interface LigneNotification {
  client_id?: string | null;
  fournisseur_id?: string | null;
  expediteur_id?: string | null;
  commande_id?: string | null;
  conversation_id?: string | null;
  titre: string;
  message: string;
  nombre_produits?: number | null;
}

async function enregistrerNotification(ligne: LigneNotification): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc('creer_notification', {
      p_client_id: ligne.client_id ?? null,
      p_fournisseur_id: ligne.fournisseur_id ?? null,
      p_expediteur_id: ligne.expediteur_id ?? null,
      p_commande_id: ligne.commande_id ?? null,
      p_conversation_id: ligne.conversation_id ?? null,
      p_titre: ligne.titre,
      p_message: ligne.message,
      p_nombre_produits: ligne.nombre_produits ?? null,
    });
    if (!error && data) return true;
  } catch {
    // La fonction SQL peut ne pas être installée : on tente l'insertion directe.
  }

  try {
    const { error } = await supabase.from('notifications').insert({
      ...ligne,
      lu: false,
      date_creation: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

async function resoudreUtilisateurBoutique(fournisseurId: string): Promise<string | null> {
  const { data } = await supabase
    .from('fournisseurs')
    .select('user_id')
    .or(`id.eq.${fournisseurId},user_id.eq.${fournisseurId}`)
    .maybeSingle();
  return data?.user_id ?? null;
}

export const notificationsService = {
  async getNotificationsDuClient(clientId: string): Promise<NotificationItem[]> {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('client_id', clientId)
        .order('date_creation', { ascending: false });
      if (error) throw error;
      return (data || []) as NotificationItem[];
    } catch (error: any) {
      console.error('getNotificationsDuClient:', error.message);
      return [];
    }
  },

  async getNonLus(clientId: string): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('client_id', clientId)
        .eq('lu', false);
      if (error) throw error;
      return count || 0;
    } catch (error: any) {
      console.error('getNonLus:', error.message);
      return 0;
    }
  },

  async marquerToutesLues(clientId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ lu: true })
        .eq('client_id', clientId)
        .eq('lu', false);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('marquerToutesLues:', error.message);
      return false;
    }
  },

  async getNotificationsDuFournisseur(
    fournisseurId: string,
    userId?: string,
  ): Promise<NotificationItem[]> {
    try {
      let query = supabase.from('notifications').select('*').order('date_creation', {
        ascending: false,
      });
      if (userId && userId !== fournisseurId) {
        query = query.or(`fournisseur_id.eq.${fournisseurId},fournisseur_id.eq.${userId}`);
      } else {
        query = query.eq('fournisseur_id', fournisseurId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as NotificationItem[];
    } catch (error: any) {
      console.error('getNotificationsDuFournisseur:', error.message);
      return [];
    }
  },

  async getNonLusFournisseur(fournisseurId: string, userId?: string): Promise<number> {
    try {
      let query = supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('lu', false);
      if (userId && userId !== fournisseurId) {
        query = query.or(`fournisseur_id.eq.${fournisseurId},fournisseur_id.eq.${userId}`);
      } else {
        query = query.eq('fournisseur_id', fournisseurId);
      }
      const { count, error } = await query;
      if (error) throw error;
      return count || 0;
    } catch (error: any) {
      console.error('getNonLusFournisseur:', error.message);
      return 0;
    }
  },

  async marquerToutesLuesFournisseur(fournisseurId: string, userId?: string): Promise<boolean> {
    try {
      let query = supabase.from('notifications').update({ lu: true }).eq('lu', false);
      if (userId && userId !== fournisseurId) {
        query = query.or(`fournisseur_id.eq.${fournisseurId},fournisseur_id.eq.${userId}`);
      } else {
        query = query.eq('fournisseur_id', fournisseurId);
      }
      const { error } = await query;
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('marquerToutesLuesFournisseur:', error.message);
      return false;
    }
  },

  async marquerLue(notificationId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ lu: true })
        .eq('id', notificationId)
        .eq('lu', false);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('marquerLue:', error.message);
      return false;
    }
  },

  async notifierFournisseur(input: {
    fournisseur_id: string;
    commande_id?: string | null;
    conversation_id?: string | null;
    titre: string;
    message: string;
    expediteur_id: string;
    nombre_produits: number;
  }): Promise<boolean> {
    return enregistrerNotification({
      fournisseur_id: input.fournisseur_id,
      commande_id: input.commande_id || null,
      conversation_id: input.conversation_id || null,
      expediteur_id: input.expediteur_id,
      nombre_produits: input.nombre_produits,
      titre: input.titre,
      message: input.message,
    });
  },

  async notifierClient(
    clientId: string,
    commandeId: string,
    titre: string,
    message: string,
  ): Promise<boolean> {
    return enregistrerNotification({
      client_id: clientId,
      commande_id: commandeId,
      titre,
      message,
    });
  },

  async notifierMessage(
    conversationId: string,
    expediteurId: string,
    contenu: string,
  ): Promise<boolean> {
    try {
      const { data: conversation, error: conversationError } = await supabase
        .from('conversations')
        .select('id, client_id, fournisseur_id')
        .eq('id', conversationId)
        .maybeSingle();
      if (conversationError) throw conversationError;
      if (!conversation) return false;

      const texte = String(contenu || '').trim();
      const apercu = texte.length > 140 ? `${texte.slice(0, 137)}…` : texte || 'Nouveau message';
      const estDuClient = expediteurId === conversation.client_id;
      let destinataireId: string | null = null;
      let titre = 'Nouveau message';

      if (estDuClient) {
        destinataireId = await resoudreUtilisateurBoutique(conversation.fournisseur_id);
        titre = 'Nouveau message d’un client';
      } else {
        destinataireId = conversation.client_id;
        titre = 'Nouveau message de la boutique';
      }

      if (!destinataireId || destinataireId === expediteurId) return false;

      return enregistrerNotification({
        client_id: estDuClient ? null : conversation.client_id,
        fournisseur_id: estDuClient ? conversation.fournisseur_id : null,
        expediteur_id: expediteurId,
        conversation_id: conversationId,
        titre,
        message: apercu,
      });
    } catch (error: any) {
      console.warn('notifierMessage ignorée :', error?.message);
      return false;
    }
  },
};
