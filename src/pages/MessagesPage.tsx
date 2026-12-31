import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MessageCircle, Search, Send, Store, UserRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { ConversationClient, MessageItem, messagerieService } from '../services/messagerie';
import { lienWhatsApp } from '../constants/digitalcore';
import { formatDate } from './fournisseur/supplierUtils';

function heure(value: string) {
  try {
    return new Date(value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function MessagesPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [conversations, setConversations] = useState<ConversationClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [recherche, setRecherche] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [texte, setTexte] = useState('');
  const [sending, setSending] = useState(false);
  const finRef = useRef<HTMLDivElement | null>(null);

  const charger = useCallback(async () => {
    if (!user) return;
    const data = await messagerieService.getConversationsDuClient(user.id);
    setConversations(data);
    setLoading(false);
    setActiveId((current) => current || data[0]?.conversation_id || null);
  }, [user]);

  useEffect(() => {
    void charger();
  }, [charger]);

  useEffect(() => {
    const intervalle = window.setInterval(() => void charger(), 9000);
    return () => window.clearInterval(intervalle);
  }, [charger]);

  const chargerMessages = useCallback(
    async (conversationId: string, silencieux = false) => {
      if (!user) return;
      if (!silencieux) setMessagesLoading(true);
      const data = await messagerieService.getMessages(conversationId);
      setMessages(data);
      setMessagesLoading(false);
      await messagerieService.marquerConversationCommeLue(conversationId, user.id);
    },
    [user],
  );

  useEffect(() => {
    if (!activeId) return;
    void chargerMessages(activeId);
    const intervalle = window.setInterval(() => void chargerMessages(activeId, true), 6000);
    return () => window.clearInterval(intervalle);
  }, [activeId, chargerMessages]);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const filtrees = useMemo(() => {
    const value = recherche.trim().toLowerCase();
    if (!value) return conversations;
    return conversations.filter((conversation) =>
      `${conversation.nom_boutique} ${conversation.dernier_message || ''}`
        .toLowerCase()
        .includes(value),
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
    <div className="messages-page page-pad">
      <div className="container">
        <div className="page-heading page-heading--row">
          <div>
            <span className="eyebrow eyebrow--plain">Messagerie</span>
            <h1>Mes discussions</h1>
            <p>Échangez directement avec les boutiques.</p>
          </div>
        </div>

        {loading ? (
          <div className="page-loader">
            <Loader2 className="spin" size={28} />
            <span>Chargement des conversations…</span>
          </div>
        ) : conversations.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">
              <MessageCircle size={30} />
            </div>
            <h2>Aucune conversation</h2>
            <p>Contactez une boutique depuis la fiche d’un produit pour démarrer une discussion.</p>
            <Link to="/catalogue" className="button button--primary">
              Parcourir le catalogue
            </Link>
          </div>
        ) : (
          <div className="chat-shell">
            <aside className="chat-shell__list">
              <div className="chat-shell__search">
                <Search size={16} />
                <input
                  value={recherche}
                  onChange={(event) => setRecherche(event.target.value)}
                  placeholder="Rechercher une boutique…"
                />
              </div>
              <ul>
                {filtrees.map((conversation) => (
                  <li key={conversation.conversation_id}>
                    <button
                      type="button"
                      className={conversation.conversation_id === activeId ? 'is-active' : ''}
                      onClick={() => setActiveId(conversation.conversation_id)}
                    >
                      <span className="chat-shell__avatar">
                        {conversation.photo ? (
                          <img src={conversation.photo} alt="" />
                        ) : (
                          <Store size={18} />
                        )}
                      </span>
                      <span className="chat-shell__preview">
                        <strong>{conversation.nom_boutique}</strong>
                        <small>{conversation.dernier_message || 'Nouvelle conversation'}</small>
                      </span>
                      {conversation.non_lus > 0 ? (
                        <span className="chat-shell__unread">{conversation.non_lus}</span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            </aside>

            <section className="chat-shell__panel">
              {!active ? (
                <div className="empty-state">
                  <UserRound size={26} />
                  <p>Sélectionnez une conversation.</p>
                </div>
              ) : (
                <>
                  <header className="chat-shell__head">
                    <span className="chat-shell__avatar">
                      {active.photo ? <img src={active.photo} alt="" /> : <Store size={18} />}
                    </span>
                    <div>
                      <strong>{active.nom_boutique}</strong>
                      {active.adresse ? <small>{active.adresse}</small> : null}
                    </div>
                    <a
                      className="button button--outline"
                      href={lienWhatsApp(`Bonjour ${active.nom_boutique}, j’ai une question.`)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      WhatsApp
                    </a>
                  </header>

                  <div className="chat-shell__messages">
                    {messagesLoading && messages.length === 0 ? (
                      <div className="page-loader page-loader--inline">
                        <Loader2 className="spin" size={20} />
                      </div>
                    ) : messages.length === 0 ? (
                      <p className="chat-shell__empty">Aucun message. Dites bonjour !</p>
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

                  <form className="chat-shell__form" onSubmit={envoyer}>
                    <input
                      value={texte}
                      onChange={(event) => setTexte(event.target.value)}
                      placeholder="Écrire un message…"
                    />
                    <button type="submit" className="button button--primary" disabled={sending || !texte.trim()}>
                      {sending ? <Loader2 className="spin" size={16} /> : <Send size={16} />}
                    </button>
                  </form>
                  <span className="chat-shell__date">{formatDate(active.date_modification, true)}</span>
                </>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
