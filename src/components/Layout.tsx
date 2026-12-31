import React, { useEffect, useState } from 'react';
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  Bell,
  BookOpen,
  ClipboardList,
  Heart,
  Home,
  Info,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Moon,
  Search,
  Settings,
  ShoppingBag,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useAuth } from '../contexts/AuthContext';
import { useMonnaie } from '../contexts/MonnaieContext';
import { usePanier } from '../contexts/PanierContext';
import {
  DIGITAL_CORE,
  POLITIQUE_CONFIDENTIALITE_URL,
  SUPPORT_URL,
  WHATSAPP_NUMERO_AFFICHE,
  lienWhatsApp,
} from '../constants/digitalcore';

const navItems = [
  { to: '/', label: 'Accueil', icon: Home },
  { to: '/catalogue', label: 'Catalogue', icon: ShoppingBag },
  { to: '/favoris', label: 'Favoris', icon: Heart },
  { to: '/commandes', label: 'Commandes', icon: ClipboardList },
  { to: '/messages', label: 'Messages', icon: MessageCircle },
  { to: '/a-propos', label: 'À propos', icon: Info },
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
}

export default function Layout() {
  const { logoUrl, theme, setTheme } = useApp();
  const { user, signOut } = useAuth();
  const { cartCount } = usePanier();
  const { currency, setCurrency } = useMonnaie();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    setAccountOpen(false);
  }, [location.pathname, location.search]);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/catalogue?q=${encodeURIComponent(query)}` : '/catalogue');
    setMenuOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <ScrollToTop />
      <div className="announcement-bar">
        <div className="container announcement-bar__inner">
          <span>Livraison à Kinshasa · Paiement à la livraison</span>
          <a href={lienWhatsApp('Bonjour KIN FRIPERIE, je souhaite passer une commande.')} target="_blank" rel="noreferrer">
            Commander sur WhatsApp · {WHATSAPP_NUMERO_AFFICHE}
          </a>
        </div>
      </div>

      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand" aria-label="KIN FRIPERIE — Accueil">
            <img src={logoUrl} alt="" className="brand__logo" />
            <span className="brand__text">
              <strong>KIN</strong>
              <span>FRIPERIE</span>
            </span>
          </Link>

          <nav className="desktop-nav" aria-label="Navigation principale">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `desktop-nav__link ${isActive ? 'is-active' : ''}`}
                end={item.to === '/'}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <form className="header-search" onSubmit={submitSearch} role="search">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher un article…"
              aria-label="Rechercher un article"
            />
          </form>

          <div className="header-actions">
            <label className="currency-select" title="Changer de devise">
              <span className="sr-only">Devise</span>
              <select value={currency} onChange={(event) => setCurrency(event.target.value as 'USD' | 'FC')}>
                <option value="FC">FC</option>
                <option value="USD">USD</option>
              </select>
            </label>

            <button
              type="button"
              className="icon-button icon-button--soft theme-toggle"
              onClick={() => setTheme(theme === 'sombre' ? 'clair' : 'sombre')}
              aria-label={theme === 'sombre' ? 'Passer en thème clair' : 'Passer en thème sombre'}
              title={theme === 'sombre' ? 'Thème clair' : 'Thème sombre'}
            >
              {theme === 'sombre' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <div className="account-menu">
              <button
                type="button"
                className="account-button"
                onClick={() => {
                  if (!user) navigate('/login');
                  else setAccountOpen((open) => !open);
                }}
              >
                <span className="account-button__avatar">
                  {user?.photo ? <img src={user.photo} alt="" /> : <User size={17} />}
                </span>
                <span className="account-button__label">
                  {user ? user.nom?.split(' ')[0] || 'Mon compte' : 'Se connecter'}
                </span>
              </button>

              {user && accountOpen ? (
                <div className="account-dropdown">
                  <div className="account-dropdown__head">
                    <strong>{user.nom}</strong>
                    <span>{user.email}</span>
                  </div>
                  <Link to="/profile"><User size={16} /> Mon profil</Link>
                  <Link to="/commandes"><ClipboardList size={16} /> Mes commandes</Link>
                  <Link to="/favoris"><Heart size={16} /> Mes favoris</Link>
                  <Link to="/messages"><MessageCircle size={16} /> Mes discussions</Link>
                  <Link to="/adresses"><MapPin size={16} /> Mes adresses</Link>
                  <Link to="/notifications"><Bell size={16} /> Notifications</Link>
                  <Link to="/parametres"><Settings size={16} /> Paramètres</Link>
                  {user.role === 'fournisseur' ? (
                    <Link to="/fournisseur/dashboard"><ShoppingBag size={16} /> Espace fournisseur</Link>
                  ) : null}
                  <button type="button" onClick={handleSignOut}><LogOut size={16} /> Se déconnecter</button>
                </div>
              ) : null}
            </div>

            <Link to="/cart" className="cart-button" aria-label={`Panier, ${cartCount} article(s)`}>
              <ShoppingBag size={19} />
              <span className="cart-button__label">Panier</span>
              {cartCount > 0 ? <span className="cart-button__badge">{cartCount}</span> : null}
            </Link>

            <button
              type="button"
              className="icon-button icon-button--soft mobile-menu-button"
              onClick={() => setMenuOpen(true)}
              aria-label="Ouvrir le menu"
            >
              <Menu size={21} />
            </button>
          </div>
        </div>
      </header>

      <div className={`drawer-backdrop ${menuOpen ? 'is-visible' : ''}`} onClick={() => setMenuOpen(false)} />
      <aside className={`mobile-drawer ${menuOpen ? 'is-open' : ''}`} aria-hidden={!menuOpen}>
        <div className="mobile-drawer__head">
          <Link to="/" className="brand">
            <img src={logoUrl} alt="" className="brand__logo" />
            <span className="brand__text"><strong>KIN</strong><span>FRIPERIE</span></span>
          </Link>
          <button type="button" className="icon-button" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu">
            <X size={21} />
          </button>
        </div>
        <form className="mobile-search" onSubmit={submitSearch}>
          <Search size={17} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Rechercher…"
          />
        </form>
        <nav className="mobile-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.to === '/'}>
                <Icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
          {user ? (
            <>
              <NavLink to="/profile"><User size={18} /> Mon profil</NavLink>
              <NavLink to="/adresses"><MapPin size={18} /> Mes adresses</NavLink>
              <NavLink to="/notifications"><Bell size={18} /> Notifications</NavLink>
              <NavLink to="/parametres"><Settings size={18} /> Paramètres</NavLink>
              {user.role === 'fournisseur' ? (
                <NavLink to="/fournisseur/dashboard"><ShoppingBag size={18} /> Espace fournisseur</NavLink>
              ) : null}
              <button type="button" onClick={handleSignOut}><LogOut size={18} /> Se déconnecter</button>
            </>
          ) : (
            <NavLink to="/login"><User size={18} /> Se connecter</NavLink>
          )}
        </nav>
        <div className="mobile-drawer__footer">
          <a href={lienWhatsApp('Bonjour KIN FRIPERIE, je souhaite passer une commande.')} target="_blank" rel="noreferrer">
            WhatsApp · {WHATSAPP_NUMERO_AFFICHE}
          </a>
          <span>{DIGITAL_CORE.email}</span>
        </div>
      </aside>

      <main className="site-main">
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container site-footer__grid">
          <div className="site-footer__brand">
            <img src={logoUrl} alt="KIN FRIPERIE" />
            <p>
              Des pièces de friperie sélectionnées avec soin, livrées à Kinshasa.
              Qualité, style et petits prix.
            </p>
            <a className="site-footer__whatsapp" href={lienWhatsApp('Bonjour KIN FRIPERIE !')} target="_blank" rel="noreferrer">
              Commander sur WhatsApp
            </a>
          </div>
          <div>
            <h3>Boutique</h3>
            <Link to="/catalogue">Tout le catalogue</Link>
            <Link to="/favoris">Mes favoris</Link>
            <Link to="/cart">Mon panier</Link>
            <Link to="/commandes">Mes commandes</Link>
          </div>
          <div>
            <h3>Mon compte</h3>
            <Link to="/profile">Mon profil</Link>
            <Link to="/adresses">Mes adresses</Link>
            <Link to="/notifications">Notifications</Link>
            <Link to="/parametres">Paramètres</Link>
          </div>
          <div>
            <h3>Aide</h3>
            <Link to="/a-propos">À propos</Link>
            <Link to="/regles"><BookOpen size={15} /> Règles de la boutique</Link>
            <a href={SUPPORT_URL} target="_blank" rel="noreferrer">Support</a>
            <a href={POLITIQUE_CONFIDENTIALITE_URL} target="_blank" rel="noreferrer">Confidentialité</a>
            <span>WhatsApp : {WHATSAPP_NUMERO_AFFICHE}</span>
          </div>
        </div>
        <div className="container site-footer__bottom">
          <span>© {new Date().getFullYear()} KIN FRIPERIE. Tous droits réservés.</span>
          <span>Réalisé par {DIGITAL_CORE.nom}</span>
        </div>
      </footer>
    </div>
  );
}
