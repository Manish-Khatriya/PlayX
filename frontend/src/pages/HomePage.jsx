import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  RotateCcw,
  Headphones,
  Star,
  ShoppingCart,
  Mail,
  Send,
  Gamepad2,
  Youtube,
  Instagram,
  Twitter,
  Facebook,
} from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import RevealSection from '../components/RevealSection';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';
import { useOffers } from '../context/OfferContext';
import { formatINR } from '../utils/formatters';
import { readCache, writeCache } from '../utils/apiCache';

const SHOP_CATEGORIES = [
  { name: 'Headsets', image: '/images/products/headset.jpg' },
  { name: 'Keyboards', image: '/images/products/keyboard.jpg' },
  { name: 'Mice', image: '/images/products/mouse.jpg' },
  { name: 'Controllers', image: '/images/products/controller.jpg' },
  { name: 'Mouse Pads', image: '/images/products/mousepad.jpg' },
];

const TRUST_FEATURES = [
  { icon: Truck, title: 'Free Shipping', desc: 'On Orders Above ₹500' },
  { icon: ShieldCheck, title: 'Secure Payments', desc: '100% Protected' },
  { icon: Headphones, title: '24/7 Support', desc: 'Always Here' },
  { icon: RotateCcw, title: 'Easy Returns', desc: '7 Days Free' },
];

const PROMO_SLIDES = [
  {
    badge: 'Limited Time Offer',
    line1: 'Get 20% OFF',
    line2: 'on Top Gear',
    cta: 'Shop Deal',
    to: '/shop?sort=discount_desc',
    image: '/images/promo-slide-1.jpg?v=3',
  },
  {
    badge: 'Pro Audio Drop',
    line1: 'Flat 15% OFF',
    line2: 'Pro Headsets',
    cta: 'Shop Audio',
    to: '/shop?category=Headsets',
    image: '/images/promo-slide-2.jpg?v=3',
  },
  {
    badge: 'Esports Precision',
    line1: 'Save ₹1,500',
    line2: 'on Pro Mice',
    cta: 'Explore Gear',
    to: '/shop?category=Mice',
    image: '/images/promo-slide-3.jpg?v=3',
  },
  {
    badge: 'Pro Comfort Drop',
    line1: 'Level Up',
    line2: 'Gaming Chairs',
    cta: 'Shop Chairs',
    to: '/shop?category=Gaming%20Chairs',
    image: '/images/promo-slide-4.jpg?v=3',
  },
];

// Clone first slide at the end for seamless infinite forward loop (no backward rewind)
const LOOP_PROMO_SLIDES = [...PROMO_SLIDES, PROMO_SLIDES[0]];

