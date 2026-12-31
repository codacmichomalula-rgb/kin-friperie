import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  Info,
  Loader2,
  MessageCircle,
  Package,
  Truck,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useToast } from '../../contexts/ToastContext';
import { notificationsService, NotificationItem } from '../../services/notifications';
import { formatDate } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';

function iconePour(titre: string) {
  const texte = titre.toLowerCase();
  if (texte.includes('command')) return Package;
  if (texte.includes('livr')) return Truck;
  if (texte.includes('message')) return MessageCircle;
  return Info;
}

export default function SupplierNotificationsPage() {
  const { user } = useAuth();
  const { fournisseur } = useFournisseur();
  const { notify } = useToast();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);

  const charger = useCallback(async () => {
    if (!fournisseur) return;
    setLoading(true);
    const data = await notificationsService.getNotificationsDuFournisseur(
      fournisseur.id,
      user?.id,
    );
    setNotifications(data);
    setLoading(false);
  }, [fournisseur, user]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const nonLus = useMemo(() => notifications.filter((item) => !item.lu).length, [notifications]);

  const toutMarquer = async () => {
    if (!fournisseur || nonLus === 0) return;
    setMarking(true);
    const ok = await notificationsService.marquerToutesLuesFournisseur(fournisseur.id, user?.id);
    setMarking(false);
    if (!ok) {
      notify('Impossible de marquer les notifications.', 'error');
      return;
    }
    setNotifications((current) => current.map((item) => ({ ...item, lu: true })));
  };

  const marquerUne = async (notification: NotificationItem) => {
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
      <div className="page-loader">
        <Loader2 className="spin" size={26} />
      </div>
    );
  }

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Activité"
        title="Notifications"
        subtitle={nonLus > 0 ? `${nonLus} notification(s) non lue(s)` : 'Tout est à jour.'}
        actions={
          nonLus > 0 ? (
            <button type="button" className="button button--outline" onClick={toutMarquer} disabled={marking}>
              <CheckCheck size={16} /> {marking ? 'Marquage…' : 'Tout marquer comme lu'}
            </button>
          ) : null
        }
      />

      {notifications.length === 0 ? (
        <div className="supplier-empty supplier-empty--card">
          <Bell size={30} />
          <h3>Aucune notification</h3>
          <p>Vous serez prévenu des nouvelles commandes et des messages clients.</p>
        </div>
      ) : (
        <div className="supplier-notifications">
          {notifications.map((notification) => {
            const Icon = iconePour(notification.titre);
            return (
              <article
                key={notification.id}
                className={`supplier-notification ${notification.lu ? '' : 'is-unread'}`}
                onClick={() => void marquerUne(notification)}
              >
                <span className="supplier-notification__icon">
                  <Icon size={18} />
                </span>
                <div>
                  <div className="supplier-notification__head">
                    <strong>{notification.titre}</strong>
                    {!notification.lu ? <span className="supplier-dot" /> : null}
                  </div>
                  <p>{notification.message}</p>
                  <small>{formatDate(notification.date_creation, true)}</small>
                  <div className="supplier-notification__links">
                    {notification.commande_id ? (
                      <Link to="/fournisseur/commandes">Voir la commande</Link>
                    ) : null}
                    {notification.conversation_id ? (
                      <Link to="/fournisseur/discussions">Ouvrir la discussion</Link>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
