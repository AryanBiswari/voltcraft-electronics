import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { ProductGridSkeleton } from '../components/common/Skeleton';
import { EmptyState, ErrorState } from '../components/common/StateViews';
import { ProductCard } from '../components/products/ProductCard';
import { fetchCategories, fetchProducts } from '../lib/api';
import { useRealtimeEvent } from '../lib/realtime';
import type { CategorySummary, Product } from '../types/product';
import styles from './ProductsPage.module.css';

type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest' | 'name_asc';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const category = searchParams.get('category') || 'All';
  const sort = (searchParams.get('sort') as SortOption) || 'featured';
  const inStockOnly = searchParams.get('inStock') === 'true';
  const urlSearch = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Keep input synced when URL changes externally (e.g. clear filters)
  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  // Debounce search input into URL query param
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchInput.trim() !== urlSearch.trim()) {
        const next = new URLSearchParams(searchParams);
        if (searchInput.trim()) next.set('search', searchInput.trim());
        else next.delete('search');
        setSearchParams(next, { replace: true });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, urlSearch, searchParams, setSearchParams]);

  useEffect(() => {
    fetchCategories()
      .then(setCategories)
      .catch(() => {
        // Categories are optional enhancement; main error handler covers product load
      });
  }, []);

  const loadProducts = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await fetchProducts({
        category,
        search: urlSearch,
        inStock: inStockOnly,
        sort,
        limit: 48,
      });
      setProducts(res.data);
      setTotal(res.meta.total);
      setError(null);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : 'Unable to fetch products. Please try again.'
        );
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [category, urlSearch, inStockOnly, sort]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  // Live updates when admin adds/updates/deactivates products
  useRealtimeEvent(['product_updated'], () => {
    void loadProducts(true);
    fetchCategories()
      .then(setCategories)
      .catch(() => {});
  });

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All' || value === 'false') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const hasFilters =
    category !== 'All' || Boolean(urlSearch) || inStockOnly || sort !== 'featured';

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  return (
    <section className={`container ${styles.page}`}>
      <header className={styles.header}>
        <h1 className={styles.title}>Electronics Catalog</h1>
        <p className={styles.subtitle}>
          Genuine parts, chargers, peripherals, and displays available for local pickup or delivery.
        </p>
      </header>

      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by product, brand, or category…"
            className={styles.searchInput}
            aria-label="Search products"
          />
          {searchInput && (
            <button
              type="button"
              className={styles.searchClearBtn}
              onClick={() => setSearchInput('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className={styles.controls}>
          <select
            value={category}
            onChange={(e) => updateParam('category', e.target.value)}
            className={styles.select}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.name} value={cat.name}>
                {cat.name} ({cat.count})
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className={styles.select}
            aria-label="Sort products"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest Arrivals</option>
            <option value="name_asc">Name: A to Z</option>
          </select>

          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : null)}
              className={styles.checkbox}
            />
            <span>In stock only</span>
          </label>

          {hasFilters && (
            <button type="button" onClick={resetFilters} className={styles.clearBtn}>
              <X size={14} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {categories.length > 0 && (
        <div className={styles.pillsRow} role="tablist" aria-label="Quick category filter">
          <button
            type="button"
            role="tab"
            aria-selected={category === 'All'}
            className={`${styles.pill} ${category === 'All' ? styles.pillActive : ''}`}
            onClick={() => updateParam('category', 'All')}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              role="tab"
              aria-selected={category === cat.name}
              className={`${styles.pill} ${category === cat.name ? styles.pillActive : ''}`}
              onClick={() => updateParam('category', cat.name)}
            >
              {cat.name} <span className={styles.pillCount}>{cat.count}</span>
            </button>
          ))}
        </div>
      )}

      {!loading && !error && (
        <div className={styles.metaBar}>
          <span>
            Showing <strong>{products.length}</strong> of <strong>{total}</strong> products
          </span>
          {hasFilters && (
            <div className={styles.activeChips}>
              {urlSearch && (
                <button
                  type="button"
                  className={styles.chip}
                  onClick={() => {
                    setSearchInput('');
                    updateParam('search', null);
                  }}
                >
                  Search: “{urlSearch}” <X size={12} />
                </button>
              )}
              {category !== 'All' && (
                <button
                  type="button"
                  className={styles.chip}
                  onClick={() => updateParam('category', null)}
                >
                  {category} <X size={12} />
                </button>
              )}
              {inStockOnly && (
                <button
                  type="button"
                  className={styles.chip}
                  onClick={() => updateParam('inStock', null)}
                >
                  In stock only <X size={12} />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : error ? (
        <ErrorState
          title="Could not load products"
          message={error}
          onRetry={() => void loadProducts()}
        />
      ) : products.length === 0 ? (
        <EmptyState
          title="No matching products found"
          message="Try adjusting your search query, category filter, or in-stock toggle."
          action={
            hasFilters ? (
              <button type="button" onClick={resetFilters} className={styles.resetAction}>
                Clear All Filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className={styles.grid}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </section>
  );
}
