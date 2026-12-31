import React, { useEffect, useState } from 'react';
import { Loader2, MapPin, Phone, Save, Store } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useToast } from '../../contexts/ToastContext';
import { fournisseurService } from '../../services/fournisseur';
import { numeroWhatsAppInternational } from '../../services/messagerie';
import { WHATSAPP_NUMERO_AFFICHE } from '../../constants/digitalcore';
import { formatDate } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';

export default function SupplierProfilePage() {
  const { user } = useAuth();
  const { fournisseur, loading, refresh } = useFournisseur();
  const { notify } = useToast();
  const [nomBoutique, setNomBoutique] = useState('');
  const [description, setDescription] = useState('');
  const [adresse, setAdresse] = useState('');
  const [telephone, setTelephone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!fournisseur) return;
    setNomBoutique(fournisseur.nom_boutique || '');
    setDescription(fournisseur.description || '');
    setAdresse(fournisseur.adresse || '');
    setTelephone(fournisseur.telephone || '');
  }, [fournisseur]);

  const enregistrer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    if (!nomBoutique.trim()) {
      notify('Le nom de la boutique est obligatoire.', 'error');
      return;
    }
    const telephonePropre = telephone.trim();
    if (telephonePropre && !numeroWhatsAppInternational(telephonePropre)) {
      notify('Numéro de téléphone invalide. Exemple : +243 81 000 00 00.', 'error');
      return;
    }
    setSaving(true);
    const ok = await fournisseurService.updateFournisseurProfile(user.id, {
      nom_boutique: nomBoutique.trim(),
      description: description.trim(),
      adresse: adresse.trim(),
      telephone: telephonePropre,
    });
    setSaving(false);
    if (!ok) {
      notify('Enregistrement impossible.', 'error');
      return;
    }
    const profil = await refresh();
    if (profil) {
      window.dispatchEvent(new CustomEvent('fournisseur:updated', { detail: profil }));
    }
    notify('Profil mis à jour. Votre nouveau numéro est utilisé immédiatement sur le site.');
  };

  if (loading) {
    return (
      <div className="page-loader">
        <Loader2 className="spin" size={26} />
      </div>
    );
  }

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Ma boutique"
        title="Profil fournisseur"
        subtitle="Ces informations sont visibles par les clients."
      />

      <section className="supplier-profile-banner">
        <span className="supplier-profile-banner__avatar">
          <Store size={26} />
        </span>
        <div className="supplier-profile-banner__copy">
          <span className="eyebrow eyebrow--plain">Vitrine fournisseur</span>
          <strong>{nomBoutique.trim() || fournisseur?.nom_boutique || 'Ma boutique'}</strong>
          <small>
            {description.trim() ||
              'Ajoutez une description courte pour présenter votre boutique aux clients.'}
          </small>
        </div>
        <span
          className={`supplier-badge supplier-badge--${
            fournisseur?.statut === 'actif' ? 'success' : 'danger'
          }`}
        >
          {fournisseur?.statut || 'actif'}
        </span>
      </section>

      <div className="supplier-grid-2">
        <section className="supplier-card">
          <div className="supplier-card__head">
            <h3>
              <Store size={18} /> Informations
            </h3>
          </div>
          <form className="supplier-form" onSubmit={enregistrer}>
            <label className="supplier-field">
              <span>Nom de la boutique *</span>
              <input value={nomBoutique} onChange={(e) => setNomBoutique(e.target.value)} />
            </label>
            <label className="supplier-field">
              <span>Description</span>
              <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
            <label className="supplier-field">
              <span>
                <MapPin size={14} /> Adresse
              </span>
              <input value={adresse} onChange={(e) => setAdresse(e.target.value)} />
            </label>
            <label className="supplier-field">
              <span>
                <Phone size={14} /> Numéro WhatsApp de la boutique *
              </span>
              <input
                value={telephone}
                onChange={(e) => setTelephone(e.target.value)}
                placeholder="+243 81 000 00 00"
                inputMode="tel"
                autoComplete="tel"
              />
              <small className="supplier-field__hint">
                Numéro de contact affiché dans votre espace fournisseur. Les commandes du site sont
                envoyées au numéro WhatsApp officiel : {WHATSAPP_NUMERO_AFFICHE}.
              </small>
            </label>
            <button type="submit" className="button button--primary" disabled={saving}>
              {saving ? <Loader2 className="spin" size={16} /> : <Save size={16} />}
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </form>
        </section>

        <section className="supplier-card">
          <div className="supplier-card__head">
            <h3>Compte</h3>
          </div>
          <ul className="supplier-info">
            <li>
              <span>E-mail</span>
              <strong>{user?.email || '—'}</strong>
            </li>
            <li>
              <span>Titulaire</span>
              <strong>{user?.nom || '—'}</strong>
            </li>
            <li>
              <span>Statut boutique</span>
              <strong className={`supplier-badge supplier-badge--${fournisseur?.statut === 'actif' ? 'success' : 'danger'}`}>
                {fournisseur?.statut || 'actif'}
              </strong>
            </li>
            <li>
              <span>Membre depuis</span>
              <strong>{formatDate(fournisseur?.date_creation || fournisseur?.created_at)}</strong>
            </li>
          </ul>
          <div className="supplier-note">
            Le nom et la description apparaissent sur votre vitrine et dans la messagerie. Le
            téléphone sert au contact des clients.
          </div>
        </section>
      </div>
    </div>
  );
}
