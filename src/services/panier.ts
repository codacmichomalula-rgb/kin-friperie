import { supabase } from './supabase';
import { schemaCapabilities } from './schema';
import { readJSON, writeJSON } from './storage';

const LOCAL_CART_KEY = 'kin-friperie:panier-local';

export interface PanierItemDetail {
  id: string;
  produit_id: string;
  quantite: number;
  prix_unitaire: number;
  sous_total: number;
  variante: string;
  produit: {
    id: string;
    nom: string;
    prix: number;
    image_principale: string | null;
    stock: number;
    description: string | null;
  } | null;
}

export interface LocalCartItem {
  id: string;
  nom: string;
  prix: number;
  image: string;
  quantite: number;
  variante?: string;
}

export const panierService = {
  async ensurePanier(clientId: string): Promise<string | null> {
    const { data, error } = await supabase
      .from('paniers')
      .select('id')
      .eq('client_id', clientId)
      .maybeSingle();
    if (error) {
      console.error('ensurePanier get:', error.message);
      return null;
    }
    if (data) return data.id;

    const { data: created, error: createError } = await supabase
      .from('paniers')
      .insert({ client_id: clientId })
      .select('id')
      .single();
    if (createError) {
      console.error('ensurePanier create:', createError.message);
      return null;
    }
    return created.id;
  },

  async getPanier(clientId: string) {
    const panierId = await this.ensurePanier(clientId);
    if (!panierId) return { panierId: null, items: [] as PanierItemDetail[] };

    const { data, error } = await supabase
      .from('panier_items')
      .select(`
        *,
        produits: produit_id (id, nom, prix, image_principale, stock, description)
      `)
      .eq('panier_id', panierId)
      .order('date_ajout', { ascending: false });

    if (error) {
      console.error('getPanier:', error.message);
      return { panierId, items: [] as PanierItemDetail[] };
    }

    const items: PanierItemDetail[] = (data || []).map((row: any) => {
      const produit = Array.isArray(row.produits) ? row.produits[0] : row.produits;
      return {
        id: row.id,
        produit_id: row.produit_id,
        quantite: row.quantite,
        prix_unitaire: Number(row.prix_unitaire),
        sous_total: Number(row.prix_unitaire) * row.quantite,
        variante: row.variante || '',
        produit: produit || null,
      };
    });

    return { panierId, items: items.filter((item) => item.produit) };
  },

  async addToPanier(
    clientId: string,
    produitId: string,
    prixUnitaire: number,
    quantite = 1,
    variante = '',
  ) {
    try {
      const panierId = await this.ensurePanier(clientId);
      if (!panierId) return false;

      const hasVariante = await schemaCapabilities.panierVariante();

      let existingQuery: any = supabase
        .from('panier_items')
        .select('*')
        .eq('panier_id', panierId)
        .eq('produit_id', produitId);
      if (hasVariante) existingQuery = existingQuery.eq('variante', variante);

      const { data: existingRows, error: existingError } = await existingQuery;
      if (existingError) {
        console.error('addToPanier existing:', existingError.message);
        return false;
      }

      const existing = hasVariante
        ? (existingRows || [])[0]
        : (existingRows || []).find((row: any) => (row.variante || '') === variante) ||
          (existingRows || [])[0];

      if (existing) {
        const { error: updateError } = await supabase
          .from('panier_items')
          .update({
            quantite: existing.quantite + quantite,
            prix_unitaire: prixUnitaire,
            date_ajout: new Date().toISOString(),
          })
          .eq('id', existing.id);
        if (updateError) {
          console.error('addToPanier update:', updateError.message);
          return false;
        }
      } else {
        const payload: any = {
          panier_id: panierId,
          produit_id: produitId,
          quantite,
          prix_unitaire: prixUnitaire,
        };
        if (hasVariante) payload.variante = variante;

        const { error: insertError } = await supabase.from('panier_items').insert(payload);
        if (insertError) {
          console.error('addToPanier insert:', insertError.message);
          return false;
        }
      }

      await supabase
        .from('paniers')
        .update({ date_modification: new Date().toISOString() })
        .eq('id', panierId);

      return true;
    } catch (error: any) {
      console.error('addToPanier:', error.message);
      return false;
    }
  },

  async updateQuantite(clientId: string, produitId: string, quantite: number, variante = '') {
    const panierId = await this.ensurePanier(clientId);
    if (!panierId) return;
    if (quantite <= 0) {
      await this.removeItem(clientId, produitId, variante);
      return;
    }

    const hasVariante = await schemaCapabilities.panierVariante();
    let query: any = supabase
      .from('panier_items')
      .update({ quantite })
      .eq('panier_id', panierId)
      .eq('produit_id', produitId);
    if (hasVariante) query = query.eq('variante', variante);

    const { error } = await query;
    if (error) throw new Error(error.message);
  },

  async removeItem(clientId: string, produitId: string, variante = '') {
    const panierId = await this.ensurePanier(clientId);
    if (!panierId) return;
    const hasVariante = await schemaCapabilities.panierVariante();
    let query: any = supabase
      .from('panier_items')
      .delete()
      .eq('panier_id', panierId)
      .eq('produit_id', produitId);
    if (hasVariante) query = query.eq('variante', variante);
    const { error } = await query;
    if (error) console.error('removeItem:', error.message);
  },

  async viderPanier(clientId: string) {
    const panierId = await this.ensurePanier(clientId);
    if (!panierId) return;
    const { error } = await supabase.from('panier_items').delete().eq('panier_id', panierId);
    if (error) console.error('viderPanier:', error.message);
  },

  async removeItemsByIds(clientId: string, itemIds: string[]) {
    if (itemIds.length === 0) return;
    const panierId = await this.ensurePanier(clientId);
    if (!panierId) return;
    const { error } = await supabase
      .from('panier_items')
      .delete()
      .eq('panier_id', panierId)
      .in('id', itemIds);
    if (error) console.error('removeItemsByIds:', error.message);
  },

  async getPanierCount(clientId: string) {
    const panierId = await this.ensurePanier(clientId);
    if (!panierId) return 0;
    const { data, error } = await supabase
      .from('panier_items')
      .select('quantite')
      .eq('panier_id', panierId);
    if (error) {
      console.error('getPanierCount:', error.message);
      return 0;
    }
    return (data || []).reduce((sum, item: any) => sum + (item.quantite || 0), 0);
  },

  getLocalCart(): LocalCartItem[] {
    return readJSON<LocalCartItem[]>(LOCAL_CART_KEY, []);
  },

  saveLocalCart(items: LocalCartItem[]) {
    writeJSON(LOCAL_CART_KEY, items);
  },

  addLocalItem(item: LocalCartItem) {
    const items = this.getLocalCart();
    const variante = item.variante || '';
    const existing = items.find((entry) => entry.id === item.id && (entry.variante || '') === variante);
    if (existing) {
      existing.quantite += item.quantite;
    } else {
      items.push({ ...item, variante });
    }
    this.saveLocalCart(items);
  },

  updateLocalQuantite(produitId: string, quantite: number, variante = '') {
    let items = this.getLocalCart();
    if (quantite <= 0) {
      items = items.filter((item) => !(item.id === produitId && (item.variante || '') === variante));
    } else {
      const existing = items.find((item) => item.id === produitId && (item.variante || '') === variante);
      if (existing) existing.quantite = quantite;
    }
    this.saveLocalCart(items);
  },

  clearLocalCart() {
    this.saveLocalCart([]);
  },

  removeLocalItems(itemsToRemove: { id: string; variante?: string }[]) {
    if (itemsToRemove.length === 0) return;
    const cles = new Set(itemsToRemove.map((item) => `${item.id}__${item.variante || ''}`));
    const items = this.getLocalCart();
    this.saveLocalCart(items.filter((item) => !cles.has(`${item.id}__${item.variante || ''}`)));
  },

  async mergeLocalCart(clientId: string) {
    const local = this.getLocalCart();
    if (local.length === 0) return 0;

    const restants: LocalCartItem[] = [];
    let merged = 0;
    for (const item of local) {
      const ok = await this.addToPanier(
        clientId,
        item.id,
        item.prix,
        item.quantite,
        item.variante || '',
      );
      if (ok) merged += 1;
      else restants.push(item);
    }
    this.saveLocalCart(restants);
    return merged;
  },
};
