import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  X,
  Star,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { readCache, writeCache } from '../utils/apiCache';
import { formatINR } from '../utils/formatters';

const SORT_OPTIONS = [
  { value: 'popularity', label: 'Popularity' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest First' },
  { value: 'rating_desc', label: 'Highest Rated' },
  { value: 'best_selling', label: 'Best Selling' },
  { value: 'discount_desc', label: 'Biggest Discount' },
];

const CONNECTIVITY_OPTIONS = ['Wired', 'Wireless', 'Bluetooth', 'USB'];
const DISCOUNT_OPTIONS = [10, 20, 30];
const DEFAULT_MAX_PRICE = 350000;
const PAGE_SIZE = 18;

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [products, setProducts] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);

  // Active filter state (initialized from URL params)
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedCategories, setSelectedCategories] = useState(
    searchParams.get('category') ? searchParams.get('category').split(',') : []
  );
  const [selectedBrands, setSelectedBrands] = useState(
    searchParams.get('brand') ? searchParams.get('brand').split(',') : []
  );
  const [minPrice, setMinPrice] = useState(Number(searchParams.get('minPrice') || 0));
  const [maxPrice, setMaxPrice] = useState(Number(searchParams.get('maxPrice') || DEFAULT_MAX_PRICE));
  const [minRating, setMinRating] = useState(Number(searchParams.get('minRating') || 0));
  const [inStockOnly, setInStockOnly] = useState(searchParams.get('inStock') === 'true');
  const [minDiscount, setMinDiscount] = useState(Number(searchParams.get('minDiscount') || 0));
  const [selectedConnectivity, setSelectedConnectivity] = useState(
    searchParams.get('connectivity') ? searchParams.get('connectivity').split(',') : []
  );
  const [sort, setSort] = useState(searchParams.get('sort') || 'popularity');
  const [page, setPage] = useState(Number(searchParams.get('page') || 0));

  // Sync URL query changes (e.g., clicking navbar search or home category)
  useEffect(() => {
    setSearch(searchParams.get('search') || '');
    setSelectedCategories(
      searchParams.get('category') ? searchParams.get('category').split(',').filter(Boolean) : []
    );
    setSelectedBrands(
      searchParams.get('brand') ? searchParams.get('brand').split(',').filter(Boolean) : []
    );
    setSort(searchParams.get('sort') || 'popularity');
    setPage(Number(searchParams.get('page') || 0));
  }, [searchParams]);

  // Load filter metadata (categories & brands) with instant cache
  useEffect(() => {
    const cachedMeta = readCache('shop_meta');
    if (cachedMeta) {
      setCategories(cachedMeta.categories || []);
      setBrands(cachedMeta.brands || []);
    }
    const loadMeta = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          api.get('/categories'),
          api.get('/brands'),
        ]);
        const nextCats = catRes.data || [];
        const nextBrands = brandRes.data || [];
        setCategories(nextCats);
        setBrands(nextBrands);
        writeCache('shop_meta', { categories: nextCats, brands: nextBrands });
      } catch {
        // fallback handled gracefully
      }
    };
    loadMeta();
  }, []);

  const fetchProducts = useCallback(async () => {
    const params = {
      page,
      size: PAGE_SIZE,
      sort,
    };
    if (search.trim()) params.search = search.trim();
    if (selectedCategories.length) params.category = selectedCategories.join(',');
    if (selectedBrands.length) params.brand = selectedBrands.join(',');
    if (minPrice > 0) params.minPrice = minPrice;
    if (maxPrice < DEFAULT_MAX_PRICE) params.maxPrice = maxPrice;
    if (minRating > 0) params.minRating = minRating;
    if (inStockOnly) params.inStock = true;
    if (minDiscount > 0) params.minDiscount = minDiscount;
    if (selectedConnectivity.length) params.connectivity = selectedConnectivity.join(',');

    const cacheKey = `shop_products:${JSON.stringify(params)}`;
    const cached = readCache(cacheKey);
    if (cached) {
      setProducts(cached.content || []);
      setTotalElements(cached.totalElements || 0);
      setTotalPages(cached.totalPages || 0);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const res = await api.get('/products', { params });
      const payload = {
        content: res.data?.content || [],
        totalElements: res.data?.totalElements || 0,
        totalPages: res.data?.totalPages || 0,
      };
      setProducts(payload.content);
      setTotalElements(payload.totalElements);
      setTotalPages(payload.totalPages);
      writeCache(cacheKey, payload);
    } catch {
      if (!cached) {
        setProducts([]);
        setTotalElements(0);
      }
    } finally {
      setLoading(false);
    }
  }, [
    page,
    sort,
    search,
    selectedCategories,
    selectedBrands,
    minPrice,
    maxPrice,
    minRating,
    inStockOnly,
    minDiscount,
    selectedConnectivity,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const toggleItem = (list, setList, value) => {
    setPage(0);
    setList(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const clearAllFilters = () => {
    setSearch('');
    setSelectedCategories([]);
    setSelectedBrands([]);
    setMinPrice(0);
    setMaxPrice(DEFAULT_MAX_PRICE);
    setMinRating(0);
    setInStockOnly(false);
    setMinDiscount(0);
    setSelectedConnectivity([]);
    setSort('popularity');
    setPage(0);
    setSearchParams({});
  };

  // Active filter tags
  const activeTags = [
    ...selectedCategories.map((c) => ({
      label: `Category: ${c}`,
      remove: () => setSelectedCategories((p) => p.filter((x) => x !== c)),
    })),
    ...selectedBrands.map((b) => ({
      label: `Brand: ${b}`,
      remove: () => setSelectedBrands((p) => p.filter((x) => x !== b)),
    })),
    ...selectedConnectivity.map((cn) => ({
      label: cn,
      remove: () => setSelectedConnectivity((p) => p.filter((x) => x !== cn)),
    })),
    ...(minPrice > 0 || maxPrice < DEFAULT_MAX_PRICE
      ? [
        {
          label: `${formatINR(minPrice)} - ${formatINR(maxPrice)}`,
          remove: () => {
            setMinPrice(0);
            setMaxPrice(DEFAULT_MAX_PRICE);
          },
        },
      ]
      : []),
    ...(minRating > 0
      ? [{ label: `${minRating}★ & above`, remove: () => setMinRating(0) }]
      : []),
    ...(inStockOnly
      ? [{ label: 'In Stock Only', remove: () => setInStockOnly(false) }]
      : []),
    ...(minDiscount > 0
      ? [{ label: `${minDiscount}%+ Off`, remove: () => setMinDiscount(0) }]
      : []),
    ...(search.trim()
      ? [{ label: `Search: "${search.trim()}"`, remove: () => setSearch('') }]
      : []),
  ];

  const FilterPanel = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-playx-text">Filters</h2>
        {activeTags.length > 0 && (
          <button
            onClick={clearAllFilters}
            className="text-xs font-semibold text-playx-primary hover:underline"
          >
            Clear All
          </button>
        )}
      </div>

      {/* Price Range */}
      <div className="border-t border-playx-border/60 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-playx-text">Price Range</h3>
        <div className="mt-3">
          <input
            type="range"
            min={0}
            max={DEFAULT_MAX_PRICE}
            step={1000}
            value={maxPrice}
            onChange={(e) => {
              setPage(0);
              setMaxPrice(Number(e.target.value));
            }}
            className="playx-range w-full"
          />
          <div className="mt-2 flex items-center justify-between text-xs font-medium text-playx-muted">
            <span>{formatINR(minPrice)}</span>
            <span className="font-semibold text-playx-primary">{formatINR(maxPrice)}</span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <input
              type="number"
              min={0}
              max={maxPrice}
              value={minPrice}
              onChange={(e) => {
                setPage(0);
                setMinPrice(Math.max(0, Number(e.target.value)));
              }}
              placeholder="Min"
              className="playx-input py-1.5 px-2.5 text-xs"
            />
            <input
              type="number"
              min={minPrice}
              max={DEFAULT_MAX_PRICE}
              value={maxPrice}
              onChange={(e) => {
                setPage(0);
                setMaxPrice(Number(e.target.value) || DEFAULT_MAX_PRICE);
              }}
              placeholder="Max"
              className="playx-input py-1.5 px-2.5 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Category */}
      <div className="border-t border-playx-border/60 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-playx-text">Category</h3>
        {(() => {
          const allCategoryNames = categories.length
            ? categories.map((c) => c.name)
            : ['Controllers', 'Headsets', 'Keyboards', 'Mice', 'Mouse Pads', 'Gaming Chairs'];
          const visibleCategories = showAllCategories
            ? allCategoryNames
            : allCategoryNames.slice(0, 6);
          const remainingCount = allCategoryNames.length - 6;

          return (
            <>
              <div className="mt-2.5 space-y-2">
                {visibleCategories.map((catName) => (
                  <label
                    key={catName}
                    className="flex cursor-pointer items-center gap-2.5 text-sm text-playx-text hover:text-playx-primary"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(catName)}
                      onChange={() => toggleItem(selectedCategories, setSelectedCategories, catName)}
                      className="h-4 w-4 rounded border-playx-border text-playx-primary focus:ring-playx-primary"
                    />
                    <span>{catName}</span>
                  </label>
                ))}
              </div>
              {remainingCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllCategories((prev) => !prev)}
                  className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-playx-primary hover:underline"
                >
                  {showAllCategories ? (
                    <>
                      View Less <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      View More ({remainingCount} more) <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              )}
            </>
          );
        })()}
      </div>

      {/* Brand */}
      <div className="border-t border-playx-border/60 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-playx-text">Brand</h3>
        {(() => {
          const allBrandNames = brands.length
            ? brands.map((b) => b.name)
            : ['Logitech', 'Razer', 'HyperX', 'Sony', 'Corsair', 'SteelSeries'];
          const visibleBrands = showAllBrands ? allBrandNames : allBrandNames.slice(0, 6);
          const remainingCount = allBrandNames.length - 6;

          return (
            <>
              <div className="mt-2.5 space-y-2">
                {visibleBrands.map((brandName) => (
                  <label
                    key={brandName}
                    className="flex cursor-pointer items-center gap-2.5 text-sm text-playx-text hover:text-playx-primary"
                  >
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brandName)}
                      onChange={() => toggleItem(selectedBrands, setSelectedBrands, brandName)}
                      className="h-4 w-4 rounded border-playx-border text-playx-primary focus:ring-playx-primary"
                    />
                    <span>{brandName}</span>
                  </label>
                ))}
              </div>
              {remainingCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllBrands((prev) => !prev)}
                  className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-playx-primary hover:underline"
                >
                  {showAllBrands ? (
                    <>
                      View Less <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      View More ({remainingCount} more) <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              )}
            </>
          );
        })()}
      </div>

      {/* Connectivity */}
      <div className="border-t border-playx-border/60 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-playx-text">Connectivity</h3>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {CONNECTIVITY_OPTIONS.map((conn) => {
            const active = selectedConnectivity.includes(conn);
            return (
              <button
                key={conn}
                type="button"
                onClick={() => toggleItem(selectedConnectivity, setSelectedConnectivity, conn)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${active
                    ? 'border-playx-primary bg-playx-primary text-white'
                    : 'border-playx-border bg-playx-ice/50 text-playx-text hover:border-playx-primary'
                  }`}
              >
                {conn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer Rating */}
      <div className="border-t border-playx-border/60 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-playx-text">
          Customer Rating
        </h3>
        <div className="mt-2.5 space-y-2">
          {[4, 3].map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-2 text-sm text-playx-text">
              <input
                type="radio"
                name="rating"
                checked={minRating === r}
                onChange={() => {
                  setPage(0);
                  setMinRating(r);
                }}
                className="h-4 w-4 border-playx-border text-playx-primary focus:ring-playx-primary"
              />
              <span className="inline-flex items-center gap-1">
                {r} <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> &amp; above
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Discount */}
      <div className="border-t border-playx-border/60 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-playx-text">Discount</h3>
        <div className="mt-2.5 space-y-2">
          {DISCOUNT_OPTIONS.map((d) => (
            <label key={d} className="flex cursor-pointer items-center gap-2 text-sm text-playx-text">
              <input
                type="radio"
                name="discount"
                checked={minDiscount === d}
                onChange={() => {
                  setPage(0);
                  setMinDiscount(d);
                }}
                className="h-4 w-4 border-playx-border text-playx-primary focus:ring-playx-primary"
              />
              <span>{d}% Off or more</span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="border-t border-playx-border/60 pt-4">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-playx-text">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setPage(0);
              setInStockOnly(e.target.checked);
            }}
            className="h-4 w-4 rounded border-playx-border text-playx-primary focus:ring-playx-primary"
          />
          In Stock Only
        </label>
      </div>

      <button
        type="button"
        onClick={() => {
          fetchProducts();
          setMobileFiltersOpen(false);
        }}
        className="btn-primary w-full"
      >
        Apply Filters
      </button>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 xl:px-12">
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="playx-card sticky top-20 p-5">{FilterPanel}</div>
        </aside>

        {/* Main Listing Column */}
        <div className="lg:col-span-9">
          {/* Header Bar */}
          <div className="playx-card p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="font-display text-2xl font-extrabold text-[#0D0A13] sm:text-3xl">
                  Shop <span className="playx-text-gradient">Our Products</span>
                </h1>
                <p className="text-sm text-[#6B5F6B]">
                  Upgrade your gaming setup &bull;{' '}
                  <span className="font-semibold text-[#6C2BD9]">
                    {totalElements} {totalElements === 1 ? 'product' : 'products'} found
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => setMobileFiltersOpen(true)}
                  className="btn-ghost lg:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                </button>

                <select
                  value={sort}
                  onChange={(e) => {
                    setPage(0);
                    setSort(e.target.value);
                  }}
                  className="playx-input flex-1 sm:flex-none sm:w-auto py-2 text-xs font-medium"
                  aria-label="Sort products"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Sort by: {opt.label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center rounded-xl border border-playx-border bg-playx-ice p-1">
                  <button
                    onClick={() => setView('grid')}
                    className={`rounded-lg p-1.5 transition-colors ${view === 'grid'
                        ? 'bg-white text-playx-primary shadow-sm'
                        : 'text-playx-muted hover:text-playx-text'
                      }`}
                    aria-label="Grid view"
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setView('list')}
                    className={`rounded-lg p-1.5 transition-colors ${view === 'list'
                        ? 'bg-white text-playx-primary shadow-sm'
                        : 'text-playx-muted hover:text-playx-text'
                      }`}
                    aria-label="List view"
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Inline Search */}
            <div className="mt-4 relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-playx-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setPage(0);
                  setSearch(e.target.value);
                }}
                placeholder="Search by product name, brand, or category..."
                className="playx-input pl-10"
              />
            </div>

            {/* Active Filter Tags */}
            {activeTags.length > 0 && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                {activeTags.map((tag) => (
                  <span
                    key={tag.label}
                    className="inline-flex items-center gap-1.5 rounded-full bg-playx-ice px-3 py-1 text-xs font-medium text-playx-deep border border-playx-pale/70"
                  >
                    {tag.label}
                    <button
                      onClick={tag.remove}
                      className="text-playx-primary hover:text-playx-deep"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
                <button
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-rose-600 hover:underline ml-1"
                >
                  Clear All Filters
                </button>
              </div>
            )}
          </div>

          {/* Product Grid / List */}
          {loading ? (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="playx-card h-80 animate-pulse p-4">
                  <div className="h-44 rounded-xl bg-playx-soft/70" />
                  <div className="mt-4 h-4 w-3/4 rounded bg-playx-soft" />
                  <div className="mt-2 h-4 w-1/2 rounded bg-playx-soft" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="mt-6 playx-card p-12 text-center">
              <p className="font-display text-lg font-bold text-playx-text">No products matched</p>
              <p className="mt-1 text-sm text-playx-muted">
                Try adjusting or clearing your active filters to see more gaming gear.
              </p>
              <button onClick={clearAllFilters} className="btn-primary mt-5">
                Reset All Filters
              </button>
            </div>
          ) : (
            <div
              className={`mt-6 ${view === 'grid'
                  ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3'
                  : 'flex flex-col gap-4'
                }`}
            >
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  view={view}
                  variant={view === 'grid' ? 'featured' : 'default'}
                />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              <button
                disabled={page === 0}
                onClick={() => {
                  setPage((p) => Math.max(0, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="btn-ghost px-3 py-2 text-xs disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              {[...Array(totalPages)].map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setPage(idx);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`h-9 w-9 rounded-xl text-sm font-semibold transition-colors ${idx === page
                      ? 'bg-playx-primary text-white shadow-sm'
                      : 'border border-playx-border bg-white text-playx-text hover:bg-playx-ice'
                    }`}
                >
                  {idx + 1}
                </button>
              ))}
              <button
                disabled={page >= totalPages - 1}
                onClick={() => {
                  setPage((p) => Math.min(totalPages - 1, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="btn-ghost px-3 py-2 text-xs disabled:opacity-50"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-playx-deep/40 backdrop-blur-sm"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 h-full w-80 max-w-full overflow-y-auto bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-playx-border pb-3">
              <span className="font-display font-bold text-playx-text">Filter Products</span>
              <button
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1 text-playx-muted hover:bg-playx-ice"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {FilterPanel}
          </div>
        </div>
      )}
    </div>
  );
}
