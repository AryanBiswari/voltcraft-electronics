import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../lib/format';
import { ProductImage } from '../common/ProductImage';
import styles from './CartDrawer.module.css';

const FREE_DELIVERY_THRESHOLD = 999;

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CartDrawer({ open, onClose }: CartDrawerProps) {
  const { isAuthenticated } = useAuth();
  const { items, totalItems, subtotal, totalSavings, updateQuantity, removeItem } = useCart();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const progress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const qualifiesFree = subtotal >= FREE_DELIVERY_THRESHOLD;
  const hasOutOfStock = items.some((i) => i.stock_qty <= 0);

  return (
    <div className={styles.backdrop} onClick={onClose} role="presentation">
      <aside
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart drawer"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div className={styles.titleRow}>
            <ShoppingCart size={18} className={styles.headerIcon} aria-hidden="true" />
            <h2 className={styles.title}>Your Cart</h2>
            <span className={styles.count}>{totalItems}</span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close cart drawer"
          >
            <X size={18} />
          </button>
        </div>

        {items.length > 0 && (
          <div className={`${styles.deliveryBar} ${qualifiesFree ? styles.deliveryDone : ''}`}>
            <div className={styles.deliveryText}>
              <Truck size={14} aria-hidden="true" />
              <span>
                {qualifiesFree
                  ? 'Free same-day local delivery unlocked!'
                  : `Add ${formatCurrency(remaining)} more for FREE local delivery`}
              </span>
            </div>
            <div className={styles.progressTrack} aria-hidden="true">
              <div className={styles.progressFill} style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className={styles.body}>
          {items.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon} aria-hidden="true">
                <ShoppingBag size={28} />
              </span>
              <h3 className={styles.emptyTitle}>Your cart is empty</h3>
              <p className={styles.emptyText}>
                Explore genuine SSDs, chargers, peripherals, and accessories with same-day local
                delivery.
              </p>
              <Link to="/products" className={styles.emptyBtn} onClick={onClose}>
                <span>Browse Catalog</span>
                <ArrowRight size={15} />
              </Link>
              <Link to="/cart" className={styles.viewCartBtn} onClick={onClose}>
                Open Cart Page
              </Link>
            </div>
          ) : (
            <ul className={styles.list}>
              {items.map((item) => {
                const isOos = item.stock_qty <= 0;
                return (
                  <li key={item.productId} className={styles.item}>
                    <Link
                      to={`/products/${item.slug}`}
                      className={styles.thumbLink}
                      onClick={onClose}
                    >
                      <ProductImage src={item.image_url} alt={item.name} className={styles.thumb} />
                    </Link>

                    <div className={styles.itemInfo}>
                      <div className={styles.itemTop}>
                        <Link
                          to={`/products/${item.slug}`}
                          className={styles.itemName}
                          onClick={onClose}
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          className={styles.removeBtn}
                          onClick={() => removeItem(item.productId)}
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <span className={styles.itemBrand}>{item.brand}</span>

                      <div className={styles.itemBottom}>
                        <div className={styles.qtyBox}>
                          <button
                            type="button"
                            className={styles.qtyBtn}
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            aria-label="Decrease quantity"
                          >
                            <Minus size={12} />
                          </button>
                          <span className={styles.qtyVal}>{item.quantity}</span>
                          <button
                            type="button"
                            className={styles.qtyBtn}
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            disabled={isOos || item.quantity >= item.stock_qty}
                            aria-label="Increase quantity"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        <span className={styles.itemPrice}>
                          {isOos ? 'Out of stock' : formatCurrency(item.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className={styles.footer}>
            <div className={styles.summaryRow}>
              <span>Subtotal</span>
              <strong>{formatCurrency(subtotal)}</strong>
            </div>
            {totalSavings > 0 && (
              <div className={styles.summaryRow}>
                <span>You save</span>
                <span className={styles.savings}>−{formatCurrency(totalSavings)}</span>
              </div>
            )}

            <div className={styles.actions}>
              <Link
                to={isAuthenticated ? '/checkout' : '/login?redirect=%2Fcheckout'}
                className={`${styles.checkoutBtn} ${hasOutOfStock ? styles.checkoutDisabled : ''}`}
                onClick={(e) => {
                  if (hasOutOfStock) {
                    e.preventDefault();
                    return;
                  }
                  onClose();
                }}
              >
                <span>{isAuthenticated ? 'Checkout Now' : 'Sign In to Checkout'}</span>
                <ArrowRight size={15} />
              </Link>
              <Link to="/cart" className={styles.viewCartBtn} onClick={onClose}>
                View Full Cart
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
