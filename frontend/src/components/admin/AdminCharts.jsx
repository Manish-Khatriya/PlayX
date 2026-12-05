import { useState, useMemo } from 'react';
import { Calendar } from 'lucide-react';
import { formatINR } from '../../utils/formatters';

export const REVENUE_RANGES = [
  { value: '3d', label: 'Last 3 Days', subtitle: 'Daily revenue over the last 3 days (INR)' },
  { value: 'weekly', label: 'Weekly (7 Days)', subtitle: 'Daily revenue over the last 7 days (INR)' },
  { value: 'monthly', label: 'Monthly (30 Days)', subtitle: 'Weekly revenue breakdown over the last 30 days (INR)' },
  { value: 'quarterly', label: 'Quarterly', subtitle: 'Quarterly revenue performance Q1–Q4 (INR)' },
  { value: 'yearly', label: 'Yearly', subtitle: 'Monthly revenue performance this year (INR)' },
];

export function buildRevenueSeries(orders = [], range = 'yearly') {
  const validOrders = orders.filter(
    (o) =>
      o.createdAt &&
      (o.orderStatus || '').toUpperCase() !== 'CANCELLED' &&
      (o.paymentStatus || '').toUpperCase() !== 'FAILED'
  );

  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const fmtDay = (d) =>
    d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

  if (range === '3d' || range === 'weekly') {
    const days = range === '3d' ? 3 : 7;
    const buckets = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayStart = startOfDay(d);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayEnd.getDate() + 1);

      const matching = validOrders.filter((o) => {
        const od = new Date(o.createdAt);
        return od >= dayStart && od < dayEnd;
      });
      buckets.push({
        label: i === 0 ? 'Today' : fmtDay(d),
        revenue: matching.reduce((s, o) => s + Number(o.grandTotal || 0), 0),
        orders: matching.length,
      });
    }
    return buckets;
  }

  if (range === 'monthly') {
    // 4 rolling 7-8 day buckets covering last 30 days
    const buckets = [];
    for (let w = 3; w >= 0; w--) {
      const end = new Date(now);
      end.setDate(now.getDate() - w * 7 + 1);
      const endDay = startOfDay(end);
      const startDay = new Date(endDay);
      startDay.setDate(endDay.getDate() - (w === 3 ? 9 : 7));

      const matching = validOrders.filter((o) => {
        const od = new Date(o.createdAt);
        return od >= startDay && od < endDay;
      });
      buckets.push({
        label: `Week ${4 - w}`,
        revenue: matching.reduce((s, o) => s + Number(o.grandTotal || 0), 0),
        orders: matching.length,
      });
    }
    return buckets;
  }

  if (range === 'quarterly') {
    const year = now.getFullYear();
    return [0, 1, 2, 3].map((q) => {
      const startMonth = q * 3;
      const matching = validOrders.filter((o) => {
        const od = new Date(o.createdAt);
        return (
          od.getFullYear() === year &&
          od.getMonth() >= startMonth &&
          od.getMonth() < startMonth + 3
        );
      });
      return {
        label: `Q${q + 1} ${year}`,
        revenue: matching.reduce((s, o) => s + Number(o.grandTotal || 0), 0),
        orders: matching.length,
      };
    });
  }

  // Yearly: Jan to Dec of current year
  const year = now.getFullYear();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months.map((m, idx) => {
    const matching = validOrders.filter((o) => {
      const od = new Date(o.createdAt);
      return od.getFullYear() === year && od.getMonth() === idx;
    });
    return {
      label: m,
      revenue: matching.reduce((s, o) => s + Number(o.grandTotal || 0), 0),
      orders: matching.length,
    };
  });
}

/**
 * Interactive Revenue Overview Card with Timeframe Selector
 */
