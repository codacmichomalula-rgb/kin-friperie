import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  Clock,
  FolderTree,
  Image,
  Layers,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  Shirt,
  ShoppingBag,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { fournisseurService } from '../../services/fournisseur';
import { useMonnaie } from '../../contexts/MonnaieContext';
import { formatDate, grouperCommandes, statutLabel, statutTone } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';

type Stats = {
  totalProduits: number;
  totalCommandes: number;
  enAttente: number;
  stockTotal: number;
};

export default function SupplierDashboardPage() {
  const { fournisseur, loading: profilLoading } = useFournisseur();
  const { format } = useMonnaie();
  const [stats, setStats] = useState<Stats | null>(null);
  const [commandes, setCommandes] = useState<any[]>([]);
  const [offres, setOffres] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let actif = true;
    void (async () => {
      if (!fournisseur) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const [statsData, commandesData, offresData] = await Promise.all([
        fournisseurService.getStatsFournisseur(fournisseur.id),
        fournisseurService.getCommandesFournisseur(fournisseur.id),
        fournisseurService.getOffres(fournisseur.id),
      ]);
      if (!actif) return;
      setStats(statsData);
      setCommandes(commandesData);
      setOffres(offresData);
      setLoading(false);
    })();
    return () => {
      actif = false;
    };
  }, [fournisseur]);

  const groupes = useMemo(() => grouperCommandes(commandes).slice(0, 5), [commandes]);

  const raccourcis = [
    {
      to: '/fournisseur/produits',
      label: 'Produits',
      hint: `${stats?.totalProduits ?? 0} en ligne`,
      icon: Shirt,
    },
    {
      to: '/fournisseur/categories',
      label: 'Catégories',
      hint: 'Organiser le catalogue',
      icon: FolderTree,
    },
    {
      to: '/fournisseur/commandes',
      label: 'Commandes',
      hint: `${stats?.enAttente ?? 0} à traiter`,
      icon: ClipboardList,
    },
    {
      to: '/fournisseur/communes',
      label: 'Prix des communes',
      hint: 'Frais de livraison',
      icon: MapPin,
    },
    {
      to: '/fournisseur/offres',
      label: 'Offres',
      hint: `${offres.filter((o) => o.statut === 'active').length} active(s)`,
      icon: Tag,
    },
    {
      to: '/fournisseur/discussions',
      label: 'Discussions',
      hint: 'Répondre aux clients',
      icon: MessageSquare,
    },
    {
      to: '/fournisseur/statistiques',
      label: 'Statistiques',
      hint: 'Suivre les ventes',
      icon: BarChart3,
    },
    {
      to: '/fournisseur/medias',
      label: 'Médias',
      hint: 'Logo & bannières',
      icon: Image,
    },
    {
      to: '/fournisseur/profil',
      label: 'Ma boutique',
      hint: 'Profil public',
      icon: Store,
    },
  ];

  const cartes = [
    {
      label: 'Produits en ligne',
      valeur: stats?.totalProduits ?? 0,
      icon: Shirt,
      to: '/fournisseur/produits',
      tone: 'accent',
    },
    {
      label: 'Commandes livrées',
      valeur: stats?.totalCommandes ?? 0,
      icon: ShoppingBag,
      to: '/fournisseur/commandes',
      tone: 'green',
    },
    {
      label: 'À traiter',
      valeur: stats?.enAttente ?? 0,
      icon: Clock,
      to: '/fournisseur/commandes',
      tone: 'warn',
    },
    {
      label: 'Stock disponible',
      valeur: stats?.stockTotal ?? 0,
      icon: Layers,
      to: '/fournisseur/statistiques',
      tone: 'info',
    },
  ];

  if (profilLoading || loading) {
    return (
      <div className="page-loader">
        <Loader2 className="spin" size={28} />
        <span>Chargement du tableau de bord…</span>
      </div>
    );
  }

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow={`Bonjour ${fournisseur?.nom_boutique || ''}`}
        title="Votre boutique en un coup d’œil"
        subtitle="Suivez vos ventes, gérez vos produits et répondez à vos clients."
        actions={
          <Link to="/fournisseur/produits/ajouter" className="button button--primary">
            <Sparkles size={17} /> Ajouter un produit
          </Link>
        }
      />

      <section className="supplier-hero">
        <div className="supplier-hero__copy">
          <span className="eyebrow eyebrow--plain">Conseil boutique</span>
          <h3>Une fiche produit soignée vend mieux.</h3>
          <p>
            Photo nette, prix lisible, description courte : mettez toutes les chances de votre
            côté pour convertir vos visiteurs en clients.
          </p>
          <div className="supplier-hero__actions">
            <Link to="/fournisseur/produits" className="button button--outline">
              Voir mes produits <ArrowRight size={15} />
            </Link>
          </div>
        </div>
        <div className="supplier-hero__art" aria-hidden="true">
          <Sparkles size={30} />
          <span />
        </div>
      </section>

      <div className="supplier-stats">
        {cartes.map((carte) => {
          const Icon = carte.icon;
          return (
            <Link key={carte.label} to={carte.to} className={`supplier-stat supplier-stat--${carte.tone}`}>
              <span className="supplier-stat__icon">
                <Icon size={20} />
              </span>
              <strong>{carte.valeur}</strong>
              <span>{carte.label}</span>
            </Link>
          );
        })}
      </div>

      <section className="supplier-card supplier-shortcuts-card">
        <div className="supplier-card__head">
          <div>
            <h3>Accès rapide</h3>
            <p>Toutes les actions de votre boutique, à portée de clic.</p>
          </div>
        </div>
        <div className="supplier-shortcuts">
          {raccourcis.map(({ to, label, hint, icon: Icon }) => (
            <Link key={to} to={to} className="supplier-shortcut">
              <span className="supplier-shortcut__icon">
                <Icon size={19} />
              </span>
              <span className="supplier-shortcut__text">
                <strong>{label}</strong>
                <small>{hint}</small>
              </span>
              <ArrowRight size={16} className="supplier-shortcut__arrow" />
            </Link>
          ))}
        </div>
      </section>

      <div className="supplier-grid-2">
        <section className="supplier-card">
          <div className="supplier-card__head">
            <div>
              <h3>Dernières commandes</h3>
              <p>Les commandes récentes de votre boutique.</p>
            </div>
            <Link to="/fournisseur/commandes" className="supplier-link">
              Tout voir <ArrowRight size={15} />
            </Link>
          </div>

          {groupes.length === 0 ? (
            <div className="supplier-empty">
              <ClipboardList size={26} />
              <p>Aucune commande pour l’instant.</p>
            </div>
          ) : (
            <ul className="supplier-list">
              {groupes.map((commande) => (
                <li key={commande.id}>
                  <div>
                    <strong>Commande {commande.reference || commande.id.slice(0, 8)}</strong>
                    <small>
                      {commande.client?.nom || 'Client'} · {formatDate(commande.date_commande, true)}
                    </small>
                  </div>
                  <div className="supplier-list__meta">
                    <span className={`supplier-badge supplier-badge--${statutTone(commande.statut)}`}>
                      {statutLabel(commande.statut)}
                    </span>
                    <strong>{format(commande.total || 0)}</strong>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="supplier-card">
          <div className="supplier-card__head">
            <div>
              <h3>Actions rapides</h3>
              <p>Gagnez du temps au quotidien.</p>
            </div>
          </div>
          <div className="supplier-actions">
            <Link to="/fournisseur/produits/ajouter" className="supplier-action">
              <Package size={20} />
              <span>
                <strong>Publier un produit</strong>
                <small>Photo, prix, stock et tailles</small>
              </span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/fournisseur/communes" className="supplier-action">
              <MapPin size={20} />
              <span>
                <strong>Fixer les prix de livraison</strong>
                <small>Un prix par commune, visible dans le panier</small>
              </span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/fournisseur/offres" className="supplier-action">
              <Tag size={20} />
              <span>
                <strong>Créer une offre</strong>
                <small>Promotions et vidéos</small>
              </span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/fournisseur/discussions" className="supplier-action">
              <TrendingUp size={20} />
              <span>
                <strong>Répondre aux clients</strong>
                <small>Messagerie de la boutique</small>
              </span>
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="supplier-mini">
            <div>
              <span>Offres actives</span>
              <strong>{offres.filter((o) => o.statut === 'active').length}</strong>
            </div>
            <div>
              <span>Offres totales</span>
              <strong>{offres.length}</strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
