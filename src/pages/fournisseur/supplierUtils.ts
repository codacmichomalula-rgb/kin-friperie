export const IMAGE_ACCEPT =
  'image/*,.jpg,.jpeg,.jfif,.png,.webp,.gif,.bmp,.avif,.heic,.heif,.tif,.tiff';
export const IMAGE_FORMATS = ['JPG', 'PNG', 'WEBP', 'GIF', 'AVIF', 'HEIC'];

export function estFichierImage(fichier: File): boolean {
  if (fichier.type?.toLowerCase().startsWith('image/')) return true;
  return /\.(jpe?g|jfif|png|webp|gif|bmp|avif|heic|heif|tiff?)$/i.test(fichier.name);
}

export const STATUTS_COMMANDE: Record<string, { label: string; tone: string }> = {
  en_attente: { label: 'En attente', tone: 'warn' },
  a_preparer: { label: 'À préparer', tone: 'info' },
  expediee: { label: 'Expédiée', tone: 'info' },
  en_livraison: { label: 'En livraison', tone: 'info' },
  livree: { label: 'Livrée', tone: 'success' },
  annulee: { label: 'Annulée', tone: 'danger' },
};

export function statutLabel(statut?: string | null): string {
  return STATUTS_COMMANDE[String(statut || '')]?.label || 'En attente';
}

export function statutTone(statut?: string | null): string {
  return STATUTS_COMMANDE[String(statut || '')]?.tone || 'warn';
}

export function formatDate(value?: string | null, avecHeure = false): string {
  if (!value) return '—';
  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    if (avecHeure) {
      return date.toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function formatDateCourt(value?: string | null): string {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function valeurUnique<T>(valeur: T | T[] | null | undefined): T | null {
  if (!valeur) return null;
  return Array.isArray(valeur) ? valeur[0] || null : valeur;
}

export interface CommandeGroupee {
  id: string;
  reference?: string;
  statut?: string;
  statut_client?: string;
  total?: number;
  date_commande?: string;
  date_livraison_prevue?: string | null;
  adresse_livraison?: string;
  commune?: string;
  quartier?: string;
  numero?: string;
  avenue?: string;
  telephone_livraison?: string;
  client?: { nom?: string; telephone?: string; email?: string } | null;
  items: any[];
}

export function grouperCommandes(items: any[]): CommandeGroupee[] {
  const map = new Map<string, CommandeGroupee>();
  for (const item of items || []) {
    const commande = valeurUnique(item.commandes);
    if (!commande?.id) continue;
    const existante = map.get(commande.id);
    if (existante) {
      existante.items.push(item);
      continue;
    }
    map.set(commande.id, {
      id: commande.id,
      reference: commande.reference,
      statut: commande.statut,
      statut_client: commande.statut_client,
      total: Number(commande.total || 0),
      date_commande: commande.date_commande,
      date_livraison_prevue: commande.date_livraison_prevue || null,
      adresse_livraison: commande.adresse_livraison,
      commune: commande.commune,
      quartier: commande.quartier,
      numero: commande.numero,
      avenue: commande.avenue,
      telephone_livraison: commande.telephone_livraison,
      client: valeurUnique(commande.users),
      items: [item],
    });
  }
  return Array.from(map.values()).sort((a, b) => {
    const da = new Date(a.date_commande || 0).getTime();
    const db = new Date(b.date_commande || 0).getTime();
    return db - da;
  });
}
