import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { favorisService, Favori } from '../services/favoris';
import ProductCard from '../components/ProductCard';

export default function FavoritesPage() {
  const { user } = useAuth();
  const [favoris, setFavoris] = useState<Favori[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const data = await favorisService.getFavoris(user.id);
    setFavoris(data);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="page-pad">
        <div className="container page-loader"><Loader2 className="spin" size={28} /><span>Chargement de vos favoris…</span></div>
      </div>
    );
  }

  return (
    <div className="favorites-page page-pad">
      <div className="container">
        <div className="page-heading page-heading--row">
          <div>
            <span className="eyebrow eyebrow--plain">Ma sélection</span>
            <h1>Mes favoris</h1>
            <p>{favoris.length > 0 ? `${favoris.length} pièce(s) enregistrée(s)` : 'Gardez vos coups de cœur ici.'}</p>
          </div>
          <Link to="/catalogue" className="button button--outline">Explorer le catalogue</Link>
        </div>

        {favoris.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon"><Heart size={32} /></div>
            <h2>Votre liste de favoris est vide</h2>
            <p>Cliquez sur le cœur d’un article pour le retrouver ici et le commander plus tard.</p>
            <Link to="/catalogue" className="button button--primary">Trouver mon style <ArrowRight size={17} /></Link>
          </div>
        ) : (
          <>
            <div className="favorites-note">
              <Heart size={17} />
              <span>Vos favoris sont enregistrés sur votre compte. Retirez un article en cliquant sur le cœur.</span>
            </div>
            <div className="product-grid">
              {favoris.map((favori) =>
                favori.produit ? (
                  <ProductCard
                    key={favori.produit_id}
                    produit={favori.produit}
                    onFavoriChange={(actif) => {
                      if (!actif) {
                        setFavoris((current) =>
                          current.filter((item) => item.produit_id !== favori.produit_id),
                        );
                      }
                    }}
                  />
                ) : null,
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
