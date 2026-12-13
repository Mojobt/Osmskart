import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Heart,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch, formatDateTime, formatINR } from '../lib/api';
import type { Product, Review } from '../types';
import { ProductVisual } from '../components/ProductVisual';
import { ProductCard } from '../components/ProductCard';

interface ProductDetailPageProps {
  idOrSlug: string;
}

export function ProductDetailPage({ idOrSlug }: ProductDetailPageProps) {
  const { navigate, addToCart, wishlistIds, toggleWishlist, user, notify, recordViewed } = useStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'reviews' | 'shipping'>('specs');

  // PIN checker
  const [pinCode, setPinCode] = useState('560038');
  const [pinResult, setPinResult] = useState<{
    serviceable: boolean;
    shippingCharge: number;
    estimatedDays: string;
    codAvailable: boolean;
    city?: string;
  } | null>(null);

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setActiveImageIdx(0);
    setQty(1);
    apiFetch<{ product: Product; reviews: Review[]; relatedProducts: Product[] }>(`/api/products/${idOrSlug}`)
      .then((res) => {
        if (cancelled) return;
        setProduct(res.product);
        setReviews(res.reviews);
        setRelated(res.relatedProducts);
        const defaults: Record<string, string> = {};
        for (const v of res.product.variants) {
          if (v.options.length > 0) defaults[v.name] = v.options[0];
        }
        setSelectedVariants(defaults);
        recordViewed(res.product);
      })
      .catch(() => {
        if (!cancelled) setProduct(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [idOrSlug, recordViewed]);

  const checkPin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{
        serviceable: boolean;
        shippingCharge: number;
        estimatedDays: string;
        codAvailable: boolean;
        city?: string;
      }>(`/api/shipping/check/${pinCode}`);
      setPinResult(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Enter a valid 6-digit PIN code.', 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setRevSubmitting(true);
    try {
      const newRev = await apiFetch<Review>(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: revRating, title: revTitle, comment: revComment }),
      });
      setReviews((prev) => [newRev, ...prev]);
      setRevTitle('');
      setRevComment('');
      notify('Thank you! Your review has been published.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setRevSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 h-96 bg-slate-100 rounded-2xl animate-pulse" />
          <div className="lg:col-span-6 h-96 bg-slate-100 rounded-2xl animate-pulse" />
        </div>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Product Not Found</h1>
        <p className="text-sm text-slate-500 mt-2">The product you requested may have been moved or discontinued.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg"
        >
          Back to Catalog
        </button>
      </main>
    );
  }

  const isWishlisted = wishlistIds.includes(product.id);
  const variantLabel =
    Object.values(selectedVariants).length > 0 ? Object.values(selectedVariants).join(' / ') : 'Standard';
  const outOfStock = product.stockQty <= 0;
  const bundlePartner = related[0];

  const handleAddBundle = () => {
    addToCart(product, variantLabel, 1, false);
    if (bundlePartner && bundlePartner.stockQty > 0) {
      addToCart(bundlePartner, undefined, 1, true);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 lg:pb-12">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-6 overflow-x-auto whitespace-nowrap">
        <button type="button" onClick={() => navigate('/')} className="hover:text-slate-900">Home</button>
        <ChevronRight className="w-3.5 h-3.5" />
        <button type="button" onClick={() => navigate('/shop')} className="hover:text-slate-900">Shop</button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-slate-900 font-medium truncate">{product.name}</span>
      </nav>

      {/* Main PDP Contiguous Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-zinc-100 border border-slate-200">
            <ProductVisual src={product.images[activeImageIdx] || product.images[0] || ''} alt={product.name} />
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors bg-zinc-100 ${
                    activeImageIdx === idx ? 'border-blue-600' : 'border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <ProductVisual src={img} alt={`${product.name} view ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
              <span className="font-semibold text-slate-700">{product.brandName}</span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">SKU {product.sku}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 mt-3">
              <div className="flex items-center gap-1 text-amber-500">
                <Star className="w-4 h-4 fill-current" />
                <span className="text-sm font-bold text-slate-900 tabular-nums">{product.ratingAvg.toFixed(1)}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('reviews')}
                className="text-xs font-medium text-blue-600 hover:underline tabular-nums"
              >
                {reviews.length} customer reviews
              </button>
              <span className="text-slate-300">|</span>
              <span
                className={`text-xs font-semibold ${
                  outOfStock
                    ? 'text-red-600'
                    : product.stockQty <= product.lowStockThreshold
                    ? 'text-orange-600'
                    : 'text-emerald-700'
                }`}
              >
                {outOfStock ? 'Out of Stock' : `${product.stockQty} units in stock`}
              </span>
            </div>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                {formatINR(product.sellingPrice)}
              </span>
              {product.regularPrice > product.sellingPrice && (
                <>
                  <span className="font-mono text-base text-slate-400 line-through tabular-nums">
                    {formatINR(product.regularPrice)}
                  </span>
                  <span className="text-sm font-bold text-orange-600 tabular-nums">
                    Save {product.discountPercent}% ({formatINR(product.regularPrice - product.sellingPrice)})
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1">Inclusive of all taxes (18% GST invoice included)</p>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{product.description}</p>

          {/* Variants */}
          {product.variants.length > 0 && (
            <div className="space-y-4 pt-2">
              {product.variants.map((variant) => (
                <div key={variant.name}>
                  <div className="text-xs font-semibold text-slate-700 mb-2">
                    {variant.name}: <span className="text-slate-900">{selectedVariants[variant.name]}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {variant.options.map((opt) => {
                      const active = selectedVariants[variant.name] === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setSelectedVariants((prev) => ({ ...prev, [variant.name]: opt }))}
                          className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                            active
                              ? 'bg-slate-900 border-slate-900 text-white'
                              : 'bg-white border-slate-300 text-slate-700 hover:border-slate-500'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-slate-300 rounded-lg bg-white">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="p-3 text-slate-600 hover:text-slate-900"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-mono font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(product.stockQty || 1, q + 1))}
                aria-label="Increase quantity"
                className="p-3 text-slate-600 hover:text-slate-900"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => addToCart(product, variantLabel, qty, true)}
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold border border-slate-300 bg-white text-slate-900 rounded-lg hover:bg-slate-50 disabled:opacity-40"
            >
              <ShoppingBag className="w-4 h-4" />
              Add to Cart
            </button>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                addToCart(product, variantLabel, qty, false);
                navigate('/checkout');
              }}
              className="flex-1 min-w-[140px] inline-flex items-center justify-center px-5 py-3 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40"
            >
              Buy Now
            </button>

            <button
              type="button"
              onClick={() => void toggleWishlist(product)}
              aria-label="Toggle wishlist"
              className={`p-3 rounded-lg border transition-colors ${
                isWishlisted
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Delivery PIN Check */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <MapPin className="w-4 h-4 text-blue-600" />
              <span>Check Delivery Availability & COD</span>
            </div>
            <form onSubmit={checkPin} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit PIN"
                className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
              >
                Check
              </button>
            </form>
            {pinResult && (
              <div className="text-xs text-slate-700 flex items-start gap-2 pt-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">
                    {pinResult.city ? `${pinResult.city}: ` : ''}Estimated delivery in {pinResult.estimatedDays}
                  </span>
                  {' · '}
                  <span>{pinResult.codAvailable ? 'COD & Online Payment available' : 'Prepaid online payment only'}</span>
                </div>
              </div>
            )}
          </div>

          {/* Guarantees */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600 pt-1">
            <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <Truck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Insured Express Dispatch</span>
            </div>
            <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <RefreshCw className="w-4 h-4 text-blue-600 shrink-0" />
              <span>14-Day Hassle-Free Returns</span>
            </div>
            <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border border-slate-200">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Official Warranty & GST</span>
            </div>
          </div>
        </div>
      </div>

      {/* Frequently Bought Together */}
      {bundlePartner && (
        <section className="mt-12 bg-slate-50 border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-slate-900 mb-4">Frequently Bought Together</h2>
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-3 bg-white p-3 rounded-lg border border-slate-200">
                <div className="w-14 h-14 rounded overflow-hidden bg-zinc-100 shrink-0">
                  <ProductVisual src={product.images[0] || ''} alt={product.name} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">{product.name}</div>
                  <div className="text-xs font-mono text-slate-600">{formatINR(product.sellingPrice)}</div>
                </div>
              </div>
              <span className="text-lg font-bold text-slate-400">+</span>
              <div
                onClick={() => navigate(`/product/${bundlePartner.slug}`)}
                className="flex items-center gap-3 bg-white p-3 rounded-lg border border-slate-200 cursor-pointer hover:border-blue-500"
              >
                <div className="w-14 h-14 rounded overflow-hidden bg-zinc-100 shrink-0">
                  <ProductVisual src={bundlePartner.images[0] || ''} alt={bundlePartner.name} />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-900">{bundlePartner.name}</div>
                  <div className="text-xs font-mono text-slate-600">{formatINR(bundlePartner.sellingPrice)}</div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right">
                <div className="text-xs text-slate-500">Bundle Total</div>
                <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {formatINR(product.sellingPrice + bundlePartner.sellingPrice)}
                </div>
              </div>
              <button
                type="button"
                onClick={handleAddBundle}
                className="px-5 py-2.5 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap"
              >
                Add Both to Bag
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Details / Reviews / Shipping Tabs */}
      <section className="mt-12 border-t border-slate-200 pt-8">
        <div className="flex items-center gap-6 border-b border-slate-200 mb-6 overflow-x-auto">
          {(
            [
              ['specs', 'Technical Specifications'],
              ['reviews', `Customer Reviews (${reviews.length})`],
              ['shipping', 'Shipping & Returns'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                activeTab === key
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'specs' && (
          <div className="max-w-3xl border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-200">
                {product.specs.map((s) => (
                  <tr key={s.label} className="bg-white">
                    <td className="px-4 py-3 font-medium text-slate-600 w-1/3 bg-slate-50">{s.label}</td>
                    <td className="px-4 py-3 text-slate-900">{s.value}</td>
                  </tr>
                ))}
                <tr className="bg-white">
                  <td className="px-4 py-3 font-medium text-slate-600 bg-slate-50">Barcode / EAN</td>
                  <td className="px-4 py-3 font-mono text-slate-900">{product.barcode || '—'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">No reviews yet. Be the first to review this product.</p>
              ) : (
                reviews.map((r) => (
                  <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{r.userName}</span>
                        {r.verifiedPurchase && (
                          <span className="text-xs font-medium text-emerald-700">· Verified Buyer</span>
                        )}
                      </div>
                      <span className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-1 text-amber-500 mb-2">
                      {Array.from({ length: r.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900">{r.title}</h4>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{r.comment}</p>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
                <h3 className="font-display text-base font-bold text-slate-900 mb-3">Write a Review</h3>
                {!user ? (
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600">Sign in to share your verified experience with this product.</p>
                    <button
                      type="button"
                      onClick={() => navigate('/account')}
                      className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg"
                    >
                      Sign In to Review
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Rating</label>
                      <select
                        value={revRating}
                        onChange={(e) => setRevRating(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      >
                        <option value={5}>5 Stars — Excellent</option>
                        <option value={4}>4 Stars — Very Good</option>
                        <option value={3}>3 Stars — Average</option>
                        <option value={2}>2 Stars — Fair</option>
                        <option value={1}>1 Star — Poor</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                      <input
                        type="text"
                        required
                        value={revTitle}
                        onChange={(e) => setRevTitle(e.target.value)}
                        placeholder="Summary of your experience"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Review</label>
                      <textarea
                        rows={3}
                        required
                        value={revComment}
                        onChange={(e) => setRevComment(e.target.value)}
                        placeholder="How does it perform day-to-day?"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={revSubmitting}
                      className="w-full py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {revSubmitting ? 'Publishing...' : 'Publish Review'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'shipping' && (
          <div className="max-w-3xl space-y-4 text-sm text-slate-700 leading-relaxed">
            <p>
              <strong>Dispatch & Transit:</strong> In-stock items ship within 24 business hours from our Bengaluru fulfillment center via BlueDart Express, Delhivery Air, or XpressBees. Complimentary express shipping applies automatically on orders ₹1,999 and above.
            </p>
            <p>
              <strong>Returns & Refunds:</strong> Eligible unused items in original packaging may be returned within 14 days of delivery. Prepaid Razorpay refunds settle back to the original payment instrument within 5–7 business days.
            </p>
          </div>
        )}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-14 pt-10 border-t border-slate-200">
          <h2 className="font-display text-2xl font-bold text-slate-900 mb-6">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
