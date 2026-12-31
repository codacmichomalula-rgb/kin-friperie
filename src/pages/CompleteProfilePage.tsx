import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Loader2, Lock, Phone, ShieldCheck, User } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { authService } from '../services/auth';

export default function CompleteProfilePage() {
  const { logoUrl } = useApp();
  const { user, loading, refreshUser } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate('/login?redirect=%2Fcompleter', { replace: true });
      return;
    }
    setNom(user.nom || '');
    setTelephone(user.telephone || '');
    if (user.profile_completed !== false) {
      navigate('/profile', { replace: true });
    }
  }, [user, loading, navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (nom.trim().length < 2) {
      setError('Indiquez votre nom complet.');
      return;
    }
    if (password.length < 6) {
      setError('Choisissez un mot de passe d’au moins 6 caractères.');
      return;
    }
    if (password !== confirm) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setSaving(true);
    const passwordResult = await authService.definirMotDePasse(password);
    if (!passwordResult.ok) {
      setSaving(false);
      setError(passwordResult.message || 'Impossible de définir le mot de passe.');
      return;
    }

    const profileResult = await authService.updateProfile({
      nom: nom.trim(),
      telephone: telephone.trim(),
      profile_completed: true,
    });
    if (!profileResult.ok) {
      setSaving(false);
      setError(profileResult.message || 'Impossible d’enregistrer le profil.');
      return;
    }

    await refreshUser();
    setSaving(false);
    notify('Votre compte est prêt. Bienvenue !');
    navigate('/profile', { replace: true });
  };

  if (loading || !user) {
    return (
      <div className="page-pad">
        <div className="container page-loader">
          <Loader2 className="spin" size={28} />
          <span>Chargement…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="complete-page page-pad">
      <div className="container complete-page__grid">
        <div className="complete-page__intro">
          <Link to="/" className="auth-brand">
            <img src={logoUrl} alt="" />
            <span><strong>KIN</strong> FRIPERIE</span>
          </Link>
          <span className="eyebrow eyebrow--plain">Dernière étape</span>
          <h1>Terminez votre profil.</h1>
          <p>
            Ajoutez vos informations pour sécuriser votre compte et faciliter vos
            prochaines commandes.
          </p>
          <ul className="check-list">
            <li><Check size={16} /> Votre nom sur les commandes</li>
            <li><Check size={16} /> Un téléphone pour la livraison</li>
            <li><Check size={16} /> Un mot de passe pour vous connecter sans Google</li>
          </ul>
          <div className="complete-page__note">
            <ShieldCheck size={18} />
            <span>Vos informations restent privées et sécurisées.</span>
          </div>
        </div>

        <div className="auth-card">
          <span className="eyebrow eyebrow--plain">Mon compte</span>
          <h2>Mes informations</h2>

          {error ? <div className="form-error">{error}</div> : null}

          <form className="form-stack" onSubmit={submit}>
            <label>
              <span>Nom complet</span>
              <div className="input-with-icon">
                <User size={17} />
                <input value={nom} onChange={(event) => setNom(event.target.value)} placeholder="Votre nom" required />
              </div>
            </label>

            <label>
              <span>Téléphone</span>
              <div className="input-with-icon">
                <Phone size={17} />
                <input value={telephone} onChange={(event) => setTelephone(event.target.value)} placeholder="+243…" inputMode="tel" required />
              </div>
            </label>

            <label>
              <span>Mot de passe</span>
              <div className="input-with-icon">
                <Lock size={17} />
                <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Au moins 6 caractères" autoComplete="new-password" required />
              </div>
            </label>

            <label>
              <span>Confirmer le mot de passe</span>
              <div className="input-with-icon">
                <Lock size={17} />
                <input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Répétez le mot de passe" autoComplete="new-password" required />
              </div>
            </label>

            <button type="submit" className="button button--primary button--full button--lg" disabled={saving}>
              {saving ? <Loader2 className="spin" size={18} /> : <ArrowRight size={18} />}
              {saving ? 'Enregistrement…' : 'Terminer mon profil'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
