import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Loader2,
  PackageSearch,
  Search,
  ShoppingBag,
  Wrench,
  X,
} from 'lucide-react';
import { fetchProducts } from '../../lib/api';
import { formatCurrency } from '../../lib/format';
import type { Product } from '../../types/product';
import { ProductImage } from '../common/ProductImage';
import styles from './QuickSearchModal.module.css';

interface QuickSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const quickLinks = [
  { to: '/products', label: 'Browse All Electronics', icon: ShoppingBag },
  { to: '/repair', label: 'Book a Doorstep Repair', icon: Wrench },
  { to: '/track-order', label: 'Track an Order', icon: PackageSearch },
  { to: '/track-repair', label: 'Track Repair Ticket', icon: Activity },
];

export function QuickSearchModal({ open, onClose }: QuickSearchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults([]);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(() => {
      fetchProducts({ search: trimmed, limit: 6 })
        .then((res) => {
          if (!cancelled) setResults(res.data);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, open]);

  if (!open) return null;

  const goTo = (path: string) => {
    onClose();
    navigate(path);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      goTo(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      goTo('/products');
    }
  };

  return (
    <div className={styles.backdrop} onClick={onClose} role="presentation">
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label="Quick search"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className={styles.searchBar}>
          <Search size={18} className={styles.searchIcon} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SSDs, RAM, chargers, laptops, brands…"
            className={styles.input}
            aria-label="Search products"
          />
          {loading && <Loader2 size={16} className={styles.spinner} aria-hidden="true" />}
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={16} />
          </button>
        </form>

        <div className={styles.content}>
          {query.trim() ? (
            <>
              {results.length > 0 ? (
                <div className={styles.section}>
                  <div className={styles.sectionLabel}>Products</div>
                  <ul className={styles.resultList}>
                    {results.map((product) => (
                      <li key={product.id}>
                        <button
                          type="button"
                          className={styles.resultItem}
                          onClick={() => goTo(`/products/${product.slug}`)}
                        >
                          <div className={styles.thumbWrap}>
                            <ProductImage
                              src={product.image_url}
                              alt={product.name}
                              className={styles.thumb}
                            />
                          </div>
                          <div className={styles.resultInfo}>
                            <span className={styles.resultName}>{product.name}</span>
                            <span className={styles.resultMeta}>
                              {product.brand} · {product.category}
                            </span>
                          </div>
                          <span className={styles.resultPrice}>
                            {formatCurrency(product.price)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={styles.viewAllBtn}
                    onClick={() => goTo(`/products?search=${encodeURIComponent(query.trim())}`)}
                  >
                    <span>See all results for “{query.trim()}”</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              ) : !loading ? (
                <div className={styles.empty}>
                  No products found for <strong>“{query.trim()}”</strong>. Try another keyword.
                </div>
              ) : null}
            </>
          ) : (
            <div className={styles.section}>
              <div className={styles.sectionLabel}>Quick Actions</div>
              <ul className={styles.resultList}>
                {quickLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <button
                        type="button"
                        className={styles.quickItem}
                        onClick={() => goTo(item.to)}
                      >
                        <span className={styles.quickIcon} aria-hidden="true">
                          <Icon size={16} />
                        </span>
                        <span className={styles.quickLabel}>{item.label}</span>
                        <ArrowRight size={14} className={styles.quickArrow} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <span>Press <kbd>Enter</kbd> to search catalog</span>
          <span><kbd>Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
