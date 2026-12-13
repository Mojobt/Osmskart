import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, setAuthToken } from '../lib/api';
import type { Banner, Brand, CartItem, Category, Product, StoreSettings, User } from '../types';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface StoreContextValue {
  route: string;
  navigate: (to: string) => void;
  user: User | null;
  authLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, phone: string, password: string) => Promise<User>;
  setAdminSession: (token: string, adminUser: User) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  categories: Category[];
  brands: Brand[];
  products: Product[];
  banners: Banner[];
  settings: StoreSettings | null;
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, variantLabel?: string, quantity?: number, openDrawer?: boolean) => void;
  updateCartQty: (productId: string, variantLabel: string, quantity: number) => void;
  removeFromCart: (productId: string, variantLabel: string) => void;
  clearCart: () => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  wishlistIds: string[];
  toggleWishlist: (product: Product) => Promise<void>;
  recentlyViewed: Product[];
  recordViewed: (product: Product) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const GUEST_CART_KEY = 'osmskart_guest_cart_v1';
const RECENTLY_VIEWED_KEY = 'osmskart_recent_v1';
const GUEST_WISHLIST_KEY = 'osmskart_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_WISHLIST_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem(RECENTLY_VIEWED_KEY);
      return saved ? (JSON.parse(saved) as Product[]) : [];
    } catch {
      return [];
    }
  });

  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (text: string, type: 'success' | 'error' | 'info' = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const navigate = useCallback((to: string) => {
    if (to !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [cats, brs, prods, bans, sets] = await Promise.all([
        apiFetch<Category[]>('/api/categories'),
        apiFetch<Brand[]>('/api/brands'),
        apiFetch<Product[]>('/api/products'),
        apiFetch<Banner[]>('/api/banners'),
        apiFetch<StoreSettings>('/api/settings'),
      ]);
      setCategories(cats);
      setBrands(brs);
      setProducts(prods);
      setBanners(bans);
      setSettings(sets);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load store catalog.', 'error');
    } finally {
      setCatalogLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const syncServerCart = useCallback(async (items: CartItem[], currentUser: User | null) => {
    if (!currentUser) {
      try {
        localStorage.setItem(
          GUEST_CART_KEY,
          JSON.stringify(items.map((i) => ({ productId: i.productId, variantLabel: i.variantLabel, quantity: i.quantity })))
        );
      } catch {
        // ignore storage quota errors
      }
      return;
    }
    try {
      await apiFetch('/api/cart', {
        method: 'PUT',
        body: JSON.stringify({
          items: items.map((i) => ({
            productId: i.productId,
            variantLabel: i.variantLabel,
            quantity: i.quantity,
          })),
        }),
      });
    } catch {
      // ignore transient background cart sync error
    }
  }, []);

  const hydrateUserSession = useCallback(
    async (loggedUser: User) => {
      try {
        const [serverCartRes, wishRes] = await Promise.all([
          apiFetch<{ items: CartItem[] }>('/api/cart'),
          apiFetch<Product[]>('/api/wishlist'),
        ]);
        const merged = [...serverCartRes.items];
        setCart((guestCart) => {
          for (const gi of guestCart) {
            const idx = merged.findIndex(
              (si) => si.productId === gi.productId && si.variantLabel === gi.variantLabel
            );
            if (idx >= 0) {
              merged[idx] = { ...merged[idx], quantity: Math.min(20, merged[idx].quantity + gi.quantity) };
            } else {
              merged.push(gi);
            }
          }
          void syncServerCart(merged, loggedUser);
          localStorage.removeItem(GUEST_CART_KEY);
          return merged;
        });
        setWishlistIds(wishRes.map((p) => p.id));
      } catch {
        // ignore
      }
    },
    [syncServerCart]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      setAuthLoading(true);
      try {
        const res = await apiFetch<{ token: string; user: User }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setAuthToken(res.token);
        setUser(res.user);
        await hydrateUserSession(res.user);
        notify(`Welcome back, ${res.user.name}.`, 'success');
        return res.user;
      } finally {
        setAuthLoading(false);
      }
    },
    [hydrateUserSession, notify]
  );

  const register = useCallback(
    async (name: string, email: string, phone: string, password: string) => {
      setAuthLoading(true);
      try {
        const res = await apiFetch<{ token: string; user: User }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, phone, password }),
        });
        setAuthToken(res.token);
        setUser(res.user);
        await hydrateUserSession(res.user);
        notify(`Account created. Welcome to OSMSKART, ${res.user.name}.`, 'success');
        return res.user;
      } finally {
        setAuthLoading(false);
      }
    },
    [hydrateUserSession, notify]
  );

  const setAdminSession = useCallback(
    (token: string, adminUser: User) => {
      setAuthToken(token);
      setUser(adminUser);
      void hydrateUserSession(adminUser);
    },
    [hydrateUserSession]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setCart([]);
    setWishlistIds([]);
    notify('Signed out safely.', 'info');
  }, [notify]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch<{ user: User }>('/api/auth/me');
      setUser(res.user);
    } catch {
      // ignore
    }
  }, []);

  // Hydrate product details onto guest cart once products load
  const hydratedCart = cart.map((item) => ({
    ...item,
    product: item.product || products.find((p) => p.id === item.productId),
  }));

  const addToCart = useCallback(
    (product: Product, variantLabel?: string, quantity = 1, openDrawer = true) => {
      if (product.stockQty <= 0) {
        notify(`${product.name} is currently out of stock.`, 'error');
        return;
      }
      const chosenVariant =
        variantLabel ||
        (product.variants.length > 0
          ? product.variants.map((v) => v.options[0]).join(' / ')
          : 'Standard');

      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.variantLabel === chosenVariant
        );
        const next = [...prev];
        if (idx >= 0) {
          const updatedQty = Math.min(product.stockQty, next[idx].quantity + quantity);
          next[idx] = { ...next[idx], quantity: updatedQty, product };
        } else {
          next.push({
            productId: product.id,
            variantLabel: chosenVariant,
            quantity: Math.min(product.stockQty, quantity),
            product,
          });
        }
        void syncServerCart(next, user);
        return next;
      });
      notify(`Added ${product.name} to bag.`, 'success');
      if (openDrawer) setCartDrawerOpen(true);
    },
    [notify, syncServerCart, user]
  );

  const updateCartQty = useCallback(
    (productId: string, variantLabel: string, quantity: number) => {
      setCart((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((i) => !(i.productId === productId && i.variantLabel === variantLabel))
            : prev.map((i) =>
                i.productId === productId && i.variantLabel === variantLabel
                  ? { ...i, quantity: Math.min(i.product?.stockQty || 50, quantity) }
                  : i
              );
        void syncServerCart(next, user);
        return next;
      });
    },
    [syncServerCart, user]
  );

  const removeFromCart = useCallback(
    (productId: string, variantLabel: string) => {
      setCart((prev) => {
        const next = prev.filter((i) => !(i.productId === productId && i.variantLabel === variantLabel));
        void syncServerCart(next, user);
        return next;
      });
    },
    [syncServerCart, user]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    void syncServerCart([], user);
  }, [syncServerCart, user]);

  const toggleWishlist = useCallback(
    async (product: Product) => {
      if (user) {
        try {
          const res = await apiFetch<{ wishlisted: boolean }>(`/api/wishlist/${product.id}`, {
            method: 'POST',
          });
          setWishlistIds((prev) =>
            res.wishlisted ? [...new Set([...prev, product.id])] : prev.filter((id) => id !== product.id)
          );
          notify(res.wishlisted ? `Saved ${product.name} to wishlist.` : `Removed from wishlist.`, 'info');
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Unable to update wishlist.', 'error');
        }
      } else {
        setWishlistIds((prev) => {
          const exists = prev.includes(product.id);
          const next = exists ? prev.filter((id) => id !== product.id) : [...prev, product.id];
          localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
          notify(exists ? 'Removed from wishlist.' : `Saved ${product.name} to wishlist.`, 'info');
          return next;
        });
      }
    },
    [notify, user]
  );

  const recordViewed = useCallback((product: Product) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      const next = [product, ...filtered].slice(0, 6);
      try {
        localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const cartCount = hydratedCart.reduce((acc, i) => acc + i.quantity, 0);
  const cartSubtotal = hydratedCart.reduce(
    (acc, i) => acc + (i.product?.sellingPrice || 0) * i.quantity,
    0
  );

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        user,
        authLoading,
        login,
        register,
        setAdminSession,
        logout,
        refreshUser,
        categories,
        brands,
        products,
        banners,
        settings,
        catalogLoading,
        refreshCatalog,
        cart: hydratedCart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        cartDrawerOpen,
        setCartDrawerOpen,
        wishlistIds,
        toggleWishlist,
        recentlyViewed,
        recordViewed,
        globalSearch,
        setGlobalSearch,
        notify,
        toasts,
        dismissToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
