import { supabase, supabasePublic } from './supabase';
import { notificationsService } from './notifications';

export const MAX_PHOTOS_PRODUIT = 5;
export const DUREE_MAX_VIDEO_OFFRE = 180;
export const TAILLE_MAX_VIDEO_OFFRE = 25 * 1024 * 1024;

const IMAGE_MIME_PAR_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jfif: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  avif: 'image/avif',
  heic: 'image/heic',
  heif: 'image/heif',
  tif: 'image/tiff',
  tiff: 'image/tiff',
};

export interface Produit {
  id?: string;
  fournisseur_id: string;
  categorie_id?: string;
  catalogue_id?: string;
  nom: string;
  description: string;
  prix: number;
  stock: number;
  image_principale: string;
  tailles?: string[];
  pointures?: string[];
  statut: 'disponible' | 'indisponible';
  produit_photos?: { url: string; position?: number }[];
  categories?: { nom: string } | { nom: string }[] | null;
  fournisseurs?: { user_id?: string } | { user_id?: string }[] | null;
}

export interface ProduitPhoto {
  id: string;
  produit_id?: string;
  url: string;
  position?: number;
}

export interface Categorie {
  id: string;
  fournisseur_id: string;
  nom: string;
  description?: string;
  image?: string;
  video?: string | null;
  video_duree?: number | null;
  catalogue_id?: string;
  produits?: Produit[];
}

export interface Catalogue {
  id: string;
  fournisseur_id: string;
  nom: string;
  description?: string;
  image?: string;
  video?: string | null;
  video_duree?: number | null;
  statut: 'actif' | 'inactif';
  categories?: Categorie[];
  _allIds?: string[];
}

export interface Offre {
  id: string;
  fournisseur_id: string;
  nom: string;
  description?: string;
  prix_normal: number;
  prix_promotionnel?: number;
  pourcentage_reduction?: number;
  image?: string;
  video?: string | null;
  video_duree?: number | null;
  date_debut: string;
  date_fin: string;
  statut: 'active' | 'expiree';
  offre_produits?: { produit_id: string; produits?: Produit | Produit[] | null }[];
}

export interface Storefront {
  catalogues: Catalogue[];
  produits: Produit[];
  offres: Offre[];
}

export interface FournisseurProfil {
  id: string;
  user_id: string;
  nom_boutique: string;
  description?: string;
  adresse?: string;
  telephone?: string;
  statut?: string;
  [key: string]: any;
}

function cheminStockageDepuisUrl(url: string): string | null {
  const marqueur = '/storage/v1/object/public/produits-images/';
  const position = url.indexOf(marqueur);
  if (position === -1) return null;
  return decodeURIComponent(url.slice(position + marqueur.length));
}

