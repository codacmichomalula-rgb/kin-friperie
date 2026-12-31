import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Delete, Loader2, Lock, ShieldCheck, Timer } from 'lucide-react';
import { WHATSAPP_NUMERO_AFFICHE, lienWhatsApp } from '../constants/digitalcore';
import { authService } from '../services/auth';
import { pinFournisseurService, StatutPin } from '../services/pinFournisseur';

const LONGUEUR_PIN = 6;
const TOUCHES = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'vide', '0', 'effacer'] as const;

function secondesRestantes(bloqueJusqua: string | null): number {
  if (!bloqueJusqua) return 0;
  const restant = Math.ceil((new Date(bloqueJusqua).getTime() - Date.now()) / 1000);
  return restant > 0 ? restant : 0;
}

function formatDuree(secondes: number): string {
  const jours = Math.floor(secondes / 86400);
  const heures = Math.floor((secondes % 86400) / 3600);
  const minutes = Math.floor((secondes % 3600) / 60);
  const restantes = secondes % 60;
  if (jours > 0) return `${jours} j ${heures}:${String(minutes).padStart(2, '0')}`;
  if (heures > 0) {
    return `${heures}:${String(minutes).padStart(2, '0')}:${String(restantes).padStart(2, '0')}`;
  }
  return `${minutes}:${String(restantes).padStart(2, '0')}`;
}

