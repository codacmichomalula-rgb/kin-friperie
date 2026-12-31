import React, { useEffect, useState } from 'react';
import { BarChart3, Crown, Layers, Loader2, Package, ShoppingBag, TrendingUp } from 'lucide-react';
import { useFournisseur } from '../../contexts/FournisseurContext';
import { useMonnaie } from '../../contexts/MonnaieContext';
import { fournisseurService } from '../../services/fournisseur';
import SupplierPageHead from './SupplierPageHead';

export default function SupplierStatsPage() {
  const { fournisseur } = useFournisseur();
  const { format } = useMonnaie();
  const [stats, setStats] = useState<any>(null);
  const [ventes, setVentes] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let actif = true;
    void (async () => {
      if (!fournisseur) return;
      setLoading(true);
      const [statsData, ventesData] = await Promise.all([
        fournisseurService.getStatsFournisseur(fournisseur.id),
        fournisseurService.getVentesFournisseur(fournisseur.id),
      ]);
      if (!actif) return;
      setStats(statsData);
      setVentes(ventesData);
      setLoading(false);
    })();
    return () => {
      actif = false;
    };
  }, [fournisseur]);

  if (loading) {
    return (
      <div className="page-loader">
        <Loader2 className="spin" size={26} />
      </div>
    );
  }

  const cartes = [
    { label: 'Chiffre d’affaires', valeur: format(ventes?.chiffreAffaires || 0), icon: TrendingUp, tone: 'green' },
    { label: 'Articles vendus', valeur: ventes?.totalVendu ?? 0, icon: ShoppingBag, tone: 'accent' },
    { label: 'Commandes livrées', valeur: stats?.totalCommandes ?? 0, icon: Package, tone: 'info' },
    { label: 'Stock restant', valeur: stats?.stockTotal ?? 0, icon: Layers, tone: 'warn' },
  ];

  return (
    <div className="supplier-page">
      <SupplierPageHead
        eyebrow="Performance"
        title="Statistiques"
        subtitle="Analysez vos ventes et anticipez vos réapprovisionnements."
      />

      <div className="supplier-stats">
        {cartes.map((carte) => {
          const Icon = carte.icon;
          return (
            <div key={carte.label} className={`supplier-stat supplier-stat--${carte.tone}`}>
              <span className="supplier-stat__icon">
                <Icon size={20} />
              </span>
              <strong>{carte.valeur}</strong>
              <span>{carte.label}</span>
            </div>
          );
        })}
      </div>

      <div className="supplier-grid-2">
        <section className="supplier-card">
          <div className="supplier-card__head">
            <div>
              <h3>
                <BarChart3 size={18} /> Meilleures ventes
              </h3>
              <p>Classement par quantité vendue.</p>
            </div>
          </div>
          {ventes?.produitsVendus?.length ? (
            <ul className="supplier-ranking">
              {ventes.produitsVendus.slice(0, 8).map((produit: any, index: number) => (
                <li key={produit.id}>
                  <span className="supplier-ranking__pos">{index + 1}</span>
                  <div>
                    <strong>{produit.nom}</strong>
                    <small>{format(produit.montantVendu || 0)}</small>
                  </div>
                  <span className="supplier-ranking__qty">{produit.quantiteVendue} vendu(s)</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="supplier-muted">Aucune vente livrée pour le moment.</p>
          )}
        </section>

        <section className="supplier-card">
          <div className="supplier-card__head">
            <div>
              <h3>
                <Crown size={18} /> Produit vedette
              </h3>
              <p>Votre article le plus demandé.</p>
            </div>
          </div>
          {ventes?.produitVedette ? (
            <div className="supplier-featured">
              <Crown size={30} />
              <strong>{ventes.produitVedette.nom}</strong>
              <span>
                {ventes.produitVedette.quantiteVendue} vendu(s) ·{' '}
                {format(ventes.produitVedette.montantVendu || 0)}
              </span>
            </div>
          ) : (
            <p className="supplier-muted">Le produit vedette apparaîtra après vos premières ventes.</p>
          )}

          <div className="supplier-card__head supplier-card__head--spaced">
            <div>
              <h3>Stock par catégorie</h3>
            </div>
          </div>
          {ventes?.categories?.length ? (
            <ul className="supplier-list">
              {ventes.categories.map((categorie: any) => (
                <li key={categorie.id}>
                  <div>
                    <strong>{categorie.nom}</strong>
                    <small>{categorie.produits} produit(s)</small>
                  </div>
                  <span className="supplier-badge supplier-badge--info">
                    {categorie.stockRestant} en stock
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="supplier-muted">Aucune catégorie renseignée.</p>
          )}
        </section>
      </div>
    </div>
  );
}
