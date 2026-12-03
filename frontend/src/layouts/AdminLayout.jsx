import { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Users,
  Boxes,
  BarChart3,
  CreditCard,
  Settings,
  LogOut,
  Search,
  Bell,
  Store,
  Menu,
  X,
  CheckCircle2,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/admin/products?search=${encodeURIComponent(q)}` : '/admin/products');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-[#E5ECF6] px-6">
        <Logo size="sm" to="/admin" />
        <span className="rounded-lg bg-[#EAF4F4] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1F3A5F]">
          Admin
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-5 space-y-1">
        <form
          onSubmit={(e) => {
            handleSearch(e);
            setMobileOpen(false);
          }}
          className="mb-4 md:hidden"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A789A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, SKU..."
              className="w-full rounded-xl border border-[#DCE5F2] bg-[#F5F8FC] py-2 pl-9 pr-3 text-sm text-[#222831] placeholder:text-[#6A789A] focus:border-[#5AA9E6] focus:bg-white focus:outline-none"
            />
          </div>
        </form>
        <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-[#6A789A]">
          Main Menu
        </p>
        {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-[#1F3A5F] text-white shadow-sm'
                  : 'text-[#4B5563] hover:bg-[#F5F8FC] hover:text-[#1F3A5F]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-4 w-4 transition-colors ${
                    isActive ? 'text-[#5AA9E6]' : 'text-[#6A789A] group-hover:text-[#1F3A5F]'
                  }`}
                />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Actions */}
      <div className="border-t border-[#E5ECF6] p-3.5 space-y-1">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#1F3A5F] hover:bg-[#EAF4F4] transition-colors"
        >
          <Store className="h-4 w-4 text-[#5AA9E6]" />
          <span>View Storefront</span>
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F8FC] text-[#222831]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E5ECF6] bg-white lg:block sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1F3A5F]/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 z-20 rounded-lg p-1.5 text-[#6A789A] hover:bg-[#F5F8FC]"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#E5ECF6] bg-white/90 px-4 sm:px-6 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-[#1F3A5F] hover:bg-[#F5F8FC] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium text-[#6A789A]">PlayX Console</p>
              <h2 className="font-display text-sm sm:text-base font-bold text-[#1F3A5F] leading-tight">
                Welcome Admin
              </h2>
            </div>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A789A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, SKU, brands..."
                className="w-full rounded-xl border border-[#DCE5F2] bg-[#F5F8FC] py-2 pl-10 pr-4 text-sm text-[#222831] placeholder:text-[#6A789A] transition-all focus:border-[#5AA9E6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5AA9E6]/20"
              />
            </div>
          </form>

          {/* Right Controls: Notifications & Admin Profile */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setNotifOpen((p) => !p)}
                className="relative rounded-xl border border-[#E5ECF6] bg-[#F5F8FC] p-2 text-[#1F3A5F] hover:border-[#5AA9E6] hover:bg-[#EAF4F4] transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#5AA9E6] ring-2 ring-white" />
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-[calc(100vw-2rem)] max-w-72 rounded-2xl border border-[#E5ECF6] bg-white p-4 shadow-xl">
                    <div className="flex items-center justify-between border-b border-[#E5ECF6] pb-2.5">
                      <span className="font-display text-xs font-bold uppercase tracking-wider text-[#1F3A5F]">
                        Store Alerts
                      </span>
                      <span className="rounded-full bg-[#EAF4F4] px-2 py-0.5 text-[10px] font-bold text-[#1F3A5F]">
                        Live
                      </span>
                    </div>
                    <div className="mt-3 space-y-2.5 text-xs">
                      <div className="flex items-start gap-2.5 rounded-xl bg-[#F5F8FC] p-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#5AA9E6]" />
                        <div>
                          <p className="font-semibold text-[#222831]">Razorpay Test Mode Ready</p>
                          <p className="text-[#6A789A]">Online checkout &amp; verification active.</p>
                        </div>
                      </div>
                      <Link
                        to="/admin/inventory"
                        onClick={() => setNotifOpen(false)}
                        className="block rounded-xl bg-[#EAF4F4]/70 p-2.5 font-medium text-[#1F3A5F] hover:bg-[#EAF4F4]"
                      >
                        Check live product stock levels &rarr;
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5 border-l border-[#E5ECF6] pl-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1F3A5F] to-[#5AA9E6] text-xs font-bold text-white shadow-sm">
                {user?.fullName?.charAt(0)?.toUpperCase() || 'A'}
              </div>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-bold text-[#222831]">{user?.fullName || 'PlayX Admin'}</p>
                <p className="text-[11px] font-medium text-[#6A789A]">Store Administrator</p>
              </div>
            </div>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
