import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Heart, ShoppingBag } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePanier } from '../contexts/PanierContext';
import { useMonnaie } from '../contexts/MonnaieContext';
import { useToast } from '../contexts/ToastContext';
import { favorisService } from '../services/favoris';

type ProductCardProps = {
  produit: any;
  promoPrice?: number | null;
  ribbon?: string;
  onFavoriChange?: (favori: boolean) => void;
};

export default function ProductCard({ produit, promoPrice, ribbon, onFavoriChange }: ProductCardProps) {
  const { user } = useAuth();
  const { addToCart } = usePanier();
  const { format } = useMonnaie();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [favori, setFavori] = useState(false);
  const [busy, setBusy] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    let actif = true;
    if (user && user.role === 'client' && produit?.id) {
      favorisService.isFavori(user.id, produit.id).then((value) => {
        if (actif) setFavori(value);
      });
    } else {
      setFavori(false);
    }
    return () => {
      actif = false;
    };
  }, [user, produit?.id]);

  const hasVariant =
    (Array.isArray(produit?.tailles) && produit.tailles.length > 0) ||
    (Array.isArray(produit?.pointures) && produit.pointures.length > 0);

  const image =
    produit?.image_principale ||
    produit?.produit_photos?.[0]?.url ||
    '/assets/friperie-logo-simple.jpg';
  const price = promoPrice ?? Number(produit?.prix || 0);
  const outOfStock = Number(produit?.stock || 0) <= 0;

  const toggleFavori = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/produit/${produit.id}`)}`);
      return;
    }
    const next = await favorisService.toggleFavori(user.id, produit.id);
    setFavori(next);
    onFavoriChange?.(next);
    notify(next ? 'Ajouté aux favoris.' : 'Retiré des favoris.', 'info');
  };

  const handleAdd = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (hasVariant) {
      navigate(`/produit/${produit.id}`);
      return;
    }
    if (busy || outOfStock) return;
    setBusy(true);
    try {
      await addToCart(produit);
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1400);
      notify(`${produit.nom} ajouté au panier.`, 'success');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Link to={`/produit/${produit.id}`} className="product-card">
      <div className="product-card__media">
        <img src={image} alt={produit.nom} loading="lazy" />
        {ribbon ? <span className="product-card__ribbon">{ribbon}</span> : null}
        {outOfStock ? <span className="product-card__ribbon product-card__ribbon--muted">Épuisé</span> : null}
        <button
          type="button"
          className={`product-card__fav ${favori ? 'is-active' : ''}`}
          onClick={toggleFavori}
          aria-label={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        >
          <Heart size={18} fill={favori ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          className={`product-card__quick ${justAdded ? 'is-added' : ''}`}
          onClick={handleAdd}
          disabled={busy || outOfStock}
          aria-label={hasVariant ? 'Choisir les options' : 'Ajouter au panier'}
        >
          {justAdded ? <Check size={17} /> : <ShoppingBag size={17} />}
          <span>{outOfStock ? 'Indisponible' : hasVariant ? 'Choisir options' : busy ? 'Ajout...' : justAdded ? 'Ajouté' : 'Ajouter au panier'}</span>
        </button>
      </div>
      <div className="product-card__body">
        <span className="product-card__category">
          {produit.categories?.nom || 'Friperie'}
        </span>
        <h3>{produit.nom}</h3>
        <div className="product-card__price-row">
          <span className="product-card__price">{format(price)}</span>
          {promoPrice ? <span className="product-card__old">{format(produit.prix)}</span> : null}
        </div>
        <div className="product-card__meta">
          {hasVariant ? (
            <span className="product-card__variants">
              {produit.tailles?.length ? `${produit.tailles.length} tailles` : ''}
              {produit.tailles?.length && produit.pointures?.length ? ' · ' : ''}
              {produit.pointures?.length ? `${produit.pointures.length} pointures` : ''}
            </span>
          ) : (
            <span className="product-card__stock">{Number(produit.stock || 0) > 0 ? 'Disponible' : 'Épuisé'}</span>
          )}
        </div>
        <button
          type="button"
          className={`product-card__add-btn ${justAdded ? 'is-added' : ''}`}
          onClick={handleAdd}
          disabled={busy || outOfStock}
        >
          {justAdded ? <Check size={16} /> : <ShoppingBag size={16} />}
          <span>{outOfStock ? 'Indisponible' : hasVariant ? 'Choisir les options' : busy ? 'Ajout...' : justAdded ? 'Ajouté au panier' : 'Ajouter au panier'}</span>
        </button>
      </div>
    </Link>
  );
}
