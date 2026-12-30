import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { ProductDetailSkeleton } from '../components/common/Skeleton';
import { ErrorState } from '../components/common/StateViews';
import { StockBadge } from '../components/common/StockBadge';
import { useToast } from '../components/common/Toast';
import { ProductCard } from '../components/products/ProductCard';
import { ProductGallery } from '../components/products/ProductGallery';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { fetchProductBySlug, fetchProducts } from '../lib/api';
import { formatCurrency, getDiscountPercent } from '../lib/format';
import { useRealtimeEvent } from '../lib/realtime';
import type { Product } from '../types/product';
import styles from './ProductDetailPage.module.css';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addItem, getItemQuantity, openDrawer } = useCart();
  const { isWishlisted, toggleWishlist, recordView } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const loadProduct = useCallback(async (silent = false) => {
    if (!slug) return;
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const data = await fetchProductBySlug(slug);
      setProduct(data);
      setError(null);
      if (!silent) {
        setQty(1);
        recordView(data);
        fetchProducts({ category: data.category, limit: 5 })
          .then((res) => setRelated(res.data.filter((p) => p.id !== data.id).slice(0, 4)))
          .catch(() => setRelated([]));
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Unable to load product details.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [slug, recordView]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  // Live updates when admin updates product price, stock, or details
  useRealtimeEvent(['product_updated'], () => {
    void loadProduct(true);
  });

  if (loading) {
    return (
      <section className={`container ${styles.page}`}>
        <ProductDetailSkeleton />
      </section>
    );
  }

  if (error || !product) {
    return (
      <section className={`container ${styles.page}`}>
        <Link to="/products" className={styles.backLink}>
          <ArrowLeft size={16} />
          <span>Back to Catalog</span>
        </Link>
        <ErrorState
          title="Product not found"
          message={error || 'This product may have been removed or is temporarily unavailable.'}
          onRetry={() => void loadProduct()}
        />
      </section>
    );
  }

  const inCartQty = getItemQuantity(product.id);
  const maxAddable = Math.max(0, product.stock_qty - inCartQty);
  const isOutOfStock = product.stock_qty <= 0;
  const discount = getDiscountPercent(product.price, product.mrp);
  const savings = Math.max(0, product.mrp - product.price);
  const specEntries = Object.entries(product.specs || {});

  const wishlisted = isWishlisted(product.id);

  const handleAddToCart = () => {
    if (isOutOfStock || maxAddable <= 0) return;
    const safeQty = Math.min(qty, maxAddable);
    addItem(product, safeQty);
    setAddedFeedback(true);
    setQty(1);
    showToast({
      type: 'success',
      title: `Added ${safeQty > 1 ? `${safeQty}× ` : ''}to cart`,
      message: product.name,
      action: { label: 'View Cart', onClick: openDrawer },
    });
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleShare = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        showToast({
          type: 'success',
          title: 'Link copied',
          message: 'Product link copied to clipboard.',
          duration: 2400,
        });
      }
    } catch {
      // Ignore clipboard failures in insecure contexts
    }
  };

  const handleToggleWishlist = () => {
    const added = toggleWishlist(product);
    showToast({
      type: 'info',
      title: added ? 'Saved to wishlist' : 'Removed from wishlist',
      message: product.name,
      duration: 2400,
    });
  };

  return (
    <section className={`container ${styles.page}`}>
      <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
        <Link to="/" className={styles.crumbLink}>Home</Link>
        <ChevronRight size={14} className={styles.crumbSep} aria-hidden="true" />
        <Link to="/products" className={styles.crumbLink}>Catalog</Link>
        <ChevronRight size={14} className={styles.crumbSep} aria-hidden="true" />
        <Link
          to={`/products?category=${encodeURIComponent(product.category)}`}
          className={styles.crumbLink}
        >
          {product.category}
        </Link>
        <ChevronRight size={14} className={styles.crumbSep} aria-hidden="true" />
        <span className={styles.crumbCurrent} aria-current="page">{product.name}</span>
      </nav>

      <div className={styles.layout}>
        <ProductGallery
          images={
            product.image_urls && product.image_urls.length > 0
              ? product.image_urls
              : [product.image_url]
          }
          alt={product.name}
          discountPercent={discount}
        />

        <div className={styles.detailsCard}>
          <div className={styles.topMeta}>
            <span className={styles.brandCat}>
              {product.brand} · {product.category}
            </span>
            <StockBadge status={product.stock_status} quantity={product.stock_qty} showCount />
          </div>

          <h1 className={styles.title}>{product.name}</h1>
          <p className={styles.sku}>SKU: {product.sku}</p>

          <div className={styles.priceRow}>
            <span className={styles.price}>{formatCurrency(product.price)}</span>
            {product.mrp > product.price && (
              <>
                <span className={styles.mrp}>{formatCurrency(product.mrp)}</span>
                <span className={styles.savings}>Save {formatCurrency(savings)}</span>
              </>
            )}
          </div>

          <p className={styles.description}>{product.description}</p>

          <div className={styles.purchaseRow}>
            {!isOutOfStock && maxAddable > 0 && (
              <div className={styles.qtyBox} aria-label="Quantity selector">
                <button
                  type="button"
                  className={styles.qtyBtn}
                  onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                  disabled={qty <= 1}
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <span className={styles.qtyVal} aria-live="polite">
                  {qty}
                </span>
                <button
                  type="button"
                  className={styles.qtyBtn}
                  onClick={() => setQty((prev) => Math.min(maxAddable, prev + 1))}
                  disabled={qty >= maxAddable}
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={isOutOfStock || maxAddable <= 0}
              className={`${styles.addBtn} ${addedFeedback ? styles.addBtnSuccess : ''}`}
            >
              {addedFeedback ? (
                <>
                  <Check size={18} />
                  <span>Added to Cart</span>
                </>
              ) : isOutOfStock ? (
                <span>Currently Out of Stock</span>
              ) : maxAddable <= 0 ? (
                <span>Max Available Qty in Cart</span>
              ) : (
                <>
                  <ShoppingCart size={18} />
                  <span>Add to Cart</span>
                </>
              )}
            </button>

            <button
              type="button"
              className={`${styles.iconActionBtn} ${wishlisted ? styles.iconActionActive : ''}`}
              onClick={handleToggleWishlist}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              title={wishlisted ? 'Saved to wishlist' : 'Save to wishlist'}
            >
              <Heart size={18} fill={wishlisted ? 'currentColor' : 'none'} />
            </button>

            <button
              type="button"
              className={styles.iconActionBtn}
              onClick={() => void handleShare()}
              aria-label="Copy product link"
              title="Copy link"
            >
              <Share2 size={18} />
            </button>
          </div>

          {inCartQty > 0 && (
            <p className={styles.cartNote}>
              You currently have <strong>{inCartQty}</strong> of this item in your cart.{' '}
              <Link to="/cart" className={styles.cartNoteLink}>
                View Cart
              </Link>
            </p>
          )}

          <div className={styles.perks}>
            <div className={styles.perkItem}>
              <Truck size={16} className={styles.perkIcon} aria-hidden="true" />
              <span>Local home delivery available (free on orders ₹999+)</span>
            </div>
            <div className={styles.perkItem}>
              <ShieldCheck size={16} className={styles.perkIcon} aria-hidden="true" />
              <span>Genuine bill &amp; warranty · Secure Razorpay checkout</span>
            </div>
          </div>

          {specEntries.length > 0 && (
            <div>
              <h2 className={styles.specsTitle}>Specifications</h2>
              <table className={styles.specsTable}>
                <tbody>
                  {specEntries.map(([key, value]) => (
                    <tr key={key}>
                      <th scope="row">{key}</th>
                      <td>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <div className={styles.relatedSection}>
          <div className={styles.relatedHeader}>
            <h2 className={styles.relatedTitle}>Related in {product.category}</h2>
            <Link
              to={`/products?category=${encodeURIComponent(product.category)}`}
              className={styles.relatedLink}
            >
              View all
            </Link>
          </div>
          <div className={styles.relatedGrid}>
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
