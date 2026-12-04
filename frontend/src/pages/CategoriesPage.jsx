import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import api from '../services/api';
import { readCache, writeCache } from '../utils/apiCache';

const CATEGORY_IMAGES = {
  Headsets: '/images/products/headset.jpg',
  Keyboards: '/images/products/keyboard.jpg',
  Mice: '/images/products/mouse.jpg',
  Controllers: '/images/products/controller.jpg',
  'Mouse Pads': '/images/products/mousepad.jpg',
  'Gaming Chairs': '/images/products/chair.jpg',
  'Gaming Microphones': '/images/products/mic-elgato-wave3.jpg',
  'Gaming Monitors': '/images/products/monitor-rog-oled.jpg',
  'Gaming Speakers': '/images/products/speaker-leviathan-v2.jpg',
  'Gaming Laptops': '/images/products/laptop-legion-pro7i.jpg',
  'Gaming Accessories': '/images/products/acc-corsair-st100.jpg',
  'Streaming Equipment': '/images/products/stream-deck-mk2.jpg',
  'Gaming Desk & Tables': '/images/products/desk-cougar-mars150.jpg',
  'Console Accessories': '/images/products/console-dualsense-dock.jpg',
  'VR Gaming Accessories': '/images/products/vr-meta-quest3.jpg',
};

const FALLBACK_CATEGORIES = Object.keys(CATEGORY_IMAGES).map((name) => ({ name }));

export default function CategoriesPage() {
  const cached = readCache('categories_summary');
  const [categories, setCategories] = useState(() => cached?.categories || FALLBACK_CATEGORIES);
  const [counts, setCounts] = useState(() => cached?.counts || {});
  const [sampleImages, setSampleImages] = useState(() => cached?.sampleImages || {});

  useEffect(() => {
    Promise.all([
      api.get('/categories'),
      api.get('/products', { params: { size: 200 } }),
    ])
      .then(([catRes, prodRes]) => {
        const cats = catRes.data || [];
        const finalCats = cats.length > 0 ? cats : FALLBACK_CATEGORIES;
        setCategories(finalCats);

        const list = prodRes.data?.content || [];
        const map = {};
        const imgs = {};
        list.forEach((p) => {
          const c = p.categoryName || 'Other';
          map[c] = (map[c] || 0) + 1;
          if (!imgs[c] && p.imageUrl) imgs[c] = p.imageUrl;
        });
        setCounts(map);
        setSampleImages(imgs);
        writeCache('categories_summary', { categories: finalCats, counts: map, sampleImages: imgs });
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-10 xl:px-12">
      {/* Header & Breadcrumb */}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#0D0A13] sm:text-4xl">
            <span className="playx-text-gradient">Categories</span>
          </h1>
          <p className="mt-1 text-sm text-[#6B5F6B]">
            Find the perfect gear for your gaming needs.
          </p>
        </div>
        <nav className="flex items-center gap-1.5 text-xs font-medium text-[#6B5F6B]">
          <Link to="/" className="hover:text-[#6C2BD9]">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-semibold text-[#6C2BD9]">Categories</span>
        </nav>
      </div>

      {/* All Categories Grid (15 Categories = 5 Clean Full Rows of 3) */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => {
          const imgSrc =
            CATEGORY_IMAGES[cat.name] || sampleImages[cat.name] || '/images/products/headset.jpg';
          return (
            <Link
              key={cat.id || cat.name}
              to={`/shop?category=${encodeURIComponent(cat.name)}`}
              className="group overflow-hidden rounded-[26px] border border-[#E1D6DA] bg-gradient-to-b from-[#F4EDF2] to-white p-5 text-center shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-[#6C2BD9] hover:shadow-card-hover"
            >
              <div className="flex h-64 w-full items-center justify-center overflow-hidden rounded-2xl bg-[#F4EEF6] p-1.5">
                <img
                  src={imgSrc}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-contain object-center mix-blend-multiply brightness-[1.06] contrast-[1.03] scale-[1.22] transition-transform duration-500 group-hover:scale-[1.28]"
                />
              </div>
              <h2 className="mt-4 font-display text-xl font-extrabold text-[#0D0A13] group-hover:text-[#6C2BD9]">
                {cat.name}
              </h2>
              <p className="mt-1 text-xs font-medium text-[#6B5F6B]">
                ({counts[cat.name] || 0} {counts[cat.name] === 1 ? 'Product' : 'Products'})
              </p>
            </Link>
          );
        })}
      </div>

      {/* Full-Width Centered Flagship Promo Banner: Level Up Your Game */}
      <div className="relative mt-10 overflow-hidden rounded-[28px] bg-gradient-to-r from-[#0D0A13] via-[#1C0D38] to-[#3B127A] p-7 sm:p-10 lg:px-14 text-white shadow-card-hover">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[#8B5CF6]/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 -bottom-16 h-64 w-64 rounded-full bg-[#6C2BD9]/20 blur-3xl" />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 text-center lg:text-left">
            <span className="inline-block rounded-full bg-[#6C2BD9] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
              Pro Series
            </span>
            <h2 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold leading-tight">
              Level Up <span className="text-[#C084FC]">Your Game</span>
            </h2>
            <p className="mt-2.5 mx-auto lg:mx-0 max-w-lg text-sm text-[#E1D6DA]">
              Ergonomic gaming chairs, pro audio &amp; flagship esports hardware engineered for
              all-day comfort and tournament-level performance.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-3">
              <Link
                to="/shop?category=Gaming%20Chairs"
                className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#0D0A13] shadow-lg transition-all hover:bg-[#F5EEFF] hover:text-[#6C2BD9]"
              >
                Shop Gaming Chairs <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
              >
                Explore All Gear
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="relative h-60 sm:h-64 w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-3 backdrop-blur-sm">
              <img
                src="/images/products/chair.jpg"
                alt="Level Up Your Game Chair"
                className="h-full w-full rounded-xl object-cover object-center transition-transform duration-700 hover:scale-105"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
