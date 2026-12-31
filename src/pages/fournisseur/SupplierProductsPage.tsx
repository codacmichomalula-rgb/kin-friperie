import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Edit3,
  Eye,
  EyeOff,
  ImageOff,
  Loader2,
  Plus,
  Search,
  Shirt,
  Trash2,
} from 'lucide-react';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useToast } from '../../contexts/ToastContext';
import { useMonnaie } from '../../contexts/MonnaieContext';
import { fournisseurService } from '../../services/fournisseur';
import { valeurUnique } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';
import Modal from '../../components/Modal';

export default function SupplierProductsPage() {
  const { fournisseur } = useFournisseur();
  const { notify } = useToast();
  const { format } = useMonnaie();
  const [produits, setProduits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [filtre, setFiltre] = useState<'tous' | 'disponible' | 'indisponible'>('tous');
  const [aSupprimer, setASupprimer] = useState<any | null>(null);
  const [suppression, setSuppression] = useState(false);
  const [enCours, setEnCours] = useState<string | null>(null);

  const charger = useCallback(async () => {
    if (!fournisseur) return;
    setLoading(true);
    const data = await fournisseurService.getProduitsFournisseur(fournisseur.id);
    setProduits(data);
    setLoading(false);
  }, [fournisseur]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const filtres = useMemo(() => {
    const texte = recherche.trim().toLowerCase();
    return produits.filter((produit) => {
      if (filtre !== 'tous' && produit.statut !== filtre) return false;
      if (!texte) return true;
      return `${produit.nom} ${produit.description || ''}`.toLowerCase().includes(texte);
    });
  }, [produits, recherche, filtre]);

  const basculerStatut = async (produit: any) => {
    const nouveau = produit.statut === 'disponible' ? 'indisponible' : 'disponible';
    setEnCours(produit.id);
    try {
      await fournisseurService.updateProduit(produit.id, { statut: nouveau });
      setProduits((current) =>
        current.map((p) => (p.id === produit.id ? { ...p, statut: nouveau } : p)),
      );
      notify(nouveau === 'disponible' ? 'Produit remis en ligne.' : 'Produit masqué du catalogue.');
    } catch (error: any) {
      notify(error.message || 'Impossible de modifier le produit.', 'error');
    } finally {
      setEnCours(null);
    }
  };

  const supprimer = async () => {
    if (!aSupprimer) return;
    setSuppression(true);
    try {
      await fournisseurService.supprimerProduit(aSupprimer.id);
      setProduits((current) => current.filter((p) => p.id !== aSupprimer.id));
      notify('Produit supprimé.');
      setASupprimer(null);
    } catch (error: any) {
      notify(error.message || 'Suppression impossible.', 'error');
    } finally {
      setSuppression(false);
    }
  };

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Catalogue"
        title="Mes produits"
        subtitle={`${produits.length} produit(s) dans votre boutique.`}
        actions={
          <Link to="/fournisseur/produits/ajouter" className="button button--primary">
            <Plus size={17} /> Nouveau produit
          </Link>
        }
      />

      <div className="supplier-toolbar">
        <div className="supplier-search">
          <Search size={17} />
          <input
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
            placeholder="Rechercher un produit…"
          />
        </div>
        <div className="supplier-chips">
          {(['tous', 'disponible', 'indisponible'] as const).map((valeur) => (
            <button
              key={valeur}
              type="button"
              className={filtre === valeur ? 'is-active' : ''}
              onClick={() => setFiltre(valeur)}
            >
              {valeur === 'tous' ? 'Tous' : valeur === 'disponible' ? 'En ligne' : 'Masqués'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="page-loader">
          <Loader2 className="spin" size={26} />
        </div>
      ) : filtres.length === 0 ? (
        <div className="supplier-empty supplier-empty--card">
          <Shirt size={32} />
          <h3>Aucun produit</h3>
          <p>Ajoutez votre premier article pour le rendre visible dans la boutique.</p>
          <Link to="/fournisseur/produits/ajouter" className="button button--primary">
            <Plus size={17} /> Ajouter un produit
          </Link>
        </div>
      ) : (
        <div className="supplier-products">
          {filtres.map((produit) => {
            const categorie = valeurUnique(produit.categories);
            const indisponible = produit.statut === 'indisponible';
            return (
              <article key={produit.id} className={`supplier-product ${indisponible ? 'is-muted' : ''}`}>
                <div className="supplier-product__media">
                  {produit.image_principale ? (
                    <img src={produit.image_principale} alt={produit.nom} />
                  ) : (
                    <div className="supplier-product__placeholder">
                      <ImageOff size={24} />
                    </div>
                  )}
                  <span className={`supplier-badge supplier-badge--${indisponible ? 'danger' : 'success'}`}>
                    {indisponible ? 'Masqué' : 'En ligne'}
                  </span>
                </div>
                <div className="supplier-product__body">
                  <strong>{produit.nom}</strong>
                  <small>{categorie?.nom || 'Sans catégorie'}</small>
                  <div className="supplier-product__row">
                    <span>{format(Number(produit.prix) || 0)}</span>
                    <span>Stock : {produit.stock ?? 0}</span>
                  </div>
                  <div className="supplier-product__actions">
                    <Link to={`/fournisseur/produits/${produit.id}`} className="supplier-icon-btn" title="Modifier">
                      <Edit3 size={17} />
                    </Link>
                    <button
                      type="button"
                      className="supplier-icon-btn"
                      title={indisponible ? 'Remettre en ligne' : 'Masquer'}
                      onClick={() => void basculerStatut(produit)}
                      disabled={enCours === produit.id}
                    >
                      {enCours === produit.id ? (
                        <Loader2 className="spin" size={17} />
                      ) : indisponible ? (
                        <Eye size={17} />
                      ) : (
                        <EyeOff size={17} />
                      )}
                    </button>
                    <button
                      type="button"
                      className="supplier-icon-btn supplier-icon-btn--danger"
                      title="Supprimer"
                      onClick={() => setASupprimer(produit)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(aSupprimer)}
        title="Supprimer ce produit ?"
        onClose={() => setASupprimer(null)}
        size="sm"
      >
        <p className="supplier-confirm-text">
          <strong>{aSupprimer?.nom}</strong> sera définitivement retiré du catalogue, avec ses
          photos et ses liens dans les offres.
        </p>
        <div className="modal-actions">
          <button type="button" className="button button--outline" onClick={() => setASupprimer(null)}>
            Annuler
          </button>
          <button type="button" className="button button--danger" onClick={supprimer} disabled={suppression}>
            {suppression ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
