import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  User,
  Heart,
  ShoppingCart,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  Package,
  LayoutDashboard,
  ChevronDown,
  MapPin,
  Sun,
  Moon,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useTheme } from '../context/ThemeContext';

const SHOP_LINKS = [
  { label: 'All Products', to: '/shop' },
  { label: 'Best Sellers', to: '/shop?sort=best_selling' },
  { label: 'Top Deals (20% OFF)', to: '/shop?sort=discount_desc' },
  { label: 'New Arrivals', to: '/shop?sort=newest' },
];

const CATEGORY_LINKS = [
  'Keyboards',
  'Mice',
  'Headsets',
  'Controllers',
  'Mouse Pads',
  'Gaming Chairs',
  'Gaming Microphones',
  'Gaming Monitors',
  'Gaming Speakers',
  'Gaming Laptops',
  'Gaming Accessories',
  'Streaming Equipment',
  'Gaming Desk & Tables',
  'Console Accessories',
  'VR Gaming Accessories',
];

export default function Navbar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const { count: wishlistCount } = useWishlist();
  const { isDark, toggleTheme } = useTheme();

  const isHome = location.pathname === '/';

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/shop?search=${encodeURIComponent(q)}` : '/shop');
    setSearchOpen(false);
    setMobileOpen(false);
  };

  const isNavActive = (label) => {
    switch (label) {
      case 'Home':
        return location.pathname === '/' && !location.hash;
      case 'Shop':
        return location.pathname === '/shop' && !location.search.includes('category=');
      case 'Categories':
        return (
          location.pathname === '/categories' ||
          (location.pathname === '/shop' && location.search.includes('category='))
        );
      case 'About':
        return location.pathname === '/about';
      case 'Blog':
        return location.hash === '#newsletter';
      case 'Contact':
        return location.pathname === '/contact';
      default:
        return false;
    }
  };

  return (
    <header
      className={`${
        isHome ? 'fixed top-0 left-0 right-0' : 'sticky top-0'
      } z-50 w-full pt-3 pointer-events-none`}
    >
      {/* Exact same outer container width & padding as all HomePage sections */}
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 xl:px-12">
        {/* Single Clean Floating Pill Navbar (Light & Dark Glass) */}
        <div className="pointer-events-auto flex h-[58px] sm:h-[62px] w-full items-center justify-between gap-2 sm:gap-4 rounded-full border border-white/95 dark:border-[#2C2446] bg-white/95 dark:bg-[#13101E]/90 px-3.5 sm:px-7 backdrop-blur-md shadow-[0_10px_32px_rgba(108,43,217,0.10)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.6)] transition-colors">
          {/* Left Brand Logo */}
          <div className="shrink-0">
            <Logo size="md" variant={isDark ? 'light' : 'dark'} />
          </div>

          {/* Center Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 xl:gap-8">
            <Link
              to="/"
              className={`relative py-1 text-[15px] transition-colors ${
                isNavActive('Home')
                  ? 'font-bold text-[#6D1CE8]'
                  : 'font-semibold text-[#12101A] hover:text-[#6D1CE8]'
              }`}
            >
              Home
              {isNavActive('Home') && (
                <span className="absolute left-0 right-0 -bottom-1 h-[2.5px] rounded-full bg-[#6D28D9]" />
              )}
            </Link>

            {/* Shop Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setShopOpen(true)}
              onMouseLeave={() => setShopOpen(false)}
            >
              <Link
                to="/shop"
                className={`relative inline-flex items-center gap-1 py-1 text-[15px] transition-colors ${
                  isNavActive('Shop')
                    ? 'font-bold text-[#6D1CE8]'
                    : 'font-semibold text-[#12101A] hover:text-[#6D1CE8]'
                }`}
              >
                Shop
                <ChevronDown className="h-4 w-4 stroke-[2.2]" />
                {isNavActive('Shop') && (
                  <span className="absolute left-0 right-0 -bottom-1 h-[2.5px] rounded-full bg-[#6D28D9]" />
                )}
              </Link>
              {shopOpen && (
                <div className="absolute left-0 top-full pt-3 z-30">
                  <div className="w-52 rounded-2xl border border-[#EAE2F8] bg-white p-2 shadow-[0_14px_34px_rgba(108,43,217,0.14)]">
                    {SHOP_LINKS.map((item) => (
                      <Link
                        key={item.label}
                        to={item.to}
                        onClick={() => setShopOpen(false)}
                        className="block rounded-xl px-3.5 py-2 text-sm font-medium text-[#12101A] transition-colors hover:bg-[#F5EEFF] hover:text-[#6D1CE8]"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Categories Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatOpen((p) => !p)}
                className={`relative inline-flex items-center gap-1 py-1 text-[15px] transition-colors ${
                  isNavActive('Categories')
                    ? 'font-bold text-[#6D1CE8]'
                    : 'font-semibold text-[#12101A] hover:text-[#6D1CE8]'
                }`}
              >
                Categories
                <ChevronDown className="h-4 w-4 stroke-[2.2]" />
                {isNavActive('Categories') && (
                  <span className="absolute left-0 right-0 -bottom-1 h-[2.5px] rounded-full bg-[#6D28D9]" />
                )}
              </button>
              {catOpen && (
                <div className="absolute -left-24 top-full pt-3 z-30">
                  <div className="w-[440px] rounded-2xl border border-[#EAE2F8] bg-white p-2.5 shadow-[0_14px_34px_rgba(108,43,217,0.14)]">
                    <Link
                      to="/categories"
                      onClick={() => setCatOpen(false)}
                      className="mb-2 block rounded-xl bg-[#F5EEFF] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#6D1CE8] hover:bg-[#EAE0FA]"
                    >
                      All 15 Categories &rarr;
                    </Link>
                    <div className="grid grid-cols-2 gap-1">
                      {CATEGORY_LINKS.map((cat) => (
                        <Link
                          key={cat}
                          to={`/shop?category=${encodeURIComponent(cat)}`}
                          onClick={() => setCatOpen(false)}
                          className="block rounded-xl px-3 py-1.5 text-[13px] font-medium text-[#12101A] transition-colors hover:bg-[#F5EEFF] hover:text-[#6D1CE8]"
                        >
                          {cat}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/about"
              className={`relative py-1 text-[15px] transition-colors ${
                isNavActive('About')
                  ? 'font-bold text-[#6D1CE8]'
                  : 'font-semibold text-[#12101A] hover:text-[#6D1CE8]'
              }`}
            >
              About
              {isNavActive('About') && (
                <span className="absolute left-0 right-0 -bottom-1 h-[2.5px] rounded-full bg-[#6D28D9]" />
              )}
            </Link>

            <a
              href="/#newsletter"
              className="py-1 text-[15px] font-semibold text-[#12101A] transition-colors hover:text-[#6D1CE8]"
            >
              Blog
            </a>

            <Link
              to="/contact"
              className={`relative py-1 text-[15px] transition-colors ${
                isNavActive('Contact')
                  ? 'font-bold text-[#6D1CE8]'
                  : 'font-semibold text-[#12101A] hover:text-[#6D1CE8]'
              }`}
            >
              Contact
              {isNavActive('Contact') && (
                <span className="absolute left-0 right-0 -bottom-1 h-[2.5px] rounded-full bg-[#6D28D9]" />
              )}
            </Link>
          </nav>

          {/* Right Action Icons: Search -> Profile -> Heart (Favorites) -> Cart */}
          <div className="flex items-center gap-0.5 sm:gap-2.5">
            {searchOpen ? (
              <form onSubmit={handleSearch} className="hidden md:flex items-center">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5F6B]" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search gear..."
                    className="w-44 rounded-full border border-[#DFD2F6] bg-[#FAF7FF] py-1.5 pl-9 pr-8 text-sm text-[#0D0A13] focus:border-[#6D1CE8] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B5F6B] hover:text-[#0D0A13]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setSearchOpen(true)}
                className="hidden md:flex rounded-full p-2 text-[#12101A] hover:bg-[#F5EEFF] hover:text-[#6D1CE8] transition-colors"
                aria-label="Search products"
              >
                <Search className="h-[21px] w-[21px] stroke-[1.9]" />
              </button>
            )}

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#F5EEFF] px-3 py-1 text-xs font-bold text-[#6D1CE8] border border-[#E2D3FA] hover:bg-[#6D1CE8] hover:text-white transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}

            {/* Dark / Light Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E6D9EA] dark:border-[#2F274B] bg-[#FAF7FF] dark:bg-[#1E1833] text-[#12101A] dark:text-amber-300 transition-all hover:scale-105 hover:border-[#7C3AED] hover:bg-[#F5EEFF] dark:hover:bg-[#2A2246]"
            >
              {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </button>

            {/* User Account / Profile */}
            <div className="relative">
              {isAuthenticated ? (
                <button
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-full p-1 text-[#12101A] hover:bg-[#F5EEFF] transition-colors"
                  aria-label="Account menu"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#6D28D9] text-xs font-bold text-white shadow-sm">
                    {user?.fullName?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center rounded-full p-2 text-[#12101A] hover:bg-[#F5EEFF] hover:text-[#6D1CE8] transition-colors"
                  aria-label="Login"
                >
                  <User className="h-[21px] w-[21px] stroke-[1.9]" />
                </Link>
              )}

              {userMenuOpen && isAuthenticated && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 z-20 mt-3 w-56 rounded-2xl border border-[#EAE2F8] bg-white p-2 shadow-[0_14px_34px_rgba(108,43,217,0.16)]">
                    <div className="border-b border-[#F0E9FA] px-3 py-2.5 mb-1">
                      <p className="text-sm font-semibold text-[#0D0A13] truncate">{user?.fullName}</p>
                      <p className="text-xs text-[#6B5F6B] truncate">{user?.email}</p>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      My Dashboard
                    </Link>
                    <Link
                      to="/dashboard?tab=orders"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]"
                    >
                      <Package className="h-4 w-4" />
                      My Orders
                    </Link>
                    <Link
                      to="/dashboard?tab=addresses"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]"
                    >
                      <MapPin className="h-4 w-4" />
                      Saved Addresses
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]"
                    >
                      <span className="flex items-center gap-2.5">
                        <Heart className="h-4 w-4" />
                        Wishlist
                      </span>
                      {wishlistCount > 0 && (
                        <span className="rounded-full bg-[#6D1CE8] px-2 py-0.5 text-[10px] font-bold text-white">
                          {wishlistCount}
                        </span>
                      )}
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#6D1CE8] hover:bg-[#F5EEFF]"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Admin Panel
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                        navigate('/');
                      }}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Favorites / Wishlist Heart between Profile and Cart */}
            <Link
              to="/wishlist"
              className="relative rounded-full p-2 text-[#12101A] hover:bg-[#F5EEFF] hover:text-[#6D1CE8] transition-colors"
              aria-label="Favorites"
            >
              <Heart className="h-[21px] w-[21px] stroke-[1.9]" />
              {wishlistCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#6D28D9] px-1 text-[10px] font-bold text-white shadow-sm">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Shopping Cart */}
            <Link
              to="/cart"
              className="relative rounded-full p-2 text-[#12101A] hover:bg-[#F5EEFF] hover:text-[#6D1CE8] transition-colors"
              aria-label="Shopping Cart"
            >
              <ShoppingCart className="h-[21px] w-[21px] stroke-[1.9]" />
              <span className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#6D28D9] px-1 text-[10px] font-bold text-white shadow-sm">
                {itemCount}
              </span>
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileOpen((prev) => !prev)}
              className="rounded-full p-2 text-[#12101A] hover:bg-[#F5EEFF] lg:hidden"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="pointer-events-auto mt-2 max-h-[calc(100vh-88px)] overflow-y-auto rounded-3xl border border-[#EAE2F8] bg-white/95 p-4 shadow-[0_14px_34px_rgba(108,43,217,0.14)] backdrop-blur-md lg:hidden">
            <form onSubmit={handleSearch} className="mb-4">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5F6B]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search gaming gear..."
                  className="playx-input pl-10 rounded-full"
                />
              </div>
            </form>
            <div className="flex flex-col gap-1">
              <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]">
                Home
              </Link>
              <Link to="/shop" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]">
                Shop
              </Link>
              <Link to="/categories" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]">
                Categories
              </Link>
              <Link to="/about" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]">
                About
              </Link>
              <a href="/#newsletter" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]">
                Blog
              </a>
              <Link to="/contact" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]">
                Contact
              </Link>
              <Link to="/wishlist" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#0D0A13] hover:bg-[#F5EEFF] hover:text-[#6D1CE8]">
                Wishlist ({wishlistCount})
              </Link>
              {isAuthenticated ? (
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#6D1CE8] hover:bg-[#F5EEFF]">
                  My Dashboard
                </Link>
              ) : (
                <Link to="/login" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-semibold text-[#6D1CE8] hover:bg-[#F5EEFF]">
                  Login / Sign Up
                </Link>
              )}
              {isAdmin && (
                <Link to="/admin" onClick={() => setMobileOpen(false)} className="rounded-xl px-3 py-2 text-sm font-bold text-[#6D1CE8] hover:bg-[#F5EEFF]">
                  Admin Panel
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
