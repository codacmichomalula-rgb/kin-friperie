import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Home,
  Loader2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { adresseService, AdresseLivraison } from '../services/adresse';
import { communeService, Commune } from '../services/commune';
import Modal from '../components/Modal';

type FormState = {
  intitule: string;
  avenue: string;
  numero: string;
  quartier: string;
  commune: string;
  reference: string;
  telephone: string;
};

const EMPTY: FormState = {
  intitule: 'Domicile',
  avenue: '',
  numero: '',
  quartier: '',
  commune: '',
  reference: '',
  telephone: '',
};

export default function AddressesPage() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [adresses, setAdresses] = useState<AdresseLivraison[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdresseLivraison | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [data, listeCommunes] = await Promise.all([
      adresseService.getAdresses(user.id),
      communeService.getCommunes(),
    ]);
    setAdresses(
      [...data].sort((a, b) => Number(b.est_principale) - Number(a.est_principale)),
    );
    setCommunes(listeCommunes);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const titre = useMemo(() => (editing ? 'Modifier l’adresse' : 'Nouvelle adresse'), [editing]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY, telephone: user?.telephone || '' });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (adresse: AdresseLivraison) => {
    setEditing(adresse.id);
    setForm({
      intitule: adresse.intitule || '',
      avenue: adresse.avenue || '',
      numero: adresse.numero || '',
      quartier: adresse.quartier || '',
      commune: adresse.commune || '',
      reference: adresse.reference || '',
      telephone: adresse.telephone || user?.telephone || '',
    });
    setError('');
    setModalOpen(true);
  };

  const setField = (key: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    setError('');

    if (!form.intitule.trim() || !form.avenue.trim() || !form.quartier.trim() || !form.commune) {
      setError('Renseignez un nom, l’avenue, le quartier et la commune.');
      return;
    }

    const input = {
      intitule: form.intitule.trim(),
      avenue: form.avenue.trim(),
      numero: form.numero.trim(),
      quartier: form.quartier.trim(),
      commune: form.commune,
      reference: form.reference.trim(),
      telephone: form.telephone.trim(),
    };

    setSaving(true);
    if (editing) {
      const ok = await adresseService.modifierAdresse(editing, input);
      setSaving(false);
      if (!ok) {
        setError('Impossible de modifier cette adresse.');
        return;
      }
      notify('Adresse mise à jour.');
    } else {
      const created = await adresseService.ajouterAdresse(user.id, input);
      setSaving(false);
      if (!created) {
        setError('Impossible d’enregistrer cette adresse.');
        return;
      }
      notify('Adresse ajoutée.');
    }
    setModalOpen(false);
    await load();
  };

  const definirPrincipale = async (adresse: AdresseLivraison) => {
    if (!user) return;
    const ok = await adresseService.definirPrincipale(adresse.id, user.id);
    if (!ok) {
      notify('Impossible de définir cette adresse comme principale.', 'error');
      return;
    }
    notify('Adresse principale mise à jour.');
    await load();
  };

  const supprimer = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const ok = await adresseService.supprimerAdresse(deleteTarget.id);
    setDeleting(false);
    if (!ok) {
      notify('Suppression impossible.', 'error');
      return;
    }
    notify('Adresse supprimée.', 'info');
    setDeleteTarget(null);
    await load();
  };

  if (loading) {
    return (
      <div className="page-pad">
        <div className="container page-loader"><Loader2 className="spin" size={28} /><span>Chargement de vos adresses…</span></div>
      </div>
    );
  }

  return (
    <div className="addresses-page page-pad">
      <div className="container">
        <div className="page-heading page-heading--row">
          <div>
            <span className="eyebrow eyebrow--plain">Livraison</span>
            <h1>Mes adresses</h1>
            <p>Enregistrez vos lieux de livraison pour commander plus vite.</p>
          </div>
          <button type="button" className="button button--primary" onClick={openNew}>
            <Plus size={17} /> Ajouter une adresse
          </button>
        </div>

        {adresses.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon"><MapPin size={32} /></div>
            <h2>Aucune adresse enregistrée</h2>
            <p>Ajoutez votre première adresse pour faciliter vos prochaines commandes.</p>
            <button type="button" className="button button--primary" onClick={openNew}>
              <Plus size={17} /> Ajouter mon adresse
            </button>
          </div>
        ) : (
          <div className="address-grid">
            {adresses.map((adresse) => (
              <article key={adresse.id} className={`address-card ${adresse.est_principale ? 'is-main' : ''}`}>
                <div className="address-card__head">
                  <span className="address-card__icon">
                    {adresse.intitule.toLowerCase().includes('domicile') ? <Home size={19} /> : <MapPin size={19} />}
                  </span>
                  <div>
                    <h2>{adresse.intitule}</h2>
                    {adresse.est_principale ? <span className="pill pill--soft">Adresse principale</span> : null}
                  </div>
                </div>

                <p className="address-card__line">
                  {adresse.avenue}{adresse.numero ? ` n°${adresse.numero}` : ''}, {adresse.quartier}<br />
                  Commune de {adresse.commune}
                </p>
                {adresse.reference ? <p className="address-card__ref">Repère : {adresse.reference}</p> : null}
                {adresse.telephone ? <p className="address-card__phone"><Phone size={14} /> {adresse.telephone}</p> : null}

                <div className="address-card__actions">
                  {!adresse.est_principale ? (
                    <button type="button" onClick={() => definirPrincipale(adresse)}>
                      <Star size={15} /> Définir comme principale
                    </button>
                  ) : (
                    <span className="address-card__main"><Star size={15} fill="currentColor" /> Principale</span>
                  )}
                  <button type="button" onClick={() => openEdit(adresse)}><Pencil size={15} /> Modifier</button>
                  <button type="button" className="is-danger" onClick={() => setDeleteTarget(adresse)}><Trash2 size={15} /> Supprimer</button>
                </div>
              </article>
            ))}

            <button type="button" className="address-add-card" onClick={openNew}>
              <Plus size={24} />
              <strong>Ajouter une adresse</strong>
              <span>Un autre lieu de livraison</span>
            </button>
          </div>
        )}

        <div className="addresses-help">
          <MapPin size={20} />
          <div>
            <strong>Livraison dans toutes les communes de Kinshasa</strong>
            <p>Les frais de livraison varient selon la commune choisie au moment de la commande.</p>
          </div>
          <Link to="/catalogue" className="text-link">Commander <ArrowRight size={15} /></Link>
        </div>
      </div>

      <Modal open={modalOpen} title={titre} onClose={() => setModalOpen(false)} size="md">
        <form className="form-stack" onSubmit={save}>
          <label>
            <span>Nom de l’adresse</span>
            <input value={form.intitule} onChange={(event) => setField('intitule', event.target.value)} placeholder="Domicile, bureau…" required />
          </label>

          <div className="form-grid form-grid--two">
            <label>
              <span>Avenue</span>
              <input value={form.avenue} onChange={(event) => setField('avenue', event.target.value)} placeholder="Avenue" required />
            </label>
            <label>
              <span>Numéro</span>
              <input value={form.numero} onChange={(event) => setField('numero', event.target.value)} placeholder="N°" />
            </label>
          </div>

          <div className="form-grid form-grid--two">
            <label>
              <span>Quartier</span>
              <input value={form.quartier} onChange={(event) => setField('quartier', event.target.value)} placeholder="Quartier" required />
            </label>
            <label>
              <span>Commune</span>
              <select value={form.commune} onChange={(event) => setField('commune', event.target.value)} required>
                <option value="">Choisir une commune</option>
                {communes.map((commune) => (
                  <option key={commune.id} value={commune.nom}>{commune.nom}</option>
                ))}
              </select>
            </label>
          </div>

          <label>
            <span>Repère / référence</span>
            <input value={form.reference} onChange={(event) => setField('reference', event.target.value)} placeholder="Ex : près de l’église" />
          </label>

          <label>
            <span>Téléphone</span>
            <input value={form.telephone} onChange={(event) => setField('telephone', event.target.value)} placeholder="+243…" inputMode="tel" />
          </label>

          {error ? <div className="form-error">{error}</div> : null}

          <button type="submit" className="button button--primary button--full" disabled={saving}>
            {saving ? <Loader2 className="spin" size={18} /> : null}
            {saving ? 'Enregistrement…' : editing ? 'Enregistrer les modifications' : 'Ajouter l’adresse'}
          </button>
        </form>
      </Modal>

      <Modal open={Boolean(deleteTarget)} title="Supprimer l’adresse" onClose={() => setDeleteTarget(null)} size="sm">
        {deleteTarget ? (
          <div className="cancel-modal">
            <div className="empty-state__icon empty-state__icon--danger"><Trash2 size={26} /></div>
            <p>Supprimer l’adresse <strong>{deleteTarget.intitule}</strong> ? Cette action est définitive.</p>
            <div className="modal-actions">
              <button type="button" className="button button--outline" onClick={() => setDeleteTarget(null)}>Annuler</button>
              <button type="button" className="button button--danger" onClick={supprimer} disabled={deleting}>
                {deleting ? 'Suppression…' : 'Supprimer'}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
