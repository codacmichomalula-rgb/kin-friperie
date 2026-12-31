import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Loader2,
  MapPin,
  MessageCircle,
  PackageCheck,
  QrCode,
  Search,
  ShoppingBag,
  Truck,
  XCircle,
} from 'lucide-react';
import { lienWhatsApp } from '../constants/digitalcore';
import { useAuth } from '../contexts/AuthContext';
import { useMonnaie } from '../contexts/MonnaieContext';
import { useToast } from '../contexts/ToastContext';
import {
  ClientCommandeStatus,
  commandeService,
  getClientCommandeStatus,
  getCommandeQrValue,
} from '../services/commande';
import Modal from '../components/Modal';

type Filtre = 'toutes' | ClientCommandeStatus;

const FILTERS: { key: Filtre; label: string }[] = [
  { key: 'toutes', label: 'Toutes' },
  { key: 'en_cours', label: 'En cours' },
  { key: 'livre', label: 'Livrées' },
  { key: 'annulee', label: 'Annulées' },
];

const STATUS_LABEL: Record<ClientCommandeStatus, string> = {
  en_cours: 'En cours',
  livre: 'Livré',
  annulee: 'Annulée',
};

function formatDate(value?: string | null) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function premier<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] || null;
  return value || null;
}

export default function OrdersPage() {
  const { user } = useAuth();
  const { format } = useMonnaie();
  const { notify } = useToast();

  const [commandes, setCommandes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtre, setFiltre] = useState<Filtre>('toutes');
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [qrCommande, setQrCommande] = useState<any | null>(null);
  const [cancelCommande, setCancelCommande] = useState<any | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const data = await commandeService.getCommandesClient(user.id);
    setCommandes(data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const visible = commandes.filter((commande) => getClientCommandeStatus(commande) !== 'annulee');
    return {
      total: visible.length,
      enCours: visible.filter((commande) => getClientCommandeStatus(commande) === 'en_cours').length,
      livres: visible.filter((commande) => getClientCommandeStatus(commande) === 'livre').length,
    };
  }, [commandes]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return commandes.filter((commande) => {
      const statut = getClientCommandeStatus(commande);
      if (filtre !== 'toutes' && statut !== filtre) return false;
      if (!query) return true;
      const items = commande.commande_items || [];
      return `${commande.reference || ''} ${commande.adresse_livraison || ''} ${items
        .map((item: any) => premier(item.produits)?.nom || '')
        .join(' ')}`
        .toLowerCase()
        .includes(query);
    });
  }, [commandes, filtre, search]);

  const annuler = async () => {
    if (!user || !cancelCommande) return;
    setCancelLoading(true);
    const result = await commandeService.annulerCommande(user.id, cancelCommande.id);
    setCancelLoading(false);
    if (!result.ok) {
      notify(result.message || 'Annulation impossible.', 'error');
      return;
    }
    notify('La commande a été annulée.');
    setCancelCommande(null);
    await load();
  };

  if (loading) {
    return (
      <div className="page-pad">
        <div className="container page-loader"><Loader2 className="spin" size={28} /><span>Chargement de vos commandes…</span></div>
      </div>
    );
  }

  if (commandes.length === 0) {
    return (
      <div className="page-pad">
        <div className="container empty-state">
          <div className="empty-state__icon"><ClipboardList size={32} /></div>
          <h1>Aucune commande pour le moment</h1>
          <p>Vos commandes apparaîtront ici dès que vous aurez validé votre première sélection.</p>
          <Link to="/catalogue" className="button button--primary">Découvrir le catalogue <ArrowRight size={17} /></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="orders-page page-pad">
      <div className="container">
        <div className="page-heading page-heading--row">
          <div>
            <span className="eyebrow eyebrow--plain">Mon historique</span>
            <h1>Mes commandes</h1>
            <p>Suivez vos livraisons et retrouvez vos achats.</p>
          </div>
          <Link to="/catalogue" className="button button--outline">Continuer mes achats</Link>
        </div>

        <div className="orders-stats">
          <div><span className="stat-card__icon stat-card__icon--ink"><ShoppingBag size={19} /></span><div><strong>{stats.total}</strong><span>Commande(s)</span></div></div>
          <div><span className="stat-card__icon stat-card__icon--red"><Truck size={19} /></span><div><strong>{stats.enCours}</strong><span>En cours</span></div></div>
          <div><span className="stat-card__icon stat-card__icon--green"><PackageCheck size={19} /></span><div><strong>{stats.livres}</strong><span>Livrée(s)</span></div></div>
        </div>

        <div className="orders-toolbar">
          <div className="orders-filters">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                className={filtre === item.key ? 'is-active' : ''}
                onClick={() => setFiltre(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <form className="catalogue-search orders-search" onSubmit={(event) => event.preventDefault()}>
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Référence, article, adresse…"
            />
          </form>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-inline">
            <Search size={26} />
            <p>Aucune commande ne correspond à votre recherche.</p>
          </div>
        ) : (
          <div className="order-list">
            {filtered.map((commande) => {
              const statut = getClientCommandeStatus(commande);
              const items = commande.commande_items || [];
              const isOpen = expanded === commande.id;
              const reference = commande.reference || `KIN-${String(commande.id).slice(0, 8).toUpperCase()}`;

              return (
                <article key={commande.id} className={`order-card order-card--${statut}`}>
                  <div className="order-card__head">
                    <div className="order-card__identity">
                      <span className="order-card__icon">
                        {statut === 'livre' ? <PackageCheck size={20} /> : statut === 'annulee' ? <XCircle size={20} /> : <Truck size={20} />}
                      </span>
                      <div>
                        <span className={`status-pill status-pill--${statut}`}>{STATUS_LABEL[statut]}</span>
                        <h2>{reference}</h2>
                        <p><CalendarDays size={14} /> {formatDate(commande.date_commande)}</p>
                      </div>
                    </div>
                    <div className="order-card__total">
                      <span>Total</span>
                      <strong>{format(Number(commande.total) || 0)}</strong>
                    </div>
                  </div>

                  <div className="order-card__summary">
                    <div className="order-card__thumbs">
                      {items.slice(0, 4).map((item: any) => {
                        const produit = premier(item.produits);
                        return (
                          <span key={item.id}>
                            {produit?.image_principale ? <img src={produit.image_principale} alt="" /> : <ShoppingBag size={17} />}
                          </span>
                        );
                      })}
                    </div>
                    <div className="order-card__brief">
                      <strong>{items.length} article(s)</strong>
                      <span>{commande.adresse_livraison || `Commune de ${commande.commune || 'Kinshasa'}`}</span>
                    </div>
                    <button type="button" className="order-card__expand" onClick={() => setExpanded(isOpen ? null : commande.id)}>
                      {isOpen ? 'Réduire' : 'Voir le détail'} <ChevronDown size={16} className={isOpen ? 'rotate-180' : ''} />
                    </button>
                  </div>

                  {isOpen ? (
                    <div className="order-card__details">
                      <div className="order-card__items">
                        {items.map((item: any) => {
                          const produit = premier(item.produits);
                          return (
                            <div key={item.id} className="order-item">
                              <span className="order-item__image">
                                {produit?.image_principale ? <img src={produit.image_principale} alt="" /> : <ShoppingBag size={18} />}
                              </span>
                              <div className="order-item__info">
                                <Link to={`/produit/${item.produit_id}`}>{produit?.nom || 'Article'}</Link>
                                {item.variante ? <span>{item.variante}</span> : null}
                                <small>Quantité : {item.quantite}</small>
                              </div>
                              <strong>{format(Number(item.sous_total) || Number(item.prix_unitaire) * Number(item.quantite) || 0)}</strong>
                            </div>
                          );
                        })}
                      </div>

                      <div className="order-card__meta">
                        <div>
                          <span><MapPin size={16} /> Adresse de livraison</span>
                          <p>{commande.adresse_livraison || '—'}</p>
                        </div>
                        <div>
                          <span><Truck size={16} /> Livraison prévue</span>
                          <p>{commande.date_livraison_prevue ? formatDate(commande.date_livraison_prevue) : 'Nous vous contactons pour confirmer.'}</p>
                        </div>
                      </div>

                      <div className="order-card__actions">
                        <button type="button" className="button button--outline" onClick={() => setQrCommande(commande)}>
                          <QrCode size={17} /> Afficher le QR code
                        </button>
                        <a
                          href={lienWhatsApp(
                            `Bonjour KIN FRIPERIE, je souhaite des informations sur ma commande ${reference}.`,
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="button button--soft"
                        >
                          <MessageCircle size={17} /> Contacter le support
                        </a>
                        {statut === 'en_cours' ? (
                          <button type="button" className="button button--danger-ghost" onClick={() => setCancelCommande(commande)}>
                            Annuler la commande
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={Boolean(qrCommande)} title="QR code de la commande" onClose={() => setQrCommande(null)} size="sm">
        {qrCommande ? (
          <div className="qr-modal">
            <div className="qr-modal__code">
              <QRCodeSVG
                value={getCommandeQrValue(qrCommande)}
                size={190}
                bgColor="#ffffff"
                fgColor="#0A0A0A"
                level="M"
                marginSize={2}
              />
            </div>
            <h3>{qrCommande.reference || 'Commande KIN FRIPERIE'}</h3>
            <p>
              Présentez ce QR code lors de la livraison. Il permet au livreur de confirmer
              la remise de votre commande.
            </p>
            <span className="qr-modal__token">{getCommandeQrValue(qrCommande)}</span>
          </div>
        ) : null}
      </Modal>

      <Modal open={Boolean(cancelCommande)} title="Annuler la commande" onClose={() => setCancelCommande(null)} size="sm">
        {cancelCommande ? (
          <div className="cancel-modal">
            <div className="empty-state__icon empty-state__icon--danger"><XCircle size={28} /></div>
            <p>
              Voulez-vous vraiment annuler la commande{' '}
              <strong>{cancelCommande.reference || 'sélectionnée'}</strong> ? Cette action est définitive.
            </p>
            <div className="modal-actions">
              <button type="button" className="button button--outline" onClick={() => setCancelCommande(null)}>
                Garder la commande
              </button>
              <button type="button" className="button button--danger" onClick={annuler} disabled={cancelLoading}>
                {cancelLoading ? <Loader2 className="spin" size={17} /> : <XCircle size={17} />}
                {cancelLoading ? 'Annulation…' : 'Confirmer l’annulation'}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
