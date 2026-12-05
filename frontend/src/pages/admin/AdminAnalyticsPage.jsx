import { useState, useEffect } from 'react';
import api from '../../services/api';
import { formatINR } from '../../utils/formatters';
import {
  RevenueOverviewCard,
  SalesBarChart,
  TrafficDonutChart,
} from '../../components/admin/AdminCharts';

export default function AdminAnalyticsPage() {
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/orders'),
      api.get('/products', { params: { size: 50 } }),
    ])
      .then(([d, o, p]) => {
        setDashboard(d.data);
        setOrders(o.data || []);
        setProducts(p.data?.content || []);
      })
      .catch(() => {});
  }, []);

  const totalRevenue = Number(dashboard?.totalRevenue || 0);
  const totalOrders = Number(dashboard?.totalOrders || 0);
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const categorySales = Object.entries(
    products.reduce((acc, p) => {
      const key = p.categoryName || 'Other';
      acc[key] = (acc[key] || 0) + Number(p.salesCount || 0);
      return acc;
    }, {})
  )
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#1F3A5F]">Store Analytics</h1>
        <p className="text-sm text-[#6A789A]">
          Deep revenue trends, category demand, and traffic source performance
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-5 shadow-card">
          <p className="text-xs font-bold uppercase text-[#6A789A]">Total Store Revenue</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#1F3A5F]">
            {formatINR(totalRevenue)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-5 shadow-card">
          <p className="text-xs font-bold uppercase text-[#6A789A]">Average Order Value</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#5AA9E6]">
            {formatINR(avgOrderValue)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-5 shadow-card">
          <p className="text-xs font-bold uppercase text-[#6A789A]">Catalog Units Sold</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-[#222831]">
            {products.reduce((s, p) => s + Number(p.salesCount || 0), 0)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <RevenueOverviewCard orders={orders} title="Revenue Trajectory" />
        </div>
        <div className="rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card lg:col-span-4">
          <h2 className="mb-4 font-display text-lg font-bold text-[#1F3A5F]">Traffic Breakdown</h2>
          <TrafficDonutChart />
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card">
        <h2 className="mb-4 font-display text-lg font-bold text-[#1F3A5F]">
          Category Sales Comparison
        </h2>
        <SalesBarChart data={categorySales} />
      </div>
    </div>
  );
}
