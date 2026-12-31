import { lienWhatsApp } from '../constants/digitalcore';
import { supabase, supabasePublic } from './supabase';
import { panierService } from './panier';
import { notificationsService } from './notifications';

export interface FournisseurPanier {
  fournisseur_id: string;
  nom_boutique: string;
  description?: string;
  adresse?: string;
  telephone?: string;
  produits: {
    id: string;
    nom: string;
    prix: number;
    image_principale: string | null;
    quantite: number;
    variante?: string;
  }[];
}

export interface ConversationClient {
  conversation_id: string;
  fournisseur_id: string;
  fournisseur_user_id?: string | null;
  nom_boutique: string;
  photo?: string | null;
  telephone?: string;
  adresse?: string;
  description?: string;
  dernier_message?: string | null;
  date_modification?: string | null;
  non_lus: number;
}

export interface ConversationFournisseur {
  conversation_id: string;
  client_id: string;
  clientNom: string;
  clientPhoto?: string | null;
  clientTelephone?: string;
  dernier_message?: string | null;
  date_modification?: string | null;
  non_lus: number;
}

export interface MessageItem {
  id: string;
  expediteur_id: string;
  contenu: string;
  lu: boolean;
  date_envoi: string;
}

export function numeroWhatsAppInternational(telephone?: string | null): string {
  const brut = String(telephone ?? '').trim();
  if (!brut) return '';

  const aIndicatifExplicite = brut.startsWith('+');
  let chiffres = brut.replace(/\D/g, '');
  if (!chiffres) return '';

  if (chiffres.startsWith('00')) {
    chiffres = chiffres.slice(2);
    if (chiffres.length === 9 && /^[89]/.test(chiffres)) return `243${chiffres}`;
    return chiffres;
  }
  if (aIndicatifExplicite) return chiffres;

  if (!chiffres.startsWith('0')) {
    if (chiffres.length === 9 && /^[89]/.test(chiffres)) return `243${chiffres}`;
    return chiffres;
  }

  const local = chiffres.slice(1);
  return local.length === 9 ? `243${local}` : local;
}

export function lienWhatsAppNumero(_telephone?: string | null, message?: string): string {
  return lienWhatsApp(message || 'Bonjour KIN FRIPERIE, j’ai une question.');
}

