import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  Coins,
  ExternalLink,
  Lock,
  LogOut,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  DIGITAL_CORE,
  POLITIQUE_CONFIDENTIALITE_URL,
  SUPPORT_URL,
} from '../constants/digitalcore';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { useMonnaie } from '../contexts/MonnaieContext';
import { useToast } from '../contexts/ToastContext';
import { authService } from '../services/auth';
import { CURRENCIES } from '../services/monnaie';
import Modal from '../components/Modal';

export default function SettingsPage() {
  const { theme, setTheme } = useApp();
  const { currency, setCurrency } = useMonnaie();
  const { user, signOut } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordError('');
    if (password.length < 6) {
      setPasswordError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (password !== confirm) {
      setPasswordError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setPasswordSaving(true);
    const result = await authService.definirMotDePasse(password);
    setPasswordSaving(false);
    if (!result.ok) {
      setPasswordError(result.message || 'Impossible de modifier le mot de passe.');
      return;
    }
    setPassword('');
    setConfirm('');
    notify('Mot de passe mis à jour.');
  };

  const supprimer = async () => {
    if (deleteConfirm.trim().toUpperCase() !== 'SUPPRIMER') {
      notify('Tapez SUPPRIMER pour confirmer.', 'error');
      return;
    }
    setDeleting(true);
    const result = await authService.supprimerCompte();
    setDeleting(false);
    if (!result.ok) {
      notify(result.message || 'Suppression impossible.', 'error');
      return;
    }
    notify('Votre compte a été supprimé.', 'info');
    navigate('/');
  };

  const deconnexion = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="settings-page page-pad">
      <div className="container container--narrow">
        <div className="page-heading">
          <span className="eyebrow eyebrow--plain">Mon espace</span>
          <h1>Paramètres</h1>
          <p>Personnalisez votre expérience et gérez la sécurité de votre compte.</p>
        </div>

        <section className="settings-section">
          <div className="settings-section__head">
            <h2>Apparence</h2>
            <p>Choisissez le thème qui vous convient.</p>
          </div>
          <div className="theme-options">
            <button type="button" className={theme === 'clair' ? 'is-active' : ''} onClick={() => setTheme('clair')}>
              <span className="theme-options__preview theme-options__preview--light"><Sun size={22} /></span>
              <span><strong>Thème clair</strong><small>Lumineux et épuré</small></span>
              {theme === 'clair' ? <Check size={18} /> : null}
            </button>
            <button type="button" className={theme === 'sombre' ? 'is-active' : ''} onClick={() => setTheme('sombre')}>
              <span className="theme-options__preview theme-options__preview--dark"><Moon size={22} /></span>
              <span><strong>Thème sombre</strong><small>Confort visuel le soir</small></span>
              {theme === 'sombre' ? <Check size={18} /> : null}
            </button>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section__head">
            <h2>Devise d’affichage</h2>
            <p>Les prix de la boutique s’afficheront dans la devise choisie.</p>
          </div>
          <div className="currency-options">
            {CURRENCIES.map((item) => (
              <button
                key={item.code}
                type="button"
                className={currency === item.code ? 'is-active' : ''}
                onClick={() => setCurrency(item.code)}
              >
                <Coins size={19} />
                <span><strong>{item.label}</strong><small>{item.code === 'FC' ? 'Monnaie locale' : 'Devise internationale'}</small></span>
                {currency === item.code ? <Check size={18} /> : null}
              </button>
            ))}
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-section__head">
            <h2>Sécurité</h2>
            <p>Modifiez le mot de passe de votre compte.</p>
          </div>
          <form className="settings-form" onSubmit={changePassword}>
            <div className="form-grid form-grid--two">
              <label>
                <span>Nouveau mot de passe</span>
                <div className="input-with-icon">
                  <Lock size={17} />
                  <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Au moins 6 caractères" autoComplete="new-password" />
                </div>
              </label>
              <label>
                <span>Confirmer le mot de passe</span>
                <div className="input-with-icon">
                  <Lock size={17} />
                  <input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Répétez le mot de passe" autoComplete="new-password" />
                </div>
              </label>
            </div>
            {passwordError ? <div className="form-error">{passwordError}</div> : null}
            <button type="submit" className="button button--primary" disabled={passwordSaving}>
              {passwordSaving ? <Loader2 className="spin" size={17} /> : null}
              {passwordSaving ? 'Mise à jour…' : 'Modifier le mot de passe'}
            </button>
          </form>
        </section>

        <section className="settings-section">
          <div className="settings-section__head">
            <h2>Compte</h2>
            <p>{user?.email}</p>
          </div>
          <div className="settings-links">
            <button type="button" onClick={deconnexion}><LogOut size={18} /><span>Se déconnecter<small>Quitter ma session sur cet appareil</small></span></button>
            <a href={SUPPORT_URL} target="_blank" rel="noreferrer"><ShieldCheck size={18} /><span>Support<small>Contacter Digital Core</small></span><ExternalLink size={16} /></a>
            <a href={POLITIQUE_CONFIDENTIALITE_URL} target="_blank" rel="noreferrer"><ShieldCheck size={18} /><span>Confidentialité<small>Politique de protection des données</small></span><ExternalLink size={16} /></a>
            <Link to="/a-propos"><ShieldCheck size={18} /><span>À propos de KIN FRIPERIE<small>Notre histoire et notre engagement</small></span></Link>
          </div>
          <div className="danger-zone">
            <div>
              <strong>Supprimer mon compte</strong>
              <p>Cette action est définitive et supprime vos données personnelles.</p>
            </div>
            <button type="button" className="button button--danger-ghost" onClick={() => { setDeleteConfirm(''); setDeleteOpen(true); }}>
              <Trash2 size={16} /> Supprimer
            </button>
          </div>
          <p className="settings-footer-note">Support : <a href={`mailto:${DIGITAL_CORE.email}`}>{DIGITAL_CORE.email}</a></p>
        </section>
      </div>

      <Modal open={deleteOpen} title="Supprimer mon compte" onClose={() => setDeleteOpen(false)} size="sm">
        <div className="cancel-modal">
          <div className="empty-state__icon empty-state__icon--danger"><Trash2 size={27} /></div>
          <p>
            Cette action supprime définitivement votre compte et vos informations personnelles.
            Pour confirmer, tapez <strong>SUPPRIMER</strong>.
          </p>
          <input
            value={deleteConfirm}
            onChange={(event) => setDeleteConfirm(event.target.value)}
            placeholder="SUPPRIMER"
            className="danger-input"
          />
          <div className="modal-actions">
            <button type="button" className="button button--outline" onClick={() => setDeleteOpen(false)}>Annuler</button>
            <button type="button" className="button button--danger" onClick={supprimer} disabled={deleting}>
              {deleting ? 'Suppression…' : 'Supprimer mon compte'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
