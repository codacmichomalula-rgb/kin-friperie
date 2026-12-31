import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from 'lucide-react';
import {
  DIGITAL_CORE,
  POLITIQUE_CONFIDENTIALITE_URL,
  SUPPORT_URL,
  WHATSAPP_NUMERO_AFFICHE,
  lienWhatsApp,
} from '../constants/digitalcore';
import { FALLBACK_BANNERS } from '../constants/brand';
import { useApp } from '../contexts/AppContext';
import { applySeo } from '../hooks/useSeo';

const valeurs = [
  {
    icon: Sparkles,
    titre: 'Sélection avec soin',
    texte: 'Chaque pièce est choisie une à une pour sa qualité, son style et son potentiel.',
  },
  {
    icon: Heart,
    titre: 'Le style pour tous',
    texte: 'Des vêtements qui vous ressemblent, à des prix accessibles et sans compromis.',
  },
  {
    icon: Truck,
    titre: 'Livraison à Kinshasa',
    texte: 'Nous livrons dans toutes les communes, avec un paiement à la réception.',
  },
  {
    icon: ShieldCheck,
    titre: 'Confiance et transparence',
    texte: 'Des informations claires, un support disponible et un suivi de chaque commande.',
  },
];

const etapes = [
  { numero: '01', titre: 'Parcourez', texte: 'Découvrez les nouveautés, les catégories et les offres du moment.' },
  { numero: '02', titre: 'Sélectionnez', texte: 'Ajoutez vos coups de cœur au panier et choisissez vos tailles.' },
  { numero: '03', titre: 'Commandez', texte: 'Renseignez votre adresse et validez votre commande en ligne.' },
  { numero: '04', titre: 'Recevez', texte: 'Nous préparons votre colis et vous le livrons à domicile.' },
];

export default function AboutPage() {
  const { logoUrl } = useApp();

  useEffect(() => {
    applySeo({
      title: 'A propos',
      description: 'Decouvrez KIN FRIPERIE, la boutique en ligne de friperie a Kinshasa : notre mission, nos valeurs et la livraison a domicile.',
      url: 'https://endearing-buttercream-7c5914.netlify.app/a-propos',
    });
  }, []);

  return (
    <div className="about-page page-pad">
      <div className="container">
        <section className="about-hero">
          <div className="about-hero__content">
            <span className="eyebrow eyebrow--plain"><Sparkles size={15} /> Notre histoire</span>
            <h1>KIN FRIPERIE, la friperie qui a du style.</h1>
            <p>
              Née à Kinshasa, KIN FRIPERIE est une boutique en ligne qui sélectionne
              des pièces de friperie de qualité pour vous aider à exprimer votre style,
              sans exploser votre budget.
            </p>
            <div className="about-hero__actions">
              <Link to="/catalogue" className="button button--primary">Découvrir la boutique <ArrowRight size={17} /></Link>
              <a href={lienWhatsApp('Bonjour KIN FRIPERIE, j’aimerais en savoir plus sur votre boutique.')} target="_blank" rel="noreferrer" className="button button--ghost">
                <MessageCircle size={18} /> Nous écrire
              </a>
            </div>
            <div className="about-hero__badges">
              <span><Star size={15} fill="currentColor" /> Des centaines de clients</span>
              <span><Truck size={15} /> Livraison à domicile</span>
              <span><ShieldCheck size={15} /> Paiement à la livraison</span>
            </div>
          </div>
          <div className="about-hero__visual">
            <img src={FALLBACK_BANNERS[0]} alt="KIN FRIPERIE" />
            <div className="about-hero__logo"><img src={logoUrl} alt="KIN FRIPERIE" /></div>
          </div>
        </section>

        <section className="about-story">
          <div>
            <span className="eyebrow eyebrow--plain">Notre mission</span>
            <h2>Rendre la mode accessible, sans renoncer à la qualité.</h2>
          </div>
          <div className="about-story__text">
            <p>
              Nous croyons qu’une belle pièce ne doit pas coûter une fortune. Chaque semaine,
              notre équipe parcourt les arrivages, vérifie l’état des vêtements et sélectionne
              les articles qui méritent une place dans votre dressing.
            </p>
            <p>
              Notre objectif est simple : vous offrir une expérience d’achat claire, rapide
              et humaine, du premier clic jusqu’à la livraison à votre porte.
            </p>
          </div>
        </section>

        <section className="about-values">
          {valeurs.map((valeur) => {
            const Icon = valeur.icon;
            return (
              <div key={valeur.titre} className="about-value">
                <span className="about-value__icon"><Icon size={21} /></span>
                <h3>{valeur.titre}</h3>
                <p>{valeur.texte}</p>
              </div>
            );
          })}
        </section>

        <section className="about-steps">
          <div className="section__head">
            <div>
              <span className="eyebrow eyebrow--plain">Comment ça marche</span>
              <h2>Commander n’a jamais été aussi simple.</h2>
            </div>
          </div>
          <div className="about-steps__grid">
            {etapes.map((etape) => (
              <div key={etape.numero}>
                <span>{etape.numero}</span>
                <strong>{etape.titre}</strong>
                <p>{etape.texte}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="about-contact">
          <div className="about-contact__main">
            <span className="eyebrow eyebrow--light">Contact</span>
            <h2>Une question ? Parlons-en.</h2>
            <p>
              Notre équipe répond sur WhatsApp du lundi au samedi. Pour une question sur
              une commande, une taille ou une livraison, écrivez-nous.
            </p>
            <a href={lienWhatsApp('Bonjour KIN FRIPERIE, j’ai une question.')} target="_blank" rel="noreferrer" className="button button--white">
              <MessageCircle size={18} /> WhatsApp · {WHATSAPP_NUMERO_AFFICHE}
            </a>
          </div>
          <div className="about-contact__cards">
            <div><MapPin size={19} /><span><strong>Zone de livraison</strong><small>Kinshasa, RDC</small></span></div>
            <div><Mail size={19} /><span><strong>E-mail</strong><small>{DIGITAL_CORE.email}</small></span></div>
            <div><ShieldCheck size={19} /><span><strong>Support</strong><a href={SUPPORT_URL} target="_blank" rel="noreferrer">Centre d’aide Digital Core</a></span></div>
            <div><ShieldCheck size={19} /><span><strong>Confidentialité</strong><a href={POLITIQUE_CONFIDENTIALITE_URL} target="_blank" rel="noreferrer">Politique de confidentialité</a></span></div>
          </div>
        </section>

        <div className="about-credit">
          <img src={logoUrl} alt="" />
          <p>Site conçu et développé par <strong>{DIGITAL_CORE.nom}</strong>.</p>
          <a href={DIGITAL_CORE.siteWeb} target="_blank" rel="noreferrer">Découvrir Digital Core <ArrowRight size={15} /></a>
        </div>
      </div>
    </div>
  );
}
