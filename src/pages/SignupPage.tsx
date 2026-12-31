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
  Phone,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { authService } from '../services/auth';

export default function SignupPage() {
  const { logoUrl } = useApp();
  const { user, refreshUser } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get('redirect') || '/profile';

  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  useEffect(() => {
    if (user && user.profile_completed !== false) {
      navigate(redirect, { replace: true });
    }
  }, [user, redirect, navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    if (nom.trim().length < 2) {
      setError('Indiquez votre nom complet.');
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (password !== confirm) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    const result = await authService.signUpClient(email, password, nom.trim(), telephone.trim());
    setLoading(false);

    if (!result.ok) {
      setError(result.message || 'Inscription impossible.');
      return;
    }

    if (result.requiresConfirmation) {
      setConfirmation(result.message || 'Vérifiez votre boîte e-mail pour confirmer votre compte.');
      return;
    }

    const current = await refreshUser();
    if (!current) {
      setError(
        "Votre compte a bien été créé, mais votre espace n'a pas pu s'ouvrir automatiquement. Connectez-vous pour continuer.",
      );
      return;
    }
    notify('Compte créé. Bienvenue chez KIN FRIPERIE !');
    navigate(current.profile_completed === false ? '/completer' : redirect, { replace: true });
  };

  const google = async () => {
    setError('');
    try {
      await authService.signInWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Inscription Google impossible.');
    }
  };

  const apple = async () => {
    setError('');
    try {
      await authService.signInWithApple();
    } catch (err: any) {
      setError(err.message || 'Inscription Apple impossible.');
    }
  };

  const resend = async () => {
    setResending(true);
    const result = await authService.renvoyerConfirmation(email);
    setResending(false);
    setResendMessage(result.message || '');
  };

  if (confirmation) {
    return (
      <div className="auth-page">
        <div className="auth-page__visual">
          <Link to="/" className="auth-brand">
            <img src={logoUrl} alt="" />
            <span><strong>KIN</strong> FRIPERIE</span>
          </Link>
          <div className="auth-page__visual-content">
            <span className="eyebrow eyebrow--light"><Mail size={15} /> Vérifiez votre e-mail</span>
            <h1>Un dernier pas avant de commencer.</h1>
            <p>Votre compte a bien été créé. Confirmez votre adresse e-mail pour accéder à votre espace.</p>
          </div>
        </div>
        <div className="auth-page__form-wrap">
          <div className="auth-card auth-card--center">
            <div className="success-modal__icon"><Mail size={28} /></div>
            <h2>Vérifiez votre boîte de réception</h2>
            <p className="auth-card__lead">{confirmation}</p>
            {resendMessage ? <div className="form-info">{resendMessage}</div> : null}
            <button
              type="button"
              className="button button--outline button--full"
              onClick={resend}
              disabled={resending}
            >
              {resending ? 'Envoi…' : "Renvoyer l'e-mail de confirmation"}
            </button>
            <Link to="/login" className="button button--primary button--full">Retour à la connexion</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <div className="auth-page__visual auth-page__visual--signup">
        <Link to="/" className="auth-brand">
          <img src={logoUrl} alt="" />
          <span><strong>KIN</strong> FRIPERIE</span>
        </Link>
        <div className="auth-page__visual-content">
          <span className="eyebrow eyebrow--light"><Sparkles size={15} /> Rejoignez la communauté</span>
          <h1>Créez votre compte et trouvez votre style.</h1>
          <p>
            Suivez vos commandes, enregistrez vos adresses et gardez vos pièces
            préférées à portée de main.
          </p>
          <ul>
            <li><Check size={16} /> Commande en quelques minutes</li>
            <li><Truck size={16} /> Livraison dans votre commune</li>
            <li><ShieldCheck size={16} /> Paiement à la livraison</li>
          </ul>
        </div>
        <div className="auth-page__quote">
          <p>« Chaque pièce est choisie pour vous donner envie de la porter. »</p>
          <span>— L’équipe KIN FRIPERIE</span>
        </div>
      </div>

      <div className="auth-page__form-wrap">
        <div className="auth-card">
          <Link to="/" className="auth-card__back">← Retour à la boutique</Link>
          <span className="eyebrow eyebrow--plain">Nouveau client</span>
          <h2>Créer un compte</h2>
          <p className="auth-card__lead">Quelques informations et c’est parti.</p>

          {error ? <div className="form-error">{error}</div> : null}

          <form className="form-stack" onSubmit={submit}>
            <label>
              <span>Nom complet</span>
              <div className="input-with-icon">
                <User size={17} />
                <input value={nom} onChange={(event) => setNom(event.target.value)} placeholder="Votre nom" autoComplete="name" required />
              </div>
            </label>

            <div className="form-grid form-grid--two">
              <label>
                <span>E-mail</span>
                <div className="input-with-icon">
                  <Mail size={17} />
                  <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="vous@exemple.com" autoComplete="email" required />
                </div>
              </label>
              <label>
                <span>Téléphone</span>
                <div className="input-with-icon">
                  <Phone size={17} />
                  <input value={telephone} onChange={(event) => setTelephone(event.target.value)} placeholder="+243…" autoComplete="tel" inputMode="tel" />
                </div>
              </label>
            </div>

            <label>
              <span>Mot de passe</span>
              <div className="input-with-icon">
                <Lock size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Au moins 6 caractères"
                  autoComplete="new-password"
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
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  placeholder="Répétez le mot de passe"
                  autoComplete="new-password"
                  required
                />
              </div>
            </label>

            <button type="submit" className="button button--primary button--full button--lg" disabled={loading}>
              {loading ? 'Création du compte…' : <>Créer mon compte <ArrowRight size={17} /></>}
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
            Déjà un compte ? <Link to={`/login?redirect=${encodeURIComponent(redirect)}`}>Se connecter</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
