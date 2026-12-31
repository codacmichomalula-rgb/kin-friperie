import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, MessageSquare, Search, Send, UserRound } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useToast } from '../../contexts/ToastContext';
import {
  ConversationFournisseur,
  MessageItem,
  messagerieService,
} from '../../services/messagerie';
import { formatDate } from './supplierUtils';
import SupplierPageHead from './SupplierPageHead';

function heure(value: string) {
  try {
    return new Date(value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function SupplierDiscussionsPage() {
  const { user } = useAuth();
  const { fournisseur } = useFournisseur();
  const { notify } = useToast();
  const [conversations, setConversations] = useState<ConversationFournisseur[]>([]);
  const [loading, setLoading] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [texte, setTexte] = useState('');
  const [sending, setSending] = useState(false);
  const finRef = useRef<HTMLDivElement | null>(null);

  const charger = useCallback(async () => {
    if (!fournisseur) return;
    const data = await messagerieService.getConversationsDuFournisseur(fournisseur.id);
    setConversations(data);
    setLoading(false);
    setActiveId((current) => current || data[0]?.conversation_id || null);
  }, [fournisseur]);

  useEffect(() => {
    void charger();
  }, [charger]);

  useEffect(() => {
    const intervalle = window.setInterval(() => {
      void charger();
    }, 8000);
    return () => window.clearInterval(intervalle);
  }, [charger]);

  const chargerMessages = useCallback(
    async (conversationId: string, silencieux = false) => {
      if (!silencieux) setMessagesLoading(true);
      const data = await messagerieService.getMessages(conversationId);
      setMessages(data);
      setMessagesLoading(false);
      if (user) await messagerieService.marquerConversationCommeLue(conversationId, user.id);
    },
    [user],
  );

  useEffect(() => {
    if (!activeId) return;
    void chargerMessages(activeId);
    const intervalle = window.setInterval(() => {
      void chargerMessages(activeId, true);
    }, 6000);
    return () => window.clearInterval(intervalle);
  }, [activeId, chargerMessages]);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const filtrees = useMemo(() => {
    const texteRecherche = recherche.trim().toLowerCase();
    if (!texteRecherche) return conversations;
    return conversations.filter((conversation) =>
      `${conversation.clientNom} ${conversation.dernier_message || ''}`
        .toLowerCase()
        .includes(texteRecherche),
    );
  }, [conversations, recherche]);

  const active = conversations.find((conversation) => conversation.conversation_id === activeId) || null;

  const envoyer = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || !activeId || !texte.trim()) return;
    setSending(true);
    const result = await messagerieService.sendMessage(activeId, user.id, texte.trim());
    setSending(false);
    if (!result) {
      notify('Message non envoyé. Réessayez.', 'error');
      return;
    }
    setTexte('');
    await chargerMessages(activeId, true);
    void charger();
  };

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Messagerie"
        title="Discussions"
        subtitle="Échangez avec les clients qui vous ont contacté."
      />

      <div className="supplier-chat">
        <aside className="supplier-chat__list">
          <div className="supplier-search">
            <Search size={16} />
            <input
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
              placeholder="Rechercher un client…"
            />
          </div>

          {loading ? (
            <div className="page-loader page-loader--inline">
              <Loader2 className="spin" size={22} />
            </div>
          ) : filtrees.length === 0 ? (
            <div className="supplier-empty">
              <MessageSquare size={24} />
              <p>Aucune conversation pour l’instant.</p>
            </div>
          ) : (
            <ul>
              {filtrees.map((conversation) => (
                <li key={conversation.conversation_id}>
                  <button
                    type="button"
                    className={conversation.conversation_id === activeId ? 'is-active' : ''}
                    onClick={() => setActiveId(conversation.conversation_id)}
                  >
                    <span className="supplier-chat__avatar">
                      {conversation.clientPhoto ? (
                        <img src={conversation.clientPhoto} alt="" />
                      ) : (
                        <UserRound size={18} />
                      )}
                    </span>
                    <span className="supplier-chat__preview">
                      <strong>{conversation.clientNom}</strong>
                      <small>{conversation.dernier_message || 'Nouvelle conversation'}</small>
                    </span>
                    {conversation.non_lus > 0 ? (
                      <span className="supplier-chat__unread">{conversation.non_lus}</span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="supplier-chat__panel">
          {!active ? (
            <div className="supplier-empty supplier-empty--card">
              <MessageSquare size={28} />
              <p>Sélectionnez une conversation.</p>
            </div>
          ) : (
            <>
              <header className="supplier-chat__head">
                <span className="supplier-chat__avatar">
                  {active.clientPhoto ? <img src={active.clientPhoto} alt="" /> : <UserRound size={18} />}
                </span>
                <div>
                  <strong>{active.clientNom}</strong>
                  {active.clientTelephone ? <small>{active.clientTelephone}</small> : null}
                </div>
              </header>

              <div className="supplier-chat__messages">
                {messagesLoading && messages.length === 0 ? (
                  <div className="page-loader page-loader--inline">
                    <Loader2 className="spin" size={20} />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="supplier-muted">Aucun message pour l’instant. Lancez la conversation.</p>
                ) : (
                  messages.map((message) => {
                    const estMoi = message.expediteur_id === user?.id;
                    return (
                      <div key={message.id} className={`chat-bubble ${estMoi ? 'is-mine' : ''}`}>
                        <p>{message.contenu}</p>
                        <span>{heure(message.date_envoi)}</span>
                      </div>
                    );
                  })
                )}
                <div ref={finRef} />
              </div>

              <form className="supplier-chat__form" onSubmit={envoyer}>
                <input
                  value={texte}
                  onChange={(event) => setTexte(event.target.value)}
                  placeholder="Écrire un message…"
                />
                <button type="submit" className="button button--primary" disabled={sending || !texte.trim()}>
                  {sending ? <Loader2 className="spin" size={16} /> : <Send size={16} />}
                </button>
              </form>
              <span className="supplier-chat__date">{formatDate(active.date_modification, true)}</span>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