export function RevenueOverviewCard({ orders = [], title = 'Revenue Overview' }) {
  const [range, setRange] = useState('weekly');

  const series = useMemo(() => buildRevenueSeries(orders, range), [orders, range]);
  const rangeMeta = REVENUE_RANGES.find((r) => r.value === range) || REVENUE_RANGES[1];
  const periodRevenue = series.reduce((sum, pt) => sum + Number(pt.revenue || 0), 0);
  const periodOrders = series.reduce((sum, pt) => sum + Number(pt.orders || 0), 0);

  return (
    <div className="rounded-2xl border border-[#E5ECF6] bg-white p-6 shadow-card">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1F3A5F]">{title}</h2>
          <p className="text-xs text-[#6A789A]">{rangeMeta.subtitle}</p>
          <div className="mt-2 flex items-center gap-3 text-xs">
            <span className="font-display text-base font-extrabold text-[#1F3A5F]">
              {formatINR(periodRevenue)}
            </span>
            <span className="rounded-full bg-[#EAF4F4] px-2.5 py-0.5 font-semibold text-[#1F3A5F]">
              {periodOrders} {periodOrders === 1 ? 'order' : 'orders'}
            </span>
          </div>
        </div>

        {/* Timeframe Selector Dropdown */}
        <div className="relative flex items-center">
          <Calendar className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#1F3A5F]" />
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Select revenue timeframe"
            className="cursor-pointer rounded-xl border border-[#DCE5F2] bg-[#EAF4F4]/80 py-2 pl-8 pr-3 text-xs font-bold text-[#1F3A5F] transition-colors hover:border-[#5AA9E6] focus:border-[#5AA9E6] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5AA9E6]/20"
          >
            {REVENUE_RANGES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <RevenueLineChart data={series} />
    </div>
  );
}

/**
 * Smooth SVG Blue Gradient Line/Area Chart (Revenue Overview)
 */
