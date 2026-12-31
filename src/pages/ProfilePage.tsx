import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Camera,
  ClipboardList,
  Heart,
  Loader2,
  LogOut,
  MapPin,
  PackageCheck,
  Pencil,
  Settings,
  ShoppingBag,
  Truck,
  User,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useMonnaie } from '../contexts/MonnaieContext';
import { useToast } from '../contexts/ToastContext';
import { authService } from '../services/auth';
import { commandeService, getClientCommandeStatus } from '../services/commande';
import { lienWhatsApp } from '../constants/digitalcore';
import { favorisService } from '../services/favoris';
import { fournisseurService } from '../services/fournisseur';
import { notificationsService } from '../services/notifications';
import Modal from '../components/Modal';

type Stats = {
  favorites: number;
  notifications: number;
  enCours: number;
  livres: number;
};

export default function ProfilePage() {
  const { user, refreshUser, signOut } = useAuth();
  const { format } = useMonnaie();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [stats, setStats] = useState<Stats>({ favorites: 0, notifications: 0, enCours: 0, livres: 0 });
  const [commandes, setCommandes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [photo, setPhoto] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [favoris, commandesData, nonLus] = await Promise.all([
      favorisService.getFavoris(user.id),
      commandeService.getCommandesClient(user.id),
      notificationsService.getNonLus(user.id),
    ]);

    const visibles = (commandesData || []).filter(
      (commande: any) => getClientCommandeStatus(commande) !== 'annulee',
    );

    setCommandes(visibles);
    setStats({
      favorites: favoris.length,
      notifications: nonLus,
      enCours: visibles.filter((commande) => getClientCommandeStatus(commande) === 'en_cours').length,
      livres: visibles.filter((commande) => getClientCommandeStatus(commande) === 'livre').length,
    });
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!user) return;
    setNom(user.nom || '');
    setTelephone(user.telephone || '');
    setPhoto(user.photo || '');
  }, [user]);

  const recentes = useMemo(() => commandes.slice(0, 3), [commandes]);

  const openEdit = () => {
    setNom(user?.nom || '');
    setTelephone(user?.telephone || '');
    setPhoto(user?.photo || '');
    setError('');
    setEditOpen(true);
  };

  const uploadPhoto = async (file: File) => {
    setUploading(true);
    try {
      const url = await fournisseurService.uploadImage(file, 'profils');
      setPhoto(url);
      notify('Photo prête à être enregistrée.', 'info');
    } catch (err: any) {
      notify(err.message || 'Téléversement impossible.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (nom.trim().length < 2) {
      setError('Indiquez votre nom complet.');
      return;
    }
    setSaving(true);
    const result = await authService.updateProfile({
      nom: nom.trim(),
      telephone: telephone.trim(),
      photo: photo || null,
      profile_completed: true,
    });
    setSaving(false);
    if (!result.ok) {
      setError(result.message || 'Enregistrement impossible.');
      return;
    }
    await refreshUser();
    notify('Profil mis à jour.');
    setEditOpen(false);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (!user) {
    return (
      <div className="page-pad">
        <div className="container page-loader"><Loader2 className="spin" size={28} /><span>Chargement…</span></div>
      </div>
    );
  }

  return (
    <div className="profile-page page-pad">
      <div className="container">
        <div className="profile-hero">
          <div className="profile-hero__avatar">
            {user.photo ? <img src={user.photo} alt="" /> : <span>{user.nom?.charAt(0) || 'K'}</span>}
          </div>
          <div className="profile-hero__info">
            <span className="eyebrow eyebrow--plain">Mon espace</span>
            <h1>{user.nom || 'Mon compte'}</h1>
            <p>{user.email}{user.telephone ? ` · ${user.telephone}` : ''}</p>
            <span className="pill pill--soft">Client KIN FRIPERIE</span>
          </div>
          <div className="profile-hero__actions">
            <button type="button" className="button button--outline" onClick={openEdit}>
              <Pencil size={16} /> Modifier le profil
            </button>
            <button type="button" className="button button--ghost" onClick={handleSignOut}>
              <LogOut size={16} /> Se déconnecter
            </button>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-card__icon stat-card__icon--red"><Truck size={20} /></span>
            <div><strong>{loading ? '—' : stats.enCours}</strong><span>Commande(s) en cours</span></div>
          </div>
          <div className="stat-card">
            <span className="stat-card__icon stat-card__icon--green"><PackageCheck size={20} /></span>
            <div><strong>{loading ? '—' : stats.livres}</strong><span>Commande(s) livrée(s)</span></div>
          </div>
          <div className="stat-card">
            <span className="stat-card__icon stat-card__icon--pink"><Heart size={20} /></span>
            <div><strong>{loading ? '—' : stats.favorites}</strong><span>Article(s) favori(s)</span></div>
          </div>
          <div className="stat-card">
            <span className="stat-card__icon stat-card__icon--ink"><Bell size={20} /></span>
            <div><strong>{loading ? '—' : stats.notifications}</strong><span>Notification(s) non lue(s)</span></div>
          </div>
        </div>

        <div className="profile-layout">
          <div className="profile-main">
            <section className="panel">
              <div className="panel__head">
                <div><h2>Dernières commandes</h2><p>Suivez l’état de vos achats.</p></div>
                <Link to="/commandes" className="text-link">Tout voir <ArrowRight size={15} /></Link>
              </div>

              {loading ? (
                <div className="page-loader page-loader--inline"><Loader2 className="spin" size={22} /><span>Chargement…</span></div>
              ) : recentes.length > 0 ? (
                <div className="mini-orders">
                  {recentes.map((commande) => {
                    const statut = getClientCommandeStatus(commande);
                    const items = commande.commande_items || [];
                    return (
                      <div key={commande.id} className="mini-order">
                        <div className="mini-order__images">
                          {items.slice(0, 3).map((item: any) => {
                            const produit = Array.isArray(item.produits) ? item.produits[0] : item.produits;
                            return (
                              <span key={item.id}>
                                {produit?.image_principale ? <img src={produit.image_principale} alt="" /> : <ShoppingBag size={16} />}
                              </span>
                            );
                          })}
                        </div>
                        <div className="mini-order__info">
                          <strong>{commande.reference || 'Commande'}</strong>
                          <span>
                            {commande.date_commande
                              ? new Date(commande.date_commande).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
                              : ''}
                          </span>
                        </div>
                        <span className={`status-pill status-pill--${statut}`}>
                          {statut === 'livre' ? 'Livré' : 'En cours'}
                        </span>
                        <strong className="mini-order__total">{format(Number(commande.total) || 0)}</strong>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-inline empty-inline--small">
                  <p>Vous n’avez pas encore passé de commande.</p>
                  <Link to="/catalogue" className="button button--primary">Découvrir la boutique</Link>
                </div>
              )}
            </section>

            <section className="panel">
              <div className="panel__head">
                <div><h2>Mon profil</h2><p>Vos informations personnelles.</p></div>
                <button type="button" className="link-button" onClick={openEdit}>Modifier</button>
              </div>
              <div className="info-list">
                <div><span><User size={17} /> Nom complet</span><strong>{user.nom || '—'}</strong></div>
                <div><span><Bell size={17} /> E-mail</span><strong>{user.email || '—'}</strong></div>
                <div><span><Truck size={17} /> Téléphone</span><strong>{user.telephone || 'Non renseigné'}</strong></div>
              </div>
            </section>
          </div>

          <aside className="profile-aside">
            <div className="quick-links">
              <h2>Accès rapide</h2>
              <Link to="/commandes"><ClipboardList size={18} /><span>Mes commandes<small>Suivre mes livraisons</small></span><ArrowRight size={16} /></Link>
              <Link to="/favoris"><Heart size={18} /><span>Mes favoris<small>Mes pièces préférées</small></span><ArrowRight size={16} /></Link>
              <Link to="/adresses"><MapPin size={18} /><span>Mes adresses<small>Gérer mes lieux de livraison</small></span><ArrowRight size={16} /></Link>
              <Link to="/notifications"><Bell size={18} /><span>Notifications<small>Mes alertes et messages</small></span><ArrowRight size={16} /></Link>
              <Link to="/parametres"><Settings size={18} /><span>Paramètres<small>Thème, devise, compte</small></span><ArrowRight size={16} /></Link>
            </div>

            <div className="aside-help">
              <span className="eyebrow eyebrow--light">Besoin d’aide ?</span>
              <h3>Nous sommes là.</h3>
              <p>Une question sur une commande ou une taille ? Écrivez-nous.</p>
              <a href={lienWhatsApp('👋 Bonjour KIN FRIPERIE, j’ai besoin d’aide.')} target="_blank" rel="noopener noreferrer" className="button button--white button--full">
                Contacter le support
              </a>
            </div>
          </aside>
        </div>
      </div>

      <Modal open={editOpen} title="Modifier mon profil" onClose={() => setEditOpen(false)} size="sm">
        <form className="form-stack" onSubmit={saveProfile}>
          <div className="avatar-editor">
            <div className="avatar-editor__preview">
              {photo ? <img src={photo} alt="" /> : <span>{nom.charAt(0) || 'K'}</span>}
            </div>
            <label className="button button--outline button--sm">
              <Camera size={16} /> {uploading ? 'Téléversement…' : 'Changer la photo'}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void uploadPhoto(file);
                }}
              />
            </label>
          </div>

          <label>
            <span>Nom complet</span>
            <input value={nom} onChange={(event) => setNom(event.target.value)} required />
          </label>
          <label>
            <span>Téléphone</span>
            <input value={telephone} onChange={(event) => setTelephone(event.target.value)} inputMode="tel" />
          </label>

          {error ? <div className="form-error">{error}</div> : null}

          <button type="submit" className="button button--primary button--full" disabled={saving || uploading}>
            {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