export const messagerieService = {
  async getFournisseursDuPanier(clientId: string): Promise<FournisseurPanier[]> {
    try {
      const panierId = await panierService.ensurePanier(clientId);
      if (!panierId) return [];

      const { data: items, error: itemsError } = await supabase
        .from('panier_items')
        .select('*')
        .eq('panier_id', panierId);
      if (itemsError) throw itemsError;

      const produitIds = [...new Set((items || []).map((item: any) => item.produit_id))];
      if (produitIds.length === 0) return [];

      const { data: produits, error: produitsError } = await supabasePublic
        .from('produits')
        .select(`
          id, nom, prix, image_principale, fournisseur_id,
          fournisseurs: fournisseur_id (id, nom_boutique, description, adresse, telephone)
        `)
        .in('id', produitIds);
      if (produitsError) throw produitsError;

      const produitsParId = new Map<string, any>(
        (produits || []).map((produit: any) => [produit.id, produit] as [string, any]),
      );

      const map = new Map<string, FournisseurPanier>();
      (items || []).forEach((item: any) => {
        const produit = produitsParId.get(item.produit_id);
        if (!produit) return;
        const fournisseur = Array.isArray(produit.fournisseurs)
          ? produit.fournisseurs[0]
          : produit.fournisseurs;
        if (!fournisseur) return;

        const existing = map.get(fournisseur.id);
        const current: FournisseurPanier = existing || {
          fournisseur_id: fournisseur.id,
          nom_boutique: fournisseur.nom_boutique || 'Boutique',
          description: fournisseur.description,
          adresse: fournisseur.adresse,
          telephone: fournisseur.telephone,
          produits: [],
        };
        current.produits.push({
          id: produit.id,
          nom: produit.nom,
          prix: Number(produit.prix),
          image_principale: produit.image_principale,
          quantite: item.quantite || 1,
          variante: item.variante || '',
        });
        map.set(fournisseur.id, current);
      });

      return Array.from(map.values());
    } catch (error: any) {
      console.error('getFournisseursDuPanier:', error.message);
      return [];
    }
  },

  async getOrCreateConversation(clientId: string, fournisseurId: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('conversations')
        .select('id')
        .eq('client_id', clientId)
        .eq('fournisseur_id', fournisseurId)
        .maybeSingle();
      if (error) throw error;
      if (data) return data.id;

      const { data: created, error: createError } = await supabase
        .from('conversations')
        .insert({ client_id: clientId, fournisseur_id: fournisseurId })
        .select('id')
        .single();
      if (createError) throw createError;
      return created.id;
    } catch (error: any) {
      console.error('getOrCreateConversation:', error.message);
      return null;
    }
  },

  async creerConversationPourCommande(clientId: string, fournisseurId: string, commandeId: string) {
    try {
      const conversationId = await this.getOrCreateConversation(clientId, fournisseurId);
      if (!conversationId) return null;
      const { error } = await supabase
        .from('conversations')
        .update({ commande_id: commandeId, date_modification: new Date().toISOString() })
        .eq('id', conversationId)
        .is('commande_id', null);
      if (error) console.warn('Liage commande/conversation ignoré :', error.message);
      return conversationId;
    } catch (error: any) {
      console.error('creerConversationPourCommande:', error.message);
      return null;
    }
  },

  async getConversationsDuClient(clientId: string): Promise<ConversationClient[]> {
    try {
      const { data: convs, error } = await supabase
        .from('conversations')
        .select(`
          id, date_modification, fournisseur_id,
          fournisseurs: fournisseur_id (id, nom_boutique, telephone, adresse, description, user_id)
        `)
        .eq('client_id', clientId)
        .order('date_modification', { ascending: false });
      if (error) throw error;
      if (!convs || convs.length === 0) return [];

      const convIds = convs.map((c: any) => c.id);

      let photosBoutiques: Record<string, string | null> = {};
      const { data: photos, error: photosError } = await supabase.rpc(
        'photos_boutiques_de_mes_conversations',
      );
      if (photosError) {
        console.warn('photos_boutiques_de_mes_conversations indisponible:', photosError.message);
      } else {
        (photos || []).forEach((p: any) => {
          photosBoutiques[p.fournisseur_id] = p.photo || null;
        });
      }

      const { data: msgs, error: msgsError } = await supabase
        .from('messages')
        .select('conversation_id, contenu, date_envoi, expediteur_id, lu')
        .in('conversation_id', convIds)
        .order('date_envoi', { ascending: true });
      if (msgsError) throw msgsError;

      const lastByConv: Record<string, any> = {};
      const unreadByConv: Record<string, number> = {};
      (msgs || []).forEach((m: any) => {
        lastByConv[m.conversation_id] = m;
        if (m.expediteur_id !== clientId && !m.lu) {
          unreadByConv[m.conversation_id] = (unreadByConv[m.conversation_id] || 0) + 1;
        }
      });

      return (convs || []).map((c: any) => {
        const fournisseur = Array.isArray(c.fournisseurs) ? c.fournisseurs[0] : c.fournisseurs;
        const last = lastByConv[c.id];
        return {
          conversation_id: c.id,
          fournisseur_id: c.fournisseur_id,
          fournisseur_user_id: fournisseur?.user_id ?? null,
          nom_boutique: fournisseur?.nom_boutique || 'Boutique',
          photo: photosBoutiques[c.fournisseur_id] || null,
          telephone: fournisseur?.telephone,
          adresse: fournisseur?.adresse,
          description: fournisseur?.description,
          dernier_message: last?.contenu ?? null,
          date_modification: last?.date_envoi || c.date_modification || null,
          non_lus: unreadByConv[c.id] || 0,
        };
      });
    } catch (error: any) {
      console.error('getConversationsDuClient:', error.message);
      return [];
    }
  },

  async getConversationsDuFournisseur(fournisseurId: string): Promise<ConversationFournisseur[]> {
    try {
      const { data: convs, error } = await supabase
        .from('conversations')
        .select('id, date_modification, client_id')
        .eq('fournisseur_id', fournisseurId)
        .order('date_modification', { ascending: false });
      if (error) throw error;
      if (!convs || convs.length === 0) return [];

      const convIds = convs.map((c: any) => c.id);
      const clientIds = [...new Set(convs.map((c: any) => c.client_id))];

      let clients: any[] = [];
      const { data: clientsRpc, error: clientsError } = await supabase.rpc('clients_de_ma_boutique');
      if (clientsError) {
        console.warn('clients_de_ma_boutique indisponible:', clientsError.message);
        const { data: fallback } = await supabase
          .from('users')
          .select('id, nom, telephone, photo')
          .in('id', clientIds);
        clients = fallback || [];
      } else {
        clients = (clientsRpc || []).filter((c: any) => clientIds.includes(c.id));
      }

      const { data: msgs, error: msgsError } = await supabase
        .from('messages')
        .select('conversation_id, contenu, date_envoi, expediteur_id, lu')
        .in('conversation_id', convIds)
        .order('date_envoi', { ascending: true });
      if (msgsError) throw msgsError;

      const nomParClient: Record<string, string> = {};
      const telParClient: Record<string, string | undefined> = {};
      const photoParClient: Record<string, string | null | undefined> = {};
      (clients || []).forEach((u: any) => {
        nomParClient[u.id] = u.nom || 'Client';
        telParClient[u.id] = u.telephone;
        photoParClient[u.id] = u.photo;
      });

      const clientParConversation: Record<string, string> = {};
      (convs || []).forEach((c: any) => {
        clientParConversation[c.id] = c.client_id;
      });

      const lastByConv: Record<string, any> = {};
      const unreadByConv: Record<string, number> = {};
      (msgs || []).forEach((m: any) => {
        lastByConv[m.conversation_id] = m;
        const estDuClient = m.expediteur_id === clientParConversation[m.conversation_id];
        if (estDuClient && !m.lu) {
          unreadByConv[m.conversation_id] = (unreadByConv[m.conversation_id] || 0) + 1;
        }
      });

      return (convs || []).map((c: any) => {
        const last = lastByConv[c.id];
        return {
          conversation_id: c.id,
          client_id: c.client_id,
          clientNom: nomParClient[c.client_id] || 'Client',
          clientPhoto: photoParClient[c.client_id] || null,
          clientTelephone: telParClient[c.client_id],
          dernier_message: last?.contenu ?? null,
          date_modification: last?.date_envoi || c.date_modification || null,
          non_lus: unreadByConv[c.id] || 0,
        };
      });
    } catch (error: any) {
      console.error('getConversationsDuFournisseur:', error.message);
      return [];
    }
  },

  async marquerConversationCommeLue(conversationId: string, userId: string) {
    try {
      const { error } = await supabase
        .from('messages')
        .update({ lu: true })
        .eq('conversation_id', conversationId)
        .neq('expediteur_id', userId)
        .eq('lu', false);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('marquerConversationCommeLue:', error.message);
      return false;
    }
  },

  async getMessages(conversationId: string): Promise<MessageItem[]> {
    const { data, error } = await supabase
      .from('messages')
      .select('id, expediteur_id, contenu, lu, date_envoi')
      .eq('conversation_id', conversationId)
      .order('date_envoi', { ascending: true });
    if (error) {
      console.error('getMessages:', error.message);
      return [];
    }
    return (data || []) as MessageItem[];
  },

  async sendMessage(conversationId: string, expediteurId: string, contenu: string) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          expediteur_id: expediteurId,
          contenu,
          lu: false,
        })
        .select('*')
        .single();
      if (error) throw error;

      await supabase
        .from('conversations')
        .update({ date_modification: new Date().toISOString() })
        .eq('id', conversationId);

      try {
        await notificationsService.notifierMessage(conversationId, expediteurId, contenu);
      } catch (error: any) {
        console.warn('Notification du message ignorée :', error?.message);
      }

      return data;
    } catch (error: any) {
      console.error('sendMessage:', error.message);
      return null;
    }
  },

  async updateMessage(messageId: string, expediteurId: string, contenu: string) {
    try {
      const { data, error } = await supabase
        .from('messages')
        .update({ contenu })
        .eq('id', messageId)
        .eq('expediteur_id', expediteurId)
        .select('id, expediteur_id, contenu, lu, date_envoi')
        .single();
      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('updateMessage:', error.message);
      return null;
    }
  },

  async deleteMessage(messageId: string, expediteurId: string) {
    try {
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId)
        .eq('expediteur_id', expediteurId);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('deleteMessage:', error.message);
      return false;
    }
  },
};