export default function HomePage() {
  const cachedHome = readCache('home_catalog');
  const [featured, setFeatured] = useState(() => cachedHome?.featured || []);
  const [bestSellers, setBestSellers] = useState(() => cachedHome?.bestSellers || []);
  const [loading, setLoading] = useState(() => !cachedHome);
  const [promoIdx, setPromoIdx] = useState(0);
  const [promoAnimating, setPromoAnimating] = useState(true);
  const [promoPaused, setPromoPaused] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const { isDark } = useTheme();
  const { offers } = useOffers();
  const hasLiveOffer = offers.length > 0;

  // Smooth industry-standard 4-second promo carousel (pauses on hover)
  useEffect(() => {
    if (promoPaused) return undefined;
    const timer = setInterval(() => {
      setPromoAnimating(true);
      setPromoIdx((prev) => (prev >= PROMO_SLIDES.length ? 1 : prev + 1));
    }, 4000);
    return () => clearInterval(timer);
  }, [promoPaused]);

  const handlePromoTransitionEnd = () => {
    // When we finish sliding onto the cloned first slide, snap invisibly back to index 0
    if (promoIdx === PROMO_SLIDES.length) {
      setPromoAnimating(false);
      setPromoIdx(0);
    }
  };

  const activeDotIdx = promoIdx % PROMO_SLIDES.length;

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        if (!readCache('home_catalog')) setLoading(true);
        const [featRes, bestRes] = await Promise.all([
          api.get('/products', { params: { featured: true, size: 12, page: 0 } }),
          api.get('/products', { params: { sort: 'best_selling', size: 4, page: 0 } }),
        ]);
        const preferredOrder = [74, 18, 91, 78, 59, 77, 75, 70, 54, 48, 66, 73];
        const sortedFeatured = [...(featRes.data?.content || [])].sort((a, b) => {
          const ia = preferredOrder.indexOf(a.id);
          const ib = preferredOrder.indexOf(b.id);
          return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
        });
        const bestList = bestRes.data?.content || [];
        setFeatured(sortedFeatured);
        setBestSellers(bestList);
        writeCache('home_catalog', { featured: sortedFeatured, bestSellers: bestList });
      } catch {
        // handled gracefully
      } finally {
        setLoading(false);
      }
    };
    loadHomeData();
  }, []);

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) {
      showToast('Please enter a valid email address', 'error');
      return;
    }
    showToast('Subscribed to PlayX exclusive drops & deals!', 'success');
    setNewsletterEmail('');
  };

  return (
    <div className="bg-[#F6EFEE] pb-10">
      {/* A. EXACT FIRST-SCREEN FULL-VIEWPORT HERO + TRUST BAR */}
      <section
        className={`relative w-full overflow-hidden bg-[#F6EFEE] ${
          hasLiveOffer ? 'pt-4 sm:pt-5 lg:pt-[88px]' : 'pt-[84px] sm:pt-[88px]'
        } pb-4 lg:h-screen lg:min-h-[620px] lg:max-h-[900px] lg:flex lg:flex-col lg:justify-between`}
      >
        {/* Widescreen Studio Backdrop — switches seamlessly between Light & Dark Obsidian Studio scenes */}
        <img
          src={
            isDark
              ? '/images/hero-studio-scene-dark.jpg?v=dark1'
              : '/images/hero-studio-scene-neon-dual.jpg?v=soft5'
          }
          alt="PlayX Gaming Headset and Controller on Neon Dual-Lit Pedestal"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_42%] lg:scale-[0.96] lg:-translate-x-10 ${
            hasLiveOffer ? 'lg:translate-y-4' : ''
          } select-none`}
        />

        {/* Subtle left readability wash on mobile/tablet only so text stays razor sharp */}
        <div
          className="pointer-events-none absolute inset-0 lg:hidden"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(9,7,16,0.88) 0%, rgba(9,7,16,0.58) 45%, rgba(9,7,16,0.92) 100%)'
              : 'linear-gradient(180deg, rgba(252,249,255,0.88) 0%, rgba(252,249,255,0.65) 45%, rgba(248,243,254,0.88) 100%)',
          }}
        />

        {/* Main Hero Row: Exact same max-w-[1440px] + padding as all sections below */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-10 xl:px-12 py-2">
          {/* Left Hero Copy Block */}
          <div className="max-w-[460px] lg:w-[37%] xl:w-[38%]">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#7C2AE8]/25 bg-gradient-to-r from-[#E000C8]/10 via-[#7C2AE8]/10 to-[#286BFF]/10 px-4 py-1.5 text-xs sm:text-[13px] font-bold shadow-sm backdrop-blur-sm">
              <Gamepad2 className="h-4 w-4 text-[#E000C8]" strokeWidth={2.2} />
              <span className="playx-text-gradient">Level Up Your Setup</span>
            </span>

            <h1 className="mt-4 font-display text-[36px] sm:text-[54px] xl:text-[66px] font-extrabold leading-[0.98] tracking-tight text-[#0D0A13]">
              <span className="inline-flex items-center gap-3">
                <span>Gaming</span>
                {/* Subtle refined slanted bars */}
                <svg
                  viewBox="0 0 42 36"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-8 w-10 sm:h-10 sm:w-11 shrink-0 translate-y-0.5"
                  aria-hidden="true"
                >
                  <path d="M10.5 3L3 33" stroke="#E000C8" strokeWidth="4.2" strokeLinecap="round" />
                  <path d="M23.5 3L16 33" stroke="#7C2AE8" strokeWidth="4.2" strokeLinecap="round" />
                  <path d="M36.5 3L29 33" stroke="#286BFF" strokeWidth="4.2" strokeLinecap="round" />
                </svg>
              </span>
              <span className="block playx-text-gradient">Accessories</span>
            </h1>

            <p className="mt-3.5 font-display text-xl sm:text-2xl xl:text-[26px] font-extrabold tracking-tight text-[#0D0A13]">
              Play Better. Game Longer.
            </p>

            <p className="mt-2 max-w-[280px] text-[15px] sm:text-[17px] font-medium leading-snug text-[#4B4456]">
              Premium gaming gear for <br />
              true gamers.
            </p>

            <div className="mt-6">
              <Link
                to="/shop"
                className="group/btn inline-flex items-center gap-3 rounded-full bg-[#6D28D9] px-8 py-3.5 text-[15px] font-bold text-white shadow-[0_10px_24px_rgba(109,40,217,0.32)] transition-all duration-200 hover:bg-[#5B21B6] hover:shadow-[0_14px_30px_rgba(109,40,217,0.40)] hover:-translate-y-0.5 active:scale-95"
              >
                <span>Shop Now</span>
                <ArrowRight className="h-4 w-4 stroke-[2.5] transition-transform duration-200 group-hover/btn:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Right Dark-Purple Infinite-Loop Auto-Sliding Promo Card (1s interval, 4 HD slides) */}
          <div
            onMouseEnter={() => setPromoPaused(true)}
            onMouseLeave={() => setPromoPaused(false)}
            className="relative w-full lg:w-[295px] xl:w-[325px] shrink-0 overflow-hidden rounded-[28px] bg-[#180938] dark:border dark:border-[#322756] shadow-[0_24px_55px_rgba(24,7,62,0.34)] dark:shadow-[0_24px_55px_rgba(0,0,0,0.7)] h-[340px] sm:h-[420px] lg:h-[calc(100vh-195px)] lg:min-h-[410px] lg:max-h-[490px] text-white"
          >
            {/* Seamless Infinite Forward Sliding Track */}
            <div
              onTransitionEnd={handlePromoTransitionEnd}
              className={`flex h-full w-full ${promoAnimating ? 'transition-transform duration-500 ease-in-out' : ''
                }`}
              style={{ transform: `translateX(-${promoIdx * 100}%)` }}
            >
              {LOOP_PROMO_SLIDES.map((slide, idx) => (
                <div
                  key={`${slide.badge}-${idx}`}
                  className="relative flex h-full w-full shrink-0 flex-col justify-between p-6"
                >
                  <img
                    src={slide.image}
                    alt={slide.line2}
                    className="absolute inset-0 h-full w-full object-cover object-bottom"
                  />

                  {/* Top Copy & White Pill CTA */}
                  <div className="relative z-10">
                    <span className="inline-block rounded-full bg-[#6D28D9] px-4 py-1.5 text-xs sm:text-[13px] font-semibold tracking-wide text-white shadow-md">
                      {slide.badge}
                    </span>
                    <h2 className="mt-4 font-display text-[28px] xl:text-[31px] font-extrabold leading-[1.15] tracking-tight text-white drop-shadow-sm">
                      {slide.line1} <br />
                      {slide.line2}
                    </h2>
                    <Link
                      to={slide.to}
                      data-keep-light="true"
                      className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-[#0D0A13] shadow-lg transition-all duration-200 hover:bg-[#F5EEFF] hover:text-[#6D1CE8] hover:-translate-y-0.5"
                    >
                      <span>{slide.cta}</span>
                      <ArrowRight className="h-4 w-4 stroke-[2.3]" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom-Right Interactive 4-Dot Carousel Indicators */}
            <div className="absolute bottom-5 right-6 z-20 flex items-center gap-2">
              {PROMO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.badge}
                  type="button"
                  onClick={() => {
                    setPromoAnimating(true);
                    setPromoIdx(idx);
                  }}
                  aria-label={`View offer ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${idx === activeDotIdx
                    ? 'w-6 bg-white shadow-sm'
                    : 'w-2 border-[1.5px] border-white/85 bg-transparent hover:bg-white/40'
                    }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Floating White Trust Bar — Exact same width & padding as all sections below */}
        <div className="relative z-10 mx-auto mt-3 lg:mt-1 w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 gap-4 rounded-[22px] border border-white/90 bg-white/95 px-6 py-4 sm:py-5 backdrop-blur-md shadow-[0_12px_36px_rgba(108,43,217,0.10)] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-[#ECE5F5]">
            {TRUST_FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="flex items-center justify-start lg:justify-center gap-3.5 lg:px-5 first:lg:pl-2"
              >
                <Icon className="h-7 w-7 shrink-0 text-[#0D0A13]" strokeWidth={1.8} />
                <div>
                  <h3 className="font-display text-[15px] font-extrabold text-[#0D0A13] leading-tight">
                    {title}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-[#6B5F6B]">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* B. SHOP BY CATEGORY (5 Cards matching Reference) */}
      <RevealSection>
        <section
          id="categories"
          className="mx-auto mt-12 w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12"
        >
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0D0A13] sm:text-3xl">
                Shop by <span className="playx-text-gradient">Category</span>
              </h2>
              <p className="mt-1 text-sm text-[#6B5F6B]">Find your favorite gaming gear.</p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#6C2BD9] hover:text-[#4C1D95]"
            >
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {SHOP_CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                to={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="group overflow-hidden rounded-2xl border border-[#E1D6DA] bg-white p-3.5 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-[#6C2BD9] hover:shadow-card-hover"
              >
                <div className="h-36 w-full overflow-hidden rounded-xl bg-[#F6EFEE]">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-display text-sm font-bold text-[#0D0A13] group-hover:text-[#6C2BD9]">
                    {cat.name}
                  </span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6EFEE] text-[#6C2BD9] transition-colors group-hover:bg-[#6C2BD9] group-hover:text-white">
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </RevealSection>

      {/* C. PROMOTIONAL BANNER: LIMITED TIME OFFER (20% OFF Keyboard Banner) */}
      <RevealSection delay={80}>
        <section className="mx-auto mt-12 w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="relative overflow-hidden rounded-3xl bg-playx-dark-purple p-7 text-white shadow-card-hover sm:p-10 lg:px-14">
            <div className="pointer-events-none absolute right-0 top-0 h-full w-1/2 bg-gradient-to-l from-[#6C2BD9]/35 to-transparent" />
            <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <span className="inline-block rounded-full bg-[#6C2BD9] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
                  Limited Time Offer
                </span>
                <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                  Get 20% OFF <br />
                  on Top Gear
                </h2>
                <p className="mt-2.5 max-w-md text-sm text-[#E1D6DA]">
                  Upgrade your battlestation with tournament mechanical keyboards, headsets, and
                  lights-out precision mice. Use code <strong className="text-white">PLAYX10</strong>{' '}
                  at checkout.
                </p>
                <Link
                  to="/shop?sort=discount_desc"
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-bold text-[#0D0A13] shadow-sm transition-all hover:bg-[#F6EFEE] hover:text-[#6C2BD9]"
                >
                  Shop Deal <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-white/5 p-2 backdrop-blur-sm">
                  <img
                    src="/images/products/keyboard.jpg"
                    alt="RGB Mechanical Gaming Keyboard"
                    className="h-56 w-full rounded-xl object-cover sm:h-64 transition-transform duration-500 hover:scale-105"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* D. FEATURED PRODUCTS (2 Rows x 4 Columns = 8 Products) */}
      <RevealSection delay={80}>
        <section className="mx-auto mt-14 w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[#0D0A13] sm:text-3xl">
                Featured <span className="playx-text-gradient">Products</span>
              </h2>
              <p className="mt-1 text-sm text-[#6B5F6B]">Top picks for every gamer.</p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#6C2BD9] hover:text-[#4C1D95]"
            >
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="playx-card h-80 animate-pulse p-4">
                  <div className="h-44 rounded-xl bg-[#EFE6E8]" />
                  <div className="mt-4 h-4 w-2/3 rounded bg-[#EFE6E8]" />
                  <div className="mt-2 h-4 w-1/2 rounded bg-[#EFE6E8]" />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((product) => (
                <ProductCard key={product.id} product={product} variant="featured" largeImage />
              ))}
            </div>
          )}
        </section>
      </RevealSection>

      {/* E. BEST SELLERS + PLAY IN STYLE (Matching Reference Right-Side Layout) */}
      <RevealSection delay={80}>
        <section className="mx-auto mt-14 w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
            {/* Best Sellers Horizontal List */}
            <div className="lg:col-span-7">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-[#0D0A13] sm:text-3xl">
                    Best <span className="playx-text-gradient">Sellers</span>
                  </h2>
                  <p className="mt-1 text-sm text-[#6B5F6B]">Our most popular gaming accessories.</p>
                </div>
                <Link
                  to="/shop?sort=best_selling"
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#6C2BD9] hover:text-[#4C1D95]"
                >
                  View All <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-5 space-y-3.5">
                {bestSellers.map((p) => (
                  <div
                    key={p.id}
                    className="playx-card flex items-center justify-between gap-3 sm:gap-4 p-3 sm:p-3.5 hover:border-[#6C2BD9]/50 hover:shadow-card-hover"
                  >
                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                      <Link
                        to={`/product/${p.id}`}
                        className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 overflow-hidden rounded-xl bg-[#F6EFEE]"
                      >
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0">
                        <Link
                          to={`/product/${p.id}`}
                          className="block truncate font-display text-sm sm:text-base font-bold text-[#0D0A13] hover:text-[#6C2BD9]"
                        >
                          {p.name}
                        </Link>
                        <div className="mt-1 flex items-center gap-1.5 text-xs">
                          <div className="flex items-center gap-0.5">
                            {[...Array(5)].map((_, s) => (
                              <Star
                                key={s}
                                className={`h-3 w-3 ${s < Math.round(p.rating || 4.5)
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-[#E1D6DA]'
                                  }`}
                              />
                            ))}
                          </div>
                          <span className="text-[#6B5F6B]">({p.reviewCount || 0} reviews)</span>
                        </div>
                        <p className="mt-1.5 font-display text-base font-extrabold text-[#6C2BD9]">
                          {formatINR(p.price)}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => addToCart(p.id, 1)}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#6D28D9] text-white shadow-sm transition-all hover:bg-[#5B21B6] hover:scale-105"
                      aria-label={`Add ${p.name} to cart`}
                    >
                      <ShoppingCart className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Play in Style Dark Card */}
            <div className="lg:col-span-5">
              <div className="relative flex h-full min-h-[380px] flex-col justify-between overflow-hidden rounded-3xl bg-[#0D0A13] p-8 text-white shadow-card-hover">
                <img
                  src="/images/products/chair.jpg"
                  alt="Play in Style Gaming Chair"
                  className="absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-700 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A13] via-[#0D0A13]/65 to-[#6D28D9]/30" />

                <div className="relative z-10">
                  <span className="rounded-full bg-[#6D28D9] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    Pro Comfort Series
                  </span>
                  <h3 className="mt-4 font-display text-3xl font-extrabold leading-tight">
                    Play in <span className="text-[#B19CAA]">Style</span>
                  </h3>
                  <p className="mt-2 max-w-xs text-sm text-[#E1D6DA]">
                    Premium ergonomic gear. Modern aesthetic designed for marathon sessions.
                  </p>
                </div>

                <div className="relative z-10 mt-8">
                  <Link
                    to="/shop?category=Gaming%20Chairs"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#0D0A13] transition-all hover:bg-[#6C2BD9] hover:text-white"
                  >
                    Shop Now <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* F. GAMING PROMOTIONAL BANNER: GEAR UP FOR THE WIN */}
      <RevealSection delay={80}>
        <section className="mx-auto mt-14 w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12">
          <div className="group relative flex min-h-[260px] sm:min-h-[300px] lg:min-h-[340px] items-center overflow-hidden rounded-[28px] bg-[#05020A] px-7 py-9 text-white shadow-[0_22px_50px_rgba(13,10,19,0.28)] sm:px-12 lg:px-14">
            {/* Panoramic Ultra-HD Artwork — zero black void, big soldier right next to text + massive controller on right */}
            <img
              src="/images/gear-up-banner-panoramic.jpg"
              alt="Gear Up for the Win Gaming Controller"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02] select-none"
            />

            {/* Subtle left obsidian readability gradient on mobile only */}
            <div
              className="pointer-events-none absolute inset-0 lg:hidden"
              style={{
                background:
                  'linear-gradient(90deg, rgba(5,2,10,0.92) 0%, rgba(5,2,10,0.65) 50%, rgba(5,2,10,0) 100%)',
              }}
            />

            {/* Left Content Block matching exact reference typography & white pill CTA */}
            <div className="relative z-10 max-w-md">
              <h2 className="font-display text-3xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-[52px]">
                Gear Up <br />
                for the <span className="text-[#8B3DFF]">Win</span>
              </h2>
              <p className="mt-3 text-base font-medium tracking-wide text-[#E5E0EC] sm:text-lg">
                Performance. Precision. Power.
              </p>
              <Link
                to="/shop?category=Controllers"
                className="mt-7 inline-flex items-center gap-2.5 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-[#0D0A13] shadow-[0_10px_28px_rgba(0,0,0,0.35)] transition-all duration-200 hover:bg-[#F5EEFF] hover:text-[#6D1CE8] hover:-translate-y-0.5 active:scale-95"
              >
                <span>Shop Gaming Gear</span>
                <ArrowRight className="h-4 w-4 stroke-[2.3]" />
              </Link>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* G. NEWSLETTER SECTION */}
      <RevealSection delay={80}>
        <section
          id="newsletter"
          className="mx-auto mt-14 w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12"
        >
          <div className="rounded-3xl border border-[#E1D6DA] bg-white px-6 py-10 text-center shadow-card sm:px-12">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F6EFEE] text-[#6C2BD9]">
              <Mail className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-2xl font-extrabold text-[#0D0A13] sm:text-3xl">
              Join Our <span className="playx-text-gradient">Newsletter</span>
            </h2>
            <p className="mt-1.5 text-sm text-[#6B5F6B]">
              Get the latest hardware drops, pro gaming guides, and exclusive deals.
            </p>

            <form
              onSubmit={handleNewsletter}
              className="mx-auto mt-6 flex max-w-md flex-col gap-2.5 sm:flex-row"
            >
              <input
                type="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Your Email Address"
                className="playx-input flex-1 rounded-full bg-[#F6EFEE] px-5 py-3"
              />
              <button type="submit" className="btn-primary rounded-full px-6 py-3">
                Subscribe <Send className="h-4 w-4" />
              </button>
            </form>

            {/* Social Icons */}
            <div className="mt-6 flex items-center justify-center gap-3">
              {[
                { icon: Youtube, label: 'YouTube' },
                { icon: Instagram, label: 'Instagram' },
                { icon: Twitter, label: 'X / Twitter' },
                { icon: Facebook, label: 'Facebook' },
              ].map(({ icon: Icon, label }) => (
                <a
                  key={label}
                  href="#contact"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E1D6DA] bg-[#F6EFEE] text-[#0D0A13] transition-all hover:border-[#6C2BD9] hover:bg-[#6C2BD9] hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
        </section>
      </RevealSection>
    </div>
  );
}
