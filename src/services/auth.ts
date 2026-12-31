import { createClient } from '@supabase/supabase-js';
import { supabase, SUPABASE_ANON_KEY, SUPABASE_URL } from './supabase';
import { panierService } from './panier';

export interface User {
  id: string;
  nom: string;
  email: string;
  telephone?: string;
  role: 'client' | 'fournisseur';
  photo?: string;
  profile_completed?: boolean;
}

export type AuthResult = {
  ok: boolean;
  user?: User | null;
  message?: string;
  requiresConfirmation?: boolean;
};

const memoryStorageSonde = {
  getItem: () => Promise.resolve(null),
  setItem: () => Promise.resolve(),
  removeItem: () => Promise.resolve(),
};

function fonctionSqlAbsente(error: any): boolean {
  const texte = String(error?.code || error?.message || '').toLowerCase();
  return (
    texte.includes('42883') ||
    texte.includes('finaliser_profil_client') ||
    texte.includes('could not find the function') ||
    texte.includes('does not exist')
  );
}

function comparable(valeur: unknown): string {
  return String(valeur ?? '').trim().toLowerCase();
}

function messageConnexion(error: any): string {
  const brut = String(error?.message || '').trim();
  const normalisee = brut.toLowerCase();

  if (normalisee.includes('invalid login credentials') || normalisee.includes('invalid credentials')) {
    return (
      'E-mail ou mot de passe incorrect.\n\n' +
      "Si vous avez créé votre compte avec Google, il n'a pas de mot de passe : utilisez « Continuer avec Google »."
    );
  }
  if (normalisee.includes('email not confirmed')) {
    return "Votre adresse e-mail n'est pas encore confirmée. Vérifiez votre boîte de réception.";
  }
  if (normalisee.includes('rate limit') || normalisee.includes('too many')) {
    return 'Trop de tentatives. Patientez quelques minutes avant de réessayer.';
  }
  if (normalisee.includes('failed to fetch') || normalisee.includes('network')) {
    return 'Connexion internet indisponible. Vérifiez votre réseau et réessayez.';
  }
  if (normalisee.includes('database error') || normalisee.includes('does not exist')) {
    return "Votre compte est reconnu, mais sa fiche est incomplète en base. Réessayez ou contactez le support.";
  }
  return brut || 'Connexion impossible. Réessayez.';
}

