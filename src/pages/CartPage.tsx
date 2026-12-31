import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ImagePlus,
  Loader2,
  MapPin,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { usePanier } from '../contexts/PanierContext';
import { useMonnaie } from '../contexts/MonnaieContext';
import { useToast } from '../contexts/ToastContext';
import { adresseService, AdresseLivraison } from '../services/adresse';
import { commandeService, InfosLivraison } from '../services/commande';
import { communeService, Commune } from '../services/commune';
import { fournisseurService } from '../services/fournisseur';
import { messagerieService, FournisseurPanier } from '../services/messagerie';
import {
  lienWhatsApp,
  ouvrirWhatsApp,
  WHATSAPP_NUMERO_AFFICHE,
} from '../constants/digitalcore';
import { toBaseUSD } from '../services/monnaie';
import { panierService } from '../services/panier';
import Modal from '../components/Modal';

type CartLine = {
  key: string;
  source: 'db' | 'local';
  id: string;
  produit_id: string;
  nom: string;
  prix: number;
  image: string;
  quantite: number;
  variante: string;
  stock: number;
};

type DeliveryForm = {
  avenue: string;
  numero: string;
  quartier: string;
  commune: string;
  reference: string;
  telephone: string;
};

type SuccessState = {
  reference: string;
  whatsappUrl: string;
  message: string;
  nomBoutique: string;
  numero: string;
} | null;

const EMPTY_FORM: DeliveryForm = {
  avenue: '',
  numero: '',
  quartier: '',
  commune: '',
  reference: '',
  telephone: '',
};