export default function PinFournisseurGate({ onSucces }: { onSucces: () => void }) {
  const [statut, setStatut] = useState<StatutPin | null>(null);
  const [pin, setPin] = useState('');
  const [premierCode, setPremierCode] = useState<string | null>(null);
  const [creation, setCreation] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [attente, setAttente] = useState(0);
  const [enCours, setEnCours] = useState(false);
  const attendRef = useRef<number | null>(null);

  const verrou = attente > 0;

  useEffect(() => {
    let actif = true;
    void (async () => {
      let etat: StatutPin;
      try {
        etat = await pinFournisseurService.statut();
      } catch (error: any) {
        console.warn('PIN fournisseur indisponible, accès direct :', error?.message);
        if (actif) onSucces();
        return;
      }
      if (!actif) return;
      setStatut(etat);

      if (await pinFournisseurService.consommerDemandeChangement()) {
        setCreation(true);
        setInfo('Choisissez votre nouveau code d’accès.');
        return;
      }

      if (!etat.defini) {
        setCreation(true);
        setInfo('Créez votre code d’accès pour entrer.');
      }
      if (etat.bloqueJusqua) {
        const restant = secondesRestantes(etat.bloqueJusqua);
        if (restant > 0) setAttente(restant);
      }
    })();
    return () => {
      actif = false;
    };
  }, [onSucces]);

  useEffect(() => {
    const minuteur = window.setInterval(() => {
      setAttente((restant) => (restant > 0 ? restant - 1 : 0));
    }, 1000);
    return () => window.clearInterval(minuteur);
  }, []);

  useEffect(() => {
    return () => {
      if (attendRef.current) window.clearTimeout(attendRef.current);
    };
  }, []);

  const soumettre = useCallback(
    async (code: string) => {
      setEnCours(true);
      setErreur(null);
      try {
        if (creation) {
          if (premierCode === null) {
            setPremierCode(code);
            setPin('');
            setInfo('Saisissez à nouveau le même code.');
            return;
          }
          if (premierCode !== code) {
            setErreur('Les deux codes ne correspondent pas.');
            setPremierCode(null);
            setPin('');
            setInfo('Créez votre code d’accès pour entrer.');
            return;
          }
          const resultat = await pinFournisseurService.definir(code);
          if (!resultat.ok) {
            setErreur(resultat.message);
            setPin('');
            return;
          }
          onSucces();
          return;
        }

        const resultat = await pinFournisseurService.verifier(code);
        if (!resultat.ok) {
          setErreur(resultat.message);
          setPin('');
          if (resultat.bloqueJusqua) {
            setAttente(secondesRestantes(resultat.bloqueJusqua));
          } else if (resultat.tentativesRestantes > 0) {
            setInfo(
              `${resultat.tentativesRestantes} tentative${
                resultat.tentativesRestantes > 1 ? 's' : ''
              } avant blocage.`,
            );
          } else {
            setInfo(null);
          }
          return;
        }
        onSucces();
      } finally {
        setEnCours(false);
      }
    },
    [creation, premierCode, onSucces],
  );

  const ajouterChiffre = useCallback(
    (chiffre: string) => {
      if (enCours || verrou || pin.length >= LONGUEUR_PIN) return;
      setErreur(null);
      const suivant = pin + chiffre;
      setPin(suivant);
      if (suivant.length === LONGUEUR_PIN) {
        attendRef.current = window.setTimeout(() => void soumettre(suivant), 180);
      }
    },
    [enCours, verrou, pin, soumettre],
  );

  const effacer = useCallback(() => {
    if (enCours || verrou) return;
    setErreur(null);
    setPin((actuel) => actuel.slice(0, -1));
  }, [enCours, verrou]);

  const oublier = useCallback(async () => {
    let email = '';
    try {
      const user = await authService.getCurrentUser();
      if (user?.email) email = user.email;
    } catch {
      // Le compte reste retrouvable par le fournisseur lui-même.
    }
    const lignes = [
      'Bonjour Digital Core,',
      '',
      "J'ai oublié mon code d'accès à mon espace fournisseur.",
      '',
      email ? `Mon compte : ${email}` : null,
      null,
      'Pouvez-vous m’envoyer un nouveau code ?',
    ];
    const message = lignes.filter((l) => l !== null).join('\n');
    window.open(lienWhatsApp(message), '_blank', 'noopener,noreferrer');
  }, []);

  const sousTitre = useMemo(() => {
    if (creation) return premierCode ? 'Confirmer le code' : 'Créer votre code';
    return 'Accès protégé';
  }, [creation, premierCode]);

  if (!statut) {
    return (
      <div className="pin-gate pin-gate--loading">
        <Loader2 className="spin" size={30} />
      </div>
    );
  }

  return (
    <div className="pin-gate">
      <div className="pin-gate__card">
        <div className="pin-gate__head">
          <span className="pin-gate__badge">
            <Lock size={14} /> {sousTitre}
          </span>
          <h1>Tableau de bord</h1>
          <p>Espace fournisseur KIN FRIPERIE</p>
        </div>

        <p className="pin-gate__question">
          {creation
            ? 'Choisissez un code de 6 chiffres pour protéger votre tableau de bord.'
            : 'Saisissez votre code d’accès.'}
        </p>
        <p className="pin-gate__warning">
          Cinq tentatives incorrectes bloquent l’accès pendant 7 jours.
        </p>

        <div className="pin-gate__cases">
          {Array.from({ length: LONGUEUR_PIN }).map((_, i) => (
            <span
              key={i}
              className={`pin-gate__case ${i < pin.length ? 'is-filled' : ''} ${
                erreur ? 'is-error' : ''
              } ${verrou ? 'is-locked' : ''}`}
            >
              {i < pin.length ? '•' : ''}
            </span>
          ))}
        </div>

        {enCours ? <Loader2 className="spin pin-gate__spinner" size={20} /> : null}
        {erreur && !verrou ? <div className="pin-gate__error">{erreur}</div> : null}
        {!erreur && info ? <div className="pin-gate__info">{info}</div> : null}

        {verrou ? (
          <div className="pin-gate__lock">
            <Timer size={16} /> Accès bloqué. Réessayez dans {formatDuree(attente)}.
          </div>
        ) : null}

        <div className="pin-gate__keypad">
          {TOUCHES.map((touche) => {
            if (touche === 'vide') return <span key="vide" className="pin-gate__key pin-gate__key--empty" />;
            const inactif = verrou || enCours;
            if (touche === 'effacer') {
              return (
                <button
                  key="effacer"
                  type="button"
                  className="pin-gate__key"
                  onClick={effacer}
                  disabled={inactif || pin.length === 0}
                  aria-label="Effacer"
                >
                  <Delete size={20} />
                </button>
              );
            }
            return (
              <button
                key={touche}
                type="button"
                className="pin-gate__key"
                onClick={() => ajouterChiffre(touche)}
                disabled={inactif}
              >
                {touche}
              </button>
            );
          })}
        </div>

        {premierCode === null && !creation ? (
          <button type="button" className="pin-gate__forgot" onClick={oublier} disabled={verrou || enCours}>
            Code oublié ?
          </button>
        ) : null}

        <p className="pin-gate__note">
          Le code est enregistré dans la base, jamais en clair. Personne ne peut le lire, pas même
          l’application.
        </p>
        <a
          className="pin-gate__whatsapp"
          href={lienWhatsApp("J'ai oublié mon code d'accès fournisseur.")}
          target="_blank"
          rel="noreferrer"
        >
          <ShieldCheck size={15} /> Support {WHATSAPP_NUMERO_AFFICHE}
        </a>
      </div>
    </div>
  );
}
