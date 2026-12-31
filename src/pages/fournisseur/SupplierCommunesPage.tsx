import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2, MapPin, Save, Search, Truck } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { communeService, Commune } from '../../services/commune';
import SupplierPageHead from './SupplierPageHead';

function prixDepuisSaisie(valeur: string): number {
  const nombre = Number(String(valeur).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(nombre) && nombre >= 0 ? nombre : NaN;
}

export default function SupplierCommunesPage() {
  const { notify } = useToast();
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [prix, setPrix] = useState<Record<string, string>>({});
  const [recherche, setRecherche] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);

  const charger = useCallback(async () => {
    setLoading(true);
    try {
      const data = await communeService.getCommunesGestion();
      setCommunes(data);
      setPrix(
        Object.fromEntries(data.map((commune) => [commune.id, String(commune.frais_livraison)])),
      );
    } catch (error: any) {
      notify(error?.message || 'Impossible de charger les communes.', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void charger();
  }, [charger]);

  const visibles = useMemo(() => {
    const texte = recherche.trim().toLowerCase();
    if (!texte) return communes;
    return communes.filter((commune) => commune.nom.toLowerCase().includes(texte));
  }, [communes, recherche]);

  const modifiees = useMemo(
    () =>
      communes.filter((commune) => {
        const valeur = prixDepuisSaisie(prix[commune.id] ?? '');
        return Number.isFinite(valeur) && valeur !== commune.frais_livraison;
      }),
    [communes, prix],
  );

  const enregistrerUne = async (commune: Commune) => {
    const valeur = prixDepuisSaisie(prix[commune.id] ?? '');
    if (!Number.isFinite(valeur)) {
      notify('Saisissez un prix valide en FC (exemple : 1500).', 'error');
      return;
    }
    setSavingId(commune.id);
    try {
      await communeService.updateFraisLivraison(commune.id, valeur);
      setCommunes((current) =>
        current.map((item) =>
          item.id === commune.id ? { ...item, frais_livraison: valeur } : item,
        ),
      );
      notify(`Prix de livraison de ${commune.nom} mis à jour.`);
    } catch (error: any) {
      notify(
        error?.message || 'Enregistrement refusé. Vérifiez les droits de modification des communes.',
        'error',
      );
    } finally {
      setSavingId(null);
    }
  };

  const enregistrerTout = async () => {
    if (modifiees.length === 0) {
      notify('Aucun prix modifié.', 'info');
      return;
    }
    setSavingAll(true);
    let reussites = 0;
    let echocs = 0;
    for (const commune of modifiees) {
      try {
        await communeService.updateFraisLivraison(
          commune.id,
          prixDepuisSaisie(prix[commune.id] ?? ''),
        );
        reussites += 1;
      } catch {
        echocs += 1;
      }
    }
    setSavingAll(false);
    if (echocs > 0) {
      notify(
        `${reussites} prix enregistré(s), ${echocs} refusé(s). Vérifiez les droits sur la table communes.`,
        'error',
      );
    } else {
      notify(`${reussites} prix de livraison enregistrés.`);
    }
    await charger();
  };

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Livraison"
        title="Prix de livraison par commune"
        subtitle="Définissez les frais que les clients paient lorsqu’ils choisissent leur commune dans le panier."
      />

      <section className="supplier-card supplier-communes-hero">
        <span className="supplier-communes-hero__icon"><Truck size={24} /></span>
        <div>
          <h3>Vous avez le contrôle des prix de livraison</h3>
          <p>
            Chaque prix saisi ici est utilisé immédiatement dans le panier du client lorsque celui-ci
            choisit sa commune. Modifiez une commune puis cliquez sur « Enregistrer ».
          </p>
        </div>
      </section>

      <div className="supplier-toolbar">
        <div className="supplier-search">
          <Search size={17} />
          <input
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
            placeholder="Rechercher une commune…"
            aria-label="Rechercher une commune"
          />
        </div>
        <div className="supplier-communes-toolbar">
          <span className="supplier-badge supplier-badge--info">
            {communes.length} commune{communes.length > 1 ? 's' : ''}
          </span>
          <button
            type="button"
            className="button button--primary"
            onClick={() => void enregistrerTout()}
            disabled={savingAll || modifiees.length === 0}
          >
            {savingAll ? <Loader2 className="spin" size={16} /> : <Save size={16} />}
            Enregistrer les {modifiees.length} modification{modifiees.length > 1 ? 's' : ''}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="page-loader">
          <Loader2 className="spin" size={26} />
        </div>
      ) : visibles.length === 0 ? (
        <div className="supplier-empty supplier-empty--card">
          <MapPin size={32} />
          <h3>Aucune commune disponible</h3>
          <p>Ajoutez d’abord les communes de livraison dans la base de données.</p>
        </div>
      ) : (
        <div className="supplier-card supplier-communes-list">
          <div className="supplier-communes-row supplier-communes-row--head">
            <span>Commune</span>
            <span>Frais de livraison (FC)</span>
            <span>Action</span>
          </div>
          {visibles.map((commune) => {
            const valeur = prixDepuisSaisie(prix[commune.id] ?? '');
            const modifie = Number.isFinite(valeur) && valeur !== commune.frais_livraison;
            const occupe = savingId === commune.id || savingAll;
            return (
              <div
                key={commune.id}
                className={`supplier-communes-row ${modifie ? 'is-modified' : ''}`}
              >
                <span className="supplier-communes-nom">
                  <MapPin size={15} /> {commune.nom}
                </span>
                <label className="supplier-communes-prix">
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={prix[commune.id] ?? ''}
                    onChange={(event) =>
                      setPrix((current) => ({ ...current, [commune.id]: event.target.value }))
                    }
                    aria-label={`Prix de livraison pour ${commune.nom}`}
                  />
                  <strong>FC</strong>
                </label>
                <button
                  type="button"
                  className="button button--outline"
                  onClick={() => void enregistrerUne(commune)}
                  disabled={occupe || !modifie}
                >
                  {savingId === commune.id ? <Loader2 className="spin" size={15} /> : <Save size={15} />}
                  Enregistrer
                </button>
              </div>
            );
          })}
          <div className="supplier-note">
            <AlertCircle size={15} /> Les frais sont enregistrés en FC et convertis selon la devise
            choisie par le client dans le panier.
          </div>
        </div>
      )}
    </div>
  );
}
