import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  Ruler,
  ShieldCheck,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePanier } from '../contexts/PanierContext';
import { useMonnaie } from '../contexts/MonnaieContext';
import { useToast } from '../contexts/ToastContext';
import { favorisService } from '../services/favoris';
import { fournisseurService, Produit } from '../services/fournisseur';
import { lienWhatsApp } from '../constants/digitalcore';
import ProductCard from '../components/ProductCard';
import { applySeo, setJsonLd } from '../hooks/useSeo';

function first<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] || null;
  return value || null;
}

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = usePanier();
  const { format } = useMonnaie();
  const { notify } = useToast();

  const [produit, setProduit] = useState<any>(null);
  const [related, setRelated] = useState<Produit[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [activePhoto, setActivePhoto] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [taille, setTaille] = useState('');
  const [pointure, setPointure] = useState('');
  const [quantite, setQuantite] = useState(1);
  const [favori, setFavori] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let actif = true;
    if (!id) return;

    setLoading(true);
    setError('');
    setTaille('');
    setPointure('');
    setQuantite(1);
    setActivePhoto(0);

    fournisseurService
      .getProduitPublic(id)
      .then(async (data) => {
        if (!actif) return;
        setProduit(data);

        const gallery = [
          data.image_principale,
          ...((data.produit_photos || []) as any[])
            .slice()
            .sort((a, b) => (a.position || 0) - (b.position || 0))
            .map((photo) => photo.url),
        ].filter(Boolean) as string[];
        setPhotos(Array.from(new Set(gallery)));

        const categoryName = Array.isArray(data.categories) ? data.categories[0]?.nom : data.categories?.nom;
        const base = 'https://endearing-buttercream-7c5914.netlify.app';
        const price = Number(data.prix || 0);
        const inStock = Number(data.stock || 0) > 0;
        const desc = (data.description || `Achetez ${data.nom} chez KIN FRIPERIE a Kinshasa. Livraison rapide.`)
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 160);

        applySeo({
          title: data.nom,
          description: desc,
          image: data.image_principale || `${base}/assets/og-image.png`,
          url: `${base}/produit/${id}`,
          type: 'product',
        });
        setJsonLd('ld-product', {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: data.nom,
          description: desc,
          image: gallery.length > 0 ? gallery : [data.image_principale].filter(Boolean),
          sku: data.id,
          category: categoryName || 'Friperie',
          brand: { '@type': 'Brand', name: 'KIN FRIPERIE' },
          offers: {
            '@type': 'Offer',
            url: `${base}/produit/${id}`,
            priceCurrency: 'USD',
            price: price.toFixed(2),
            availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/UsedCondition',
            seller: { '@type': 'Organization', name: 'KIN FRIPERIE' },
          },
        });

        if (user) {
          const isFav = await favorisService.isFavori(user.id, id);
          if (actif) setFavori(isFav);
        }

        const storefront = await fournisseurService.getStorefront();
        if (!actif) return;
        setRelated(
          storefront.produits
            .filter((item) => item.id !== id && item.categorie_id === data.categorie_id)
            .slice(0, 4),
        );
      })
      .catch((err) => {
        if (actif) {
          setError(err?.message || 'Article introuvable.');
          applySeo({
            title: 'Article introuvable',
            description: "Cet article n'est plus disponible sur KIN FRIPERIE.",
            noIndex: true,
          });
          setJsonLd('ld-product', null);
        }
      })
      .finally(() => {
        if (actif) setLoading(false);
      });

    return () => {
      actif = false;
      setJsonLd('ld-product', null);
    };
  }, [id, user]);

  const hasTailles = Array.isArray(produit?.tailles) && produit.tailles.length > 0;
  const hasPointures = Array.isArray(produit?.pointures) && produit.pointures.length > 0;
  const fournisseur = first(produit?.fournisseurs);
  const categorie = first(produit?.categories);

  const variante = useMemo(() => {
    if (taille) return `Taille: ${taille}`;
    if (pointure) return `Pointure: ${pointure}`;
    return '';
  }, [taille, pointure]);

  const toggleFavori = async () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/produit/${id}`)}`);
      return;
    }
    const next = await favorisService.toggleFavori(user.id, produit.id);
    setFavori(next);
    notify(next ? 'Ajouté aux favoris.' : 'Retiré des favoris.', 'info');
  };

  const handleAdd = async () => {
    if (hasTailles && !taille) {
      notify('Choisissez une taille avant d’ajouter au panier.', 'error');
      return;
    }
    if (hasPointures && !pointure) {
      notify('Choisissez une pointure avant d’ajouter au panier.', 'error');
      return;
    }

    setBusy(true);
    const ok = await addToCart(produit, quantite, variante);
    setBusy(false);
    notify(
      ok
        ? `${produit.nom} ajouté au panier.`
        : 'Ajouté localement. Il sera synchronisé à votre connexion.',
      ok ? 'success' : 'info',
    );
  };

  if (loading) {
    return (
      <div className="page-pad">
        <div className="container product-detail product-detail--loading">
          <div className="skeleton product-detail__image" />
          <div className="product-detail__info">
            <div className="skeleton skeleton-line skeleton-line--sm" />
            <div className="skeleton skeleton-line skeleton-line--lg" />
            <div className="skeleton skeleton-line skeleton-line--md" />
            <div className="skeleton skeleton-line skeleton-line--md" />
            <div className="skeleton skeleton-block" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !produit) {
    return (
      <div className="page-pad">
        <div className="container empty-state">
          <div className="empty-state__icon"><Sparkles size={30} /></div>
          <h1>Article introuvable</h1>
          <p>{error || 'Cet article n’est plus disponible dans la boutique.'}</p>
          <Link to="/catalogue" className="button button--primary">Retour au catalogue</Link>
        </div>
      </div>
    );
  }

  const messageWhatsApp = `Bonjour ${fournisseur?.nom_boutique || 'KIN FRIPERIE'}, je suis intéressé(e) par « ${produit.nom} ».`;
  const whatsappHref = lienWhatsApp(messageWhatsApp);

  return (
    <div className="product-page page-pad">
      <div className="container">
        <div className="breadcrumbs">
          <Link to="/">Accueil</Link>
          <ChevronRight size={14} />
          <Link to="/catalogue">Catalogue</Link>
          {categorie?.nom ? <><ChevronRight size={14} /><Link to={`/catalogue?categorie=${produit.categorie_id}`}>{categorie.nom}</Link></> : null}
          <ChevronRight size={14} />
          <span>{produit.nom}</span>
        </div>

        <button type="button" className="back-link" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Retour
        </button>

        <div className="product-detail">
          <div className="product-detail__gallery">
            <div className="product-detail__main-image">
              <img src={photos[activePhoto] || produit.image_principale} alt={produit.nom} />
              <button
                type="button"
                className={`product-detail__fav ${favori ? 'is-active' : ''}`}
                onClick={toggleFavori}
                aria-label={favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              >
                <Heart size={20} fill={favori ? 'currentColor' : 'none'} />
              </button>
            </div>
            {photos.length > 1 ? (
              <div className="product-detail__thumbs">
                {photos.map((photo, index) => (
                  <button
                    key={`${photo}-${index}`}
                    type="button"
                    className={index === activePhoto ? 'is-active' : ''}
                    onClick={() => setActivePhoto(index)}
                  >
                    <img src={photo} alt={`Vue ${index + 1}`} />
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="product-detail__info">
            <div className="product-detail__topline">
              <span className="pill">{categorie?.nom || 'Friperie'}</span>
              <span className={`stock-badge ${Number(produit.stock) > 0 ? 'is-ok' : 'is-out'}`}>
                {Number(produit.stock) > 0 ? `En stock · ${produit.stock}` : 'Épuisé'}
              </span>
            </div>

            <h1>{produit.nom}</h1>
            <div className="product-detail__price">{format(produit.prix)}</div>

            <p className="product-detail__description">
              {produit.description || 'Une pièce sélectionnée par KIN FRIPERIE, en bon état et prête à être portée.'}
            </p>

            {hasTailles ? (
              <div className="variant-block">
                <div className="variant-block__head">
                  <strong><Ruler size={16} /> Taille</strong>
                  <span>{taille || 'Choisir une taille'}</span>
                </div>
                <div className="variant-list">
                  {produit.tailles.map((value: string) => (
                    <button
                      key={value}
                      type="button"
                      className={taille === value ? 'is-active' : ''}
                      onClick={() => setTaille(value)}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {hasPointures ? (
              <div className="variant-block">
                <div className="variant-block__head">
                  <strong><Ruler size={16} /> Pointure</strong>
                  <span>{pointure || 'Choisir une pointure'}</span>
                </div>
                <div className="variant-list">
                  {produit.pointures.map((value: string) => (
                    <button
                      key={value}
                      type="button"
                      className={pointure === value ? 'is-active' : ''}
                      onClick={() => setPointure(value)}
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="product-detail__buy">
              <div className="quantity-control">
                <button type="button" onClick={() => setQuantite((q) => Math.max(1, q - 1))} aria-label="Diminuer">
                  <Minus size={16} />
                </button>
                <span>{quantite}</span>
                <button
                  type="button"
                  onClick={() => setQuantite((q) => Math.min(Number(produit.stock) || 1, q + 1))}
                  aria-label="Augmenter"
                >
                  <Plus size={16} />
                </button>
              </div>
              <button
                type="button"
                className="button button--primary button--grow"
                onClick={handleAdd}
                disabled={busy || Number(produit.stock) <= 0}
              >
                <PackageCheck size={18} />
                {busy ? 'Ajout en cours…' : 'Ajouter au panier'}
              </button>
            </div>

            <a href={whatsappHref} target="_blank" rel="noreferrer" className="button button--soft button--full">
              <MessageCircle size={18} /> Une question ? Écrire à la boutique
            </a>

            <div className="product-detail__perks">
              <div><Truck size={18} /><span><strong>Livraison à Kinshasa</strong><small>Frais selon votre commune</small></span></div>
              <div><ShieldCheck size={18} /><span><strong>Paiement à la livraison</strong><small>Simple et sécurisé</small></span></div>
              <div><MessageCircle size={18} /><span><strong>Support WhatsApp</strong><small>Nous répondons rapidement</small></span></div>
            </div>

            {fournisseur?.nom_boutique ? (
              <div className="supplier-card">
                <div className="supplier-card__avatar">{fournisseur.nom_boutique.charAt(0)}</div>
                <div>
                  <span>Vendu par</span>
                  <strong>{fournisseur.nom_boutique}</strong>
                  {fournisseur.adresse ? <small>{fournisseur.adresse}</small> : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {related.length > 0 ? (
          <section className="section section--tight">
            <div className="section__head">
              <div>
                <span className="eyebrow eyebrow--plain">Vous aimerez aussi</span>
                <h2>Dans la même catégorie</h2>
              </div>
              <Link to={`/catalogue?categorie=${produit.categorie_id}`} className="text-link">
                Voir tout <ChevronRight size={16} />
              </Link>
            </div>
            <div className="product-grid">
              {related.map((item) => <ProductCard key={item.id} produit={item} />)}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
