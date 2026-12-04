import { Link } from 'react-router-dom';
import { Check, ArrowRight, ChevronRight, Award, Users, ShieldCheck, Sparkles } from 'lucide-react';

const HIGHLIGHTS = [
  'Premium Quality Products',
  'Competitive Prices',
  '24/7 Customer Support',
];

const JOURNEY_STEPS = [
  {
    year: '2022',
    title: 'Born for Gamers',
    desc: 'PlayX started with a simple mission: bring authentic, tournament-grade gaming peripherals directly to gamers without inflated markups.',
  },
  {
    year: '2024',
    title: '50,000+ Battlestations Upgraded',
    desc: 'Expanded across headsets, mechanical keyboards, ultralight mice, controllers, and ergonomic chairs backed by official brand warranties.',
  },
  {
    year: '2026',
    title: 'Next-Gen PlayX Community',
    desc: 'Powering competitive players and everyday creators worldwide with fast pan-India delivery, instant support, and exclusive hardware drops.',
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-[#FAF6FC] dark:bg-[#090710] transition-colors">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 xl:px-12 lg:py-14">
        {/* Top Breadcrumb Row — Exact Right-Aligned Purple 'Home > About' */}
        <div className="mb-3 flex justify-end">
          <nav className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#6D1CE8]">
            <Link to="/" className="hover:underline">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#6D1CE8]" />
            <span>About</span>
          </nav>
        </div>

        {/* Main Exact 2-Column Split matching the Reference Image */}
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Content Column */}
          <div className="lg:col-span-5">
            <h1 className="font-display text-4xl font-extrabold tracking-tight text-[#0D0A13] sm:text-5xl">
              About PlayX
            </h1>
            <p className="mt-2 font-display text-base sm:text-lg font-bold text-[#1A1625] dark:text-[#E9E4F5]">
              Powering Gamers. Everywhere.
            </p>

            <p className="mt-6 max-w-md text-[15px] sm:text-base leading-relaxed text-[#383244] dark:text-[#B4ABC9]">
              PlayX is your ultimate destination for premium gaming accessories. We are passionate
              about gaming and dedicated to bringing the best gear to gamers worldwide.
            </p>

            {/* 3 Purple-Circle Checkmarks */}
            <ul className="mt-7 space-y-4">
              {HIGHLIGHTS.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3.5 text-[15px] sm:text-base font-bold text-[#0D0A13]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#6D1CE8] text-white shadow-sm">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* Rounded Purple Gradient CTA Button */}
            <div className="mt-8">
              <a
                href="#our-journey"
                className="group inline-flex items-center gap-2.5 rounded-xl bg-[#6D28D9] px-7 py-3.5 text-sm sm:text-[15px] font-bold text-white shadow-[0_12px_28px_rgba(109,40,217,0.35)] transition-all duration-200 hover:bg-[#5B21B6] hover:-translate-y-0.5 active:scale-95"
              >
                <span>Our Journey</span>
                <ArrowRight className="h-4 w-4 stroke-[2.5] transition-transform duration-200 group-hover:translate-x-1" />
              </a>
            </div>
          </div>

          {/* Right Rounded Purple Neon PlayX Gaming Desk Setup Image */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-[28px] bg-[#160832] shadow-[0_24px_55px_rgba(32,10,77,0.22)] ring-1 ring-[#6D1CE8]/15">
              <img
                src="/images/about-playx-setup.jpg?v=2"
                alt="PlayX Neon Purple Gaming Desk Setup"
                className="h-[320px] sm:h-[420px] lg:h-[460px] w-full object-cover object-center transition-transform duration-700 hover:scale-[1.02]"
              />
            </div>
          </div>
        </div>

        {/* Stats Strip */}
        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {[
            { icon: Users, value: '50,000+', label: 'Active Gamers Worldwide' },
            { icon: Award, value: '4.9 / 5', label: 'Verified Customer Rating' },
            { icon: ShieldCheck, value: '100%', label: 'Genuine Brand Warranty' },
          ].map(({ icon: Icon, value, label }) => (
            <div
              key={label}
              className="flex items-center gap-4 rounded-2xl border border-[#EAE2F8] bg-white p-6 shadow-[0_8px_24px_rgba(108,43,217,0.06)]"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F5EEFF] text-[#6D1CE8]">
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-[#0D0A13]">{value}</p>
                <p className="text-xs font-medium text-[#6B5F6B]">{label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Our Journey Section (Scroll Target for 'Our Journey ->' button) */}
        <section id="our-journey" className="mt-14 scroll-mt-24">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFE5FF] px-3.5 py-1 text-xs font-bold text-[#6D1CE8]">
                <Sparkles className="h-3.5 w-3.5" />
                Our Story
              </span>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-[#0D0A13] sm:text-3xl">
                The PlayX <span className="text-[#6D1CE8]">Journey</span>
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6D1CE8] hover:underline"
            >
              Explore Our Gear <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {JOURNEY_STEPS.map((item) => (
              <div
                key={item.year}
                className="rounded-2xl border border-[#EAE2F8] bg-white p-6 shadow-[0_8px_24px_rgba(108,43,217,0.05)] transition-all hover:-translate-y-1 hover:border-[#6D1CE8]/50"
              >
                <span className="inline-block rounded-full bg-[#6D1CE8] px-3 py-1 text-xs font-bold text-white">
                  {item.year}
                </span>
                <h3 className="mt-4 font-display text-lg font-extrabold text-[#0D0A13]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5B5368]">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
