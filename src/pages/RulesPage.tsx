import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  HeartHandshake,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { WHATSAPP_NUMERO_AFFICHE, lienWhatsApp } from '../constants/digitalcore';
import { applySeo } from '../hooks/useSeo';

const sections = [
  {
    icon: HeartHandshake,
    titre: 'Respect avant tout',
    points: [
      'Traitez chaque personne avec courtoisie, client comme fournisseur.',
      'Aucun propos haineux, discriminant ou harcelant n’est toléré.',
      'Les menaces, insultes et provocations entraînent un blocage immédiat.',
    ],
  },
  {
    icon: ShoppingBag,
    titre: 'Achats et commandes',
    points: [
      'Vérifiez la taille, la pointure et la description avant de commander.',
      'Honorez vos commandes : annulez uniquement en cas de réel empêchement.',
      'Le paiement se fait à la livraison, après vérification de l’article.',
    ],
  },
  {
    icon: Sparkles,
    titre: 'Contenus publiés',
    points: [
      'Les photos doivent montrer le vrai article vendu, sans tromperie.',
      'Les prix et stocks affichés doivent être exacts et à jour.',
      'Les contenus illégaux, violents ou sexuels sont interdits.',
    ],
  },
  {
    icon: Ban,
    titre: 'Ce qui est interdit',
    points: [
      'Usurper l’identité d’une autre boutique ou d’un autre client.',
      'Envoyer du spam, des liens frauduleux ou des publicités non sollicitées.',
      'Contourner les paiements ou proposer des transactions hors plateforme.',
    ],
  },
];

export default function RulesPage() {
  useEffect(() => {
    applySeo({
      title: 'Regles de la boutique',
      description: 'Les regles de la communaute KIN FRIPERIE : respect, achats, contenus et signalement.',
      url: 'https://endearing-buttercream-7c5914.netlify.app/regles',
    });
  }, []);

  return (
    <div className="rules-page page-pad">
      <div className="container container--narrow">
        <div className="page-heading">
          <span className="eyebrow eyebrow--plain">Communauté</span>
          <h1>Règles de la boutique</h1>
          <p>
            KIN FRIPERIE est un espace de confiance. Ces règles protègent les clients, les
            fournisseurs et la qualité des échanges.
          </p>
        </div>

        <div className="rules-grid">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <section key={section.titre} className="rules-card">
                <span className="rules-card__icon">
                  <Icon size={20} />
                </span>
                <h2>{section.titre}</h2>
                <ul>
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>

        <section className="rules-report">
          <span className="rules-report__icon">
            <AlertTriangle size={22} />
          </span>
          <div>
            <h2>Signaler un problème</h2>
            <p>
              Un comportement abusif, un article non conforme ou un message suspect ? Signalez-le
              depuis la conversation ou contactez le support. Vous pouvez aussi bloquer une
              personne pour ne plus recevoir ses messages.
            </p>
            <div className="rules-actions">
              <a
                href={lienWhatsApp('Bonjour, je souhaite signaler un problème sur KIN FRIPERIE.')}
                target="_blank"
                rel="noreferrer"
                className="button button--primary"
              >
                <ShieldCheck size={16} /> Signaler au support
              </a>
              <Link to="/messages" className="button button--outline">
                Ouvrir mes discussions
              </Link>
            </div>
            <small>Support WhatsApp : {WHATSAPP_NUMERO_AFFICHE}</small>
          </div>
        </section>
      </div>
    </div>
  );
}
