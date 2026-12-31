import { supabase } from './supabase';
import { fournisseurService } from './fournisseur';

export type Banniere = {
  id: string;
  fournisseur_id: string;
  image_url: string | null;
  video_url?: string | null;
  video_duree?: number | null;
  position: number;
  actif: boolean;
};

export async function getLogoUrl(): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('boutique_medias')
      .select('logo_url')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) return null;
    const url = (data as { logo_url?: string | null } | null)?.logo_url;
    return url && url.trim() ? url.trim() : null;
  } catch {
    return null;
  }
}

export async function getBannieres(): Promise<Banniere[]> {
  try {
    const { data, error } = await supabase
      .from('bannieres')
      .select('id, fournisseur_id, image_url, video_url, video_duree, position, actif')
      .eq('actif', true)
      .order('position', { ascending: true });

    if (error || !Array.isArray(data)) return [];
    return data as Banniere[];
  } catch {
    return [];
  }
}

export async function getBannieresFournisseur(fournisseurId: string): Promise<Banniere[]> {
  try {
    const { data, error } = await supabase
      .from('bannieres')
      .select('id, fournisseur_id, image_url, video_url, video_duree, position, actif')
      .eq('fournisseur_id', fournisseurId)
      .order('position', { ascending: true });
    if (error || !Array.isArray(data)) return [];
    return data as Banniere[];
  } catch {
    return [];
  }
}

export async function getLogoFournisseur(fournisseurId: string): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('boutique_medias')
      .select('logo_url')
      .eq('fournisseur_id', fournisseurId)
      .maybeSingle();
    if (error) return null;
    const url = (data as { logo_url?: string | null } | null)?.logo_url;
    return url && url.trim() ? url.trim() : null;
  } catch {
    return null;
  }
}

export async function setLogoUrl(fournisseurId: string, logoUrl: string | null) {
  const { data: existante } = await supabase
    .from('boutique_medias')
    .select('id')
    .eq('fournisseur_id', fournisseurId)
    .maybeSingle();

  if (existante) {
    const { error } = await supabase
      .from('boutique_medias')
      .update({ logo_url: logoUrl, updated_at: new Date().toISOString() })
      .eq('id', existante.id);
    if (error) throw new Error(error.message);
    return;
  }

  const { error } = await supabase
    .from('boutique_medias')
    .insert({ fournisseur_id: fournisseurId, logo_url: logoUrl, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

export async function addBanniere(
  fournisseurId: string,
  imageUrl: string | null,
  videoUrl?: string | null,
  videoDuree?: number | null,
) {
  const { data: existantes } = await supabase
    .from('bannieres')
    .select('position')
    .eq('fournisseur_id', fournisseurId);

  const positions = (existantes || []).map((b) => (b as { position: number }).position || 0);
  const position = positions.length ? Math.max(...positions) + 1 : 0;

  const { error } = await supabase.from('bannieres').insert({
    fournisseur_id: fournisseurId,
    image_url: imageUrl,
    video_url: videoUrl || null,
    video_duree: videoUrl ? videoDuree ?? null : null,
    position,
    actif: true,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function updateBanniereVideo(
  banniereId: string,
  videoUrl: string | null,
  videoDuree?: number | null,
) {
  const { error } = await supabase
    .from('bannieres')
    .update({
      video_url: videoUrl || null,
      video_duree: videoUrl ? videoDuree ?? null : null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', banniereId);
  if (error) throw new Error(error.message);
}

export async function updateBanniere(
  banniereId: string,
  updates: Partial<Pick<Banniere, 'image_url' | 'position' | 'actif'>>,
) {
  const { error } = await supabase
    .from('bannieres')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', banniereId);
  if (error) throw new Error(error.message);
}

export async function deleteBanniere(banniereId: string) {
  const { error } = await supabase.from('bannieres').delete().eq('id', banniereId);
  if (error) throw new Error(error.message);
}

export async function uploadImage(file: File, folder: string) {
  return fournisseurService.uploadImage(file, folder);
}
