import React, { useState } from 'react';
import { ArrowRight, Check, Search, ShieldCheck, Star, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';
import { ProductVisual } from '../components/ProductVisual';

type CollectionTab = 'featured' | 'best_sellers' | 'trending' | 'new_arrivals';

export function HomePage() {
  const { products, categories, banners, navigate, setGlobalSearch, catalogLoading } = useStore();
  const [heroQuery, setHeroQuery] = useState('');
  const [activeTab, setActiveTab] = useState<CollectionTab>('featured');

  const heroBanner = banners.find((b) => b.placement === 'hero');
  const topCategories = categories.filter((c) => !c.parentId).slice(0, 5);

  const filteredProducts = products
    .filter((p) => {
      if (activeTab === 'featured') return p.isFeatured;
      if (activeTab === 'best_sellers') return p.isBestSeller;
      if (activeTab === 'trending') return p.isTrending;
      return p.isNewArrival;
    })
    .slice(0, 8);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalSearch(heroQuery);
    navigate(`/shop${heroQuery.trim() ? `?q=${encodeURIComponent(heroQuery.trim())}` : ''}`);
  };

  const testimonials = [
    {
      name: 'Rohan Deshmukh',
      role: 'Product Designer · Bengaluru',
      quote: 'Ordered the Sonicora ANC headphones and Keycraft CNC-75 together. Delivered in 24 hours with a clean GST invoice and zero packaging waste.',
    },
    {
      name: 'Priya Krishnan',
      role: 'Staff Engineer · Mumbai',
      quote: 'Every spec listed on OSMSKART matches what arrives in the box. Live Razorpay confirmation and BlueDart tracking worked seamlessly.',
    },
    {
      name: 'Kavya Menon',
      role: 'Architectural Consultant · Kochi',
      quote: 'The BrewForm PID kettle holds exact pour-over temperature without overshoot. Easily our most used studio appliance.',
    },
  ];

  return (
    <main>
      {/* Hero Split Showcase */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center gap-6">
            <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
              <span>OSMSKART Flagship Store</span>
              <span aria-hidden="true">·</span>
              <span>Pan-India Express Dispatch</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
              {heroBanner?.title || 'Precision Objects for Everyday Focus'}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-xl">
              {heroBanner?.subtitle ||
                'Curated wireless acoustics, CNC mechanical keyboards, sapphire wearables, and thermal brew essentials crafted for modern work and home.'}
            </p>

            <form onSubmit={handleHeroSearch} className="flex items-center gap-2 max-w-lg">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search headphones, keyboards, watches..."
                  className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-3 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap"
              >
                Search
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/categories')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold border border-slate-300 bg-white text-slate-800 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Browse Categories
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Free delivery ₹1,999+</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Verified Razorpay & COD</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-blue-600 shrink-0" />
                <span>14-day easy returns</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 bg-zinc-100">
              <ProductVisual
                src={heroBanner?.imageUrl || '/src/assets/images/hero_osmskart_flagship_1797174474081.jpg'}
                alt="OSMSKART curated everyday electronics and homeware collection"
                className="lg:h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Categories Directory Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Shop by Category</h2>
            <p className="text-sm text-slate-500 mt-1">Five focused departments engineered for work, travel, and home.</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            All categories
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {topCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/category/${cat.slug}`)}
              className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-blue-500 transition-colors"
            >
              <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
                <ProductVisual
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-3.5">
                <div className="font-display text-sm font-semibold text-slate-900 truncate">{cat.name}</div>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {cat.productCount || 0} products
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Curated Collection Grid with Segment Tabs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 border-t border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Curated Releases</h2>
            <p className="text-sm text-slate-500 mt-1">
              Use code <span className="font-mono font-semibold text-slate-800">WELCOME10</span> at checkout for 10% off orders above ₹999.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto overflow-x-auto max-w-full">
            {(
              [
                ['featured', 'Featured'],
                ['best_sellers', 'Best Sellers'],
                ['trending', 'Trending'],
                ['new_arrivals', 'New Arrivals'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {catalogLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 bg-slate-100 rounded-xl animate-pulse border border-slate-200" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold border border-slate-300 bg-white text-slate-900 rounded-lg hover:bg-slate-50"
          >
            <span>View Full Catalog ({products.length} items)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Customer Proof & Testimonials */}
      <section className="bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">Verified Customer Reviews</h2>
              <p className="text-sm text-slate-500 mt-1">
                4.8/5 average rating across verified orders delivered across India.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/track')}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              Track an existing order
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.name} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1 text-amber-500 mb-3">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <div className="text-sm font-semibold text-slate-900">{t.name}</div>
                  <div className="text-xs text-slate-500">{t.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
