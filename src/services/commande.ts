import { supabase } from './supabase';
import { schemaCapabilities } from './schema';
import { panierService } from './panier';
import { messagerieService, FournisseurPanier } from './messagerie';
import { notificationsService } from './notifications';
import { toBaseUSD } from './monnaie';

export interface InfosLivraison {
  avenue: string;
  numero: string;
  quartier: string;
  commune: string;
  reference: string;
  photoLivraison: string;
  fraisLivraison: number;
  telephoneLivraison?: string;
}

export type ClientCommandeStatus = 'en_cours' | 'livre' | 'annulee';

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const r = (Math.random() * 16) | 0;
    const v = char === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getClientCommandeStatus(commande: {
  statut?: string | null;
  statut_client?: string | null;
}): ClientCommandeStatus {
  if (commande.statut === 'annulee') return 'annulee';
  if (commande.statut_client === 'livre' || commande.statut === 'livree') return 'livre';
  return 'en_cours';
}

export function getCommandeQrValue(commande: { id?: string | null; qr_token?: string | null }) {
  const token = commande.qr_token || commande.id || 'commande';
  return `KFC:${token}`.slice(0, 80);
}

export const commandeService = {
  async creerCommande(
    clientId: string,
    infos: InfosLivraison,
    clientNom?: string,
    clientTelephone?: string,
    fournisseurs?: FournisseurPanier[] | null,
    lignesSelectionnees?: string[] | null,
  ) {
    const panier = await panierService.getPanier(clientId);
    if (panier.items.length === 0) throw new Error('Votre panier est vide.');

    const items = lignesSelectionnees
      ? panier.items.filter((item) => lignesSelectionnees.includes(item.id))
      : panier.items;
    if (items.length === 0) throw new Error('SÃ©lectionnez au moins un article Ã  commander.');

    const suppliers =
      fournisseurs && fournisseurs.length > 0
        ? fournisseurs
        : await messagerieService.getFournisseursDuPanier(clientId);

    const produitToFournisseur: Record<string, string | null> = {};
    suppliers.forEach((supplier) => {
      supplier.produits.forEach((produit) => {
        produitToFournisseur[produit.id] = supplier.fournisseur_id;
      });
    });

    const sousTotal = items.reduce(
      (sum, item) => sum + Number(item.prix_unitaire) * item.quantite,
      0,
    );
    const total = sousTotal + toBaseUSD(infos.fraisLivraison || 0, 'FC');
    const adresse = `${infos.avenue}, nÂ°${infos.numero}, ${infos.quartier}, commune de ${infos.commune}`;

    const { data: commande, error: cmdError } = await supabase
      .from('commandes')
      .insert({
        client_id: clientId,
        total,
        statut: 'en_attente',
        statut_client: 'en_cours',
        qr_token: uuid(),
        adresse_livraison: adresse,
        telephone_livraison: infos.telephoneLivraison || '',
        avenue: infos.avenue,
        numero: infos.numero,
        quartier: infos.quartier,
        commune: infos.commune,
        reference: infos.reference,
        photo_livraison: infos.photoLivraison,
        frais_livraison: infos.fraisLivraison || 0,
      })
      .select('*')
      .single();
    if (cmdError) throw cmdError;

    const hasVariante = await schemaCapabilities.commandeVariante();
    const rows = items.map((item) => {
      const row: any = {
        commande_id: commande.id,
        produit_id: item.produit_id,
        fournisseur_id: produitToFournisseur[item.produit_id] || null,
        quantite: item.quantite,
        prix_unitaire: Number(item.prix_unitaire),
        sous_total: Number(item.prix_unitaire) * item.quantite,
      };
      if (hasVariante) row.variante = item.variante || '';
      return row;
    });

    const { error: itemsError } = await supabase.from('commande_items').insert(rows);
    if (itemsError) throw itemsError;

    const fournisseursDistincts = [...new Set(rows.map((row) => row.fournisseur_id))].filter(
      Boolean,
    ) as string[];
    const nombreProduits = rows.reduce((sum, row) => sum + Number(row.quantite || 0), 0);
    const nomClient = (clientNom || '').trim() || 'Un client';
    const telClient = (clientTelephone || '').trim();

    void Promise.all(
      fournisseursDistincts.map(async (fournisseurId) => {
        try {
          const conversationId = await messagerieService.creerConversationPourCommande(
            clientId,
            fournisseurId,
            commande.id,
          );
          await notificationsService.notifierFournisseur({
            fournisseur_id: fournisseurId,
            commande_id: commande.id,
            conversation_id: conversationId,
            expediteur_id: clientId,
            nombre_produits: nombreProduits,
            titre: 'Nouvelle commande',
            message: `Le client ${nomClient}${
              telClient ? ` (TÃ©l : ${telClient})` : ''
            } a passÃ© une commande de ${nombreProduits} produit(s).${
              infos.reference ? ` RepÃ¨re : ${infos.reference}.` : ''
            } Livraison dans la commune de ${infos.commune}.`,
          });
        } catch (error: any) {
          console.warn('Notification commande ignorÃ©e :', error?.message);
        }
      }),
    );

    return { commande, sousTotal, total, nombreArticles: items.length };
  },

  async annulerCommande(clientId: string, commandeId: string) {
    try {
      const { data, error } = await supabase.rpc('annuler_commande_client', {
        p_commande_id: commandeId,
      });
      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;
      if (!result?.commande_id) return { ok: false, message: "Impossible d'annuler la commande." };

      const reference = result.reference ? ` nÂ°${result.reference}` : '';
      try {
        const { data: items } = await supabase
          .from('commande_items')
          .select('fournisseur_id, quantite')
          .eq('commande_id', commandeId);

        const fournisseurIds = [
          ...new Set((items || []).map((item: any) => item.fournisseur_id).filter(Boolean)),
        ] as string[];
        const nombre = (items || []).reduce(
          (sum: number, item: any) => sum + (Number(item.quantite) || 0),
          0,
        );

        for (const fournisseurId of fournisseurIds) {
          await notificationsService.notifierFournisseur({
            fournisseur_id: fournisseurId,
            commande_id: commandeId,
            expediteur_id: clientId,
            nombre_produits: nombre,
            titre: 'Commande annulÃ©e',
            message: `Le client a annulÃ© la commande${reference} (${nombre} produit(s)). Ne prÃ©parez plus cette commande.`,
          });
        }
      } catch (error: any) {
        console.warn('Lecture des fournisseurs ignorÃ©e :', error?.message);
      }

      return { ok: true, reference: result.reference || null };
    } catch (error: any) {
      if (error?.code && error.code !== 'P0001') {
        return {
          ok: false,
          message:
            "L'annulation est indisponible. VÃ©rifiez que la migration SQL a bien Ã©tÃ© exÃ©cutÃ©e.",
        };
      }
      return { ok: false, message: error?.message || "Impossible d'annuler la commande." };
    }
  },

  async getCommandesClient(clientId: string) {
    try {
      const { data, error } = await supabase
        .from('commandes')
        .select(`
          id,
          total,
          statut,
          statut_client,
          qr_token,
          adresse_livraison,
          commune,
          reference,
          date_commande,
          date_livraison,
          date_livraison_prevue,
          commande_items (
            *,
            produits: produit_id (id, nom, image_principale),
            fournisseurs: fournisseur_id (id, nom_boutique)
          )
        `)
        .eq('client_id', clientId)
        .order('date_commande', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('getCommandesClient:', error.message);
      return [];
    }
  },
};

