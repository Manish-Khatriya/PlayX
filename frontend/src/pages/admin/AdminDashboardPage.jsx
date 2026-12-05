import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IndianRupee,
  ShoppingBag,
  Package,
  Users,
  TrendingUp,
  Plus,
  ArrowUpRight,
  Eye,
  Sparkles,
  Star,
} from 'lucide-react';
import api from '../../services/api';
import { formatINR, formatDate, getStatusBadgeStyle } from '../../utils/formatters';
import {
  RevenueOverviewCard,
  SalesBarChart,
  TrafficDonutChart,
} from '../../components/admin/AdminCharts';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [topReviews, setTopReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const [dashRes, ordRes, prodRes, revRes] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/orders'),
          api.get('/products', { params: { size: 50 } }),
          api.get('/admin/reviews/top'),
        ]);
        setData(dashRes.data);
        setOrders(ordRes.data || []);
        setProducts(prodRes.data?.content || []);
        setTopReviews(revRes.data || []);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 animate-pulse rounded-2xl bg-white border border-[#E5ECF6]" />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl bg-white border border-[#E5ECF6]" />
          ))}
        </div>
      </div>
    );
  }

  // Derive live category sales bar chart from real MySQL products
  const categorySalesMap = products.reduce((acc, p) => {
    const cat = p.categoryName || 'Other';
    acc[cat] = (acc[cat] || 0) + Number(p.salesCount || 0);
    return acc;
  }, {});
  const categoryBars = Object.entries(categorySalesMap)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatINR(data?.totalRevenue || 0),
      growth: '+12.4%',
      sub: 'vs last month',
      icon: IndianRupee,
    },
    {
      label: 'Total Orders',
      value: data?.totalOrders ?? 0,
      growth: '+14.2%',
      sub: 'vs last month',
      icon: ShoppingBag,
    },
    {
      label: 'Total Products',
      value: data?.totalProducts ?? 0,
      growth: '+6.8%',
      sub: 'active catalog',
      icon: Package,
    },
    {
      label: 'Total Customers',
      value: data?.totalCustomers ?? 0,
      growth: '+18.5%',
      sub: 'vs last month',
      icon: Users,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner (Glass-inspired Soft Navy/Cyan Header) */}
      <div className="relative overflow-hidden rounded-2xl border border-[#DCE8F6] bg-gradient-to-r from-[#1F3A5F] via-[#264B7A] to-[#5AA9E6] p-6 sm:p-8 text-white shadow-sm">
        <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-[#EAF4F4]/10 blur-2xl" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#EAF4F4] backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" />
              PlayX Analytics &amp; Operations
            </span>
            <h1 className="mt-2.5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              Welcome Back, Admin!
            </h1>
            <p className="mt-1 max-w-xl text-sm text-[#EAF4F4]/90">
              Manage your gaming store, monitor real-time orders, and track your business
              performance.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
            <Link
              to="/admin/analytics"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
            >
              <span>Analytics</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" />
            </Link>
            <button
              onClick={() => navigate('/admin/products?add=true')}
              data-keep-light="true"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm font-bold text-[#1F3A5F] shadow-sm transition-all hover:bg-[#EAF4F4]"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Add Product</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Stat Cards (2-col compact on mobile, 4-col on xl desktop) */}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        {kpis.map(({ label, value, growth, sub, icon: Icon }) => (
          <div
            key={label}
            className="group rounded-2xl border border-[#E5ECF6] bg-white p-4 sm:p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#5AA9E6]/60 hover:shadow-card-hover"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-[#6A789A] truncate">
                {label}
              </span>
              <div className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF4F4] text-[#1F3A5F] transition-colors group-hover:bg-[#1F3A5F] group-hover:text-white">
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
            </div>
            <p className="mt-2.5 sm:mt-3 font-display text-xl sm:text-3xl font-extrabold tracking-tight text-[#222831] truncate">
              {value}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                <TrendingUp className="h-3 w-3" /> {growth}
              </span>
              <span className="hidden sm:inline text-[#6A789A]">{sub}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Analytics Row 1: Revenue Overview Line Chart + Traffic Sources Donut */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <RevenueOverviewCard orders={orders} title="Revenue Overview" />
        </div>

        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card lg:col-span-4 flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-[#1F3A5F]">Traffic Sources</h2>
            <p className="text-xs text-[#6A789A]">Storefront acquisition channel share</p>
          </div>
          <TrafficDonutChart />
        </div>
      </div>

      {/* Analytics Row 2: Sales Analytics Bar Chart + Top Selling Products */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1F3A5F]">Sales Analytics</h2>
              <p className="text-xs text-[#6A789A]">Units sold by gaming category</p>
            </div>
            <Link
              to="/admin/analytics"
              className="text-xs font-semibold text-[#5AA9E6] hover:text-[#1F3A5F]"
            >
              Full Report &rarr;
            </Link>
          </div>
          <SalesBarChart data={categoryBars} />
        </div>

        {/* Top Selling Products */}
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1F3A5F]">
                Top Selling Products
              </h2>
              <p className="text-xs text-[#6A789A]">Best-performing accessories in PlayX catalog</p>
            </div>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-[#5AA9E6] hover:text-[#1F3A5F]"
            >
              Manage All &rarr;
            </Link>
          </div>

          <div className="divide-y divide-[#E5ECF6]">
            {(data?.bestSellingProducts || []).slice(0, 5).map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="h-12 w-12 shrink-0 rounded-xl bg-[#F5F8FC] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#222831]">{p.name}</p>
                    <p className="text-xs text-[#6A789A]">
                      {p.brandName} &bull; {p.salesCount || 0} sold
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      p.stockQuantity === 0
                        ? 'bg-rose-50 text-rose-600'
                        : p.stockQuantity <= 10
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-[#EAF4F4] text-[#1F3A5F]'
                    }`}
                  >
                    {p.stockQuantity === 0
                      ? 'Out of Stock'
                      : p.stockQuantity <= 10
                      ? `Low (${p.stockQuantity})`
                      : `In Stock (${p.stockQuantity})`}
                  </span>
                  <span className="font-display text-sm font-extrabold text-[#1F3A5F]">
                    {formatINR(p.price)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders (Mobile Cards + Desktop Table) */}
      <div className="rounded-2xl border border-[#E5ECF6] bg-white p-4 sm:p-6 shadow-card">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1F3A5F]">Recent Orders</h2>
            <p className="text-xs text-[#6A789A]">Latest customer purchases and fulfillment status</p>
          </div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 rounded-xl bg-[#F5F8FC] px-3.5 py-2 text-xs font-bold text-[#1F3A5F] hover:bg-[#EAF4F4] transition-colors"
          >
            View All Orders &rarr;
          </Link>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="space-y-3 md:hidden">
          {(data?.recentOrders || []).map((ord) => {
            const firstProduct = ord.items?.[0]?.productName || 'Gaming Accessory';
            const extraCount = (ord.items?.length || 1) - 1;
            return (
              <div
                key={ord.id}
                className="rounded-2xl border border-[#E5ECF6] bg-[#F8FAFC] p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#1F3A5F]">
                      #{ord.orderNumber || `PLX-${ord.id}`}
                    </p>
                    <p className="text-xs font-semibold text-[#222831] truncate">
                      {ord.customerName}
                    </p>
                  </div>
                  <span className="font-display text-sm font-extrabold text-[#1F3A5F] shrink-0">
                    {formatINR(ord.grandTotal)}
                  </span>
                </div>
                <p className="text-xs text-[#6A789A] truncate">
                  {firstProduct}
                  {extraCount > 0 ? ` +${extraCount} more` : ''} &bull; {formatDate(ord.createdAt)}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E5ECF6]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getStatusBadgeStyle(
                        ord.paymentStatus
                      )}`}
                    >
                      {ord.paymentStatus}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getStatusBadgeStyle(
                        ord.orderStatus
                      )}`}
                    >
                      {ord.orderStatus}
                    </span>
                  </div>
                  <Link
                    to={`/orders/${ord.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5F2] bg-white px-2.5 py-1 text-xs font-semibold text-[#1F3A5F]"
                  >
                    <Eye className="h-3.5 w-3.5" /> View
                  </Link>
                </div>
              </div>
            );
          })}
          {(!data?.recentOrders || data.recentOrders.length === 0) && (
            <p className="py-8 text-center text-sm text-[#6A789A]">No customer orders yet.</p>
          )}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5ECF6] text-[11px] font-bold uppercase tracking-wider text-[#6A789A]">
                <th className="py-3 pr-4">Order ID</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Product</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Amount</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5ECF6]">
              {(data?.recentOrders || []).map((ord) => {
                const firstProduct = ord.items?.[0]?.productName || 'Gaming Accessory';
                const extraCount = (ord.items?.length || 1) - 1;
                return (
                  <tr key={ord.id} className="hover:bg-[#F5F8FC]/70 transition-colors">
                    <td className="py-3.5 pr-4 font-bold text-[#1F3A5F]">
                      #{ord.orderNumber || `PLX-${ord.id}`}
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="font-semibold text-[#222831]">{ord.customerName}</p>
                      <p className="text-xs text-[#6A789A]">{ord.customerEmail}</p>
                    </td>
                    <td className="py-3.5 pr-4 max-w-[200px]">
                      <p className="truncate font-medium text-[#222831]">{firstProduct}</p>
                      {extraCount > 0 && (
                        <p className="text-[11px] text-[#6A789A]">+{extraCount} more item(s)</p>
                      )}
                    </td>
                    <td className="py-3.5 pr-4 text-xs text-[#6A789A]">
                      {formatDate(ord.createdAt)}
                    </td>
                    <td className="py-3.5 pr-4 font-display font-bold text-[#222831]">
                      {formatINR(ord.grandTotal)}
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(
                          ord.paymentStatus
                        )}`}
                      >
                        {ord.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 pr-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadgeStyle(
                          ord.orderStatus
                        )}`}
                      >
                        {ord.orderStatus}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        to={`/orders/${ord.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#DCE5F2] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F3A5F] hover:border-[#5AA9E6] hover:bg-[#EAF4F4] transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {(!data?.recentOrders || data.recentOrders.length === 0) && (
            <p className="py-10 text-center text-sm text-[#6A789A]">
              No customer orders yet. Place a test order from the storefront to see live rows here.
            </p>
          )}
        </div>
      </div>

      {/* Top Customer Reviews */}
      <div className="rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1F3A5F]">Top Customer Reviews</h2>
            <p className="text-xs text-[#6A789A]">
              Highest-rated verified product feedback from PlayX gamers
            </p>
          </div>
          <span className="rounded-full bg-[#EAF4F4] px-3 py-1 text-xs font-bold text-[#1F3A5F]">
            {topReviews.length} {topReviews.length === 1 ? 'Review' : 'Reviews'}
          </span>
        </div>

        {topReviews.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#6A789A]">
            No customer reviews submitted yet. Reviews posted on product pages will appear here.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {topReviews.slice(0, 6).map((rev) => (
              <div
                key={rev.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E5ECF6] bg-[#F5F8FC]/60 p-4"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <img
                      src={rev.productImage}
                      alt={rev.productName}
                      className="h-11 w-11 shrink-0 rounded-xl bg-white object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#1F3A5F]">{rev.productName}</p>
                      <div className="mt-0.5 flex items-center gap-0.5">
                        {[...Array(5)].map((_, s) => (
                          <Star
                            key={s}
                            className={`h-3 w-3 ${
                              s < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  {rev.title && (
                    <p className="mt-2.5 text-xs font-bold text-[#222831]">{rev.title}</p>
                  )}
                  <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#6A789A]">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#E5ECF6] pt-2.5 text-[11px] text-[#6A789A]">
                  <span className="font-semibold text-[#222831]">{rev.userName}</span>
                  <span>{formatDate(rev.createdAt)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
