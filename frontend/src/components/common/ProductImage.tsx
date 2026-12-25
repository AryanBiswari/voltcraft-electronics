import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';
import styles from './ProductImage.module.css';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function ProductImage({ src, alt, className, loading = 'lazy' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`${styles.fallback} ${className ?? ''}`}
        role="img"
        aria-label={alt}
      >
        <Package size={32} strokeWidth={1.6} aria-hidden="true" />
        <span className={styles.label}>No image</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      onError={() => setFailed(true)}
    />
  );
}
