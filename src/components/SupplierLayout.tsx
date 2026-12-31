import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ClipboardList,
  FolderTree,
  Gauge,
  Image,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Settings,
  Shirt,
  Store,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { FournisseurProvider, useFournisseur } from '../contexts/FournisseurContext';
import PinFournisseurGate from './PinFournisseurGate';

type NavItem = {
  to: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  hint?: string;
};

const navSections: { title: string; items: NavItem[] }[] = [
  {
    title: 'Pilotage',
    items: [
      { to: '/fournisseur/dashboard', label: 'Tableau de bord', icon: Gauge, hint: 'Vue d’ensemble' },
      { to: '/fournisseur/statistiques', label: 'Statistiques', icon: BarChart3, hint: 'Ventes & stock' },
    ],
  },
  {
    title: 'Catalogue',
    items: [
      { to: '/fournisseur/produits', label: 'Produits', icon: Shirt, hint: 'Articles en vente' },
      { to: '/fournisseur/categories', label: 'Catégories', icon: FolderTree, hint: 'Catalogues' },
      { to: '/fournisseur/offres', label: 'Offres', icon: Tag, hint: 'Promotions' },
      { to: '/fournisseur/medias', label: 'Médias', icon: Image, hint: 'Logo & bannières' },
    ],
  },
  {
    title: 'Ventes',
    items: [
      { to: '/fournisseur/commandes', label: 'Commandes', icon: ClipboardList, hint: 'Livraisons' },
      { to: '/fournisseur/communes', label: 'Prix des communes', icon: MapPin, hint: 'Frais de livraison' },
    ],
  },
  {
    title: 'Échanges',
    items: [
      { to: '/fournisseur/discussions', label: 'Discussions', icon: MessageSquare, hint: 'Messagerie' },
      { to: '/fournisseur/notifications', label: 'Notifications', icon: Bell, hint: 'Activité' },
    ],
  },
  {
    title: 'Compte',
    items: [
      { to: '/fournisseur/profil', label: 'Ma boutique', icon: Store, hint: 'Profil public' },
      { to: '/fournisseur/parametres', label: 'Paramètres', icon: Settings, hint: 'Préférences' },
    ],
  },
];

const navItems = navSections.flatMap((section) => section.items);

function titreCourant(pathname: string): string {
  if (pathname.startsWith('/fournisseur/produits/ajouter')) return 'Nouveau produit';
  if (/^\/fournisseur\/produits\/[^/]+$/.test(pathname)) return 'Modifier un produit';
  const exact = navItems.find((item) => item.to === pathname);
  if (exact) return exact.label;
  const parent = navItems.find((item) => pathname.startsWith(`${item.to}/`));
  return parent?.label || 'Espace fournisseur';
}

function initiales(valeur: string): string {
  return (
    valeur
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((mot) => mot.charAt(0).toUpperCase())
      .join('') || 'K'
  );
}

function SupplierShell() {
  const { theme, setTheme } = useApp();
  const { user, signOut } = useAuth();
  const { fournisseur } = useFournisseur();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const nomBoutique = fournisseur?.nom_boutique || user?.nom || 'Ma boutique';
  const titrePage = useMemo(() => titreCourant(location.pathname), [location.pathname]);

  return (
    <div className="supplier-shell">
      <div className={`supplier-backdrop ${menuOpen ? 'is-visible' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside className={`supplier-sidebar ${menuOpen ? 'is-open' : ''}`}>
        <div className="supplier-sidebar__head">
          <Link to="/fournisseur/dashboard" className="supplier-brand">
            <span className="supplier-brand__badge">
              <Store size={18} />
            </span>
            <span>
              <strong>KIN FRIPERIE</strong>
              <small>Espace fournisseur</small>
            </span>
          </Link>
          <button
            type="button"
            className="icon-button supplier-sidebar__close"
            onClick={() => setMenuOpen(false)}
            aria-label="Fermer le menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="supplier-store">
          <span className="supplier-store__avatar">{initiales(nomBoutique)}</span>
          <div className="supplier-store__copy">
            <span>Connecté en tant que</span>
            <strong>{nomBoutique}</strong>
            <small>{user?.email}</small>
          </div>
        </div>

        <Link to="/fournisseur/produits/ajouter" className="supplier-sidebar__cta">
          <Plus size={16} /> Ajouter un produit
        </Link>

        <nav className="supplier-nav" aria-label="Navigation fournisseur">
          {navSections.map((section) => (
            <div key={section.title} className="supplier-nav__section">
              <p className="supplier-nav__title">{section.title}</p>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={item.hint}
                    className={({ isActive }) => `supplier-nav__link ${isActive ? 'is-active' : ''}`}
                  >
                    <span className="supplier-nav__icon">
                      <Icon size={18} />
                    </span>
                    <span className="supplier-nav__label">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="supplier-sidebar__foot">
          <Link to="/" className="supplier-nav__link">
            <span className="supplier-nav__icon">
              <Store size={18} />
            </span>
            <span className="supplier-nav__label">Voir la boutique</span>
          </Link>
          <button type="button" className="supplier-nav__link" onClick={handleSignOut}>
            <span className="supplier-nav__icon">
              <LogOut size={18} />
            </span>
            <span className="supplier-nav__label">Se déconnecter</span>
          </button>
        </div>
      </aside>

      <div className="supplier-main">
        <header className="supplier-header">
          <div className="supplier-header__left">
            <button
              type="button"
              className="icon-button supplier-header__menu"
              onClick={() => setMenuOpen(true)}
              aria-label="Ouvrir le menu"
            >
              <Menu size={20} />
            </button>
            <div className="supplier-header__titles">
              <span className="supplier-header__eyebrow">Espace fournisseur · {nomBoutique}</span>
              <h1>{titrePage}</h1>
            </div>
          </div>
          <div className="supplier-header__right">
            <Link
              to="/fournisseur/notifications"
              className="icon-button icon-button--soft supplier-header__icon"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={18} />
            </Link>
            <Link to="/fournisseur/produits/ajouter" className="supplier-header__action">
              <Plus size={16} /> <span>Nouveau produit</span>
            </Link>
            <button
              type="button"
              className="icon-button icon-button--soft supplier-header__icon"
              onClick={() => setTheme(theme === 'sombre' ? 'clair' : 'sombre')}
              aria-label="Changer de thème"
              title={theme === 'sombre' ? 'Thème clair' : 'Thème sombre'}
            >
              {theme === 'sombre' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <nav className="supplier-quicktabs" aria-label="Onglets fournisseur">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `supplier-quicktab ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <main className="supplier-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default function SupplierLayout() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unlocked, setUnlocked] = useState(false);
  const handleUnlock = useCallback(() => setUnlocked(true), []);

  useEffect(() => {
    if (!loading && !user) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`, { replace: true });
    }
  }, [loading, user, navigate, location.pathname]);

  if (loading) {
    return (
      <div className="page-loader">
        <div className="spin" />
      </div>
    );
  }

  if (!user) return null;

  if (user.role !== 'fournisseur') {
    return (
      <div className="supplier-blocked">
        <div className="supplier-blocked__card">
          <Store size={32} />
          <h1>Espace réservé aux fournisseurs</h1>
          <p>Votre compte n’est pas un compte boutique. Vous pouvez continuer vos achats côté client.</p>
          <Link to="/" className="btn btn--primary">
            Retour à la boutique
          </Link>
        </div>
      </div>
    );
  }

  if (!unlocked) {
    return <PinFournisseurGate onSucces={handleUnlock} />;
  }

  return (
    <FournisseurProvider>
      <SupplierShell />
    </FournisseurProvider>
  );
}