export function RevenueLineChart({ data = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const chartData =
    data.length > 0
      ? data
      : [
          { label: 'Day 1', revenue: 0, orders: 0 },
          { label: 'Day 2', revenue: 0, orders: 0 },
          { label: 'Today', revenue: 0, orders: 0 },
        ];

  const width = 640;
  const height = 220;
  const padX = 32;
  const padY = 26;
  const rawMax = Math.max(...chartData.map((d) => Number(d.revenue || 0)));
  const maxVal = rawMax > 0 ? rawMax * 1.18 : 1000;

  const points = chartData.map((d, i) => {
    const x = padX + (i * (width - padX * 2)) / Math.max(chartData.length - 1, 1);
    const y = height - padY - (Number(d.revenue || 0) / maxVal) * (height - padY * 2);
    return { x, y, ...d };
  });

  // Smooth cubic bezier path
  const linePath = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, '');

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`;

  // Default highlight: highest non-zero point or latest point
  const defaultIdx = (() => {
    let best = points.length - 1;
    for (let i = points.length - 1; i >= 0; i--) {
      if (Number(points[i].revenue) > 0) {
        best = i;
        break;
      }
    }
    return best;
  })();

  const activeIdx = hoveredIdx !== null && points[hoveredIdx] ? hoveredIdx : defaultIdx;
  const activePt = points[activeIdx];

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height + 24}`} className="h-56 w-full overflow-visible">
        <defs>
          <linearGradient id="playxRevFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5AA9E6" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#EAF4F4" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="playxRevStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#1F3A5F" />
            <stop offset="100%" stopColor="#5AA9E6" />
          </linearGradient>
        </defs>

        {/* Horizontal Grid Lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + t * (height - padY * 2);
          return (
            <line
              key={t}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#E8EEF7"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
          );
        })}

        {/* Area & Smooth Line */}
        <path d={areaPath} fill="url(#playxRevFill)" />
        <path
          d={linePath}
          fill="none"
          stroke="url(#playxRevStroke)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Active Vertical Guide & Tooltip Pill */}
        {activePt && (
          <g>
            <line
              x1={activePt.x}
              y1={activePt.y}
              x2={activePt.x}
              y2={height - padY}
              stroke="#5AA9E6"
              strokeDasharray="3 3"
              strokeWidth="1.5"
            />
            <rect
              x={Math.min(Math.max(activePt.x - 48, 6), width - 102)}
              y={Math.max(activePt.y - 36, 0)}
              width="96"
              height="24"
              rx="8"
              fill="#1F3A5F"
            />
            <text
              x={Math.min(Math.max(activePt.x, 54), width - 54)}
              y={Math.max(activePt.y - 20, 16)}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="700"
            >
              {formatINR(activePt.revenue)}
            </text>
          </g>
        )}

        {/* Interactive Data Points & X-Axis Labels */}
        {points.map((pt, i) => (
          <g
            key={pt.label + i}
            className="cursor-pointer"
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={i === activeIdx ? 6 : 4}
              fill={i === activeIdx ? '#5AA9E6' : '#FFFFFF'}
              stroke="#1F3A5F"
              strokeWidth="2.5"
            />
            <text
              x={pt.x}
              y={height + 10}
              textAnchor="middle"
              fill={i === activeIdx ? '#1F3A5F' : '#6A789A'}
              fontSize="11"
              fontWeight={i === activeIdx ? '700' : '500'}
            >
              {pt.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Clean Bar Chart (Sales Analytics)
 */
export function SalesBarChart({ data = [] }) {
  const bars =
    data.length > 0
      ? data
      : [
          { label: 'Headsets', value: 38 },
          { label: 'Controllers', value: 52 },
          { label: 'Mice', value: 44 },
          { label: 'Keyboards', value: 29 },
          { label: 'Mouse Pads', value: 35 },
          { label: 'Chairs', value: 16 },
        ];

  const maxVal = Math.max(...bars.map((b) => Number(b.value || 0)), 1);

  return (
    <div className="w-full overflow-x-auto pb-2">
      <div className="flex h-52 min-w-max items-end justify-between gap-3 sm:gap-4 pt-4 px-1">
        {bars.map((bar, idx) => {
          const pct = Math.max(12, Math.round((Number(bar.value || 0) / maxVal) * 100));
          const isPeak = Number(bar.value) === maxVal;
          return (
            <div
              key={bar.label + idx}
              className="group flex w-[60px] sm:w-[70px] shrink-0 flex-col items-center gap-2"
            >
              <span className="text-[11px] font-bold text-[#1F3A5F] opacity-85 group-hover:opacity-100">
                {bar.value}
              </span>
              <div className="flex h-36 w-9 sm:w-10 items-end rounded-xl bg-[#F5F8FC] p-1 border border-[#E5ECF6]/80">
                <div
                  style={{ height: `${pct}%` }}
                  className={`w-full rounded-lg transition-all duration-300 ${
                    isPeak
                      ? 'bg-gradient-to-t from-[#1F3A5F] to-[#5AA9E6]'
                      : 'bg-[#5AA9E6]/75 group-hover:bg-[#1F3A5F]'
                  }`}
                />
              </div>
              <span
                title={bar.label}
                className="w-full truncate text-center text-[11px] font-medium text-[#6A789A]"
              >
                {bar.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Clean Donut Chart (Traffic Sources)
 */
export function TrafficDonutChart({
  segments = [
    { label: 'Organic Search', value: 48, color: '#1F3A5F' },
    { label: 'Direct Store', value: 24, color: '#5AA9E6' },
    { label: 'Gaming Social', value: 18, color: '#8DC6F2' },
    { label: 'Referrals', value: 10, color: '#CBE6F9' },
  ],
  centerLabel = '72%',
  centerSub = 'Organic + Direct',
}) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((s, item) => s + item.value, 0) || 1;
  let cumulative = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
      <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="#EAF4F4" strokeWidth="16" />
          {segments.map((seg) => {
            const pct = seg.value / total;
            const dash = pct * circumference;
            const offset = -cumulative * circumference;
            cumulative += pct;
            return (
              <circle
                key={seg.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-2xl font-extrabold text-[#1F3A5F]">{centerLabel}</span>
          <span className="text-[10px] font-medium text-[#6A789A]">{centerSub}</span>
        </div>
      </div>

      <div className="w-full space-y-2.5">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="font-medium text-[#222831]">{seg.label}</span>
            </div>
            <span className="font-bold text-[#1F3A5F]">{seg.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
