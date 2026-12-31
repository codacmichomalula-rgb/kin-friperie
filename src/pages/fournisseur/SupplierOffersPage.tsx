import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ImagePlus,
  Loader2,
  Plus,
  Tag,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useToast } from '../../contexts/ToastContext';
import { useMonnaie } from '../../contexts/MonnaieContext';
import {
  DUREE_MAX_VIDEO_OFFRE,
  Offre,
  TAILLE_MAX_VIDEO_OFFRE,
  fournisseurService,
} from '../../services/fournisseur';
import { IMAGE_ACCEPT, formatDate, valeurUnique } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';
import Modal from '../../components/Modal';

export default function SupplierOffersPage() {
  const { fournisseur } = useFournisseur();
  const { notify } = useToast();
  const { format } = useMonnaie();
  const [offres, setOffres] = useState<Offre[]>([]);
  const [produits, setProduits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'image' | 'video' | null>(null);

  const [nom, setNom] = useState('');
  const [description, setDescription] = useState('');
  const [prixNormal, setPrixNormal] = useState('');
  const [prixPromo, setPrixPromo] = useState('');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin, setDateFin] = useState('');
  const [image, setImage] = useState('');
  const [video, setVideo] = useState('');
  const [videoDuree, setVideoDuree] = useState<number | null>(null);
  const [selection, setSelection] = useState<string[]>([]);

  const charger = useCallback(async () => {
    if (!fournisseur) return;
    setLoading(true);
    const [offresData, produitsData] = await Promise.all([
      fournisseurService.getOffres(fournisseur.id),
      fournisseurService.getProduitsFournisseur(fournisseur.id),
    ]);
    setOffres(offresData);
    setProduits(produitsData);
    setLoading(false);
  }, [fournisseur]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const reinitialiser = () => {
    setNom('');
    setDescription('');
    setPrixNormal('');
    setPrixPromo('');
    setDateDebut('');
    setDateFin('');
    setImage('');
    setVideo('');
    setVideoDuree(null);
    setSelection([]);
  };

  const pourcentage = useMemo(() => {
    const normal = Number(prixNormal);
    const promo = Number(prixPromo);
    if (!normal || !promo || promo >= normal) return 0;
    return Math.round(((normal - promo) / normal) * 100);
  }, [prixNormal, prixPromo]);

  const choisirImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = event.target.files?.[0];
    event.target.value = '';
    if (!fichier) return;
    setUploading('image');
    try {
      setImage(await fournisseurService.uploadImage(fichier, 'offres'));
    } catch (error: any) {
      notify(error.message || 'Envoi impossible.', 'error');
    } finally {
      setUploading(null);
    }
  };

  const dureeVideo = (fichier: File): Promise<number | null> =>
    new Promise((resolve) => {
      const element = document.createElement('video');
      element.preload = 'metadata';
      element.onloadedmetadata = () => {
        window.URL.revokeObjectURL(element.src);
        resolve(Number.isFinite(element.duration) ? element.duration : null);
      };
      element.onerror = () => resolve(null);
      element.src = window.URL.createObjectURL(fichier);
    });

  const choisirVideo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = event.target.files?.[0];
    event.target.value = '';
    if (!fichier) return;
    if (fichier.size > TAILLE_MAX_VIDEO_OFFRE) {
      notify('La vidéo dépasse 25 Mo.', 'error');
      return;
    }
    const duree = await dureeVideo(fichier);
    if (duree && duree > DUREE_MAX_VIDEO_OFFRE) {
      notify(`Vidéo trop longue (max ${DUREE_MAX_VIDEO_OFFRE / 60} min).`, 'error');
      return;
    }
    setVideoDuree(duree ? Math.round(duree) : null);
    setUploading('video');
    try {
      setVideo(await fournisseurService.uploadVideo(fichier, 'offres', 'offres-videos'));
    } catch (error: any) {
      notify(error.message || 'Envoi de la vidéo impossible.', 'error');
    } finally {
      setUploading(null);
    }
  };

  const basculerProduit = (id: string) => {
    setSelection((current) =>
      current.includes(id) ? current.filter((v) => v !== id) : [...current, id],
    );
  };

  const creer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!fournisseur) return;
    if (!nom.trim() || !prixNormal || !dateDebut || !dateFin) {
      notify('Renseignez le nom, le prix et les dates.', 'error');
      return;
    }
    if (new Date(dateFin) < new Date(dateDebut)) {
      notify('La date de fin doit suivre la date de début.', 'error');
      return;
    }
    setSaving(true);
    try {
      await fournisseurService.createOffre(
        {
          fournisseur_id: fournisseur.id,
          nom: nom.trim(),
          description: description.trim(),
          prix_normal: Number(prixNormal),
          prix_promotionnel: prixPromo ? Number(prixPromo) : undefined,
          pourcentage_reduction: pourcentage || undefined,
          image: image || undefined,
          video: video || null,
          video_duree: video ? videoDuree : null,
          date_debut: new Date(dateDebut).toISOString(),
          date_fin: new Date(dateFin).toISOString(),
          statut: 'active',
        },
        selection,
      );
      notify('Offre créée.');
      setOpen(false);
      reinitialiser();
      await charger();
    } catch (error: any) {
      notify(error.message || 'Création impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const supprimer = async (offre: Offre) => {
    if (!window.confirm(`Supprimer l’offre « ${offre.nom} » ?`)) return;
    try {
      await fournisseurService.supprimerOffre(offre.id);
      setOffres((current) => current.filter((o) => o.id !== offre.id));
      notify('Offre supprimée.');
    } catch (error: any) {
      notify(error.message || 'Suppression impossible.', 'error');
    }
  };

  const expiree = (offre: Offre) => new Date(offre.date_fin).getTime() < Date.now();

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Promotions"
        title="Offres"
        subtitle="Mettez en avant vos articles avec des promotions et des vidéos."
        actions={
          <button
            type="button"
            className="button button--primary"
            onClick={() => {
              reinitialiser();
              setOpen(true);
            }}
          >
            <Plus size={16} /> Nouvelle offre
          </button>
        }
      />

      {loading ? (
        <div className="page-loader">
          <Loader2 className="spin" size={26} />
        </div>
      ) : offres.length === 0 ? (
        <div className="supplier-empty supplier-empty--card">
          <Tag size={32} />
          <h3>Aucune offre en cours</h3>
          <p>Créez une promotion pour attirer plus de clients.</p>
          <button type="button" className="button button--primary" onClick={() => setOpen(true)}>
            <Plus size={17} /> Créer une offre
          </button>
        </div>
      ) : (
        <div className="supplier-offers">
          {offres.map((offre) => (
            <article key={offre.id} className="supplier-offer">
              <div className="supplier-offer__media">
                {offre.image ? <img src={offre.image} alt={offre.nom} /> : <Tag size={26} />}
                {offre.pourcentage_reduction ? (
                  <span className="supplier-offer__discount">-{offre.pourcentage_reduction}%</span>
                ) : null}
              </div>
              <div className="supplier-offer__body">
                <div className="supplier-offer__title">
                  <strong>{offre.nom}</strong>
                  <span
                    className={`supplier-badge supplier-badge--${
                      expiree(offre) ? 'danger' : 'success'
                    }`}
                  >
                    {expiree(offre) ? 'Expirée' : 'Active'}
                  </span>
                </div>
                {offre.description ? <p>{offre.description}</p> : null}
                <div className="supplier-offer__prices">
                  <strong>{format(Number(offre.prix_promotionnel || offre.prix_normal))}</strong>
                  {offre.prix_promotionnel ? (
                    <s>{format(Number(offre.prix_normal))}</s>
                  ) : null}
                </div>
                <span className="supplier-offer__dates">
                  <CalendarDays size={14} /> {formatDate(offre.date_debut)} → {formatDate(offre.date_fin)}
                </span>
                <div className="supplier-offer__products">
                  {(offre.offre_produits || []).map((lien) => {
                    const produit = valeurUnique(lien.produits);
                    return produit ? <span key={lien.produit_id}>{produit.nom}</span> : null;
                  })}
                </div>
              </div>
              <button
                type="button"
                className="supplier-icon-btn supplier-icon-btn--danger supplier-offer__delete"
                onClick={() => void supprimer(offre)}
                title="Supprimer"
              >
                <Trash2 size={16} />
              </button>
            </article>
          ))}
        </div>
      )}

      <Modal open={open} title="Nouvelle offre" onClose={() => setOpen(false)} size="lg">
        <form className="supplier-form" onSubmit={creer}>
          <div className="supplier-grid-2">
            <div>
              <label className="supplier-field">
                <span>Nom de l’offre *</span>
                <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Black Friday" />
              </label>
              <label className="supplier-field">
                <span>Description</span>
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
              </label>
              <div className="supplier-form__row">
                <label className="supplier-field">
                  <span>Prix normal (USD) *</span>
                  <input type="number" min="0" step="0.01" value={prixNormal} onChange={(e) => setPrixNormal(e.target.value)} />
                </label>
                <label className="supplier-field">
                  <span>Prix promo (USD)</span>
                  <input type="number" min="0" step="0.01" value={prixPromo} onChange={(e) => setPrixPromo(e.target.value)} />
                </label>
              </div>
              <div className="supplier-form__row">
                <label className="supplier-field">
                  <span>Début *</span>
                  <input type="date" value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} />
                </label>
                <label className="supplier-field">
                  <span>Fin *</span>
                  <input type="date" value={dateFin} onChange={(e) => setDateFin(e.target.value)} />
                </label>
              </div>
              {pourcentage > 0 ? (
                <p className="supplier-hint">Réduction calculée : {pourcentage}%</p>
              ) : null}
            </div>

            <div>
              <div className="supplier-upload">
                {image ? (
                  <div className="supplier-upload__preview">
                    <img src={image} alt="" />
                    <button type="button" className="supplier-upload__remove" onClick={() => setImage('')}>
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <label className="supplier-upload__zone">
                    {uploading === 'image' ? <Loader2 className="spin" size={20} /> : <ImagePlus size={20} />}
                    <span>Image de l’offre</span>
                    <input type="file" accept={IMAGE_ACCEPT} onChange={choisirImage} hidden />
                  </label>
                )}
              </div>

              {video ? (
                <div className="supplier-video">
                  <video src={video} controls />
                  <button type="button" className="button button--outline" onClick={() => { setVideo(''); setVideoDuree(null); }}>
                    <X size={15} /> Retirer la vidéo
                  </button>
                </div>
              ) : (
                <label className="supplier-upload__zone supplier-upload__zone--video">
                  {uploading === 'video' ? <Loader2 className="spin" size={20} /> : <Video size={20} />}
                  <span>Vidéo (max {DUREE_MAX_VIDEO_OFFRE / 60} min, 25 Mo)</span>
                  <input type="file" accept="video/*" onChange={choisirVideo} hidden />
                </label>
              )}

              <div className="supplier-field">
                <span>Produits concernés</span>
                <div className="supplier-checks">
                  {produits.length === 0 ? (
                    <small className="supplier-muted">Aucun produit disponible.</small>
                  ) : (
                    produits.map((produit) => (
                      <label key={produit.id} className={selection.includes(produit.id) ? 'is-checked' : ''}>
                        <input
                          type="checkbox"
                          checked={selection.includes(produit.id)}
                          onChange={() => basculerProduit(produit.id)}
                        />
                        <span>{produit.nom}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="button button--outline" onClick={() => setOpen(false)}>
              Annuler
            </button>
            <button type="submit" className="button button--primary" disabled={saving}>
              {saving ? <Loader2 className="spin" size={16} /> : null}
              {saving ? 'Création…' : 'Créer l’offre'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
