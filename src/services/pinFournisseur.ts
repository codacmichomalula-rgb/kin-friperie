import { supabase } from './supabase';
import { readString, writeString } from './storage';

const CLEF_CHANGEMENT = 'fournisseur:pin:changement';

type Abonne = () => void;
const abonnes = new Set<Abonne>();

export function ecouterChangementDemande(fn: Abonne): () => void {
  abonnes.add(fn);
  return () => {
    abonnes.delete(fn);
  };
}

function notifierChangement() {
  abonnes.forEach((fn) => fn());
}

export interface StatutPin {
  defini: boolean;
  tentativesRestantes: number;
  bloqueJusqua: string | null;
}

export interface ResultatVerification {
  ok: boolean;
  message: string;
  tentativesRestantes: number;
  bloqueJusqua: string | null;
}

function lireStatut(ligne: any): StatutPin {
  return {
    defini: ligne?.defini === true,
    tentativesRestantes: Number(ligne?.tentatives_restantes ?? 5),
    bloqueJusqua: ligne?.bloque_jusqu_a ?? null,
  };
}

function messageErreur(error: any, repli: string): string {
  const brut = String(error?.message || '');
  if (/Session absente/i.test(brut)) return 'Session absente : reconnectez-vous.';
  if (/fournisseurs/i.test(brut) || /security definer/i.test(brut)) {
    return 'Accès réservé aux comptes fournisseurs.';
  }
  return repli;
}

export const pinFournisseurService = {
  async statut(): Promise<StatutPin> {
    const { data, error } = await supabase.rpc('statut_pin_fournisseur');
    if (error) throw new Error(error.message);
    const ligne = Array.isArray(data) ? data[0] : data;
    return lireStatut(ligne);
  },

  async verifier(pin: string): Promise<ResultatVerification> {
    const { data, error } = await supabase.rpc('verifier_pin_fournisseur', { p_pin: pin });
    if (error) {
      return {
        ok: false,
        message: messageErreur(error, 'Vérification impossible. Réessayez.'),
        tentativesRestantes: 0,
        bloqueJusqua: null,
      };
    }
    const ligne = Array.isArray(data) ? data[0] : data;
    return {
      ok: ligne?.ok === true,
      message: String(ligne?.message || 'Code incorrect.'),
      tentativesRestantes: Number(ligne?.tentatives_restantes ?? 0),
      bloqueJusqua: ligne?.bloque_jusqu_a ?? null,
    };
  },

  async definir(pin: string): Promise<{ ok: boolean; message: string }> {
    const { error } = await supabase.rpc('definir_pin_fournisseur', { p_pin: pin });
    if (error) {
      return { ok: false, message: messageErreur(error, 'Enregistrement impossible. Réessayez.') };
    }
    return { ok: true, message: 'Code enregistré.' };
  },

  async demanderChangement() {
    writeString(CLEF_CHANGEMENT, '1');
    notifierChangement();
  },

  async consommerDemandeChangement(): Promise<boolean> {
    const valeur = readString(CLEF_CHANGEMENT);
    if (!valeur) return false;
    writeString(CLEF_CHANGEMENT, '');
    return true;
  },
};
