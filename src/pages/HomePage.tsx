import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronRight,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import { FALLBACK_BANNERS } from '../constants/brand';
import { lienWhatsApp } from '../constants/digitalcore';
import { useApp } from '../contexts/AppContext';
import { useMonnaie } from '../contexts/MonnaieContext';
import { fournisseurService, Storefront } from '../services/fournisseur';
import ProductCard from '../components/ProductCard';
import { applySeo } from '../hooks/useSeo';

const EMPTY_STOREFRONT: Storefront = { catalogues: [], produits: [], offres: [] };

export default function HomePage() {
  const { bannieres, fallbackBanners } = useApp();
  const { format } = useMonnaie();
  const [storefront, setStorefront] = useState<Storefront>(EMPTY_STOREFRONT);
  const [loading, setLoading] = useState(true);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    applySeo({
      title: 'Friperie en ligne a Kinshasa',
      description:
        'KIN FRIPERIE - la boutique en ligne de friperie a Kinshasa. Decouvrez des pieces uniques, commandez et faites-vous livrer.',
      url: 'https://endearing-buttercream-7c5914.netlify.app/',
    });
  }, []);

  useEffect(() => {
    let actif = true;
    fournisseurService
      .getStorefront()
      .then((data) => {
        if (actif) setStorefront(data);
      })
      .finally(() => {
        if (actif) setLoading(false);
      });
    return () => {
      actif = false;
    };
  }, []);

  const heroImages = useMemo(() => {
    const images = bannieres
      .map((banniere) => banniere.image_url)
      .filter((image): image is string => Boolean(image));
    return images.length > 0 ? images : fallbackBanners.length > 0 ? fallbackBanners : [FALLBACK_BANNERS[0]];
  }, [bannieres, fallbackBanners]);

  useEffect(() => {
    if (heroImages.length <= 1) return;
    const timer = window.setInterval(() => {
      setHeroIndex((index) => (index + 1) % heroImages.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [heroImages.length]);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: any[] = [];
    storefront.catalogues.forEach((catalogue) => {
      (catalogue.categories || []).forEach((categorie) => {
        const key = `${catalogue.id}-${categorie.id}`;
        if (seen.has(key)) return;
        seen.add(key);
        list.push({ ...categorie, catalogueNom: catalogue.nom, catalogueId: catalogue.id });
      });
    });
    return list.slice(0, 8);
  }, [storefront.catalogues]);

  const offerProducts = useMemo(() => {
    const list: { produit: any; offre: any }[] = [];
    storefront.offres.forEach((offre) => {
      (offre.offre_produits || []).forEach((lien) => {
        const produit = Array.isArray(lien.produits) ? lien.produits[0] : lien.produits;
        if (produit) list.push({ produit, offre });
      });
    });
    return list.slice(0, 4);
  }, [storefront.offres]);

  const nouveautes = storefront.produits.slice(0, 8);
  const heroImage = heroImages[heroIndex] || FALLBACK_BANNERS[0];

  return (
    <div className="home-page">
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__content">
            <span className="eyebrow"><Sparkles size={15} /> Nouvelle sélection à Kinshasa</span>
            <h1>
              La friperie qui donne
              <span> du style à vos jours.</span>
            </h1>
            <p>
              Des pièces uniques, tendance et abordables, choisies une à une pour vous.
              Commandez en quelques clics et faites-vous livrer dans votre commune.
            </p>
            <div className="hero__actions">
              <Link to="/catalogue" className="button button--primary">
                Découvrir la boutique <ArrowRight size={18} />
              </Link>
              <a
                href={lienWhatsApp('Bonjour KIN FRIPERIE, je viens de votre site web et je souhaite commander.')}
                className="button button--ghost"
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={18} /> Commander sur WhatsApp
              </a>
            </div>
            <div className="hero__proof">
              <div className="avatar-stack" aria-hidden="true">
                <span>K</span><span>F</span><span>+</span>
              </div>
              <div>
                <div className="stars">
                  {[0, 1, 2, 3, 4].map((star) => <Star key={star} size={14} fill="currentColor" />)}
                </div>
                <small>Des centaines de clients satisfaits à Kinshasa</small>
              </div>
            </div>
          </div>

          <div className="hero__visual">
            <div className="hero__image-wrap">
              <img key={heroImage} src={heroImage} alt="Sélection KIN FRIPERIE" className="hero__image" />
              <div className="hero__floating-card hero__floating-card--top">
                <span className="hero__floating-icon"><Truck size={18} /></span>
                <div>
                  <strong>Livraison rapide</strong>
                  <small>Dans toutes les communes</small>
                </div>
              </div>
              <div className="hero__floating-card hero__floating-card--bottom">
                <span className="hero__floating-icon hero__floating-icon--green"><ShieldCheck size={18} /></span>
                <div>
                  <strong>Paiement à la livraison</strong>
                  <small>Commandez en confiance</small>
                </div>
              </div>
            </div>
            <div className="hero__dots" role="tablist" aria-label="Bannières">
              {heroImages.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  className={index === heroIndex ? 'is-active' : ''}
                  onClick={() => setHeroIndex(index)}
                  aria-label={`Voir la bannière ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <div className="container trust-strip__inner">
          <div><Truck size={20} /><span><strong>Livraison à domicile</strong><small>Kinshasa et environs</small></span></div>
          <div><ShieldCheck size={20} /><span><strong>Paiement sécurisé</strong><small>À la réception</small></span></div>
          <div><MessageCircle size={20} /><span><strong>Support WhatsApp</strong><small>Une question ? Écrivez-nous</small></span></div>
          <div><Sparkles size={20} /><span><strong>Pièces sélectionnées</strong><small>Qualité et style</small></span></div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow eyebrow--plain">Explorer</span>
              <h2>Nos univers</h2>
              <p>Trouvez votre style parmi nos catégories les plus aimées.</p>
            </div>
            <Link to="/catalogue" className="text-link">Tout voir <ChevronRight size={16} /></Link>
          </div>

          {loading ? (
            <div className="category-grid">
              {[0, 1, 2, 3].map((item) => <div key={item} className="category-card skeleton" />)}
            </div>
          ) : categories.length > 0 ? (
            <div className="category-grid">
              {categories.map((categorie, index) => (
                <Link
                  key={`${categorie.catalogueId}-${categorie.id}`}
                  to={`/catalogue?catalogue=${encodeURIComponent(categorie.catalogueId)}&categorie=${encodeURIComponent(categorie.id)}`}
                  className="category-card"
                >
                  <img
                    src={categorie.image || fallbackBanners[index % fallbackBanners.length] || FALLBACK_BANNERS[0]}
                    alt={categorie.nom}
                    loading="lazy"
                  />
                  <div className="category-card__overlay" />
                  <div className="category-card__content">
                    <span>{categorie.catalogueNom}</span>
                    <strong>{categorie.nom}</strong>
                    <small>{(categorie.produits || []).length} article(s) <ArrowRight size={13} /></small>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-inline">
              <p>Le catalogue est en cours de préparation. Revenez très bientôt.</p>
              <a href={lienWhatsApp('Bonjour, je souhaite voir les articles disponibles.')} target="_blank" rel="noreferrer" className="button button--primary">
                Demander le catalogue <ArrowRight size={17} />
              </a>
            </div>
          )}
        </div>
      </section>

      {offerProducts.length > 0 ? (
        <section className="section section--soft">
          <div className="container">
            <div className="section__head">
              <div>
                <span className="eyebrow eyebrow--plain">Bons plans</span>
                <h2>Offres du moment</h2>
                <p>Des prix qui font plaisir, pour une durée limitée.</p>
              </div>
              <Link to="/catalogue" className="text-link">Voir le catalogue <ChevronRight size={16} /></Link>
            </div>
            <div className="product-grid">
              {offerProducts.map(({ produit, offre }) => (
                <ProductCard
                  key={`${offre.id}-${produit.id}`}
                  produit={produit}
                  promoPrice={offre.prix_promotionnel || undefined}
                  ribbon={offre.pourcentage_reduction ? `-${offre.pourcentage_reduction}%` : 'Offre'}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow eyebrow--plain">Fraîchement arrivé</span>
              <h2>Nouvelles pièces</h2>
              <p>Les dernières trouvailles ajoutées à la boutique.</p>
            </div>
            <Link to="/catalogue" className="text-link">Tout le catalogue <ChevronRight size={16} /></Link>
          </div>

          {loading ? (
            <div className="product-grid">
              {[0, 1, 2, 3].map((item) => <div key={item} className="product-card skeleton product-card--skeleton" />)}
            </div>
          ) : nouveautes.length > 0 ? (
            <div className="product-grid">
              {nouveautes.map((produit) => <ProductCard key={produit.id} produit={produit} />)}
            </div>
          ) : (
            <div className="empty-inline">
              <img src="/assets/friperie-logo-simple.jpg" alt="" className="empty-inline__logo" />
              <h3>La boutique arrive bientôt</h3>
              <p>Nous préparons une nouvelle sélection de pièces pour vous.</p>
            </div>
          )}
        </div>
      </section>

      <section className="promise-band">
        <div className="container promise-band__grid">
          <div className="promise-band__intro">
            <span className="eyebrow eyebrow--light">L’expérience KIN</span>
            <h2>Simple, rapide, et pensé pour vous.</h2>
            <p>
              Choisissez vos articles, indiquez votre commune et validez.
              Nous préparons votre commande, vous la recevez et vous payez à la livraison.
            </p>
            <Link to="/catalogue" className="button button--white">Je commence ma sélection <ArrowRight size={17} /></Link>
          </div>
          <div className="promise-band__steps">
            <div><span>01</span><strong>Je choisis</strong><p>Parcourez le catalogue et ajoutez vos coups de cœur au panier.</p></div>
            <div><span>02</span><strong>Je commande</strong><p>Renseignez votre adresse et choisissez votre commune de livraison.</p></div>
            <div><span>03</span><strong>Je reçois</strong><p>Nous livrons votre commande. Vous payez à la réception.</p></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container visit-card">
          <div>
            <span className="eyebrow eyebrow--plain"><MapPin size={15} /> Nous trouver</span>
            <h2>Kinshasa, RDC</h2>
            <p>
              Livraison dans toutes les communes de Kinshasa. Pour une question,
              un conseil ou une commande spéciale, contactez-nous sur WhatsApp.
            </p>
          </div>
          <a
            href={lienWhatsApp('Bonjour KIN FRIPERIE, je souhaite des informations sur la livraison.')}
            target="_blank"
            rel="noreferrer"
            className="button button--primary"
          >
            <MessageCircle size={18} /> Discuter avec nous
          </a>
        </div>
      </section>

      {storefront.produits.length > 0 ? (
        <div className="home-price-note container">
          <span>Prix affichés en {format(1).includes('FC') ? 'francs congolais' : 'dollars américains'}.</span>
          <span>Changez de devise dans l’en-tête.</span>
        </div>
      ) : null}
    </div>
  );
}
