import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { FALLBACK_BANNERS } from '../constants/brand';
import { fournisseurService, Storefront } from '../services/fournisseur';
import ProductCard from '../components/ProductCard';
import { applySeo } from '../hooks/useSeo';

const EMPTY_STOREFRONT: Storefront = { catalogues: [], produits: [], offres: [] };
type SortKey = 'nouveautes' | 'prix-asc' | 'prix-desc' | 'nom';

export default function CataloguePage() {
  const [params, setParams] = useSearchParams();
  const [storefront, setStorefront] = useState<Storefront>(EMPTY_STOREFRONT);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [search, setSearch] = useState(params.get('q') || '');
  const [sort, setSort] = useState<SortKey>('nouveautes');

  const catalogueId = params.get('catalogue') || '';
  const categorieId = params.get('categorie') || '';
  const query = (params.get('q') || '').trim().toLowerCase();

  useEffect(() => {
    let actif = true;
    fournisseurService
      .getStorefront()
      .then((data) => {
        if (actif) setStorefront(data);
      })
      .finally(() => {
        if (actif) setLoading(false);
      });
    return () => {
      actif = false;
    };
  }, []);

  useEffect(() => {
    setSearch(params.get('q') || '');
  }, [params]);

  const selectedCatalogue = storefront.catalogues.find((catalogue) => catalogue.id === catalogueId);
  const visibleCategories = useMemo(() => {
    const source = selectedCatalogue ? selectedCatalogue.categories || [] : storefront.catalogues.flatMap((catalogue) => catalogue.categories || []);
    const map = new Map<string, any>();
    source.forEach((categorie) => {
      if (!map.has(categorie.id)) map.set(categorie.id, categorie);
    });
    return Array.from(map.values());
  }, [selectedCatalogue, storefront.catalogues]);

  const produits = useMemo(() => {
    let list = [...storefront.produits];
    if (catalogueId) list = list.filter((produit) => produit.catalogue_id === catalogueId);
    if (categorieId) list = list.filter((produit) => produit.categorie_id === categorieId);
    if (query) {
      list = list.filter((produit) => {
        const category = Array.isArray(produit.categories)
          ? produit.categories[0]?.nom
          : produit.categories?.nom;
        return `${produit.nom} ${produit.description || ''} ${category || ''}`
          .toLowerCase()
          .includes(query);
      });
    }

    switch (sort) {
      case 'prix-asc':
        list.sort((a, b) => Number(a.prix) - Number(b.prix));
        break;
      case 'prix-desc':
        list.sort((a, b) => Number(b.prix) - Number(a.prix));
        break;
      case 'nom':
        list.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
        break;
      default:
        break;
    }
    return list;
  }, [storefront.produits, catalogueId, categorieId, query, sort]);

  const selectedCategory = visibleCategories.find((categorie) => categorie.id === categorieId);
  const title = selectedCategory?.nom || selectedCatalogue?.nom || 'Tout le catalogue';
  const hasFilters = Boolean(catalogueId || categorieId || query);

  useEffect(() => {
    const base = 'https://endearing-buttercream-7c5914.netlify.app';
    const desc = selectedCategory?.nom
      ? `Decouvrez les articles ${selectedCategory.nom} disponibles chez KIN FRIPERIE a Kinshasa.`
      : 'Parcourez le catalogue KIN FRIPERIE : vetements et pieces uniques a Kinshasa, livraison a domicile.';
    applySeo({
      title: title === 'Tout le catalogue' ? 'Catalogue' : title,
      description: desc,
      url: `${base}/catalogue${window.location.search}`,
    });
  }, [title, selectedCategory?.nom, catalogueId, categorieId, query]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'catalogue') next.delete('categorie');
    setParams(next, { replace: true });
  };

  const reset = () => {
    setSearch('');
    setParams(new URLSearchParams(), { replace: true });
  };

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    updateParam('q', search.trim());
  };

  return (
    <div className="catalogue-page page-pad">
      <div className="container">
        <div className="breadcrumbs">
          <Link to="/">Accueil</Link>
          <ChevronRight size={14} />
          <span>Catalogue</span>
          {selectedCatalogue ? <><ChevronRight size={14} /><span>{selectedCatalogue.nom}</span></> : null}
          {selectedCategory ? <><ChevronRight size={14} /><span>{selectedCategory.nom}</span></> : null}
        </div>

        <div className="catalogue-head">
          <div>
            <span className="eyebrow eyebrow--plain">La boutique</span>
            <h1>{title}</h1>
            <p>
              {loading ? 'Chargement de la sélection…' : `${produits.length} article(s) disponible(s)`}
            </p>
          </div>

          <div className="catalogue-toolbar">
            <form className="catalogue-search" onSubmit={submitSearch}>
              <Search size={17} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Nom, catégorie…"
                aria-label="Rechercher dans le catalogue"
              />
              {search ? (
                <button type="button" onClick={() => { setSearch(''); updateParam('q', ''); }} aria-label="Effacer">
                  <X size={15} />
                </button>
              ) : null}
            </form>
            <label className="sort-select">
              <SlidersHorizontal size={16} />
              <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
                <option value="nouveautes">Nouveautés</option>
                <option value="prix-asc">Prix croissant</option>
                <option value="prix-desc">Prix décroissant</option>
                <option value="nom">Nom (A–Z)</option>
              </select>
            </label>
            <button type="button" className="filter-toggle" onClick={() => setFiltersOpen((open) => !open)}>
              <Filter size={17} /> Filtres
            </button>
          </div>
        </div>

        <div className="catalogue-layout">
          <aside className={`catalogue-sidebar ${filtersOpen ? 'is-open' : ''}`}>
            <div className="filter-card">
              <div className="filter-card__head">
                <h2>Filtrer</h2>
                {hasFilters ? <button type="button" onClick={reset}>Effacer</button> : null}
              </div>

              <div className="filter-group">
                <h3>Catalogues</h3>
                <button
                  type="button"
                  className={!catalogueId ? 'is-active' : ''}
                  onClick={() => updateParam('catalogue', '')}
                >
                  Tous les catalogues <span>{storefront.produits.length}</span>
                </button>
                {storefront.catalogues.map((catalogue) => (
                  <button
                    key={catalogue.id}
                    type="button"
                    className={catalogueId === catalogue.id ? 'is-active' : ''}
                    onClick={() => updateParam('catalogue', catalogue.id)}
                  >
                    {catalogue.nom}
                    <span>{(catalogue.categories || []).reduce((sum, cat) => sum + (cat.produits?.length || 0), 0)}</span>
                  </button>
                ))}
              </div>

              {visibleCategories.length > 0 ? (
                <div className="filter-group">
                  <h3>Catégories</h3>
                  <button
                    type="button"
                    className={!categorieId ? 'is-active' : ''}
                    onClick={() => updateParam('categorie', '')}
                  >
                    Toutes les catégories
                  </button>
                  {visibleCategories.map((categorie) => (
                    <button
                      key={categorie.id}
                      type="button"
                      className={categorieId === categorie.id ? 'is-active' : ''}
                      onClick={() => updateParam('categorie', categorie.id)}
                    >
                      {categorie.nom}
                      <span>{(categorie.produits || []).length}</span>
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="filter-tip">
                <img src={FALLBACK_BANNERS[1]} alt="" />
                <strong>Un doute sur la taille ?</strong>
                <p>Écrivez-nous sur WhatsApp, nous vous aidons à choisir.</p>
              </div>
            </div>
          </aside>

          <div className="catalogue-content">
            {loading ? (
              <div className="product-grid">
                {[0, 1, 2, 3, 4, 5].map((item) => (
                  <div key={item} className="product-card skeleton product-card--skeleton" />
                ))}
              </div>
            ) : produits.length > 0 ? (
              <div className="product-grid">
                {produits.map((produit) => <ProductCard key={produit.id} produit={produit} />)}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state__icon"><Search size={30} /></div>
                <h2>Aucun article trouvé</h2>
                <p>Essayez une autre recherche ou retirez un filtre pour voir plus de pièces.</p>
                <button type="button" className="button button--primary" onClick={reset}>
                  Réinitialiser les filtres
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
