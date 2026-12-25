import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Truck,
} from 'lucide-react';
import { ProductImage } from '../components/common/ProductImage';
import { EmptyState } from '../components/common/StateViews';
import { StockBadge } from '../components/common/StockBadge';
import { useToast } from '../components/common/Toast';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatCurrency } from '../lib/format';
import styles from './CartPage.module.css';

const FREE_DELIVERY_THRESHOLD = 999;
const STANDARD_DELIVERY_FEE = 49;

export function CartPage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [confirmClear, setConfirmClear] = useState(false);
  const {
    items,
    totalItems,
    subtotal,
    totalSavings,
    syncing,
    updateQuantity,
    removeItem,
    clearCart,
    refreshStock,
  } = useCart();

  // Refresh live stock & prices when the user opens the cart
  useEffect(() => {
    void refreshStock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (items.length === 0) {
    return (
      <section className={`container ${styles.page}`}>
        <div className={styles.header}>
          <h1 className={styles.title}>Shopping Cart</h1>
        </div>
        <EmptyState
          title="Your cart is empty"
          message="Browse our electronics catalog to add chargers, SSDs, peripherals, and accessories."
          icon={<ShoppingCart size={28} />}
          action={
            <Link to="/products" className={styles.emptyAction}>
              <span>Browse Products</span>
              <ArrowRight size={16} />
            </Link>
          }
        />
      </section>
    );
  }

  const hasOutOfStockItem = items.some((i) => i.stock_qty <= 0);
  const qualifiesForFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const deliveryProgress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));
  const estimatedDelivery = subtotal === 0 ? 0 : qualifiesForFreeDelivery ? 0 : STANDARD_DELIVERY_FEE;
  const estimatedTotal = subtotal + estimatedDelivery;

  const handleClearCart = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    clearCart();
    setConfirmClear(false);
    showToast({ type: 'info', title: 'Cart cleared', duration: 2400 });
  };

  return (
    <section className={`container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Shopping Cart</h1>
          <p className={styles.subtitle}>
            {totalItems} {totalItems === 1 ? 'item' : 'items'} in your cart
          </p>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => void refreshStock()}
            disabled={syncing}
          >
            <RefreshCw size={14} className={syncing ? styles.spin : undefined} />
            <span>{syncing ? 'Checking Stock…' : 'Refresh Stock'}</span>
          </button>
          <button
            type="button"
            className={`${styles.secondaryBtn} ${confirmClear ? styles.confirmClearBtn : ''}`}
            onClick={handleClearCart}
          >
            <Trash2 size={14} />
            <span>{confirmClear ? 'Confirm Clear?' : 'Clear Cart'}</span>
          </button>
        </div>
      </header>

      <div className={styles.layout}>
        <div className={styles.itemsList}>
          {items.map((item) => {
            const isOutOfStock = item.stock_qty <= 0;
            const lineTotal = isOutOfStock ? 0 : item.price * item.quantity;

            return (
              <article key={item.productId} className={styles.itemCard}>
                <div className={styles.itemMain}>
                  <Link to={`/products/${item.slug}`} className={styles.thumbLink}>
                    <ProductImage src={item.image_url} alt={item.name} className={styles.thumb} />
                  </Link>
                  <div className={styles.itemInfo}>
                    <span className={styles.itemBrand}>{item.brand}</span>
                    <Link to={`/products/${item.slug}`} className={styles.itemName}>
                      {item.name}
                    </Link>
                    <StockBadge
                      status={item.stock_status}
                      quantity={item.stock_qty}
                      showCount
                    />
                    <p className={styles.itemUnitPrice}>{formatCurrency(item.price)} each</p>
                  </div>
                </div>

                {isOutOfStock && (
                  <div className={styles.stockWarn} role="alert">
                    <AlertTriangle size={15} />
                    <span>This item is currently out of stock. Please remove it to proceed.</span>
                  </div>
                )}

                <div className={styles.itemControls}>
                  <div className={styles.qtyBox} aria-label={`Quantity for ${item.name}`}>
                    <button
                      type="button"
                      className={styles.qtyBtn}
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className={styles.qtyVal}>{item.quantity}</span>
                    <button
                      type="button"
                      className={styles.qtyBtn}
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      disabled={isOutOfStock || item.quantity >= item.stock_qty}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div className={styles.itemRight}>
                    <span className={styles.lineTotal}>{formatCurrency(lineTotal)}</span>
                    <button
                      type="button"
                      className={styles.removeBtn}
                      onClick={() => removeItem(item.productId)}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={14} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <aside className={styles.summaryCard} aria-label="Order summary">
          <h2 className={styles.summaryTitle}>Order Summary</h2>

          <div
            className={`${styles.freeDeliveryBox} ${
              qualifiesForFreeDelivery ? styles.freeDeliveryDone : ''
            }`}
          >
            <div className={styles.deliveryMsg}>
              <Truck size={14} aria-hidden="true" />
              <span>
                {qualifiesForFreeDelivery
                  ? 'You unlocked FREE local home delivery!'
                  : `Add ${formatCurrency(remainingForFree)} more for FREE local delivery`}
              </span>
            </div>
            <div className={styles.deliveryTrack} aria-hidden="true">
              <div
                className={styles.deliveryFill}
                style={{ width: `${deliveryProgress}%` }}
              />
            </div>
          </div>

          <div className={styles.summaryRow}>
            <span>Subtotal ({totalItems} items)</span>
            <strong>{formatCurrency(subtotal)}</strong>
          </div>
          {totalSavings > 0 && (
            <div className={styles.summaryRow}>
              <span>Savings on MRP</span>
              <span className={styles.savingsValue}>−{formatCurrency(totalSavings)}</span>
            </div>
          )}
          <div className={styles.summaryRow}>
            <span>Estimated Delivery</span>
            <strong>
              {estimatedDelivery === 0 ? 'FREE' : formatCurrency(estimatedDelivery)}
            </strong>
          </div>

          <hr className={styles.divider} />

          <div className={styles.totalRow}>
            <span>Total</span>
            <span>{formatCurrency(estimatedTotal)}</span>
          </div>

          {hasOutOfStockItem ? (
            <div className={styles.stockWarn} role="alert">
              <AlertTriangle size={15} />
              <span>Remove out-of-stock items before checking out.</span>
            </div>
          ) : (
            <>
              <Link
                to={isAuthenticated ? '/checkout' : '/login?redirect=%2Fcheckout'}
                className={styles.checkoutBtn}
              >
                <span>{isAuthenticated ? 'Proceed to Checkout' : 'Sign In to Checkout'}</span>
                <ArrowRight size={16} />
              </Link>
              {!isAuthenticated && (
                <p className={styles.continueLink} style={{ cursor: 'default' }}>
                  Login or mobile-OTP registration required before payment
                </p>
              )}
            </>
          )}

          <Link to="/products" className={styles.continueLink}>
            ← Continue Shopping
          </Link>
        </aside>
      </div>
    </section>
  );
}
