import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Product } from '../types/product';

const WISHLIST_KEY = 'voltcraft_wishlist_v1';
const RECENT_KEY = 'voltcraft_recent_v1';
const MAX_RECENT = 8;

interface WishlistContextValue {
  wishlist: Product[];
  recent: Product[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: Product) => boolean;
  recordView: (product: Product) => void;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

function loadList(key: string): Product[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [wishlist, setWishlist] = useState<Product[]>(() => loadList(WISHLIST_KEY));
  const [recent, setRecent] = useState<Product[]>(() => loadList(RECENT_KEY));

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch {
      // Ignore quota errors
    }
  }, [recent]);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.some((p) => p.id === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback(
    (product: Product) => {
      const exists = wishlist.some((p) => p.id === product.id);
      setWishlist((prev) =>
        prev.some((p) => p.id === product.id)
          ? prev.filter((p) => p.id !== product.id)
          : [product, ...prev]
      );
      return !exists;
    },
    [wishlist]
  );

  const recordView = useCallback((product: Product) => {
    setRecent((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      return [product, ...filtered].slice(0, MAX_RECENT);
    });
  }, []);

  const clearWishlist = useCallback(() => setWishlist([]), []);

  const value = useMemo<WishlistContextValue>(
    () => ({
      wishlist,
      recent,
      isWishlisted,
      toggleWishlist,
      recordView,
      clearWishlist,
    }),
    [wishlist, recent, isWishlisted, toggleWishlist, recordView, clearWishlist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return ctx;
}
