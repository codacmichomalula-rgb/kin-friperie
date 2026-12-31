import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Coins,
  ExternalLink,
  Languages,
  Lock,
  LogOut,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Type,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useAuth } from '../../contexts/AuthContext';
import { useMonnaie } from '../../contexts/MonnaieContext';
import { useToast } from '../../contexts/ToastContext';
import { authService } from '../../services/auth';
import { CURRENCIES } from '../../services/monnaie';
import {
  FONDS_CONVERSATION,
  LANGUES,
  TAILLES_POLICE,
  preferencesService,
} from '../../services/preferences';
import { pinFournisseurService } from '../../services/pinFournisseur';
import { SUPPORT_URL } from '../../constants/digitalcore';
import SupplierPageHead from './SupplierPageHead';

export default function SupplierSettingsPage() {
  const { theme, setTheme } = useApp();
  const { currency, setCurrency } = useMonnaie();
  const { signOut } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [police, setPolice] = useState<string>(preferencesService.getTaillePolice().id);
  const [fond, setFond] = useState<string>(preferencesService.getFondConversation().id);
  const [langue, setLangue] = useState(preferencesService.getLangue());
  const [notifications, setNotifications] = useState(preferencesService.getNotifications());
  const [password, setPassword] = useState('');
  const [passwordErreur, setPasswordErreur] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  const changerMotDePasse = async (event: React.FormEvent) => {
    event.preventDefault();
    setPasswordErreur('');
    if (password.length < 6) {
      setPasswordErreur('Au moins 6 caractères.');
      return;
    }
    setPasswordSaving(true);
    const result = await authService.definirMotDePasse(password);
    setPasswordSaving(false);
    if (!result.ok) {
      setPasswordErreur(result.message || 'Modification impossible.');
      return;
    }
    setPassword('');
    notify('Mot de passe mis à jour.');
  };

  const changerPin = async () => {
    await pinFournisseurService.demanderChangement();
    notify('Fermez puis rouvrez l’espace fournisseur pour définir un nouveau code.', 'info');
  };

  const deconnexion = async () => {
    await signOut();
    navigate('/');
  };

  const appliquerPolice = (id: string) => {
    setPolice(id);
    preferencesService.setTaillePolice(id);
    const facteur = TAILLES_POLICE.find((t) => t.id === id)?.echelle || 1;
    document.documentElement.style.setProperty('--supplier-font-scale', String(facteur));
    document.documentElement.style.fontSize = `${16 * facteur}px`;
  };

  const appliquerFond = (id: string) => {
    setFond(id);
    preferencesService.setFondConversation(id);
  };

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Préférences"
        title="Paramètres fournisseur"
        subtitle="Personnalisez l’espace et sécurisez votre accès."
      />

      <div className="supplier-settings-grid">
      <section className="supplier-card supplier-settings-grid__wide">
        <div className="supplier-card__head">
          <h3>
            <Palette size={18} /> Apparence
          </h3>
        </div>
        <div className="supplier-toggle-row">
          <div>
            <strong>Thème</strong>
            <small>Clair ou sombre.</small>
          </div>
          <div className="supplier-segment">
            <button type="button" className={theme === 'clair' ? 'is-active' : ''} onClick={() => setTheme('clair')}>
              <Sun size={15} /> Clair
            </button>
            <button type="button" className={theme === 'sombre' ? 'is-active' : ''} onClick={() => setTheme('sombre')}>
              <Moon size={15} /> Sombre
            </button>
          </div>
        </div>

        <div className="supplier-toggle-row">
          <div>
            <strong>
              <Type size={15} /> Taille du texte
            </strong>
            <small>Adaptez la lisibilité de l’interface.</small>
          </div>
          <select value={police} onChange={(e) => appliquerPolice(e.target.value)}>
            {TAILLES_POLICE.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="supplier-toggle-row">
          <div>
            <strong>Fond des conversations</strong>
            <small>Choisissez l’arrière-plan du chat.</small>
          </div>
          <div className="supplier-swatches">
            {FONDS_CONVERSATION.map((item) => (
              <button
                key={item.id}
                type="button"
                className={fond === item.id ? 'is-active' : ''}
                style={{ background: item.couleur }}
                onClick={() => appliquerFond(item.id)}
                title={item.label}
              />
            ))}
          </div>
        </div>

        <div className="supplier-toggle-row">
          <div>
            <strong>
              <Languages size={15} /> Langue
            </strong>
            <small>Langue de l’interface.</small>
          </div>
          <select
            value={langue}
            onChange={(e) => {
              setLangue(e.target.value as typeof langue);
              preferencesService.setLangue(e.target.value as typeof langue);
              notify('Préférence de langue enregistrée.');
            }}
          >
            {LANGUES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="supplier-toggle-row">
          <div>
            <strong>
              <Bell size={15} /> Notifications
            </strong>
            <small>{notifications ? 'Activées' : 'Désactivées'} sur cet appareil.</small>
          </div>
          <button
            type="button"
            className={`supplier-switch ${notifications ? 'is-on' : ''}`}
            onClick={() => {
              const suivant = !notifications;
              setNotifications(suivant);
              preferencesService.setNotifications(suivant);
            }}
            aria-pressed={notifications}
          >
            <span />
          </button>
        </div>
      </section>

      <section className="supplier-card">
        <div className="supplier-card__head">
          <h3>
            <Coins size={18} /> Devise
          </h3>
        </div>
        <div className="supplier-segment supplier-segment--wide">
          {CURRENCIES.map((item) => (
            <button
              key={item.code}
              type="button"
              className={currency === item.code ? 'is-active' : ''}
              onClick={() => setCurrency(item.code)}
            >
              {currency === item.code ? <Check size={15} /> : null}
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="supplier-card">
        <div className="supplier-card__head">
          <h3>
            <Lock size={18} /> Sécurité
          </h3>
        </div>
        <div className="supplier-toggle-row">
          <div>
            <strong>Code d’accès fournisseur</strong>
            <small>Code à 6 chiffres demandé à chaque ouverture.</small>
          </div>
          <button type="button" className="button button--outline" onClick={changerPin}>
            Modifier le code
          </button>
        </div>
        <form className="supplier-form" onSubmit={changerMotDePasse}>
          <label className="supplier-field">
            <span>Nouveau mot de passe</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Au moins 6 caractères"
              autoComplete="new-password"
            />
          </label>
          {passwordErreur ? <div className="form-error">{passwordErreur}</div> : null}
          <button type="submit" className="button button--primary" disabled={passwordSaving}>
            {passwordSaving ? 'Mise à jour…' : 'Modifier le mot de passe'}
          </button>
        </form>
      </section>

      <section className="supplier-card supplier-settings-grid__wide">
        <div className="supplier-card__head">
          <h3>Support</h3>
        </div>
        <div className="supplier-actions">
          <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className="supplier-action">
            <ShieldCheck size={20} />
            <span>
              <strong>Centre d’aide</strong>
              <small>Documents et assistance Digital Core</small>
            </span>
            <ExternalLink size={16} />
          </a>
          <button type="button" className="supplier-action" onClick={deconnexion}>
            <LogOut size={20} />
            <span>
              <strong>Se déconnecter</strong>
              <small>Quitter la session sur cet appareil</small>
            </span>
          </button>
        </div>
      </section>
      </div>
    </div>
  );
}
