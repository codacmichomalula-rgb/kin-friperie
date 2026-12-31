import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FolderPlus,
  FolderTree,
  ImagePlus,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useToast } from '../../contexts/ToastContext';
import {
  Categorie,
  Catalogue,
  fournisseurService,
} from '../../services/fournisseur';
import { IMAGE_ACCEPT } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';
import Modal from '../../components/Modal';

type ModalCatalogue = { mode: 'creation' } | { mode: 'edition'; catalogue: Catalogue } | null;
type ModalCategorie =
  | { mode: 'creation'; catalogueId: string }
  | { mode: 'edition'; categorie: Categorie }
  | null;

export default function SupplierCategoriesPage() {
  const { fournisseur } = useFournisseur();
  const { notify } = useToast();
  const [catalogues, setCatalogues] = useState<Catalogue[]>([]);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [produitsCount, setProduitsCount] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [modalCatalogue, setModalCatalogue] = useState<ModalCatalogue>(null);
  const [modalCategorie, setModalCategorie] = useState<ModalCategorie>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [nom, setNom] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [statut, setStatut] = useState<'actif' | 'inactif'>('actif');
  const [catalogueCible, setCatalogueCible] = useState('');

  const charger = useCallback(async () => {
    if (!fournisseur) return;
    setLoading(true);
    const [cataloguesData, categoriesData, produits] = await Promise.all([
      fournisseurService.getCatalogues(fournisseur.id),
      fournisseurService.getCategories(fournisseur.id),
      fournisseurService.getProduitsFournisseur(fournisseur.id),
    ]);
    const counts: Record<string, number> = {};
    (produits || []).forEach((produit: any) => {
      if (!produit.categorie_id) return;
      counts[produit.categorie_id] = (counts[produit.categorie_id] || 0) + 1;
    });
    setCatalogues(cataloguesData);
    setCategories(categoriesData);
    setProduitsCount(counts);
    setLoading(false);
  }, [fournisseur]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const ouvrirCatalogue = (value: ModalCatalogue) => {
    if (!value) {
      setModalCatalogue(null);
      return;
    }
    if (value.mode === 'edition') {
      setNom(value.catalogue.nom);
      setDescription(value.catalogue.description || '');
      setImage(value.catalogue.image || '');
      setStatut(value.catalogue.statut === 'inactif' ? 'inactif' : 'actif');
    } else {
      setNom('');
      setDescription('');
      setImage('');
      setStatut('actif');
    }
    setModalCatalogue(value);
  };

  const ouvrirCategorie = (value: ModalCategorie) => {
    if (!value) {
      setModalCategorie(null);
      return;
    }
    if (value.mode === 'edition') {
      setNom(value.categorie.nom);
      setDescription(value.categorie.description || '');
      setImage(value.categorie.image || '');
      setCatalogueCible(value.categorie.catalogue_id || '');
    } else {
      setNom('');
      setDescription('');
      setImage('');
      setCatalogueCible(value.catalogueId);
    }
    setModalCategorie(value);
  };

  const envoyerImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fichier = event.target.files?.[0];
    event.target.value = '';
    if (!fichier) return;
    setUploading(true);
    try {
      setImage(await fournisseurService.uploadImage(fichier, 'categories'));
    } catch (error: any) {
      notify(error.message || 'Envoi impossible.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const enregistrerCatalogue = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!fournisseur || !nom.trim()) return;
    setSaving(true);
    try {
      if (modalCatalogue?.mode === 'edition') {
        await fournisseurService.updateCatalogue(modalCatalogue.catalogue.id, {
          nom: nom.trim(),
          description: description.trim(),
          image,
          statut,
        });
        notify('Catalogue mis à jour.');
      } else {
        await fournisseurService.createCatalogue(fournisseur.id, {
          nom: nom.trim(),
          description: description.trim(),
          image,
          statut,
        } as any);
        notify('Catalogue créé.');
      }
      setModalCatalogue(null);
      await charger();
    } catch (error: any) {
      notify(error.message || 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const enregistrerCategorie = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!fournisseur || !nom.trim() || !catalogueCible) return;
    setSaving(true);
    try {
      if (modalCategorie?.mode === 'edition') {
        await fournisseurService.updateCategorie(
          modalCategorie.categorie.id,
          nom,
          description,
          image,
        );
        notify('Catégorie mise à jour.');
      } else {
        await fournisseurService.createCategorie(
          fournisseur.id,
          catalogueCible,
          nom,
          description,
          image,
        );
        notify('Catégorie créée.');
      }
      setModalCategorie(null);
      await charger();
    } catch (error: any) {
      notify(error.message || 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const supprimerCatalogue = async (catalogue: Catalogue) => {
    if (!window.confirm(`Supprimer le catalogue « ${catalogue.nom} » et tout son contenu ?`)) return;
    try {
      await fournisseurService.supprimerCatalogue(catalogue.id);
      notify('Catalogue supprimé.');
      await charger();
    } catch (error: any) {
      notify(error.message || 'Suppression impossible.', 'error');
    }
  };

  const supprimerCategorie = async (categorie: Categorie) => {
    if (!window.confirm(`Supprimer la catégorie « ${categorie.nom} » et ses produits ?`)) return;
    try {
      await fournisseurService.supprimerCategorie(categorie.id);
      notify('Catégorie supprimée.');
      await charger();
    } catch (error: any) {
      notify(error.message || 'Suppression impossible.', 'error');
    }
  };

  const parCatalogue = useMemo(() => {
    const map = new Map<string, Categorie[]>();
    categories.forEach((categorie) => {
      const key = categorie.catalogue_id || '';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(categorie);
    });
    return map;
  }, [categories]);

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
        eyebrow="Organisation"
        title="Catégories & catalogues"
        subtitle="Structurez votre boutique pour aider les clients à trouver leurs articles."
        actions={
          <>
            <button type="button" className="button button--outline" onClick={() => ouvrirCatalogue({ mode: 'creation' })}>
              <FolderPlus size={16} /> Catalogue
            </button>
            <button
              type="button"
              className="button button--primary"
              onClick={() =>
                catalogues.length
                  ? ouvrirCategorie({ mode: 'creation', catalogueId: catalogues[0].id })
                  : ouvrirCatalogue({ mode: 'creation' })
              }
            >
              <Plus size={16} /> Catégorie
            </button>
          </>
        }
      />

      {catalogues.length === 0 ? (
        <div className="supplier-empty supplier-empty--card">
          <FolderTree size={32} />
          <h3>Aucun catalogue</h3>
          <p>Créez un catalogue, puis ajoutez-y des catégories et des produits.</p>
          <button type="button" className="button button--primary" onClick={() => ouvrirCatalogue({ mode: 'creation' })}>
            <FolderPlus size={17} /> Créer un catalogue
          </button>
        </div>
      ) : (
        <div className="supplier-catalogues">
          {catalogues.map((catalogue) => {
            const cats = parCatalogue.get(catalogue.id) || [];
            return (
              <section key={catalogue.id} className="supplier-card">
                <div className="supplier-catalogue-head">
                  <div className="supplier-catalogue-head__info">
                    {catalogue.image ? (
                      <img src={catalogue.image} alt="" />
                    ) : (
                      <span className="supplier-catalogue-head__icon">
                        <Layers size={20} />
                      </span>
                    )}
                    <div>
                      <strong>{catalogue.nom}</strong>
                      <small>
                        {cats.length} catégorie(s) · {catalogue.statut === 'inactif' ? 'Inactif' : 'Actif'}
                      </small>
                    </div>
                  </div>
                  <div className="supplier-catalogue-head__actions">
                    <button
                      type="button"
                      className="supplier-icon-btn"
                      title="Modifier le catalogue"
                      onClick={() => ouvrirCatalogue({ mode: 'edition', catalogue })}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="supplier-icon-btn"
                      title="Ajouter une catégorie"
                      onClick={() => ouvrirCategorie({ mode: 'creation', catalogueId: catalogue.id })}
                    >
                      <Plus size={16} />
                    </button>
                    <button
                      type="button"
                      className="supplier-icon-btn supplier-icon-btn--danger"
                      title="Supprimer"
                      onClick={() => void supprimerCatalogue(catalogue)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {cats.length === 0 ? (
                  <p className="supplier-muted">Aucune catégorie dans ce catalogue.</p>
                ) : (
                  <div className="supplier-categories">
                    {cats.map((categorie) => (
                      <article key={categorie.id} className="supplier-category">
                        <div className="supplier-category__media">
                          {categorie.image ? (
                            <img src={categorie.image} alt="" />
                          ) : (
                            <FolderTree size={20} />
                          )}
                        </div>
                        <div className="supplier-category__body">
                          <strong>{categorie.nom}</strong>
                          <small>{produitsCount[categorie.id] || 0} produit(s)</small>
                        </div>
                        <div className="supplier-category__actions">
                          <button
                            type="button"
                            className="supplier-icon-btn"
                            onClick={() => ouvrirCategorie({ mode: 'edition', categorie })}
                            title="Modifier"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="supplier-icon-btn supplier-icon-btn--danger"
                            onClick={() => void supprimerCategorie(categorie)}
                            title="Supprimer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(modalCatalogue)}
        title={modalCatalogue?.mode === 'edition' ? 'Modifier le catalogue' : 'Nouveau catalogue'}
        onClose={() => setModalCatalogue(null)}
        size="sm"
      >
        <form className="supplier-form" onSubmit={enregistrerCatalogue}>
          <label className="supplier-field">
            <span>Nom *</span>
            <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Collection été" />
          </label>
          <label className="supplier-field">
            <span>Description</span>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <label className="supplier-field">
            <span>Statut</span>
            <select value={statut} onChange={(e) => setStatut(e.target.value as typeof statut)}>
              <option value="actif">Actif</option>
              <option value="inactif">Inactif</option>
            </select>
          </label>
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
                {uploading ? <Loader2 className="spin" size={20} /> : <ImagePlus size={20} />}
                <span>Image (optionnelle)</span>
                <input type="file" accept={IMAGE_ACCEPT} onChange={envoyerImage} hidden />
              </label>
            )}
          </div>
          <div className="modal-actions">
            <button type="button" className="button button--outline" onClick={() => setModalCatalogue(null)}>
              Annuler
            </button>
            <button type="submit" className="button button--primary" disabled={saving || !nom.trim()}>
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(modalCategorie)}
        title={modalCategorie?.mode === 'edition' ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
        onClose={() => setModalCategorie(null)}
        size="sm"
      >
        <form className="supplier-form" onSubmit={enregistrerCategorie}>
          <label className="supplier-field">
            <span>Catalogue *</span>
            <select value={catalogueCible} onChange={(e) => setCatalogueCible(e.target.value)}>
              <option value="">— Choisir —</option>
              {catalogues.map((catalogue) => (
                <option key={catalogue.id} value={catalogue.id}>
                  {catalogue.nom}
                </option>
              ))}
            </select>
          </label>
          <label className="supplier-field">
            <span>Nom *</span>
            <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex. Robes" />
          </label>
          <label className="supplier-field">
            <span>Description</span>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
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
                {uploading ? <Loader2 className="spin" size={20} /> : <ImagePlus size={20} />}
                <span>Image (optionnelle)</span>
                <input type="file" accept={IMAGE_ACCEPT} onChange={envoyerImage} hidden />
              </label>
            )}
          </div>
          <p className="supplier-hint">
            <Upload size={14} /> Vous pourrez ajouter une vidéo plus tard depuis la modification.
          </p>
          <div className="modal-actions">
            <button type="button" className="button button--outline" onClick={() => setModalCategorie(null)}>
              Annuler
            </button>
            <button
              type="submit"
              className="button button--primary"
              disabled={saving || !nom.trim() || !catalogueCible}
            >
              {saving ? 'Enregistrement…' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
