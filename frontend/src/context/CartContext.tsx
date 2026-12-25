import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { fetchProductBySlug } from '../lib/api';
import type { CartItem, Product } from '../types/product';

const STORAGE_KEY = 'voltcraft_cart_v1';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  totalSavings: number;
  syncing: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  refreshStock: () => Promise<void>;
  getItemQuantity: (productId: string) => number;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [syncing, setSyncing] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback((product: Product, quantity = 1) => {
    if (product.stock_qty <= 0 || quantity <= 0) return;

    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock_qty, existing.quantity + quantity);
        return prev.map((i) =>
          i.productId === product.id
            ? {
                ...i,
                name: product.name,
                price: product.price,
                mrp: product.mrp,
                image_url: product.image_url,
                stock_qty: product.stock_qty,
                stock_status: product.stock_status,
                quantity: nextQty,
              }
            : i
        );
      }

      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          brand: product.brand,
          price: product.price,
          mrp: product.mrp,
          image_url: product.image_url,
          quantity: Math.min(product.stock_qty, quantity),
          stock_qty: product.stock_qty,
          stock_status: product.stock_status,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          if (quantity <= 0) return null;
          const capped = item.stock_qty > 0 ? Math.min(item.stock_qty, quantity) : 0;
          return { ...item, quantity: capped };
        })
        .filter((i): i is CartItem => i !== null && i.quantity > 0)
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const refreshStock = useCallback(async () => {
    if (items.length === 0) return;
    setSyncing(true);
    try {
      const updated = await Promise.all(
        items.map(async (item) => {
          try {
            const latest = await fetchProductBySlug(item.slug);
            return {
              ...item,
              name: latest.name,
              brand: latest.brand,
              price: latest.price,
              mrp: latest.mrp,
              image_url: latest.image_url,
              stock_qty: latest.stock_qty,
              stock_status: latest.stock_status,
              quantity:
                latest.stock_qty > 0 ? Math.min(item.quantity, latest.stock_qty) : item.quantity,
            };
          } catch {
            return item;
          }
        })
      );
      setItems(updated);
    } finally {
      setSyncing(false);
    }
  }, [items]);

  const getItemQuantity = useCallback(
    (productId: string) => items.find((i) => i.productId === productId)?.quantity ?? 0,
    [items]
  );

  const summary = useMemo(() => {
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce(
      (sum, i) => sum + (i.stock_qty > 0 ? i.price * Math.min(i.quantity, i.stock_qty) : 0),
      0
    );
    const mrpTotal = items.reduce(
      (sum, i) => sum + (i.stock_qty > 0 ? i.mrp * Math.min(i.quantity, i.stock_qty) : 0),
      0
    );
    return { totalItems, subtotal, totalSavings: Math.max(0, mrpTotal - subtotal) };
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems: summary.totalItems,
      subtotal: summary.subtotal,
      totalSavings: summary.totalSavings,
      syncing,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshStock,
      getItemQuantity,
    }),
    [
      items,
      summary,
      syncing,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      refreshStock,
      getItemQuantity,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
