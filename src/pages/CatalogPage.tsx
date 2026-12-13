import { useEffect, useMemo, useState } from 'react';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { ProductVisual } from '../components/ProductVisual';

interface CatalogPageProps {
  mode: 'shop' | 'categories' | 'category';
  categorySlug?: string;
}

export function CatalogPage({ mode, categorySlug }: CatalogPageProps) {
  const { products, categories, brands, route, navigate, globalSearch, setGlobalSearch, recentlyViewed } = useStore();

  const searchParams = new URLSearchParams(route.split('?')[1] || '');
  const initialQuery = searchParams.get('q') || globalSearch || '';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [maxPrice, setMaxPrice] = useState<number>(30000);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onlyNew, setOnlyNew] = useState(false);
  const [onlyBestSeller, setOnlyBestSeller] = useState(false);
  const [sortBy, setSortBy] = useState<string>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    if (categorySlug) {
      const matched = categories.find((c) => c.slug === categorySlug || c.id === categorySlug);
      if (matched) setSelectedCategory(matched.id);
    } else if (mode === 'shop') {
      setSelectedCategory('all');
    }
  }, [categorySlug, categories, mode]);

  useEffect(() => {
    const sp = new URLSearchParams(route.split('?')[1] || '');
    const qParam = sp.get('q');
    if (qParam !== null) {
      setQuery(qParam);
      setGlobalSearch(qParam);
    }
  }, [route, setGlobalSearch]);

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);
  const topCategories = categories.filter((c) => !c.parentId);
  const subCategories = categories.filter((c) => c.parentId === selectedCategory);

  const filtered = useMemo(() => {
    const childIds = categories.filter((c) => c.parentId === selectedCategory).map((c) => c.id);
    const list = products.filter((p) => {
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.brandName || '').toLowerCase().includes(q) ||
          (p.categoryName || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      if (selectedCategory !== 'all') {
        if (p.categoryId !== selectedCategory && !childIds.includes(p.categoryId)) return false;
      }
      if (selectedBrand !== 'all' && p.brandId !== selectedBrand) return false;
      if (p.sellingPrice > maxPrice) return false;
      if (minRating > 0 && p.ratingAvg < minRating) return false;
      if (inStockOnly && p.stockQty <= 0) return false;
      if (onlyNew && !p.isNewArrival) return false;
      if (onlyBestSeller && !p.isBestSeller) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'price_asc':
          return a.sellingPrice - b.sellingPrice;
        case 'price_desc':
          return b.sellingPrice - a.sellingPrice;
        case 'newest':
          return b.createdAt.localeCompare(a.createdAt);
        case 'popular':
          return Number(b.isBestSeller) - Number(a.isBestSeller) || b.reviewCount - a.reviewCount;
        case 'rating':
          return b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount;
        default:
          return Number(b.isFeatured) - Number(a.isFeatured);
      }
    });
  }, [
    categories,
    inStockOnly,
    maxPrice,
    minRating,
    onlyBestSeller,
    onlyNew,
    products,
    query,
    selectedBrand,
    selectedCategory,
    sortBy,
  ]);

  const resetFilters = () => {
    setQuery('');
    setGlobalSearch('');
    setSelectedCategory('all');
    setSelectedBrand('all');
    setMaxPrice(30000);
    setMinRating(0);
    setInStockOnly(false);
    setOnlyNew(false);
    setOnlyBestSeller(false);
    setSortBy('featured');
  };

  if (mode === 'categories') {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">All Categories</h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse departments and specialized subcategories across the OSMSKART catalog.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {topCategories.map((cat) => {
            const subs = categories.filter((c) => c.parentId === cat.id);
            return (
              <div
                key={cat.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div
                    onClick={() => navigate(`/category/${cat.slug}`)}
                    className="aspect-[16/9] bg-zinc-100 cursor-pointer overflow-hidden"
                  >
                    <ProductVisual src={cat.imageUrl} alt={cat.name} className="hover:scale-105 transition-transform duration-300" />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-slate-900">{cat.name}</h2>
                      <span className="text-xs font-mono text-slate-500 tabular-nums">{cat.productCount || 0} items</span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1.5">{cat.description}</p>
                    {subs.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                        {subs.map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => navigate(`/category/${sub.slug}`)}
                            className="text-xs font-medium text-blue-600 hover:underline"
                          >
                            {sub.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => navigate(`/category/${cat.slug}`)}
                    className="w-full py-2.5 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
                  >
                    Explore {cat.name}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Category Header Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 mb-1">
            Storefront · {activeCategoryObj ? activeCategoryObj.name : 'Complete Catalog'}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {activeCategoryObj ? activeCategoryObj.name : 'All Products'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {activeCategoryObj?.description || 'Browse every curated device, desk instrument, and home essential in stock.'}
          </p>
          {subCategories.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {subCategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedCategory(sub.id)}
                  className="px-3 py-1 text-xs font-semibold bg-white border border-slate-200 rounded-md hover:border-blue-500 text-slate-700"
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="text-xs font-mono text-slate-600 tabular-nums shrink-0">
          Showing {filtered.length} of {products.length} products
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by product name, SKU, or brand..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-800"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
            className="px-3.5 py-2.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="newest">Newest First</option>
            <option value="popular">Popularity</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filter Sidebar */}
        <aside className={`lg:col-span-3 space-y-6 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
                <Filter className="w-4 h-4" />
                <span>Filters</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.parentId ? `— ${c.name}` : c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Brand</label>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Brands</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-2">
                <span>Max Price</span>
                <span className="font-mono tabular-nums">₹{maxPrice.toLocaleString('en-IN')}</span>
              </div>
              <input
                type="range"
                min={1000}
                max={30000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Minimum Rating</label>
              <div className="flex gap-1.5">
                {[0, 4, 4.5].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setMinRating(r)}
                    className={`flex-1 py-1.5 text-xs font-semibold rounded-md border ${
                      minRating === r
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {r === 0 ? 'All' : `${r}★+`}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span className="text-slate-700">In stock only</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyNew}
                  onChange={(e) => setOnlyNew(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span className="text-slate-700">New arrivals</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyBestSeller}
                  onChange={(e) => setOnlyBestSeller(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                <span className="text-slate-700">Best sellers</span>
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {filtered.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
              <p className="font-display text-lg font-bold text-slate-900">No matching products found</p>
              <p className="text-sm text-slate-500 mt-1">Try broadening your price ceiling or clearing active filters.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-5 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="mt-14 pt-10 border-t border-slate-200">
          <h2 className="font-display text-xl font-bold text-slate-900 mb-5">Recently Viewed</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {recentlyViewed.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/product/${item.slug}`)}
                className="text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-blue-500 transition-colors"
              >
                <div className="aspect-[4/3] bg-zinc-100">
                  <ProductVisual src={item.images[0] || ''} alt={item.name} />
                </div>
                <div className="p-2.5">
                  <div className="text-xs font-semibold text-slate-900 truncate">{item.name}</div>
                  <div className="text-xs font-mono text-slate-600 mt-0.5 tabular-nums">
                    ₹{item.sellingPrice.toLocaleString('en-IN')}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
