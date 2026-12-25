import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Heart, ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { formatCurrency, getDiscountPercent } from '../../lib/format';
import type { Product } from '../../types/product';
import { ProductImage } from '../common/ProductImage';
import { StockBadge } from '../common/StockBadge';
import { useToast } from '../common/Toast';
import styles from './ProductCard.module.css';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addItem, getItemQuantity, openDrawer } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const [justAdded, setJustAdded] = useState(false);

  const discount = getDiscountPercent(product.price, product.mrp);
  const inCartQty = getItemQuantity(product.id);
  const isOutOfStock = product.stock_qty <= 0;
  const maxReached = !isOutOfStock && inCartQty >= product.stock_qty;
  const wishlisted = isWishlisted(product.id);

  const handleAdd = () => {
    if (isOutOfStock || maxReached) return;
    addItem(product, 1);
    setJustAdded(true);
    showToast({
      type: 'success',
      title: 'Added to cart',
      message: product.name,
      action: { label: 'View Cart', onClick: openDrawer },
    });
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWishlist(product);
    showToast({
      type: added ? 'info' : 'info',
      title: added ? 'Saved to wishlist' : 'Removed from wishlist',
      message: product.name,
      duration: 2400,
    });
  };

  return (
    <article className={styles.card}>
      <Link to={`/products/${product.slug}`} className={styles.imageLink}>
        <ProductImage
          src={product.image_url}
          alt={product.name}
          className={styles.image}
          loading="lazy"
        />
        {discount > 0 && <span className={styles.discountTag}>{discount}% OFF</span>}
        <button
          type="button"
          className={`${styles.wishlistBtn} ${wishlisted ? styles.wishlistActive : ''}`}
          onClick={handleWishlist}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          title={wishlisted ? 'Saved' : 'Save for later'}
        >
          <Heart size={15} fill={wishlisted ? 'currentColor' : 'none'} />
        </button>
      </Link>

      <div className={styles.body}>
        <div className={styles.metaRow}>
          <span className={styles.brand}>{product.brand}</span>
          <StockBadge status={product.stock_status} />
        </div>

        <Link to={`/products/${product.slug}`} className={styles.titleLink}>
          {product.name}
        </Link>
        <span className={styles.category}>{product.category}</span>

        <div className={styles.footer}>
          <div className={styles.priceGroup}>
            <span className={styles.price}>{formatCurrency(product.price)}</span>
            {product.mrp > product.price && (
              <span className={styles.mrp}>{formatCurrency(product.mrp)}</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={isOutOfStock || maxReached}
            className={`${styles.cartBtn} ${justAdded ? styles.cartBtnAdded : ''}`}
            aria-label={`Add ${product.name} to cart`}
          >
            {justAdded ? (
              <>
                <Check size={14} />
                <span>Added</span>
              </>
            ) : isOutOfStock ? (
              <span>Sold Out</span>
            ) : maxReached ? (
              <span>Max in Cart</span>
            ) : (
              <>
                <ShoppingCart size={14} />
                <span>Add</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