export const fournisseurService = {
  async getStorefront(): Promise<Storefront> {
    try {
      const { data: catalogues, error: cataloguesError } = await supabasePublic
        .from('catalogues')
        .select('id, fournisseur_id, nom, description, image, video, video_duree, statut')
        .eq('statut', 'actif')
        .order('nom');
      if (cataloguesError) throw cataloguesError;

      const { data: categories, error: categoriesError } = await supabasePublic
        .from('categories')
        .select('id, fournisseur_id, catalogue_id, nom, description, image, video, video_duree')
        .order('nom');
      if (categoriesError) throw categoriesError;

      const { data: produits, error: productsError } = await supabasePublic
        .from('produits')
        .select(
          'id, fournisseur_id, catalogue_id, categorie_id, nom, description, prix, stock, image_principale, produit_photos (url, position), statut, tailles, pointures',
        )
        .eq('statut', 'disponible')
        .gt('stock', 0)
        .order('date_creation', { ascending: false });
      if (productsError) throw productsError;

      const { data: offres, error: offersError } = await supabasePublic
        .from('offres')
        .select(`
          id, fournisseur_id, nom, description, prix_normal, prix_promotionnel,
          pourcentage_reduction, image, video, video_duree, date_debut, date_fin, statut,
          offre_produits (produit_id, produits: produit_id (id, nom, prix, image_principale, produit_photos (url, position), stock, tailles, pointures))
        `)
        .eq('statut', 'active')
        .gte('date_fin', new Date().toISOString())
        .order('date_fin');
      if (offersError) throw offersError;

      const catalogsByName = new Map<string, Catalogue>();
      for (const catalogue of (catalogues || []) as Catalogue[]) {
        const key = (catalogue.nom || '').toLowerCase().trim();
        if (!key) continue;
        if (!catalogsByName.has(key)) {
          catalogsByName.set(key, { ...catalogue, _allIds: [catalogue.id] });
        } else {
          catalogsByName.get(key)!._allIds!.push(catalogue.id);
        }
      }

      const uniqueCatalogues = Array.from(catalogsByName.values());

      return {
        catalogues: uniqueCatalogues.map((catalogue) => ({
          ...catalogue,
          categories: ((categories || []) as Categorie[])
            .filter((category) => catalogue._allIds!.includes(category.catalogue_id || ''))
            .map((category) => ({
              ...category,
              produits: ((produits || []) as Produit[]).filter(
                (product) => product.categorie_id === category.id,
              ),
            })),
        })),
        produits: (produits || []) as Produit[],
        offres: (offres || []) as Offre[],
      };
    } catch (error: any) {
      console.error('Erreur getStorefront:', error.message);
      return { catalogues: [], produits: [], offres: [] };
    }
  },

  async getFournisseurProfile(userId: string): Promise<FournisseurProfil | null> {
    try {
      const { data, error } = await supabase
        .from('fournisseurs')
        .select('*')
        .eq('user_id', userId)
        .single();
      if (error) throw error;
      return data as FournisseurProfil;
    } catch (error: any) {
      console.error('Erreur getFournisseurProfile:', error.message);
      return null;
    }
  },

  async getCategories(fournisseurId: string): Promise<Categorie[]> {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('fournisseur_id', fournisseurId)
        .order('nom');
      if (error) throw error;
      return (data || []) as Categorie[];
    } catch (error: any) {
      console.error('Erreur getCategories:', error.message);
      return [];
    }
  },

  async getCatalogues(fournisseurId: string): Promise<Catalogue[]> {
    try {
      const { data, error } = await supabase
        .from('catalogues')
        .select('*')
        .eq('fournisseur_id', fournisseurId)
        .order('nom');
      if (error) throw error;
      return (data || []) as Catalogue[];
    } catch (error: any) {
      console.error('Erreur getCatalogues:', error.message);
      return [];
    }
  },

  async createCatalogue(
    fournisseurId: string,
    catalogue: Omit<Catalogue, 'id' | 'fournisseur_id'>,
  ): Promise<Catalogue | null> {
    try {
      const { data, error } = await supabase
        .from('catalogues')
        .insert({ fournisseur_id: fournisseurId, ...catalogue })
        .select()
        .single();
      if (error) throw error;
      return data as Catalogue;
    } catch (error: any) {
      console.error('Erreur createCatalogue:', error.message);
      return null;
    }
  },

  async updateCatalogue(catalogueId: string, updates: Partial<Catalogue>): Promise<Catalogue | null> {
    try {
      const { data, error } = await supabase
        .from('catalogues')
        .update(updates)
        .eq('id', catalogueId)
        .select()
        .single();
      if (error) throw error;
      return data as Catalogue;
    } catch (error: any) {
      console.error('Erreur updateCatalogue:', error.message);
      throw error;
    }
  },

  async createCategorie(
    fournisseurId: string,
    catalogueId: string,
    nom: string,
    description?: string,
    image?: string | null,
    video?: string | null,
    videoDuree?: number | null,
  ): Promise<Categorie | null> {
    try {
      const { data, error } = await supabase
        .from('categories')
        .insert({
          fournisseur_id: fournisseurId,
          catalogue_id: catalogueId,
          nom: nom.trim(),
          description: description?.trim() || null,
          image: image || null,
          video: video || null,
          video_duree: video ? videoDuree ?? null : null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as Categorie;
    } catch (error: any) {
      console.error('Erreur createCategorie:', error.message);
      return null;
    }
  },

  async updateCategorie(
    categorieId: string,
    nom: string,
    description?: string,
    image?: string | null,
    video?: string | null,
    videoDuree?: number | null,
  ) {
    try {
      const updates: Record<string, unknown> = {
        nom: nom.trim(),
        description: description?.trim() || null,
      };
      if (image !== undefined) updates.image = image || null;
      if (video !== undefined) {
        updates.video = video || null;
        updates.video_duree = video ? videoDuree ?? null : null;
      }

      const { data, error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', categorieId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('Erreur updateCategorie:', error.message);
      throw error;
    }
  },

  async updateCategorieImage(categorieId: string, image: string | null) {
    const { error } = await supabase.from('categories').update({ image }).eq('id', categorieId);
    if (error) throw error;
    return true;
  },

  async publierProduit(produit: Produit) {
    const { data, error } = await supabase
      .from('produits')
      .insert({
        fournisseur_id: produit.fournisseur_id,
        categorie_id: produit.categorie_id || null,
        catalogue_id: produit.catalogue_id || null,
        nom: produit.nom,
        description: produit.description,
        prix: produit.prix,
        stock: produit.stock,
        image_principale: produit.image_principale,
        tailles: produit.tailles || [],
        pointures: produit.pointures || [],
        statut: produit.statut || 'disponible',
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async getProduitsFournisseur(fournisseurId: string) {
    try {
      const { data, error } = await supabase
        .from('produits')
        .select(`
          *,
          categories: categorie_id (nom)
        `)
        .eq('fournisseur_id', fournisseurId)
        .order('date_creation', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('Erreur getProduitsFournisseur:', error.message);
      return [];
    }
  },

  async getProduitById(produitId: string) {
    try {
      const { data, error } = await supabase
        .from('produits')
        .select(`
          *,
          categories: categorie_id (nom)
        `)
        .eq('id', produitId)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('Produit introuvable ou inaccessible.');
      return data;
    } catch (error: any) {
      console.error('Erreur getProduitById:', error.message);
      throw error;
    }
  },

  async getProduitPublic(produitId: string) {
    const { data, error } = await supabasePublic
      .from('produits')
      .select(`
        *,
        categories: categorie_id (nom),
        fournisseurs: fournisseur_id (user_id, nom_boutique, description, adresse, telephone),
        produit_photos (id, url, position)
      `)
      .eq('id', produitId)
      .single();
    if (error) throw error;
    return data;
  },

  async getProduitsPublic(produitIds: string[]) {
    const uniqueIds = Array.from(new Set(produitIds.filter(Boolean)));
    if (uniqueIds.length === 0) return [];

    const { data, error } = await supabasePublic
      .from('produits')
      .select('*, categories: categorie_id (nom)')
      .in('id', uniqueIds);
    if (error) throw error;
    const byId = new Map((data || []).map((product: any) => [product.id, product]));
    return uniqueIds.map((id) => byId.get(id)).filter(Boolean);
  },

  async getOffres(fournisseurId: string): Promise<Offre[]> {
    try {
      const { data, error } = await supabase
        .from('offres')
        .select(`
          *,
          offre_produits (
            produit_id,
            produits: produit_id (id, nom, prix, image_principale, stock)
          )
        `)
        .eq('fournisseur_id', fournisseurId)
        .order('date_creation', { ascending: false });
      if (error) throw error;
      return (data || []) as Offre[];
    } catch (error: any) {
      console.error('Erreur getOffres:', error.message);
      return [];
    }
  },

  async createOffre(offre: Omit<Offre, 'id' | 'offre_produits'>, produitIds: string[]) {
    try {
      const { data, error } = await supabase.from('offres').insert(offre).select().single();
      if (error) throw error;

      if (produitIds.length > 0) {
        const { error: productsError } = await supabase
          .from('offre_produits')
          .insert(produitIds.map((produit_id) => ({ offre_id: data.id, produit_id })));
        if (productsError) throw productsError;
      }
      return data as Offre;
    } catch (error: any) {
      console.error('Erreur createOffre:', error.message);
      throw error;
    }
  },

  async supprimerOffre(offreId: string) {
    const { error: lienError } = await supabase.from('offre_produits').delete().eq('offre_id', offreId);
    if (lienError) throw lienError;
    const { error } = await supabase.from('offres').delete().eq('id', offreId);
    if (error) throw error;
    return true;
  },

  async updateProduit(produitId: string, updates: Partial<Produit>) {
    try {
      const { data, error } = await supabase
        .from('produits')
        .update({ ...updates, date_modification: new Date().toISOString() })
        .eq('id', produitId)
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch (error: any) {
      console.error('Erreur updateProduit:', error.message);
      throw error;
    }
  },

  async supprimerProduit(produitId: string) {
    const { data, error } = await supabase
      .from('produits')
      .delete()
      .eq('id', produitId)
      .select('id')
      .single();
    if (error) throw error;
    return Boolean(data?.id);
  },

  async supprimerProduitsDeCategorie(categorieId: string) {
    const { data: produits } = await supabase
      .from('produits')
      .select('id')
      .eq('categorie_id', categorieId);
    const ids = (produits || []).map((p: any) => p.id);
    if (ids.length === 0) return;
    const { error: lienError } = await supabase
      .from('offre_produits')
      .delete()
      .in('produit_id', ids);
    if (lienError) throw lienError;
    const { error: produitsError } = await supabase.from('produits').delete().in('id', ids);
    if (produitsError) throw produitsError;
  },

  async supprimerCategorie(categorieId: string) {
    await this.supprimerProduitsDeCategorie(categorieId);
    const { error } = await supabase.from('categories').delete().eq('id', categorieId);
    if (error) throw error;
    return true;
  },

  async supprimerCatalogue(catalogueId: string) {
    const { data: categories } = await supabase
      .from('categories')
      .select('id')
      .eq('catalogue_id', catalogueId);
    for (const category of categories || []) {
      await this.supprimerProduitsDeCategorie(category.id);
      const { error: categError } = await supabase
        .from('categories')
        .delete()
        .eq('id', category.id);
      if (categError) throw categError;
    }
    const { error } = await supabase.from('catalogues').delete().eq('id', catalogueId);
    if (error) throw error;
    return true;
  },

  async uploadImage(file: File, folder = 'produits') {
    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const filePath = `${folder}/${Date.now()}-${safeName || 'image'}.${fileExt}`;
    const contentType =
      file.type?.startsWith('image/') ? file.type : IMAGE_MIME_PAR_EXTENSION[fileExt] || 'image/jpeg';

    const { error } = await supabase.storage.from('produits-images').upload(filePath, file, {
      contentType,
      upsert: false,
    });
    if (error) throw error;

    const { data } = supabase.storage.from('produits-images').getPublicUrl(filePath);
    return data.publicUrl;
  },

  async uploadVideo(file: File, folder = 'offres', bucket = 'offres-videos') {
    const extensionDepuisMime = (mime?: string) => {
      switch ((mime || '').toLowerCase()) {
        case 'video/quicktime':
          return 'mov';
        case 'video/webm':
          return 'webm';
        case 'video/x-m4v':
          return 'm4v';
        case 'video/3gpp':
        case 'video/3gpp2':
          return '3gp';
        case 'video/x-msvideo':
          return 'avi';
        case 'video/mpeg':
          return 'mpeg';
        case 'video/ogg':
          return 'ogv';
        default:
          return 'mp4';
      }
    };
    const extensionUri = file.name.split('.').pop()?.split('?')[0]?.toLowerCase();
    const fileExt =
      extensionUri && /^[a-z0-9]+$/.test(extensionUri) && extensionUri.length <= 4
        ? extensionUri
        : extensionDepuisMime(file.type);
    const contentType = file.type || (fileExt === 'mov' ? 'video/quicktime' : `video/${fileExt}`);
    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const filePath = `${folder}/${Date.now()}-${safeName || 'video'}.${fileExt}`;

    const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
      contentType,
      upsert: false,
    });
    if (error) throw error;

    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return data.publicUrl;
  },

  async getPhotosProduit(produitId: string): Promise<ProduitPhoto[]> {
    const { data, error } = await supabasePublic
      .from('produit_photos')
      .select('id, produit_id, url, position')
      .eq('produit_id', produitId)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) {
      console.warn('getPhotosProduit:', error.message);
      return [];
    }
    return data || [];
  },

  async ajouterPhotosProduit(
    produitId: string,
    fournisseurId: string,
    urls: string[],
  ): Promise<ProduitPhoto[]> {
    if (urls.length === 0) return [];

    const { count } = await supabase
      .from('produit_photos')
      .select('id', { count: 'exact', head: true })
      .eq('produit_id', produitId);
    const deja = count ?? 0;

    if (deja + urls.length > MAX_PHOTOS_PRODUIT) {
      throw new Error(
        `Un produit accepte au maximum ${MAX_PHOTOS_PRODUIT} sous-photos (${deja} déjà enregistrée${deja > 1 ? 's' : ''}).`,
      );
    }

    const { data, error } = await supabase
      .from('produit_photos')
      .insert(
        urls.map((url, i) => ({
          produit_id: produitId,
          fournisseur_id: fournisseurId,
          url,
          position: deja + i,
        })),
      )
      .select('id, produit_id, url, position');
    if (error) throw error;
    return data || [];
  },

  async supprimerPhotoProduit(photoId: string, url?: string) {
    const { error } = await supabase.from('produit_photos').delete().eq('id', photoId);
    if (error) throw error;

    const chemin = url ? cheminStockageDepuisUrl(url) : null;
    if (chemin) {
      const { error: errorStockage } = await supabase.storage
        .from('produits-images')
        .remove([chemin]);
      if (errorStockage) {
        console.warn('Fichier de la sous-photo non supprimé:', errorStockage.message);
      }
    }
  },

  async getCommandesFournisseur(fournisseurId: string) {
    try {
      const { data, error } = await supabase
        .from('commande_items')
        .select(`
          *,
          commandes: commande_id (
            id,
            reference,
            client_id,
            total,
            statut,
            statut_client,
            adresse_livraison,
            commune,
            quartier,
            numero,
            avenue,
            frais_livraison,
            photo_livraison,
            telephone_livraison,
            date_livraison,
            date_livraison_prevue,
            date_commande,
            date_modification,
            users: client_id (nom, email, telephone)
          ),
          produits: produit_id (nom, image_principale)
        `)
        .eq('fournisseur_id', fournisseurId);
      if (error) throw error;
      return data || [];
    } catch (error: any) {
      console.error('Erreur getCommandesFournisseur:', error.message);
      return [];
    }
  },

  async updateCommandeStatut(commandeId: string, statut: string) {
    const transitions: Record<string, { label: string; statutClient: string }> = {
      en_attente: { label: 'En attente', statutClient: 'en_cours' },
      a_preparer: { label: 'À préparer', statutClient: 'en_cours' },
      en_livraison: { label: 'En livraison', statutClient: 'en_cours' },
      livree: { label: 'Livrée', statutClient: 'livre' },
      annulee: { label: 'Annulée', statutClient: 'annulee' },
    };
    const transition = transitions[statut];
    if (!transition) throw new Error('Action de commande inconnue.');

    const { data, error } = await supabase
      .from('commandes')
      .update({
        statut,
        statut_client: transition.statutClient,
        date_modification: new Date().toISOString(),
      })
      .eq('id', commandeId)
      .select()
      .single();
    if (error) throw error;

    try {
      const reference = data?.reference ? ` #${data.reference}` : '';
      if (data?.client_id) {
        await notificationsService.notifierClient(
          data.client_id,
          commandeId,
          `Commande ${transition.label.toLowerCase()}`,
          `Votre commande${reference} est maintenant « ${transition.label} ». Suivez son avancement dans « Mes commandes ».`,
        );
      }
    } catch (notifError: any) {
      console.warn('Notification statut ignorée :', notifError?.message);
    }
    return data;
  },

  async programmerLivraison(commandeId: string, dateLivraison: string) {
    const date = new Date(dateLivraison);
    if (Number.isNaN(date.getTime())) throw new Error('Date et heure de livraison invalides.');
    const dateISO = date.toISOString();

    const { data, error } = await supabase
      .from('commandes')
      .update({
        date_livraison_prevue: dateISO,
        date_modification: new Date().toISOString(),
      })
      .eq('id', commandeId)
      .not('statut', 'eq', 'livree')
      .not('statut', 'eq', 'annulee')
      .select()
      .single();
    if (error) {
      if (error.code === '42703') {
        throw new Error('Colonne date_livraison_prevue absente : exécutez la migration SQL.');
      }
      throw error;
    }
    if (!data) throw new Error('Commande introuvable ou déjà clôturée.');

    const dateTexte = new Date(dateISO).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const reference = data.reference ? ` #${data.reference}` : '';
    try {
      await notificationsService.notifierClient(
        data.client_id,
        commandeId,
        'Livraison programmée',
        `La livraison de votre commande${reference} est programmée le ${dateTexte}. Présentez votre QR code au fournisseur ce jour-là.`,
      );
    } catch (notifError: any) {
      console.warn('Notification programmation ignorée :', notifError?.message);
    }
    return data;
  },

  async confirmerLivraisonParQr(fournisseurId: string, qrValue: string) {
    try {
      const { data, error } = await supabase.rpc('confirmer_livraison_par_qr', {
        p_qr_token: qrValue,
        p_fournisseur_id: fournisseurId,
      });
      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;
      if (!result?.commande_id) return null;

      const dateTexte = new Date(result.date_livraison || Date.now()).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const reference = result.reference ? ` #${result.reference}` : '';
      try {
        await notificationsService.notifierClient(
          result.client_id,
          result.commande_id,
          'Commande livrée',
          `Votre commande${reference} a été livrée le ${dateTexte}. Merci pour votre confiance.`,
        );
      } catch (notifError: any) {
        console.warn('Notification livraison ignorée :', notifError?.message);
      }
      return result;
    } catch (error: any) {
      console.error('Erreur confirmerLivraisonParQr:', error.message, error.code);
      if (error?.code && error.code !== 'P0001') {
        throw new Error(
          'La confirmation par QR code est indisponible. Vérifiez que la migration SQL a bien été exécutée sur la base de données.',
        );
      }
      throw error;
    }
  },

  async getStatsFournisseur(fournisseurId: string) {
    try {
      const { count: produitsCount, error: produitsError } = await supabase
        .from('produits')
        .select('*', { count: 'exact', head: true })
        .eq('fournisseur_id', fournisseurId);
      if (produitsError) throw produitsError;

      const { data: itemsData, error: itemsError } = await supabase
        .from('commande_items')
        .select(`
          quantite,
          sous_total,
          commandes: commande_id (statut)
        `)
        .eq('fournisseur_id', fournisseurId);
      if (itemsError) throw itemsError;

      const items = (itemsData || []).filter((i: any) => {
        const commande = Array.isArray(i.commandes) ? i.commandes[0] : i.commandes;
        return commande?.statut !== 'annulee';
      });
      const statutDe = (i: any) => {
        const commande = Array.isArray(i.commandes) ? i.commandes[0] : i.commandes;
        return commande?.statut;
      };
      const livrees = items.filter((i: any) => statutDe(i) === 'livree');
      const enAttente = items.filter(
        (i: any) => statutDe(i) === 'en_attente' || statutDe(i) === 'a_preparer',
      );

      const { data: produitsData, error: stockError } = await supabase
        .from('produits')
        .select('stock')
        .eq('fournisseur_id', fournisseurId);
      if (stockError) throw stockError;

      const stockTotal =
        produitsData?.reduce((acc: number, p: any) => acc + (p.stock || 0), 0) || 0;

      return {
        totalProduits: produitsCount || 0,
        totalCommandes: livrees.length,
        enAttente: enAttente.length,
        stockTotal,
      };
    } catch (error: any) {
      console.error('Erreur getStatsFournisseur:', error.message);
      return { totalProduits: 0, totalCommandes: 0, enAttente: 0, stockTotal: 0 };
    }
  },

  async getVentesFournisseur(fournisseurId: string) {
    try {
      const { data, error } = await supabase
        .from('commande_items')
        .select(`
          quantite,
          prix_unitaire,
          sous_total,
          produit_id,
          produits: produit_id (id, nom, stock, categorie_id, categories: categorie_id (id, nom)),
          commandes: commande_id (statut)
        `)
        .eq('fournisseur_id', fournisseurId);
      if (error) throw error;

      const statutDe = (item: any) => {
        const commande = Array.isArray(item.commandes) ? item.commandes[0] : item.commandes;
        return commande?.statut;
      };
      const ventes = (data || []).filter((item: any) => statutDe(item) === 'livree');
      const produitsMap = new Map<string, any>();
      const categoriesMap = new Map<string, any>();

      ventes.forEach((item: any) => {
        const product = Array.isArray(item.produits) ? item.produits[0] : item.produits;
        if (!product) return;

        const currentProduct = produitsMap.get(product.id) || {
          id: product.id,
          nom: product.nom,
          quantiteVendue: 0,
          montantVendu: 0,
        };
        currentProduct.quantiteVendue += item.quantite || 0;
        currentProduct.montantVendu += Number(
          item.sous_total || item.quantite * item.prix_unitaire || 0,
        );
        produitsMap.set(product.id, currentProduct);
      });

      const { data: produits, error: produitsError } = await supabase
        .from('produits')
        .select('id, stock, categorie_id, categories: categorie_id (id, nom)')
        .eq('fournisseur_id', fournisseurId);
      if (produitsError) throw produitsError;

      (produits || []).forEach((product: any) => {
        const category = Array.isArray(product.categories)
          ? product.categories[0]
          : product.categories;
        const categoryId = product.categorie_id || 'sans-categorie';
        const currentCategory = categoriesMap.get(categoryId) || {
          id: categoryId,
          nom: category?.nom || 'Sans catégorie',
          stockRestant: 0,
          produits: 0,
        };
        currentCategory.stockRestant += product.stock || 0;
        currentCategory.produits += 1;
        categoriesMap.set(categoryId, currentCategory);
      });

      const produitsVendus = Array.from(produitsMap.values()).sort(
        (a, b) => b.quantiteVendue - a.quantiteVendue,
      );
      return {
        produitsVendus,
        categories: Array.from(categoriesMap.values()).sort(
          (a, b) => b.stockRestant - a.stockRestant,
        ),
        totalVendu: produitsVendus.reduce((sum, product) => sum + product.quantiteVendue, 0),
        chiffreAffaires: produitsVendus.reduce((sum, product) => sum + product.montantVendu, 0),
        produitVedette: produitsVendus[0] || null,
      };
    } catch (error: any) {
      console.error('Erreur getVentesFournisseur:', error.message);
      return {
        produitsVendus: [],
        categories: [],
        totalVendu: 0,
        chiffreAffaires: 0,
        produitVedette: null,
      };
    }
  },

  async fournisseurExists(userId: string) {
    try {
      const { data, error } = await supabase
        .from('fournisseurs')
        .select('id')
        .eq('user_id', userId)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return !!data;
    } catch (error: any) {
      console.error('Erreur fournisseurExists:', error.message);
      return false;
    }
  },

  async createFournisseurProfile(userId: string, data: any) {
    try {
      const { error } = await supabase.from('fournisseurs').insert({
        user_id: userId,
        nom_boutique: data.nom_boutique,
        description: data.description,
        adresse: data.adresse,
        telephone: data.telephone,
        statut: 'actif',
      });
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('Erreur createFournisseurProfile:', error.message);
      return false;
    }
  },

  async updateFournisseurProfile(userId: string, data: Partial<FournisseurProfil>) {
    try {
      const { error } = await supabase.from('fournisseurs').update(data).eq('user_id', userId);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('Erreur updateFournisseurProfile:', error.message);
      return false;
    }
  },

  async updateFournisseurTelephone(userId: string, telephone: string) {
    try {
      const { error } = await supabase
        .from('fournisseurs')
        .update({ telephone: telephone.trim() })
        .eq('user_id', userId);
      if (error) throw error;
      return true;
    } catch (error: any) {
      console.error('Erreur updateFournisseurTelephone:', error.message);
      return false;
    }
  },
};
