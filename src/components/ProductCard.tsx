import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/api';
import type { Product } from '../types';
import { ProductVisual } from './ProductVisual';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, addToCart, wishlistIds, toggleWishlist } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const outOfStock = product.stockQty <= 0;
  const lowStock = product.stockQty > 0 && product.stockQty <= product.lowStockThreshold;

  const handleBuyNow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    addToCart(product, undefined, 1, false);
    navigate('/checkout');
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, undefined, 1, true);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    void toggleWishlist(product);
  };

  return (
    <article
      onClick={() => navigate(`/product/${product.slug}`)}
      className="group cursor-pointer flex flex-col bg-white border border-slate-200 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full bg-zinc-100 overflow-hidden">
        <ProductVisual
          src={product.images[0] || ''}
          alt={product.name}
          className="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center border transition-colors ${
            isWishlisted
              ? 'bg-slate-900 border-slate-900 text-white'
              : 'bg-white/95 border-slate-200 text-slate-600 hover:text-slate-900'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
            <span className="truncate">
              {product.brandName || 'OSMSKART'} · {product.categoryName || 'Essentials'}
            </span>
            <span
              className={`shrink-0 font-medium ${
                outOfStock
                  ? 'text-red-600'
                  : lowStock
                  ? 'text-orange-600'
                  : 'text-emerald-700'
              }`}
            >
              {outOfStock ? 'Out of Stock' : lowStock ? `Only ${product.stockQty} left` : 'In Stock'}
            </span>
          </div>

          <h3 className="font-display text-base font-semibold text-slate-900 leading-snug line-clamp-2">
            {product.name}
          </h3>

          <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-600">
            <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span className="font-medium text-slate-800 tabular-nums">{product.ratingAvg.toFixed(1)}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500 tabular-nums">{product.reviewCount} reviews</span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <div className="flex items-baseline gap-2 mb-3">
            <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
              {formatINR(product.sellingPrice)}
            </span>
            {product.regularPrice > product.sellingPrice && (
              <>
                <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                  {formatINR(product.regularPrice)}
                </span>
                <span className="text-xs font-semibold text-orange-600 tabular-nums">
                  {product.discountPercent}% off
                </span>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-800 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              Add to Cart
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="flex items-center justify-center px-3 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              Buy Now
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