const PAGE_COMMANDE_URL =
  (import.meta.env.VITE_PRODUCT_REQUEST_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  'https://fancy-cherry-1762.codacmichomalula.workers.dev';

function buildProductRequestUrl(params: {
  items: { id: string; quantite: number }[];
  commandeId?: string;
  client?: string;
  commune?: string;
  total?: string;
  boutique?: string;
}) {
  const items = Array.from(
    new Map(params.items.filter((item) => Boolean(item.id)).map((item) => [item.id, item])).values(),
  );
  if (items.length === 0) return '';

  const query = [
    `commandeId=${encodeURIComponent(params.commandeId || '')}`,
    `produitIds=${encodeURIComponent(items.map((item) => item.id).join(','))}`,
    `quantites=${encodeURIComponent(items.map((item) => Math.max(1, item.quantite || 1)).join(','))}`,
    `client=${encodeURIComponent(params.client || '')}`,
    `commune=${encodeURIComponent(params.commune || '')}`,
    `total=${encodeURIComponent(params.total || '')}`,
    `boutique=${encodeURIComponent(params.boutique || '')}`,
  ].join('&');

  return `${PAGE_COMMANDE_URL}/commande.html?${query}`;
}

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { refreshCart } = usePanier();
  const { format } = useMonnaie();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [lines, setLines] = useState<CartLine[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [adresses, setAdresses] = useState<AdresseLivraison[]>([]);
  const [form, setForm] = useState<DeliveryForm>(EMPTY_FORM);
  const [photoLivraison, setPhotoLivraison] = useState('');
  const [photoName, setPhotoName] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [success, setSuccess] = useState<SuccessState>(null);

  const loadCart = useCallback(async () => {
    setLoading(true);
    if (user && user.role === 'client') {
      await panierService.mergeLocalCart(user.id);
      const panier = await panierService.getPanier(user.id);
      const mapped: CartLine[] = panier.items.map((item) => {
        const produit = Array.isArray(item.produit) ? item.produit[0] : item.produit;
        return {
          key: item.id,
          source: 'db',
          id: item.id,
          produit_id: item.produit_id,
          nom: produit?.nom || 'Produit',
          prix: Number(item.prix_unitaire),
          image: produit?.image_principale || '',
          quantite: item.quantite,
          variante: item.variante || '',
          stock: Number(produit?.stock || 0),
        };
      });
      setLines(mapped);
      setSelected(new Set(mapped.map((line) => line.key)));
    } else {
      const local = panierService.getLocalCart();
      const mapped: CartLine[] = local.map((item) => ({
        key: `${item.id}__${item.variante || ''}`,
        source: 'local',
        id: item.id,
        produit_id: item.id,
        nom: item.nom,
        prix: Number(item.prix),
        image: item.image,
        quantite: item.quantite,
        variante: item.variante || '',
        stock: 99,
      }));
      setLines(mapped);
      setSelected(new Set(mapped.map((line) => line.key)));
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (authLoading) return;
    void loadCart();
  }, [authLoading, loadCart]);

  useEffect(() => {
    let actif = true;
    communeService.getCommunes().then((data) => {
      if (actif) setCommunes(data);
    });
    return () => {
      actif = false;
    };
  }, []);

  useEffect(() => {
    let actif = true;
    if (user && user.role === 'client') {
      adresseService.getAdresses(user.id).then((data) => {
        if (actif) setAdresses(data);
      });
    } else {
      setAdresses([]);
    }
    return () => {
      actif = false;
    };
  }, [user]);

  const selectedLines = useMemo(
    () => lines.filter((line) => selected.has(line.key)),
    [lines, selected],
  );

  const sousTotal = useMemo(
    () => selectedLines.reduce((sum, line) => sum + line.prix * line.quantite, 0),
    [selectedLines],
  );

  const fraisLivraison = useMemo(() => {
    const commune = communes.find((item) => item.nom === form.commune);
    return commune ? Number(commune.frais_livraison) || 0 : 0;
  }, [communes, form.commune]);

  const total = sousTotal + toBaseUSD(fraisLivraison, 'FC');
  const allSelected = lines.length > 0 && lines.every((line) => selected.has(line.key));

  const toggleLine = (key: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(allSelected ? new Set() : new Set(lines.map((line) => line.key)));
  };

  const changeQuantite = async (line: CartLine, nextQuantite: number) => {
    const quantite = Math.max(1, Math.min(line.stock || 99, nextQuantite));
    if (line.source === 'db' && user) {
      await panierService.updateQuantite(user.id, line.produit_id, quantite, line.variante);
    } else {
      panierService.updateLocalQuantite(line.produit_id, quantite, line.variante);
    }
    setLines((current) =>
      current.map((item) => (item.key === line.key ? { ...item, quantite } : item)),
    );
    await refreshCart();
  };

  const removeLine = async (line: CartLine) => {
    if (line.source === 'db' && user) {
      await panierService.removeItem(user.id, line.produit_id, line.variante);
    } else {
      panierService.updateLocalQuantite(line.produit_id, 0, line.variante);
    }
    setLines((current) => current.filter((item) => item.key !== line.key));
    setSelected((current) => {
      const next = new Set(current);
      next.delete(line.key);
      return next;
    });
    await refreshCart();
    notify('Article retirÃ© du panier.', 'info');
  };

  const setField = (key: keyof DeliveryForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const choisirAdresse = (adresse: AdresseLivraison) => {
    setForm({
      avenue: adresse.avenue,
      numero: adresse.numero,
      quartier: adresse.quartier,
      commune: adresse.commune,
      reference: adresse.reference,
      telephone: adresse.telephone || user?.telephone || '',
    });
  };

  const uploadPhoto = async (file: File) => {
    setUploadingPhoto(true);
    setPhotoName(file.name);
    try {
      const url = await fournisseurService.uploadImage(file, 'livraison');
      setPhotoLivraison(url);
      notify('Photo de livraison ajoutÃ©e.', 'success');
    } catch (error: any) {
      notify(error.message || 'TÃ©lÃ©versement impossible.', 'error');
      setPhotoName('');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const validerCommande = async () => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent('/cart')}`);
      return;
    }
    if (selectedLines.length === 0) {
      notify('SÃ©lectionnez au moins un article.', 'error');
      return;
    }
    if (!form.avenue.trim() || !form.quartier.trim() || !form.commune) {
      notify('Renseignez lâ€™avenue, le quartier et la commune de livraison.', 'error');
      return;
    }

    setPlacing(true);
    try {
      const infos: InfosLivraison = {
        avenue: form.avenue.trim(),
        numero: form.numero.trim(),
        quartier: form.quartier.trim(),
        commune: form.commune,
        reference: form.reference.trim(),
        photoLivraison,
        fraisLivraison,
        telephoneLivraison: form.telephone.trim() || user.telephone || '',
      };

      let fournisseurs: FournisseurPanier[] = [];
      try {
        fournisseurs = await messagerieService.getFournisseursDuPanier(user.id);
      } catch {
        fournisseurs = [];
      }

      const produitsSelectionnes = new Set(selectedLines.map((line) => line.produit_id));
      const fournisseursSelectionnes = fournisseurs
        .map((fournisseur) => ({
          ...fournisseur,
          produits: fournisseur.produits.filter((produit) => produitsSelectionnes.has(produit.id)),
        }))
        .filter((fournisseur) => fournisseur.produits.length > 0);

      const cible = fournisseursSelectionnes[0];

      const dbIds = selectedLines.filter((line) => line.source === 'db').map((line) => line.id);
      const result = await commandeService.creerCommande(
        user.id,
        infos,
        user.nom,
        infos.telephoneLivraison,
        fournisseurs,
        dbIds.length > 0 ? dbIds : null,
      );

      const produitsTexte = selectedLines
        .map((line) => `- ${line.quantite} x ${line.nom}${line.variante ? ` (${line.variante})` : ''} - ${format(line.prix * line.quantite)}`)
        .join('\n');

      const lienDemande = buildProductRequestUrl({
        items: selectedLines.map((line) => ({ id: line.produit_id, quantite: line.quantite })),
        commandeId: result.commande.id,
        client: user.nom,
        commune: infos.commune,
        total: format(result.total),
        boutique: cible?.nom_boutique,
      });

      const message = [
        'Bonjour KIN FRIPERIE, je viens de passer une commande sur le site.',
        `RÃ©fÃ©rence : ${result.commande.reference || 'nouvelle commande'}`,
        cible?.nom_boutique ? `Boutique : ${cible.nom_boutique}` : '',
        '',
        produitsTexte,
        '',
        `Sous-total : ${format(sousTotal)}`,
        `Livraison (${infos.commune}) : ${format(fraisLivraison, 'FC')}`,
        `Total : ${format(result.total)}`,
        '',
        `Adresse : ${infos.avenue}, nÂ°${infos.numero}, ${infos.quartier}, commune de ${infos.commune}`,
        infos.reference ? `RepÃ¨re : ${infos.reference}` : '',
        infos.telephoneLivraison ? `TÃ©lÃ©phone : ${infos.telephoneLivraison}` : '',
        photoLivraison ? `Photo de livraison : ${photoLivraison}` : '',
        '',
        `Client : ${user.nom}`,
        lienDemande ? `\nPhotos des articles de ma commande :\n${lienDemande}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const whatsappUrl = lienWhatsApp(message);

      // Ouvrir WhatsApp immÃ©diatement pour Ã©viter l'attente perÃ§ue.
      ouvrirWhatsApp(message);

      setSuccess({
        reference: result.commande.reference || 'Commande enregistrÃ©e',
        whatsappUrl,
        message,
        nomBoutique: cible?.nom_boutique || 'KIN FRIPERIE',
        numero: WHATSAPP_NUMERO_AFFICHE,
      });
      setForm(EMPTY_FORM);
      setPhotoLivraison('');
      setPhotoName('');
      setPlacing(false);

      const localLines = selectedLines.filter((line) => line.source === 'local');
      panierService.removeLocalItems(localLines.map((line) => ({ id: line.produit_id, variante: line.variante })));
      void panierService.removeItemsByIds(user.id, dbIds).catch(() => undefined);
      void refreshCart();
      void loadCart();
      return;
    } catch (error: any) {
      notify(error.message || 'Impossible de crÃ©er la commande.', 'error');
      setPlacing(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="page-pad">
        <div className="container page-loader">
          <Loader2 className="spin" size={28} />
          <span>Chargement du panierâ€¦</span>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="page-pad">
        <div className="container empty-state">
          <div className="empty-state__icon"><ShoppingBag size={32} /></div>
          <h1>Votre panier est vide</h1>
          <p>Parcourez la boutique et ajoutez vos coups de cÅ“ur pour commencer.</p>
          <Link to="/catalogue" className="button button--primary">
            DÃ©couvrir le catalogue <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page page-pad">
      <div className="container">
        <div className="page-heading">
          <span className="eyebrow eyebrow--plain">Votre sÃ©lection</span>
          <h1>Mon panier</h1>
          <p>{lines.length} article(s) Â· {selected.size} sÃ©lectionnÃ©(s)</p>
        </div>

        <div className="cart-layout">
          <div className="cart-main">
            <div className="cart-toolbar">
              <label className="checkbox">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} />
                <span className="checkbox__box"><Check size={13} /></span>
                Tout sÃ©lectionner
              </label>
              <span>{selectedLines.length} article(s) sÃ©lectionnÃ©(s)</span>
            </div>

            <div className="cart-list">
              {lines.map((line) => (
                <div key={line.key} className="cart-line">
                  <label className="checkbox cart-line__check">
                    <input
                      type="checkbox"
                      checked={selected.has(line.key)}
                      onChange={() => toggleLine(line.key)}
                    />
                    <span className="checkbox__box"><Check size={13} /></span>
                  </label>
                  <Link to={`/produit/${line.produit_id}`} className="cart-line__image">
                    <img src={line.image || '/assets/friperie-logo-simple.jpg'} alt={line.nom} />
                  </Link>
                  <div className="cart-line__info">
                    <Link to={`/produit/${line.produit_id}`} className="cart-line__name">{line.nom}</Link>
                    {line.variante ? <span className="cart-line__variant">{line.variante}</span> : null}
                    <span className="cart-line__unit">{format(line.prix)} lâ€™unitÃ©</span>
                  </div>
                  <div className="cart-line__actions">
                    <div className="quantity-control quantity-control--small">
                      <button type="button" onClick={() => changeQuantite(line, line.quantite - 1)} aria-label="Diminuer">
                        <Minus size={14} />
                      </button>
                      <span>{line.quantite}</span>
                      <button type="button" onClick={() => changeQuantite(line, line.quantite + 1)} aria-label="Augmenter">
                        <Plus size={14} />
                      </button>
                    </div>
                    <strong>{format(line.prix * line.quantite)}</strong>
                    <button type="button" className="icon-button icon-button--danger" onClick={() => removeLine(line)} aria-label="Retirer">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <Link to="/catalogue" className="continue-link">
              <ArrowRight size={15} className="rotate-180" /> Continuer mes achats
            </Link>
          </div>

          <aside className="cart-summary">
            <div className="summary-card">
              <h2>RÃ©capitulatif</h2>

              <div className="summary-lines">
                <div><span>Sous-total</span><strong>{format(sousTotal)}</strong></div>
                <div>
                  <span>Livraison {form.commune ? `(${form.commune})` : ''}</span>
                  <strong>{form.commune ? format(fraisLivraison, 'FC') : 'Ã€ dÃ©finir'}</strong>
                </div>
                <div className="summary-lines__total"><span>Total</span><strong>{format(total)}</strong></div>
              </div>

              {!user ? (
                <div className="checkout-login">
                  <p>Connectez-vous pour finaliser votre commande et suivre sa livraison.</p>
                  <Link to={`/login?redirect=${encodeURIComponent('/cart')}`} className="button button--primary button--full">
                    Se connecter pour commander
                  </Link>
                  <Link to={`/signup?redirect=${encodeURIComponent('/cart')}`} className="button button--outline button--full">
                    CrÃ©er un compte
                  </Link>
                </div>
              ) : (
                <div className="checkout-form">
                  <h3><MapPin size={17} /> Livraison</h3>

                  {adresses.length > 0 ? (
                    <div className="saved-addresses">
                      <span>Choisir une adresse</span>
                      <div>
                        {adresses.map((adresse) => (
                          <button key={adresse.id} type="button" onClick={() => choisirAdresse(adresse)}>
                            <MapPin size={14} />
                            <span>{adresse.intitule}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className="form-grid form-grid--two">
                    <label>
                      <span>Avenue *</span>
                      <input value={form.avenue} onChange={(event) => setField('avenue', event.target.value)} placeholder="Ex : Avenue Lumumba" />
                    </label>
                    <label>
                      <span>NÂ°</span>
                      <input value={form.numero} onChange={(event) => setField('numero', event.target.value)} placeholder="NumÃ©ro" />
                    </label>
                  </div>

                  <div className="form-grid form-grid--two">
                    <label>
                      <span>Quartier *</span>
                      <input value={form.quartier} onChange={(event) => setField('quartier', event.target.value)} placeholder="Quartier" />
                    </label>
                    <label>
                      <span>Commune *</span>
                      <select value={form.commune} onChange={(event) => setField('commune', event.target.value)}>
                        <option value="">Choisir</option>
                        {communes.map((commune) => (
                          <option key={commune.id} value={commune.nom}>
                            {commune.nom} â€” {format(commune.frais_livraison, 'FC')}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label>
                    <span>RepÃ¨re / rÃ©fÃ©rence</span>
                    <input value={form.reference} onChange={(event) => setField('reference', event.target.value)} placeholder="Ex : prÃ¨s de lâ€™Ã©glise" />
                  </label>

                  <label>
                    <span>TÃ©lÃ©phone</span>
                    <input value={form.telephone} onChange={(event) => setField('telephone', event.target.value)} placeholder="NumÃ©ro de contact" inputMode="tel" />
                  </label>

                  <label className="upload-field">
                    <span><ImagePlus size={15} /> Photo de livraison (facultatif)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadPhoto(file);
                      }}
                    />
                    <small>
                      {uploadingPhoto
                        ? 'TÃ©lÃ©versement en coursâ€¦'
                        : photoLivraison
                          ? `Photo ajoutÃ©e${photoName ? ` : ${photoName}` : ''}`
                          : 'Une photo de lâ€™entrÃ©e aide le livreur.'}
                    </small>
                  </label>

                  <button
                    type="button"
                    className="button button--primary button--full button--lg"
                    onClick={validerCommande}
                    disabled={placing || uploadingPhoto || selectedLines.length === 0}
                  >
                    {placing ? <Loader2 className="spin" size={18} /> : <PackageCheck size={18} />}
                    {placing ? 'CrÃ©ation de la commandeâ€¦' : `Commander Â· ${format(total)}`}
                  </button>

                  <p className="secure-note">
                    <Truck size={14} /> Paiement Ã  la livraison. Vous serez redirigÃ© vers WhatsApp pour confirmer.
                  </p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      <Modal
        open={Boolean(success)}
        title="Commande enregistrÃ©e"
        onClose={() => setSuccess(null)}
        size="sm"
      >
        {success ? (
          <div className="success-modal">
            <div className="success-modal__icon"><Check size={28} /></div>
            <h3>Merci pour votre commande !</h3>
            <p>
              Votre commande <strong>{success.reference}</strong> a bien Ã©tÃ© enregistrÃ©e.
              Confirmez-la dans l&apos;application <strong>WhatsApp</strong> avec <strong>{success.nomBoutique}</strong> pour prÃ©parer la livraison.
            </p>
            <p className="secure-note">
              WhatsApp : <strong>{success.numero}</strong> Â· message prÃ©-rempli
            </p>
            <a
              href={success.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.preventDefault();
                ouvrirWhatsApp(success.message);
              }}
              className="button button--primary button--full"
            >
              <MessageCircle size={18} /> Ouvrir WhatsApp
            </a>
            <Link to="/commandes" className="button button--outline button--full" onClick={() => setSuccess(null)}>
              Voir mes commandes
            </Link>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

