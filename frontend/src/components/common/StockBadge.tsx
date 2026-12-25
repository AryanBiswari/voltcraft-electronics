import type { StockStatus } from '../../types/product';
import styles from './StockBadge.module.css';

interface StockBadgeProps {
  status: StockStatus;
  quantity?: number;
  showCount?: boolean;
}

export function StockBadge({ status, quantity, showCount = false }: StockBadgeProps) {
  if (status === 'OUT_OF_STOCK') {
    return (
      <span className={`${styles.badge} ${styles.outOfStock}`}>
        <span className={styles.dot} aria-hidden="true" />
        Out of Stock
      </span>
    );
  }

  if (status === 'LOW_STOCK') {
    return (
      <span className={`${styles.badge} ${styles.lowStock}`}>
        <span className={styles.dot} aria-hidden="true" />
        {showCount && typeof quantity === 'number'
          ? `Low Stock · Only ${quantity} left`
          : 'Low Stock'}
      </span>
    );
  }

  return (
    <span className={`${styles.badge} ${styles.inStock}`}>
      <span className={styles.dot} aria-hidden="true" />
      {showCount && typeof quantity === 'number' ? `In Stock (${quantity})` : 'In Stock'}
    </span>
  );
}
