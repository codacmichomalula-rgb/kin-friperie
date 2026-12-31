import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Apple,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { authService } from '../services/auth';
import Modal from '../components/Modal';

export default function LoginPage() {
  const { logoUrl } = useApp();
  const { user, refreshUser } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirectParam = params.get('redirect');
  const destinationPour = (role?: string | null) =>
    redirectParam || (role === 'fournisseur' ? '/fournisseur/dashboard' : '/profile');
  const resetMode = params.get('reset') === '1';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    if (user && user.profile_completed !== false && !resetMode) {
      navigate(destinationPour(user.role), { replace: true });
    }
  }, [user, redirectParam, navigate, resetMode]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    const result = await authService.signIn(email, password);
    setLoading(false);

    if (!result.ok || !result.user) {
      setError(result.message || 'Connexion impossible.');
      return;
    }

    await refreshUser();
    notify(`Bienvenue, ${result.user.nom || 'cher client'} !`);
    navigate(
      result.user.profile_completed === false
        ? '/completer'
        : destinationPour(result.user.role),
      { replace: true },
    );
  };

  const google = async () => {
    setError('');
    try {
      await authService.signInWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Connexion Google impossible.');
    }
  };

  const apple = async () => {
    setError('');
    try {
      await authService.signInWithApple();
    } catch (err: any) {
      setError(err.message || 'Connexion Apple impossible.');
    }
  };

  const sendReset = async (event: React.FormEvent) => {
    event.preventDefault();
    setForgotLoading(true);
    setForgotMessage('');
    const result = await authService.envoyerReinitialisation(forgotEmail);
    setForgotLoading(false);
    setForgotMessage(result.message || '');
    if (result.ok) notify('Demande de réinitialisation envoyée.', 'success');
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setResetLoading(true);
    const result = await authService.definirMotDePasse(newPassword);
    setResetLoading(false);
    if (!result.ok) {
      setError(result.message || 'Impossible de changer le mot de passe.');
      return;
    }
    notify('Mot de passe mis à jour. Vous pouvez vous connecter.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-page__visual">
        <Link to="/" className="auth-brand">
          <img src={logoUrl} alt="" />
          <span><strong>KIN</strong> FRIPERIE</span>
        </Link>
        <div className="auth-page__visual-content">
          <span className="eyebrow eyebrow--light"><Sparkles size={15} /> Votre boutique de friperie</span>
          <h1>Vos pièces préférées, à portée de clic.</h1>
          <p>
            Retrouvez vos favoris, suivez vos commandes et profitez d’une
            expérience simple, pensée pour vous.
          </p>
          <ul>
            <li><Check size={16} /> Sélection de pièces uniques</li>
            <li><Truck size={16} /> Livraison à Kinshasa</li>
            <li><ShieldCheck size={16} /> Paiement à la livraison</li>
          </ul>
        </div>
        <div className="auth-page__quote">
          <p>« Des articles de qualité, un style unique et une livraison rapide. »</p>
          <span>— Un client KIN FRIPERIE</span>
        </div>
      </div>

      <div className="auth-page__form-wrap">
        <div className="auth-card">
          <Link to="/" className="auth-card__back">← Retour à la boutique</Link>

          {resetMode && user ? (
            <>
              <span className="eyebrow eyebrow--plain">Nouveau mot de passe</span>
              <h2>Choisissez un nouveau mot de passe</h2>
              <p className="auth-card__lead">Votre lien de réinitialisation est actif.</p>

              {error ? <div className="form-error">{error}</div> : null}

              <form className="form-stack" onSubmit={changePassword}>
                <label>
                  <span>Nouveau mot de passe</span>
                  <div className="input-with-icon">
                    <Lock size={17} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      placeholder="Au moins 6 caractères"
                      required
                    />
                    <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label="Afficher">
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>
                <label>
                  <span>Confirmer le mot de passe</span>
                  <div className="input-with-icon">
                    <Lock size={17} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPasswordConfirm}
                      onChange={(event) => setNewPasswordConfirm(event.target.value)}
                      placeholder="Répétez le mot de passe"
                      required
                    />
                  </div>
                </label>
                <button type="submit" className="button button--primary button--full button--lg" disabled={resetLoading}>
                  {resetLoading ? 'Mise à jour…' : 'Enregistrer le mot de passe'}
                </button>
              </form>
            </>
          ) : (
            <>
              <span className="eyebrow eyebrow--plain">Bon retour</span>
              <h2>Connexion</h2>
              <p className="auth-card__lead">Accédez à votre compte KIN FRIPERIE.</p>

              {error ? <div className="form-error">{error}</div> : null}

              <form className="form-stack" onSubmit={submit}>
                <label>
                  <span>Adresse e-mail</span>
                  <div className="input-with-icon">
                    <Mail size={17} />
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="vous@exemple.com"
                      autoComplete="email"
                      required
                    />
                  </div>
                </label>

                <label>
                  <span>Mot de passe</span>
                  <div className="input-with-icon">
                    <Lock size={17} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Votre mot de passe"
                      autoComplete="current-password"
                      required
                    />
                    <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label="Afficher le mot de passe">
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </label>

                <div className="auth-card__row">
                  <span />
                  <button type="button" className="link-button" onClick={() => { setForgotOpen(true); setForgotEmail(email); }}>
                    Mot de passe oublié ?
                  </button>
                </div>

                <button type="submit" className="button button--primary button--full button--lg" disabled={loading}>
                  {loading ? 'Connexion…' : <>Se connecter <ArrowRight size={17} /></>}
                </button>
              </form>

              <div className="auth-divider"><span>ou</span></div>

              <button type="button" className="google-button" onClick={google}>
                <span className="google-button__icon">G</span>
                Continuer avec Google
              </button>
              <button type="button" className="apple-button" onClick={apple}>
                <Apple size={17} />
                Continuer avec Apple
              </button>

              <p className="auth-card__switch">
                Pas encore de compte ?{' '}
                <Link to={`/signup?redirect=${encodeURIComponent(destinationPour(null))}`}>Créer un compte</Link>
              </p>
            </>
          )}
        </div>
      </div>

      <Modal open={forgotOpen} title="Mot de passe oublié" onClose={() => setForgotOpen(false)} size="sm">
        <form className="form-stack" onSubmit={sendReset}>
          <p className="modal-lead">
            Indiquez votre adresse e-mail. Nous vous enverrons un lien pour choisir un nouveau mot de passe.
          </p>
          <label>
            <span>Adresse e-mail</span>
            <div className="input-with-icon">
              <Mail size={17} />
              <input
                type="email"
                value={forgotEmail}
                onChange={(event) => setForgotEmail(event.target.value)}
                placeholder="vous@exemple.com"
                required
              />
            </div>
          </label>
          {forgotMessage ? <div className="form-info">{forgotMessage}</div> : null}
          <button type="submit" className="button button--primary button--full" disabled={forgotLoading}>
            {forgotLoading ? 'Envoi…' : 'Envoyer le lien'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
