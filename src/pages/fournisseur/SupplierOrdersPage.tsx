import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MapPin,
  Phone,
  QrCode,
  Search,
  Truck,
  User,
} from 'lucide-react';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useToast } from '../../contexts/ToastContext';
import { useMonnaie } from '../../contexts/MonnaieContext';
import { fournisseurService } from '../../services/fournisseur';
import { CommandeGroupee, formatDate, grouperCommandes, statutLabel, statutTone, valeurUnique } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';

const FILTRES = [
  { id: 'toutes', label: 'Toutes' },
  { id: 'en_attente', label: 'En attente' },
  { id: 'a_preparer', label: 'À préparer' },
  { id: 'en_livraison', label: 'En livraison' },
  { id: 'livree', label: 'Livrées' },
  { id: 'annulee', label: 'Annulées' },
];

export default function SupplierOrdersPage() {
  const { fournisseur } = useFournisseur();
  const { notify } = useToast();
  const { format } = useMonnaie();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtre, setFiltre] = useState('toutes');
  const [recherche, setRecherche] = useState('');
  const [dates, setDates] = useState<Record<string, string>>({});
  const [enCours, setEnCours] = useState<string | null>(null);
  const [qr, setQr] = useState('');
  const [qrLoading, setQrLoading] = useState(false);

  const charger = useCallback(async () => {
    if (!fournisseur) return;
    setLoading(true);
    const data = await fournisseurService.getCommandesFournisseur(fournisseur.id);
    setItems(data);
    setLoading(false);
  }, [fournisseur]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const commandes = useMemo(() => {
    const groupes = grouperCommandes(items);
    const texte = recherche.trim().toLowerCase();
    return groupes.filter((commande) => {
      if (filtre !== 'toutes' && commande.statut !== filtre) return false;
      if (!texte) return true;
      const haystack = `${commande.reference || ''} ${commande.client?.nom || ''} ${
        commande.client?.telephone || ''
      } ${commande.commune || ''}`.toLowerCase();
      return haystack.includes(texte);
    });
  }, [items, filtre, recherche]);

  const changerStatut = async (
    commande: CommandeGroupee,
    statut: string,
    confirmation?: string,
  ) => {
    if (confirmation && !window.confirm(confirmation)) return;
    setEnCours(commande.id);
    try {
      const result = await fournisseurService.updateCommandeStatut(commande.id, statut);
      if (!result) throw new Error('Mise à jour refusée par la base de données.');
      setItems((current) =>
        current.map((item) => {
          const cmd = valeurUnique(item.commandes);
          if (cmd?.id !== commande.id) return item;
          return {
            ...item,
            commandes: {
              ...cmd,
              statut,
              statut_client: result.statut_client || cmd.statut_client,
              date_livraison_prevue: result.date_livraison_prevue || cmd.date_livraison_prevue,
            },
          };
        }),
      );
      notify(`Commande ${statutLabel(statut).toLowerCase()}.`);
    } catch (error: any) {
      notify(error?.message || 'Impossible de mettre à jour la commande.', 'error');
    } finally {
      setEnCours(null);
    }
  };

  const programmer = async (commande: CommandeGroupee) => {
    const valeur = dates[commande.id];
    if (!valeur) {
      notify('Choisissez une date et une heure de livraison.', 'error');
      return;
    }
    if (new Date(valeur).getTime() <= Date.now()) {
      notify('Choisissez une date de livraison à venir.', 'error');
      return;
    }
    setEnCours(commande.id);
    try {
      const result = await fournisseurService.programmerLivraison(commande.id, valeur);
      if (!result) throw new Error('Programmation refusée par la base de données.');
      notify('Livraison programmée et client notifié.');
      await charger();
    } catch (error: any) {
      notify(error?.message || 'Programmation impossible.', 'error');
    } finally {
      setEnCours(null);
    }
  };

  const confirmerQr = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!fournisseur || !qr.trim()) return;
    setQrLoading(true);
    try {
      const result = await fournisseurService.confirmerLivraisonParQr(fournisseur.id, qr.trim());
      if (!result?.commande_id) {
        notify('QR code non reconnu pour cette boutique.', 'error');
        return;
      }
      notify(`Commande ${result.reference ? `#${result.reference} ` : ''}confirmée comme livrée.`);
      setQr('');
      await charger();
    } catch (error: any) {
      notify(error.message || 'Confirmation impossible.', 'error');
    } finally {
      setQrLoading(false);
    }
  };

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Ventes"
        title="Commandes"
        subtitle="Préparez, programmez et confirmez les livraisons de vos clients."
      />

      <section className="supplier-card supplier-qr-card">
        <div>
          <h3>
            <QrCode size={18} /> Confirmer une livraison par QR code
          </h3>
          <p>Scannez le QR du client puis collez sa valeur ici pour clôturer la commande.</p>
        </div>
        <form className="supplier-qr-form" onSubmit={confirmerQr}>
          <input
            value={qr}
            onChange={(event) => setQr(event.target.value)}
            placeholder="KFC:…"
            aria-label="Valeur du QR code"
          />
          <button type="submit" className="button button--primary" disabled={qrLoading || !qr.trim()}>
            {qrLoading ? <Loader2 className="spin" size={16} /> : <CheckCircle2 size={16} />}
            Confirmer
          </button>
        </form>
      </section>

      <div className="supplier-toolbar">
        <div className="supplier-search">
          <Search size={17} />
          <input
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
            placeholder="Référence, client, commune…"
          />
        </div>
        <div className="supplier-chips">
          {FILTRES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={filtre === item.id ? 'is-active' : ''}
              onClick={() => setFiltre(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="page-loader">
          <Loader2 className="spin" size={26} />
        </div>
      ) : commandes.length === 0 ? (
        <div className="supplier-empty supplier-empty--card">
          <ClipboardList size={32} />
          <h3>Aucune commande</h3>
          <p>Les nouvelles commandes de vos clients apparaîtront ici.</p>
        </div>
      ) : (
        <div className="supplier-orders">
          {commandes.map((commande) => {
            const totalItems = commande.items.reduce((sum, item) => sum + (item.quantite || 0), 0);
            const busy = enCours === commande.id;
            return (
              <article key={commande.id} className={`supplier-order supplier-order--${statutTone(commande.statut)}`}>
                <header className="supplier-order__head">
                  <div>
                    <strong>
                      Commande {commande.reference || commande.id.slice(0, 8)}
                    </strong>
                    <small>{formatDate(commande.date_commande, true)}</small>
                  </div>
                  <span className={`supplier-badge supplier-badge--${statutTone(commande.statut)}`}>
                    {statutLabel(commande.statut)}
                  </span>
                </header>

                <div className="supplier-order__grid">
                  <div>
                    <span className="supplier-order__label">
                      <User size={14} /> Client
                    </span>
                    <strong>{commande.client?.nom || 'Client'}</strong>
                    {commande.client?.telephone || commande.telephone_livraison ? (
                      <a href={`tel:${commande.client?.telephone || commande.telephone_livraison}`}>
                        <Phone size={13} /> {commande.client?.telephone || commande.telephone_livraison}
                      </a>
                    ) : null}
                  </div>
                  <div>
                    <span className="supplier-order__label">
                      <MapPin size={14} /> Livraison
                    </span>
                    <p>
                      {commande.adresse_livraison ||
                        [commande.avenue, commande.numero, commande.quartier, commande.commune]
                          .filter(Boolean)
                          .join(', ') ||
                        '—'}
                    </p>
                  </div>
                  <div>
                    <span className="supplier-order__label">
                      <Truck size={14} /> Livraison prévue
                    </span>
                    <p>{commande.date_livraison_prevue ? formatDate(commande.date_livraison_prevue, true) : 'Non programmée'}</p>
                  </div>
                  <div>
                    <span className="supplier-order__label">Montant</span>
                    <strong>{format(commande.total || 0)}</strong>
                    <small>{totalItems} article(s)</small>
                  </div>
                </div>

                <ul className="supplier-order__items">
                  {commande.items.map((item) => {
                    const produit = valeurUnique(item.produits);
                    return (
                      <li key={item.id}>
                        <span>{produit?.nom || 'Produit supprimé'}</span>
                        <span>
                          ×{item.quantite} · {format(item.sous_total || item.prix_unitaire || 0)}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="supplier-order__actions">
                  {commande.statut === 'en_attente' ? (
                    <button
                      type="button"
                      className="button button--outline"
                      onClick={() => void changerStatut(commande, 'a_preparer')}
                      disabled={busy}
                    >
                      {busy ? <Loader2 className="spin" size={16} /> : null} Marquer à préparer
                    </button>
                  ) : null}

                  {commande.statut === 'a_preparer' ? (
                    <button
                      type="button"
                      className="button button--outline"
                      onClick={() => void changerStatut(commande, 'en_livraison')}
                      disabled={busy}
                    >
                      {busy ? <Loader2 className="spin" size={16} /> : null} Marquer en livraison
                    </button>
                  ) : null}

                  {commande.statut === 'en_livraison' ? (
                    <button
                      type="button"
                      className="button button--primary"
                      onClick={() =>
                        void changerStatut(
                          commande,
                          'livree',
                          'Confirmer que cette commande a bien été livrée ?',
                        )
                      }
                      disabled={busy}
                    >
                      {busy ? <Loader2 className="spin" size={16} /> : <CheckCircle2 size={16} />}
                      Marquer livrée
                    </button>
                  ) : null}

                  {commande.statut !== 'livree' && commande.statut !== 'annulee' ? (
                    <>
                      <div className="supplier-order__schedule">
                        <CalendarClock size={16} />
                        <input
                          type="datetime-local"
                          aria-label="Date et heure de livraison"
                          value={dates[commande.id] || ''}
                          onChange={(event) =>
                            setDates((current) => ({ ...current, [commande.id]: event.target.value }))
                          }
                        />
                        <button
                          type="button"
                          className="button button--primary"
                          onClick={() => void programmer(commande)}
                          disabled={busy}
                        >
                          Programmer
                        </button>
                      </div>
                      <button
                        type="button"
                        className="button button--danger-ghost"
                        onClick={() =>
                          void changerStatut(
                            commande,
                            'annulee',
                            'Annuler cette commande ? Cette action est définitive.',
                          )
                        }
                        disabled={busy}
                      >
                        Annuler
                      </button>
                    </>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
