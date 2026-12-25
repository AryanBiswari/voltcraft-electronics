import type { ReactNode } from 'react';
import { AlertCircle, Loader2, PackageSearch, RefreshCw } from 'lucide-react';
import styles from './StateViews.module.css';

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className={styles.box} role="status" aria-live="polite">
      <Loader2 size={28} className={styles.spinner} aria-hidden="true" />
      <p className={styles.message}>{label}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className={styles.box} role="alert">
      <div className={`${styles.iconWrap} ${styles.iconError}`} aria-hidden="true">
        <AlertCircle size={26} />
      </div>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.message}>{message}</p>
      {onRetry && (
        <button type="button" className={styles.actionBtn} onClick={onRetry}>
          <RefreshCw size={15} />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  icon,
  action,
}: {
  title: string;
  message: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={styles.box}>
      <div className={styles.iconWrap} aria-hidden="true">
        {icon ?? <PackageSearch size={26} />}
      </div>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.message}>{message}</p>
      {action}
    </div>
  );
}
