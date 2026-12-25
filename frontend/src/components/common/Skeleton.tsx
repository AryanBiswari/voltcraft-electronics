import styles from './Skeleton.module.css';

export function ProductCardSkeleton() {
  return (
    <div className={styles.card} aria-hidden="true">
      <div className={`${styles.shimmer} ${styles.image}`} />
      <div className={styles.body}>
        <div className={styles.metaRow}>
          <div className={`${styles.shimmer} ${styles.brand}`} />
          <div className={`${styles.shimmer} ${styles.badge}`} />
        </div>
        <div className={`${styles.shimmer} ${styles.title}`} />
        <div className={`${styles.shimmer} ${styles.titleShort}`} />
        <div className={styles.footer}>
          <div className={`${styles.shimmer} ${styles.price}`} />
          <div className={`${styles.shimmer} ${styles.btn}`} />
        </div>
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className={styles.grid} role="status" aria-label="Loading products">
      {Array.from({ length: count }).map((_, idx) => (
        <ProductCardSkeleton key={idx} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className={styles.detailLayout} role="status" aria-label="Loading product details">
      <div className={`${styles.shimmer} ${styles.detailImage}`} />
      <div className={styles.detailBody}>
        <div className={`${styles.shimmer} ${styles.brand}`} />
        <div className={`${styles.shimmer} ${styles.detailTitle}`} />
        <div className={`${styles.shimmer} ${styles.detailPrice}`} />
        <div className={`${styles.shimmer} ${styles.detailLine}`} />
        <div className={`${styles.shimmer} ${styles.detailLine}`} />
        <div className={`${styles.shimmer} ${styles.detailLineShort}`} />
        <div className={`${styles.shimmer} ${styles.detailBtn}`} />
      </div>
    </div>
  );
}
