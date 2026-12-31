import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { authService } from '../services/auth';

let retourTraite = false;

export default function AuthCallbackPage() {
  const { refreshUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  useEffect(() => {
    let actif = true;
    if (retourTraite) return;
    retourTraite = true;

    void (async () => {
      try {
        const profil = await authService.finaliserRetourAuth();
        if (!actif) return;
        if (!profil) throw new Error('Connexion interrompue. Réessayez.');

        await refreshUser();
        navigate(
          profil.profile_completed === false
            ? '/completer'
            : profil.role === 'fournisseur'
              ? '/fournisseur/dashboard'
              : '/profile',
          { replace: true },
        );
      } catch (err: any) {
        if (actif) setError(err.message || 'Connexion impossible.');
      }
    })();

    return () => {
      actif = false;
    };
  }, [navigate, refreshUser]);

  return (
    <div className="page-pad">
      <div className="container auth-callback">
        {error ? (
          <>
            <div className="empty-state__icon empty-state__icon--danger"><XCircle size={30} /></div>
            <h1>Connexion impossible</h1>
            <p>{error}</p>
            <Link to="/login" className="button button--primary">
              Réessayer <ArrowRight size={17} />
            </Link>
          </>
        ) : (
          <>
            <Loader2 className="spin" size={34} />
            <h1>Connexion en cours…</h1>
            <p>Nous sécurisons votre session. Un instant.</p>
          </>
        )}
      </div>
    </div>
  );
}