const attendre = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const authService = {
  async signIn(email: string, password: string): Promise<AuthResult> {
    try {
      const courriel = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: courriel,
        password,
      });

      if (error) return { ok: false, message: messageConnexion(error) };
      if (!data.user) return { ok: false, message: 'Compte introuvable. Réessayez.' };

      const profil = await this.finaliserSessionActive(data.user);
      if (!profil) return { ok: false, message: 'Compte introuvable. Réessayez.' };

      return { ok: true, user: profil };
    } catch (error: any) {
      return { ok: false, message: messageConnexion(error) };
    }
  },

  async signUpClient(
    email: string,
    password: string,
    nom: string,
    telephone: string,
  ): Promise<AuthResult> {
    try {
      const courriel = email.trim().toLowerCase();
      const { data, error } = await supabase.auth.signUp({ email: courriel, password });
      if (error) throw error;

      if (!data.user) return { ok: false, message: 'Inscription impossible. Réessayez.' };

      // Session disponible (confirmation e-mail désactivée) : on crée la fiche
      // et on ouvre immédiatement l'espace du client.
      if (data.session) {
        await this.enregistrerProfil(data.user.id, nom, telephone, data.user.email);
        await this.assurerPanier(data.user.id);
        const profil = await this.getCurrentUser();
        return { ok: true, user: profil };
      }

      // Selon la configuration, la session peut arriver après coup : on tente
      // une connexion directe avant de conclure qu'un e-mail doit être validé.
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: courriel,
        password,
      });
      if (!signInError && signInData.session && signInData.user) {
        await this.enregistrerProfil(signInData.user.id, nom, telephone, signInData.user.email);
        await this.assurerPanier(signInData.user.id);
        const profil = await this.getCurrentUser();
        return { ok: true, user: profil };
      }

      return {
        ok: true,
        user: null,
        requiresConfirmation: true,
        message:
          'Compte créé. Confirmez votre adresse e-mail (un lien vous a été envoyé), puis connectez-vous.',
      };
    } catch (error: any) {
      return { ok: false, message: error.message || 'Inscription impossible.' };
    }
  },

  async enregistrerProfil(
    userId: string,
    nom: string,
    telephone: string,
    email?: string | null,
  ): Promise<void> {
    const valeurs = {
      nom: nom.trim(),
      telephone: telephone.trim() || null,
      profile_completed: true,
    };

    const { error } = await supabase
      .from('users')
      .upsert(
        { id: userId, email: email ?? null, role: 'client', ...valeurs },
        { onConflict: 'id' },
      );
    if (!error) return;

    // Repli 1 : fonction SECURITY DEFINER (même chemin que Google/Apple).
    const { error: erreurFonction } = await supabase.rpc('finaliser_profil_client', {
      p_nom: valeurs.nom,
      p_telephone: valeurs.telephone,
      p_photo: null,
      p_profile_completed: true,
    });
    if (!erreurFonction) return;

    // Repli 2 : la ligne existe déjà (déclencheur/OAuth), on la met à jour.
    await supabase.from('users').update(valeurs).eq('id', userId);
  },

  async renvoyerConfirmation(email: string): Promise<AuthResult> {
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
      });
      if (error) throw error;
      return {
        ok: true,
        message: 'E-mail de confirmation renvoyé. Vérifiez votre boîte de réception.',
      };
    } catch (error: any) {
      return { ok: false, message: error.message || 'Envoi impossible.' };
    }
  },

  async signInWithGoogle(): Promise<void> {
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) throw new Error(messageConnexion(error));
    if (data?.url) window.location.assign(data.url);
  },

  async signInWithApple(): Promise<void> {
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'apple',
      options: {
        redirectTo,
        scopes: 'name email',
      },
    });
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      if (msg.includes('provider is not enabled') || msg.includes('unsupported provider')) {
        throw new Error("La connexion Apple n'est pas encore activée. Utilisez Google ou un e-mail.");
      }
      throw new Error(messageConnexion(error));
    }
    if (data?.url) window.location.assign(data.url);
  },

  async finaliserRetourAuth(): Promise<User | null> {
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
    const lire = (cle: string) => url.searchParams.get(cle) || hash.get(cle);

    const erreur = lire('error_description') || lire('error');
    if (erreur) throw new Error(erreur);

    const code = url.searchParams.get('code');
    const accessToken = hash.get('access_token');
    const refreshToken = hash.get('refresh_token');

    // Nettoyer l'URL : évite de rejouer un code déjà consommé lors d'un rechargement.
    if (code || accessToken) {
      try {
        window.history.replaceState({}, document.title, `${url.origin}${url.pathname}`);
      } catch {
        // Certains navigateurs restreignent replaceState : sans conséquence ici.
      }
    }

    if (!code && accessToken && refreshToken) {
      // Retour « implicite » : les jetons arrivent directement dans le fragment.
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      if (error) throw error;
    } else {
      // PKCE : detectSessionInUrl peut déjà avoir échangé le code. On attend la
      // session, puis on échange nous-mêmes en dernier recours pour ne jamais
      // laisser l'utilisateur bloqué sur la page de retour.
      let { data } = await supabase.auth.getSession();
      for (let i = 0; !data.session && i < 30; i += 1) {
        await attendre(200);
        ({ data } = await supabase.auth.getSession());
      }

      if (!data.session && code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          const { data: relu } = await supabase.auth.getSession();
          if (!relu.session) throw error;
        }
      }
    }

    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    if (!data.user) return null;
    return this.finaliserSessionActive(data.user);
  },

  async finaliserSessionActive(
    authUser?: { id: string; email?: string | null; user_metadata?: Record<string, any> },
  ): Promise<User | null> {
    let utilisateur = authUser;
    if (!utilisateur) {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw error;
      utilisateur = data.user ?? undefined;
    }
    if (!utilisateur) return null;

    const nom =
      (utilisateur.user_metadata?.full_name as string | undefined)?.trim() ||
      utilisateur.email?.split('@')[0] ||
      'Client';

    const { data: existingUser, error: existingUserError } = await supabase
      .from('users')
      .select('*')
      .eq('id', utilisateur.id)
      .maybeSingle();

    if (existingUserError) throw existingUserError;
    if (existingUser) return existingUser as User;

    const { data: parFonction, error: erreurFonction } = await supabase.rpc(
      'finaliser_profil_client',
      {
        p_nom: nom,
        p_telephone: utilisateur.user_metadata?.phone || null,
        p_photo: null,
        p_profile_completed: false,
      },
    );

    if (parFonction) return parFonction as User;
    if (erreurFonction && !fonctionSqlAbsente(erreurFonction)) throw erreurFonction;

    const { data: reluApresFonction } = await supabase
      .from('users')
      .select('*')
      .eq('id', utilisateur.id)
      .maybeSingle();
    if (reluApresFonction) return reluApresFonction as User;

    const { data: newUser, error: userError } = await supabase
      .from('users')
      .insert({
        id: utilisateur.id,
        email: utilisateur.email,
        nom,
        telephone: utilisateur.user_metadata?.phone || null,
        role: 'client',
        profile_completed: false,
      })
      .select()
      .single();

    if (userError) throw userError;

    await this.assurerPanier(utilisateur.id);
    return newUser as User;
  },

  async assurerPanier(clientId: string) {
    const { count } = await supabase
      .from('paniers')
      .select('id', { count: 'exact', head: true })
      .eq('client_id', clientId);
    if (count && count > 0) return;
    await supabase.from('paniers').insert({ client_id: clientId });
  },

  async getCurrentUser(): Promise<User | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: userData, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      if (error) throw error;
      if (userData) return userData as User;

      return this.finaliserSessionActive(user);
    } catch (error: any) {
      console.warn('getCurrentUser', error?.message);
      return null;
    }
  },

  async updateProfile(updates: {
    nom: string;
    telephone?: string;
    photo?: string | null;
    profile_completed?: boolean;
  }): Promise<AuthResult> {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) return { ok: false, message: 'Session utilisateur introuvable.' };

      const nom = updates.nom.trim();
      const telephone = (updates.telephone ?? '').trim();
      const photo = updates.photo ?? null;

      const { data: parFonction, error: erreurFonction } = await supabase.rpc(
        'finaliser_profil_client',
        {
          p_nom: nom,
          p_telephone: telephone || null,
          p_photo: photo,
          p_profile_completed: updates.profile_completed ?? true,
        },
      );

      if (erreurFonction && !fonctionSqlAbsente(erreurFonction)) throw erreurFonction;

      if (!parFonction) {
        const { error } = await supabase
          .from('users')
          .update({
            nom,
            telephone: telephone || null,
            photo,
            profile_completed: updates.profile_completed,
          })
          .eq('id', userId);
        if (error) throw error;
        await this.assurerPanier(userId);
      }

      const { data: relu, error: erreurLecture } = await supabase
        .from('users')
        .select('nom, telephone, profile_completed, photo')
        .eq('id', userId)
        .maybeSingle();

      if (erreurLecture) throw erreurLecture;
      if (!relu) throw new Error('Ligne de profil introuvable après enregistrement.');
      if (comparable(relu.nom) !== comparable(nom)) throw new Error('Nom non enregistré.');
      if (comparable(relu.telephone) !== comparable(telephone)) {
        throw new Error('Téléphone non enregistré.');
      }
      if (updates.profile_completed && relu.profile_completed !== true) {
        throw new Error('Profil non validé par la base de données.');
      }

      return { ok: true };
    } catch (error: any) {
      return { ok: false, message: error.message || "Impossible d'enregistrer le profil." };
    }
  },

  async signOut(): Promise<boolean> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      panierService.clearLocalCart();
      return true;
    } catch (error: any) {
      console.error('signOut', error?.message);
      return false;
    }
  },

  async supprimerCompte(): Promise<AuthResult> {
    try {
      const { error } = await supabase.rpc('supprimer_mon_compte');
      if (error) {
        if (fonctionSqlAbsente(error)) {
          return { ok: false, message: 'La suppression de compte n’est pas encore activée.' };
        }
        throw error;
      }

      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      panierService.clearLocalCart();
      return { ok: true };
    } catch (error: any) {
      return { ok: false, message: error.message || 'Suppression impossible.' };
    }
  },

  async envoyerReinitialisation(email: string): Promise<AuthResult> {
    try {
      const courriel = email.trim().toLowerCase();
      const { error } = await supabase.auth.resetPasswordForEmail(courriel, {
        redirectTo: `${window.location.origin}/login?reset=1`,
      });
      if (error) throw error;

      try {
        await supabase.rpc('demander_reinitialisation_mot_de_passe', { p_email: courriel });
      } catch {
        // Traçabilité facultative.
      }

      return {
        ok: true,
        message:
          'Si un compte existe pour cette adresse, un lien de réinitialisation vient d’être envoyé.',
      };
    } catch (error: any) {
      return { ok: false, message: error.message || 'Envoi impossible.' };
    }
  },

  async definirMotDePasse(motDePasse: string): Promise<AuthResult> {
    try {
      const { error } = await supabase.auth.updateUser({ password: motDePasse });
      if (error) throw error;
      return { ok: true };
    } catch (error: any) {
      return { ok: false, message: error.message || 'Impossible de définir le mot de passe.' };
    }
  },

  async getUserRole(): Promise<'client' | 'fournisseur' | null> {
    const user = await this.getCurrentUser();
    return user?.role ?? null;
  },

  async determinerDestination(): Promise<string> {
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session?.user) return '/';
      const user = await this.getCurrentUser();
      if (user && user.profile_completed !== true) return '/completer';
      if (user?.role === 'fournisseur') return '/fournisseur/dashboard';
      return '/';
    } catch (error: any) {
      console.warn('determinerDestination', error?.message);
      return '/';
    }
  },

  async testerConnexion(email: string, password: string): Promise<boolean> {
    const sonde = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        storage: memoryStorageSonde as never,
        flowType: 'pkce',
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const { data, error } = await sonde.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    return !error && !!data?.user;
  },
};
