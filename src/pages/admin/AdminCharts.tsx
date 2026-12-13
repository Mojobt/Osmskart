import { useState } from 'react';
import { AlertTriangle, ArrowUpRight, IndianRupee, Package, ShoppingCart, Users } from 'lucide-react';
import { formatINR } from '../../lib/api';
import type { AdminStats } from '../../types';

interface AdminOverviewProps {
  stats: AdminStats | null;
  range: string;
  onRangeChange: (r: string) => void;
  onNavigateTab: (tab: string) => void;
}

export function AdminOverview({ stats, range, onRangeChange, onNavigateTab }: AdminOverviewProps) {
  const [hoveredDay, setHoveredDay] = useState<{ date: string; revenue: number; orders: number } | null>(null);

  if (!stats) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-slate-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  const maxDailyRev = Math.max(1, ...stats.dailySales.map((d) => d.revenue));
  const maxCatRev = Math.max(1, ...stats.categorySales.map((c) => c.revenue));
  const maxMonthRev = Math.max(1, ...stats.monthlyRevenue.map((m) => m.revenue));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Store Analytics Overview</h2>
          <p className="text-xs text-slate-500">Live revenue, order pipeline, and inventory health across OSMSKART.</p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(
            [
              ['7d', '7 Days'],
              ['30d', '30 Days'],
              ['90d', '90 Days'],
              ['all', 'All Time'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => onRangeChange(val)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                range === val ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Revenue</span>
            <IndianRupee className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatINR(stats.totalRevenue)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">Excludes cancelled orders</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Orders</span>
            <ShoppingCart className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.totalOrders}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.deliveredOrders} delivered · {stats.pendingOrders} pending
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Catalog & Stock</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.totalProducts}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('inventory')}
            className={`text-xs mt-1 inline-flex items-center gap-1 font-semibold ${
              stats.lowStockProducts > 0 ? 'text-orange-600 hover:underline' : 'text-emerald-700'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{stats.lowStockProducts} low-stock alerts</span>
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Registered Customers</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="font-mono text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {stats.totalCustomers}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('customers')}
            className="text-xs text-blue-600 hover:underline mt-1 inline-flex items-center gap-0.5 font-semibold"
          >
            <span>Manage customers</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Pipeline Status Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {(
          [
            ['Pending / Confirmed', stats.pendingOrders, 'text-blue-700 bg-blue-50 border-blue-200'],
            ['Processing / Packed', stats.processingOrders, 'text-amber-700 bg-amber-50 border-amber-200'],
            ['Shipped / Transit', stats.shippedOrders, 'text-indigo-700 bg-indigo-50 border-indigo-200'],
            ['Delivered', stats.deliveredOrders, 'text-emerald-700 bg-emerald-50 border-emerald-200'],
            ['Cancelled', stats.cancelledOrders, 'text-red-700 bg-red-50 border-red-200'],
          ] as const
        ).map(([label, count, cls]) => (
          <div key={label} className={`border rounded-xl p-3.5 ${cls}`}>
            <div className="text-xs font-medium">{label}</div>
            <div className="font-mono text-xl font-bold mt-1 tabular-nums">{count}</div>
          </div>
        ))}
      </div>

      {/* Charts Row 1: Daily Sales & Monthly Revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">Daily Sales (Last 14 Days)</h3>
              <p className="text-xs text-slate-500">Hover bars to inspect daily revenue and order volume.</p>
            </div>
            {hoveredDay && (
              <div className="text-right text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                <span className="font-mono font-semibold text-slate-900">{hoveredDay.date}</span>
                <span className="mx-2 text-slate-300">|</span>
                <span className="font-mono font-bold text-blue-600 tabular-nums">
                  {formatINR(hoveredDay.revenue)}
                </span>
                <span className="text-slate-500 ml-1.5">({hoveredDay.orders} orders)</span>
              </div>
            )}
          </div>

          <div className="h-52 flex items-end gap-1.5 pt-4 border-b border-slate-200 pb-2">
            {stats.dailySales.map((d) => {
              const heightPct = d.revenue > 0 ? Math.max(8, Math.round((d.revenue / maxDailyRev) * 100)) : 3;
              return (
                <div
                  key={d.date}
                  onMouseEnter={() => setHoveredDay(d)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
                >
                  <div
                    className={`w-full rounded-t-md transition-colors ${
                      d.revenue > 0 ? 'bg-blue-600 group-hover:bg-blue-700' : 'bg-slate-200'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[11px] font-mono text-slate-400">
            <span>{stats.dailySales[0]?.date}</span>
            <span>{stats.dailySales[Math.floor(stats.dailySales.length / 2)]?.date}</span>
            <span>{stats.dailySales[stats.dailySales.length - 1]?.date}</span>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">Monthly Revenue</h3>
          {stats.monthlyRevenue.length === 0 ? (
            <p className="text-xs text-slate-500 py-10 text-center">No revenue recorded in selected window.</p>
          ) : (
            <div className="space-y-3">
              {stats.monthlyRevenue.map((m) => (
                <div key={m.month} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-mono font-semibold text-slate-700">{m.month}</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {formatINR(m.revenue)} · {m.orders} orders
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-900 rounded-full"
                      style={{ width: `${Math.max(6, Math.round((m.revenue / maxMonthRev) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-xs font-semibold text-slate-700 mb-2">Order Status Mix</h4>
            <div className="space-y-1.5">
              {stats.orderStatusBreakdown.map((s) => (
                <div key={s.status} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600">{s.status}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">{s.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Category Sales & Best Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">Category-Wise Sales</h3>
          {stats.categorySales.length === 0 ? (
            <p className="text-xs text-slate-500">No category sales yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.categorySales.map((cat) => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-800">{cat.category}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatINR(cat.revenue)} ({cat.units} units)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-500 rounded-full"
                      style={{ width: `${Math.max(5, Math.round((cat.revenue / maxCatRev) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900">Best-Selling Products</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View catalog
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-500">
                  <th className="py-2 font-semibold">SKU</th>
                  <th className="py-2 font-semibold">Product</th>
                  <th className="py-2 font-semibold text-right">Units Sold</th>
                  <th className="py-2 font-semibold text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.bestSellingProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-2.5 font-mono text-slate-600">{p.sku}</td>
                    <td className="py-2.5 font-medium text-slate-900">{p.name}</td>
                    <td className="py-2.5 font-mono text-right tabular-nums">{p.units}</td>
                    <td className="py-2.5 font-mono font-semibold text-slate-900 text-right tabular-nums">
                      {formatINR(p.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
