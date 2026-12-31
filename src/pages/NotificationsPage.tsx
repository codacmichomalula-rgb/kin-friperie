import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  CheckCheck,
  Info,
  Loader2,
  Megaphone,
  MessageCircle,
  Package,
  Truck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { notificationsService, NotificationItem } from '../services/notifications';

function formatDate(value: string) {
  try {
    const date = new Date(value);
    const now = new Date();
    const sameDay = date.toDateString() === now.toDateString();
    if (sameDay) {
      return `Aujourd’hui à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  } catch {
    return '';
  }
}

function iconePour(titre: string) {
  const texte = titre.toLowerCase();
  if (texte.includes('command')) return Package;
  if (texte.includes('livr')) return Truck;
  if (texte.includes('message')) return MessageCircle;
  if (texte.includes('promo') || texte.includes('offre')) return Megaphone;
  return Info;
}

export default function NotificationsPage() {
  const { user } = useAuth();
  const { notify } = useToast();

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const data = await notificationsService.getNotificationsDuClient(user.id);
    setNotifications(data);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const nonLus = useMemo(() => notifications.filter((item) => !item.lu).length, [notifications]);

  const toutMarquerLues = async () => {
    if (!user || nonLus === 0) return;
    setMarking(true);
    const ok = await notificationsService.marquerToutesLues(user.id);
    setMarking(false);
    if (!ok) {
      notify('Impossible de marquer les notifications comme lues.', 'error');
      return;
    }
    setNotifications((current) => current.map((item) => ({ ...item, lu: true })));
    notify('Toutes les notifications sont lues.', 'info');
  };

  const marquerLue = async (notification: NotificationItem) => {
    if (notification.lu) return;
    const ok = await notificationsService.marquerLue(notification.id);
    if (ok) {
      setNotifications((current) =>
        current.map((item) => (item.id === notification.id ? { ...item, lu: true } : item)),
      );
    }
  };

  if (loading) {
    return (
      <div className="page-pad">
        <div className="container page-loader"><Loader2 className="spin" size={28} /><span>Chargement des notifications…</span></div>
      </div>
    );
  }

  return (
    <div className="notifications-page page-pad">
      <div className="container container--narrow">
        <div className="page-heading page-heading--row">
          <div>
            <span className="eyebrow eyebrow--plain">Restez informé</span>
            <h1>Notifications</h1>
            <p>
              {nonLus > 0
                ? `${nonLus} notification(s) non lue(s)`
                : 'Toutes vos notifications sont à jour.'}
            </p>
          </div>
          {nonLus > 0 ? (
            <button type="button" className="button button--outline" onClick={toutMarquerLues} disabled={marking}>
              <CheckCheck size={17} /> {marking ? 'Marquage…' : 'Tout marquer comme lu'}
            </button>
          ) : null}
        </div>

        {notifications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon"><Bell size={32} /></div>
            <h2>Aucune notification</h2>
            <p>Vous serez informé ici des nouvelles de vos commandes et des offres de la boutique.</p>
            <Link to="/catalogue" className="button button--primary">Découvrir la boutique <ArrowRight size={17} /></Link>
          </div>
        ) : (
          <div className="notification-list">
            {notifications.map((notification) => {
              const Icon = iconePour(notification.titre);
              return (
                <article
                  key={notification.id}
                  className={`notification-item ${notification.lu ? '' : 'is-unread'}`}
                  onClick={() => void marquerLue(notification)}
                >
                  <span className="notification-item__icon"><Icon size={19} /></span>
                  <div className="notification-item__content">
                    <div className="notification-item__head">
                      <h2>{notification.titre}</h2>
                      {!notification.lu ? <span className="notification-dot" /> : null}
                    </div>
                    <p>{notification.message}</p>
                    <span className="notification-item__date">{formatDate(notification.date_creation)}</span>
                    {notification.commande_id ? (
                      <Link to="/commandes" className="notification-item__link">
                        Voir ma commande <ArrowRight size={14} />
                      </Link>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
