import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  Save,
  Upload,
  X,
} from 'lucide-react';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useMonnaie } from '../../contexts/MonnaieContext';
import { useToast } from '../../contexts/ToastContext';
import {
  Categorie,
  Catalogue,
  MAX_PHOTOS_PRODUIT,
  fournisseurService,
} from '../../services/fournisseur';
import { IMAGE_ACCEPT, IMAGE_FORMATS, estFichierImage } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';

type PhotoLigne = { id?: string; url: string };

const ETAPES = [
  { id: 1, label: 'Essentiels', hint: 'Nom, prix et stock' },
  { id: 2, label: 'Classement', hint: 'Catalogue et variantes' },
  { id: 3, label: 'Visuels', hint: 'Photos et publication' },
];

export default function SupplierProductFormPage() {
  const { id } = useParams();
  const { fournisseur } = useFournisseur();
  const { format } = useMonnaie();
  const { notify } = useToast();
  const navigate = useNavigate();
  const estEdition = Boolean(id);

  const [catalogues, setCatalogues] = useState<Catalogue[]>([]);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadImage, setUploadImage] = useState(false);
  const [uploadPhotos, setUploadPhotos] = useState(false);
  const [glisserImage, setGlisserImage] = useState(false);
  const [apercuImageIndisponible, setApercuImageIndisponible] = useState(false);
  const [erreur, setErreur] = useState('');
  const [etape, setEtape] = useState(1);

  const [nom, setNom] = useState('');
  const [description, setDescription] = useState('');
  const [prix, setPrix] = useState('');
  const [stock, setStock] = useState('');
  const [statut, setStatut] = useState<'disponible' | 'indisponible'>('disponible');
  const [catalogueId, setCatalogueId] = useState('');
  const [categorieId, setCategorieId] = useState('');
  const [tailles, setTailles] = useState('');
  const [pointures, setPointures] = useState('');
  const [imagePrincipale, setImagePrincipale] = useState('');
  const [photos, setPhotos] = useState<PhotoLigne[]>([]);

  const categoriesFiltrees = useMemo(
    () => categories.filter((c) => !catalogueId || c.catalogue_id === catalogueId),
    [categories, catalogueId],
  );

  const categorieChoisie = useMemo(
    () => categories.find((c) => c.id === categorieId),
    [categories, categorieId],
  );

  const catalogueChoisi = useMemo(
    () => catalogues.find((c) => c.id === catalogueId),
    [catalogues, catalogueId],
  );

  const taillesListe = useMemo(
    () =>
      tailles
        .split(',')
        .map((valeur) => valeur.trim())
        .filter(Boolean),
    [tailles],
  );

  const pointuresListe = useMemo(
    () =>
      pointures
        .split(',')
        .map((valeur) => valeur.trim())
        .filter(Boolean),
    [pointures],
  );

  const prixNombre = Number(prix);
  const prixAffiche = Number.isFinite(prixNombre) && prixNombre >= 0 ? format(prixNombre) : format(0);

  const charger = useCallback(async () => {
    if (!fournisseur) return;
    setLoading(true);
    const [cataloguesData, categoriesData] = await Promise.all([
      fournisseurService.getCatalogues(fournisseur.id),
      fournisseurService.getCategories(fournisseur.id),
    ]);
    setCatalogues(cataloguesData);
    setCategories(categoriesData);

    if (id) {
      try {
        const produit = await fournisseurService.getProduitById(id);
        setNom(produit.nom || '');
        setDescription(produit.description || '');
        setPrix(String(produit.prix ?? ''));
        setStock(String(produit.stock ?? ''));
        setStatut(produit.statut === 'indisponible' ? 'indisponible' : 'disponible');
        setCatalogueId(produit.catalogue_id || '');
        setCategorieId(produit.categorie_id || '');
        setTailles((produit.tailles || []).join(', '));
        setPointures((produit.pointures || []).join(', '));
        setImagePrincipale(produit.image_principale || '');
        const existantes = await fournisseurService.getPhotosProduit(id);
        setPhotos(existantes.map((photo) => ({ id: photo.id, url: photo.url })));
      } catch (error: any) {
        setErreur(error.message || 'Produit introuvable.');
      }
    }
    setLoading(false);
  }, [fournisseur, id]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const envoyerImagePrincipale = async (fichier: File) => {
    if (!estFichierImage(fichier)) {
      notify('Choisissez une image : JPG, PNG, WEBP, GIF, AVIF, HEIC…', 'error');
      return;
    }
    setUploadImage(true);
    setApercuImageIndisponible(false);
    try {
      const url = await fournisseurService.uploadImage(fichier, 'produits');
      setImagePrincipale(url);
    } catch (error: any) {
      notify(error.message || 'Envoi de l’image impossible.', 'error');
    } finally {
      setUploadImage(false);
    }
  };

  const choisirImage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = event.target.files?.[0];
    event.target.value = '';
    if (fichier) void envoyerImagePrincipale(fichier);
  };

  const deposerImagePrincipale = (event: React.DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setGlisserImage(false);
    const fichier = event.dataTransfer.files?.[0];
    if (fichier) void envoyerImagePrincipale(fichier);
  };

  const ajouterPhotos = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fichiersSelectionnes = Array.from(event.target.files || []);
    event.target.value = '';
    if (fichiersSelectionnes.length === 0) return;
    const fichiers = fichiersSelectionnes.filter(estFichierImage);
    if (fichiers.length !== fichiersSelectionnes.length) {
      notify('Certains fichiers ne sont pas des images et ont été ignorés.', 'info');
    }
    if (fichiers.length === 0) return;
    const restant = MAX_PHOTOS_PRODUIT - photos.length;
    if (restant <= 0) {
      notify(`Maximum ${MAX_PHOTOS_PRODUIT} photos par produit.`, 'error');
      return;
    }
    setUploadPhotos(true);
    try {
      const urls: string[] = [];
      for (const fichier of fichiers.slice(0, restant)) {
        urls.push(await fournisseurService.uploadImage(fichier, 'produits'));
      }
      setPhotos((current) => [...current, ...urls.map((url) => ({ url }))]);
    } catch (error: any) {
      notify(error.message || 'Envoi des photos impossible.', 'error');
    } finally {
      setUploadPhotos(false);
    }
  };

  const retirerPhoto = async (photo: PhotoLigne) => {
    if (photo.id) {
      try {
        await fournisseurService.supprimerPhotoProduit(photo.id, photo.url);
      } catch (error: any) {
        notify(error.message || 'Suppression impossible.', 'error');
        return;
      }
    }
    setPhotos((current) => current.filter((p) => p !== photo));
  };

  const validerEtape = (numero: number) => {
    setErreur('');
    if (numero === 1) {
      if (!nom.trim()) {
        setErreur('Ajoutez un nom à votre produit.');
        return false;
      }
      if (!prix.trim() || !Number.isFinite(Number(prix)) || Number(prix) < 0) {
        setErreur('Indiquez un prix valide.');
        return false;
      }
      if (!stock.trim() || !Number.isFinite(Number(stock)) || Number(stock) < 0) {
        setErreur('Indiquez un stock valide.');
        return false;
      }
    }
    if (numero === 3 && !imagePrincipale) {
      setErreur('Ajoutez une photo principale pour publier le produit.');
      return false;
    }
    return true;
  };

  const changerEtape = (cible: number) => {
    if (cible > etape && !validerEtape(etape)) return;
    setEtape(cible);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const enregistrer = async (event: React.FormEvent) => {
    event.preventDefault();
    setErreur('');
    if (!fournisseur) return;
    if (!nom.trim()) {
      setErreur('Le nom du produit est obligatoire.');
      setEtape(1);
      return;
    }
    const prixSaisi = Number(prix);
    const stockSaisi = Number(stock);
    if (!Number.isFinite(prixSaisi) || prixSaisi < 0) {
      setErreur('Indiquez un prix valide.');
      setEtape(1);
      return;
    }
    if (!Number.isFinite(stockSaisi) || stockSaisi < 0) {
      setErreur('Indiquez un stock valide.');
      setEtape(1);
      return;
    }
    if (!imagePrincipale) {
      setErreur('Ajoutez au moins une photo principale.');
      setEtape(3);
      return;
    }

    setSaving(true);
    try {
      const categorie = categories.find((c) => c.id === categorieId);
      const payload = {
        fournisseur_id: fournisseur.id,
        nom: nom.trim(),
        description: description.trim(),
        prix: prixSaisi,
        stock: stockSaisi,
        image_principale: imagePrincipale,
        statut,
        categorie_id: categorieId || undefined,
        catalogue_id: categorie?.catalogue_id || catalogueId || undefined,
        tailles: taillesListe,
        pointures: pointuresListe,
      };

      if (estEdition && id) {
        await fournisseurService.updateProduit(id, payload);
        const nouvelles = photos.filter((photo) => !photo.id).map((photo) => photo.url);
        if (nouvelles.length > 0) {
          await fournisseurService.ajouterPhotosProduit(id, fournisseur.id, nouvelles);
        }
        notify('Produit mis à jour.');
      } else {
        const created = await fournisseurService.publierProduit(payload);
        const nouvelles = photos.map((photo) => photo.url);
        if (created?.id && nouvelles.length > 0) {
          await fournisseurService.ajouterPhotosProduit(created.id, fournisseur.id, nouvelles);
        }
        notify('Produit publié dans la boutique.');
      }
      navigate('/fournisseur/produits');
    } catch (error: any) {
      setErreur(error.message || 'Enregistrement impossible.');
    } finally {
      setSaving(false);
    }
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
        eyebrow="Catalogue"
        title={estEdition ? 'Modifier le produit' : 'Nouveau produit'}
        subtitle="Trois étapes claires pour préparer une fiche produit prête à séduire vos clients."
        back={{ to: '/fournisseur/produits', label: 'Retour aux produits' }}
      />

      <form
        className="supplier-product-form"
        onSubmit={enregistrer}
        onKeyDown={(event) => {
          if (
            event.key === 'Enter' &&
            etape < 3 &&
            (event.target as HTMLElement).tagName === 'INPUT'
          ) {
            event.preventDefault();
            changerEtape(etape + 1);
          }
        }}
      >
        <div className="supplier-stepper" aria-label="Étapes du produit">
          {ETAPES.map((item) => {
            const done = etape > item.id;
            const active = etape === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`supplier-step ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
                onClick={() => changerEtape(item.id)}
                aria-current={active ? 'step' : undefined}
              >
                <span className="supplier-step__index">
                  {done ? <Check size={14} /> : item.id}
                </span>
                <span className="supplier-step__text">
                  <strong>{item.label}</strong>
                  <small>{item.hint}</small>
                </span>
              </button>
            );
          })}
        </div>
        <div className="supplier-product-form__progress" aria-hidden="true">
          <span style={{ width: `${(etape / ETAPES.length) * 100}%` }} />
        </div>

        <div className="supplier-product-flow">
          <div className="supplier-card supplier-product-form__card">
            {etape === 1 ? (
              <section className="supplier-form">
                <div className="supplier-form__intro">
                  <span className="eyebrow eyebrow--plain">Étape 1</span>
                  <h3>Les informations essentielles</h3>
                  <p>Un nom clair, un prix juste et un stock à jour rassurent vos clients.</p>
                </div>

                <label className="supplier-field">
                  <span>Nom du produit *</span>
                  <input
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    placeholder="Ex. Chemise vintage en lin"
                    autoFocus
                  />
                  <small className="supplier-field__hint">Soyez précis : matière, style, couleur.</small>
                </label>

                <label className="supplier-field">
                  <span>Description</span>
                  <textarea
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Matière, coupe, état, conseils d’entretien…"
                  />
                  <small className="supplier-field__hint">
                    Une description courte et concrète améliore la confiance.
                  </small>
                </label>

                <div className="supplier-form__row">
                  <label className="supplier-field">
                    <span>Prix (USD) *</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={prix}
                      onChange={(e) => setPrix(e.target.value)}
                      placeholder="0.00"
                    />
                  </label>
                  <label className="supplier-field">
                    <span>Stock *</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      inputMode="numeric"
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      placeholder="0"
                    />
                  </label>
                </div>
              </section>
            ) : null}

            {etape === 2 ? (
              <section className="supplier-form">
                <div className="supplier-form__intro">
                  <span className="eyebrow eyebrow--plain">Étape 2</span>
                  <h3>Classer et décliner le produit</h3>
                  <p>Un produit bien rangé est plus facile à trouver dans la boutique.</p>
                </div>

                {catalogues.length === 0 ? (
                  <div className="supplier-inline-note">
                    <div>
                      <strong>Aucun catalogue pour l’instant</strong>
                      <p>Créez d’abord un catalogue pour classer vos produits.</p>
                    </div>
                    <Link to="/fournisseur/categories" className="button button--outline">
                      Créer un catalogue
                    </Link>
                  </div>
                ) : (
                  <div className="supplier-form__row">
                    <label className="supplier-field">
                      <span>Catalogue</span>
                      <select
                        value={catalogueId}
                        onChange={(e) => {
                          setCatalogueId(e.target.value);
                          setCategorieId('');
                        }}
                      >
                        <option value="">— Aucun —</option>
                        {catalogues.map((catalogue) => (
                          <option key={catalogue.id} value={catalogue.id}>
                            {catalogue.nom}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="supplier-field">
                      <span>Catégorie</span>
                      <select value={categorieId} onChange={(e) => setCategorieId(e.target.value)}>
                        <option value="">— Sans catégorie —</option>
                        {categoriesFiltrees.map((categorie) => (
                          <option key={categorie.id} value={categorie.id}>
                            {categorie.nom}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                <div className="supplier-form__row">
                  <label className="supplier-field">
                    <span>Tailles</span>
                    <input
                      value={tailles}
                      onChange={(e) => setTailles(e.target.value)}
                      placeholder="S, M, L, XL"
                    />
                    <small className="supplier-field__hint">Séparez les valeurs par des virgules.</small>
                  </label>
                  <label className="supplier-field">
                    <span>Pointures</span>
                    <input
                      value={pointures}
                      onChange={(e) => setPointures(e.target.value)}
                      placeholder="38, 39, 40"
                    />
                    <small className="supplier-field__hint">Séparez les valeurs par des virgules.</small>
                  </label>
                </div>

                {taillesListe.length || pointuresListe.length ? (
                  <div className="supplier-preview-chips">
                    {taillesListe.map((taille) => (
                      <span key={`taille-${taille}`}>Taille {taille}</span>
                    ))}
                    {pointuresListe.map((pointure) => (
                      <span key={`pointure-${pointure}`}>Pointure {pointure}</span>
                    ))}
                  </div>
                ) : null}
              </section>
            ) : null}

            {etape === 3 ? (
              <section className="supplier-form">
                <div className="supplier-form__intro">
                  <span className="eyebrow eyebrow--plain">Étape 3</span>
                  <h3>Ajouter les visuels et publier</h3>
                  <p>Une belle photo principale donne envie de découvrir le produit.</p>
                </div>

                <div className="supplier-upload">
                  {imagePrincipale ? (
                    <div className="supplier-upload__preview supplier-upload__preview--main">
                      {apercuImageIndisponible ? (
                        <div className="supplier-upload__fallback">
                          <ImageOff size={28} />
                          <strong>Aperçu indisponible</strong>
                          <small>Ce format est accepté et l’image a bien été envoyée.</small>
                        </div>
                      ) : (
                        <img
                          src={imagePrincipale}
                          alt="Photo principale"
                          onError={() => setApercuImageIndisponible(true)}
                        />
                      )}
                      <button
                        type="button"
                        className="supplier-upload__remove"
                        onClick={() => {
                          setImagePrincipale('');
                          setApercuImageIndisponible(false);
                        }}
                        aria-label="Retirer la photo principale"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ) : (
                    <label
                      className={`supplier-upload__zone supplier-upload__zone--main ${glisserImage ? 'is-dragging' : ''}`}
                      onDragEnter={(event) => {
                        event.preventDefault();
                        setGlisserImage(true);
                      }}
                      onDragOver={(event) => {
                        event.preventDefault();
                        setGlisserImage(true);
                      }}
                      onDragLeave={() => setGlisserImage(false)}
                      onDrop={deposerImagePrincipale}
                    >
                      {uploadImage ? <Loader2 className="spin" size={24} /> : <ImagePlus size={24} />}
                      <span>{uploadImage ? 'Envoi de l’image…' : 'Glissez votre image ici'}</span>
                      <small>ou cliquez pour choisir un fichier</small>
                      <div className="supplier-upload__formats">
                        {IMAGE_FORMATS.map((format) => (
                          <span key={format}>{format}</span>
                        ))}
                      </div>
                      <small className="supplier-upload__free-format">
                        Tous les formats courants sont acceptés, sans recadrage carré imposé.
                      </small>
                      <input type="file" accept={IMAGE_ACCEPT} onChange={choisirImage} hidden />
                    </label>
                  )}
                </div>

                <div className="supplier-field">
                  <span>Galerie ({photos.length}/{MAX_PHOTOS_PRODUIT})</span>
                  <div className="supplier-photos">
                    {photos.map((photo, index) => (
                      <div key={photo.id || photo.url} className="supplier-photos__item">
                        <img src={photo.url} alt={`Photo ${index + 1}`} />
                        <button
                          type="button"
                          onClick={() => void retirerPhoto(photo)}
                          aria-label="Retirer"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                    {photos.length < MAX_PHOTOS_PRODUIT ? (
                      <label className="supplier-photos__add">
                        {uploadPhotos ? <Loader2 className="spin" size={18} /> : <Plus size={18} />}
                        <span>Ajouter</span>
                        <input type="file" accept={IMAGE_ACCEPT} multiple onChange={ajouterPhotos} hidden />
                      </label>
                    ) : null}
                  </div>
                </div>

                <label className="supplier-field">
                  <span>Statut de publication</span>
                  <select value={statut} onChange={(e) => setStatut(e.target.value as typeof statut)}>
                    <option value="disponible">En ligne — visible dans la boutique</option>
                    <option value="indisponible">Masqué — conserve le produit sans le publier</option>
                  </select>
                </label>

                <p className="supplier-hint">
                  <Upload size={14} /> La photo principale apparaît dans le catalogue et le panier.
                </p>
              </section>
            ) : null}

            {erreur ? <div className="form-error">{erreur}</div> : null}

            <div className="supplier-product-form__actions">
              <div className="supplier-product-form__nav">
                {etape > 1 ? (
                  <button
                    type="button"
                    className="button button--outline"
                    onClick={() => changerEtape(etape - 1)}
                  >
                    <ChevronLeft size={16} /> Précédent
                  </button>
                ) : (
                  <span />
                )}
              </div>
              <div className="supplier-product-form__submit">
                <Link to="/fournisseur/produits" className="button button--outline">
                  Annuler
                </Link>
                {etape < 3 ? (
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => changerEtape(etape + 1)}
                  >
                    Continuer <ChevronRight size={16} />
                  </button>
                ) : (
                  <button type="submit" className="button button--primary" disabled={saving}>
                    {saving ? <Loader2 className="spin" size={17} /> : <Save size={17} />}
                    {saving ? 'Enregistrement…' : estEdition ? 'Enregistrer' : 'Publier le produit'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <aside className="supplier-product-preview">
            <div className="supplier-product-preview__head">
              <span className="eyebrow eyebrow--plain">Aperçu boutique</span>
              <span className={`supplier-badge supplier-badge--${statut === 'indisponible' ? 'danger' : 'success'}`}>
                {statut === 'indisponible' ? 'Masqué' : 'En ligne'}
              </span>
            </div>
            <div className="supplier-product-preview__media">
              {imagePrincipale ? (
                <img src={imagePrincipale} alt="" />
              ) : (
                <Package size={30} />
              )}
            </div>
            <div className="supplier-product-preview__body">
              <strong>{nom.trim() || 'Nom du produit'}</strong>
              <small>
                {categorieChoisie?.nom || 'Sans catégorie'}
                {catalogueChoisi ? ` · ${catalogueChoisi.nom}` : ''}
              </small>
              <div className="supplier-product-preview__price">{prixAffiche}</div>
              <div className="supplier-product-preview__meta">
                <span>Stock {stock || 0}</span>
                <span>{taillesListe.length ? `${taillesListe.length} taille(s)` : 'Tailles à définir'}</span>
              </div>
              {taillesListe.length || pointuresListe.length ? (
                <div className="supplier-preview-chips">
                  {taillesListe.map((taille) => (
                    <span key={`preview-taille-${taille}`}>{taille}</span>
                  ))}
                  {pointuresListe.map((pointure) => (
                    <span key={`preview-pointure-${pointure}`}>{pointure}</span>
                  ))}
                </div>
              ) : null}
            </div>
            <p className="supplier-hint">
              <Check size={14} /> Cet aperçu est indicatif : la vitrine applique son propre style.
            </p>
          </aside>
        </div>
      </form>
    </div>
  );
}
