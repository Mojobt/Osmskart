import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/api';
import { ProductVisual } from './ProductVisual';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQty,
    removeFromCart,
    navigate,
    settings,
  } = useStore();

  if (!cartDrawerOpen) return null;

  const freeThreshold = settings?.freeShippingThreshold || 1999;
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);
  const progressPct = Math.min(100, Math.round((cartSubtotal / freeThreshold) * 100));

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={() => setCartDrawerOpen(false)}
      />
      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 z-10">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-slate-900" />
            <h2 className="font-display text-base font-bold text-slate-900">
              Shopping Bag <span className="font-mono text-slate-500 font-medium">({cartCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartDrawerOpen(false)}
            aria-label="Close bag drawer"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-5 py-3 bg-slate-50 border-b border-slate-200">
            <p className="text-xs text-slate-700 mb-1.5">
              {remainingForFree === 0
                ? 'Your order qualifies for complimentary express shipping.'
                : `Add ${formatINR(remainingForFree)} more for complimentary express shipping.`}
            </p>
            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4 divide-y divide-slate-100">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="w-10 h-10 text-slate-300 mb-3" />
              <p className="font-display text-base font-semibold text-slate-900">Your bag is empty</p>
              <p className="text-sm text-slate-500 mt-1 max-w-xs">
                Explore curated electronics, mechanical keyboards, and minimalist homeware.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/shop');
                }}
                className="mt-5 px-5 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Browse Storefront
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const p = item.product;
              if (!p) return null;
              return (
                <div key={`${item.productId}-${item.variantLabel}`} className="py-4 flex gap-3.5">
                  <div
                    onClick={() => {
                      setCartDrawerOpen(false);
                      navigate(`/product/${p.slug}`);
                    }}
                    className="w-20 h-20 rounded-lg overflow-hidden bg-zinc-100 border border-slate-200 shrink-0 cursor-pointer"
                  >
                    <ProductVisual src={p.images[0] || ''} alt={p.name} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 truncate">{p.name}</h3>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.variantLabel)}
                        aria-label={`Remove ${p.name}`}
                        className="text-slate-400 hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{item.variantLabel}</p>
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-slate-200 rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.variantLabel, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-slate-600 hover:text-slate-900"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-mono font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.productId, item.variantLabel, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-slate-600 hover:text-slate-900"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatINR(p.sellingPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Coupons, GST invoice details, and PIN-code delivery options are applied at checkout.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/cart');
                }}
                className="px-4 py-2.5 text-sm font-semibold border border-slate-300 bg-white text-slate-800 rounded-lg hover:bg-slate-50"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartDrawerOpen(false);
                  navigate('/checkout');
                }}
                className="px-4 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
