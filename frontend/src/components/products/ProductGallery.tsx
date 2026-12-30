import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { ProductImage } from '../common/ProductImage';
import styles from './ProductGallery.module.css';

interface ProductGalleryProps {
  images: string[];
  alt: string;
  discountPercent?: number;
}

export function ProductGallery({ images, alt, discountPercent = 0 }: ProductGalleryProps) {
  const safeImages = images.length > 0 ? images : [''];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Reset to first image if product changes
  useEffect(() => {
    setActiveIndex(0);
    setLightboxOpen(false);
  }, [alt, safeImages.length]);

  const hasMultiple = safeImages.length > 1;
  const activeSrc = safeImages[Math.min(activeIndex, safeImages.length - 1)];

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
  }, [safeImages.length]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % safeImages.length);
  }, [safeImages.length]);

  useEffect(() => {
    if (!lightboxOpen && !hasMultiple) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxOpen) setLightboxOpen(false);
      if (hasMultiple && e.key === 'ArrowLeft') goPrev();
      if (hasMultiple && e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, hasMultiple, goPrev, goNext]);

  return (
    <div className={hasMultiple ? styles.galleryWithThumbs : styles.gallerySingle}>
      {hasMultiple && (
        <div className={styles.thumbStrip} role="tablist" aria-label="Product angles">
          {safeImages.map((src, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${src}-${idx}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`View angle ${idx + 1} of ${safeImages.length}`}
                className={isActive ? `${styles.thumbBtn} ${styles.thumbActive}` : styles.thumbBtn}
                onClick={() => setActiveIndex(idx)}
                onMouseEnter={() => setActiveIndex(idx)}
              >
                <ProductImage
                  src={src}
                  alt={`${alt} - angle ${idx + 1}`}
                  className={styles.thumbImg}
                  loading="lazy"
                />
              </button>
            );
          })}
        </div>
      )}

      <div className={styles.stageWrap}>
        <div className={styles.stage}>
          <button
            type="button"
            className={styles.imageTrigger}
            onClick={() => setLightboxOpen(true)}
            aria-label="Zoom product image"
          >
            <ProductImage
              key={activeSrc}
              src={activeSrc}
              alt={`${alt}${hasMultiple ? ` (angle ${activeIndex + 1})` : ''}`}
              className={styles.mainImage}
              loading="eager"
            />
          </button>

          {discountPercent > 0 && (
            <span className={styles.discountTag}>{discountPercent}% OFF</span>
          )}

          <button
            type="button"
            className={styles.zoomBtn}
            onClick={() => setLightboxOpen(true)}
            aria-label="Open fullscreen view"
            title="Zoom image"
          >
            <Expand size={16} />
          </button>

          {hasMultiple && (
            <>
              <button
                type="button"
                className={`${styles.navArrow} ${styles.navPrev}`}
                onClick={goPrev}
                aria-label="Previous image"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                className={`${styles.navArrow} ${styles.navNext}`}
                onClick={goNext}
                aria-label="Next image"
              >
                <ChevronRight size={20} />
              </button>
              <span className={styles.counterBadge}>
                {activeIndex + 1} / {safeImages.length}
              </span>
            </>
          )}
        </div>
      </div>

      {lightboxOpen && (
        <div
          className={styles.lightboxBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label={`${alt} gallery preview`}
          onClick={() => setLightboxOpen(false)}
        >
          <div className={styles.lightboxContent} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.lightboxClose}
              onClick={() => setLightboxOpen(false)}
              aria-label="Close fullscreen view"
            >
              <X size={22} />
            </button>

            <div className={styles.lightboxStage}>
              <ProductImage
                src={activeSrc}
                alt={`${alt} - fullscreen angle ${activeIndex + 1}`}
                className={styles.lightboxImage}
                loading="eager"
              />
              {hasMultiple && (
                <>
                  <button
                    type="button"
                    className={`${styles.navArrow} ${styles.navPrev}`}
                    onClick={goPrev}
                    aria-label="Previous image"
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <button
                    type="button"
                    className={`${styles.navArrow} ${styles.navNext}`}
                    onClick={goNext}
                    aria-label="Next image"
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}
            </div>

            {hasMultiple && (
              <div className={styles.lightboxThumbs}>
                {safeImages.map((src, idx) => (
                  <button
                    key={`lb-${src}-${idx}`}
                    type="button"
                    className={
                      idx === activeIndex
                        ? `${styles.lightboxThumbBtn} ${styles.thumbActive}`
                        : styles.lightboxThumbBtn
                    }
                    onClick={() => setActiveIndex(idx)}
                  >
                    <ProductImage
                      src={src}
                      alt={`${alt} - thumbnail ${idx + 1}`}
                      className={styles.thumbImg}
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
