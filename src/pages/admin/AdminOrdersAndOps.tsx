import React, { useState } from 'react';
import { CheckCheck, Download, Eye, Plus, Printer, Search, Trash2, X } from 'lucide-react';
import { apiFetch, formatDateTime, formatINR } from '../../lib/api';
import { appwriteConfig, pingAppwrite } from '../../lib/appwrite';
import {
  ORDER_STATUSES,
  type Banner,
  type Category,
  type Coupon,
  type NotificationItem,
  type Order,
  type OrderStatus,
  type ShippingZone,
  type StoreSettings,
} from '../../types';

export interface AdminCustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: 'active' | 'blocked';
  createdAt: string;
  orderCount: number;
  totalSpent: number;
}

export function AdminOrdersTab({
  orders,
  settings,
  onRefresh,
  notify,
}: {
  orders: Order[];
  settings: StoreSettings | null;
  onRefresh: () => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selected, setSelected] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('Order Confirmed');
  const [tracking, setTracking] = useState('');
  const [courier, setCourier] = useState('');
  const [estDelivery, setEstDelivery] = useState('');
  const [payStatus, setPayStatus] = useState('paid');
  const [saving, setSaving] = useState(false);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.orderStatus !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openOrder = (o: Order) => {
    setSelected(o);
    setNextStatus(o.orderStatus);
    setTracking(o.trackingNumber || '');
    setCourier(o.courierName || 'BlueDart Express');
    setEstDelivery(o.estimatedDelivery || '');
    setPayStatus(o.paymentStatus);
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      const res = await apiFetch<{ order: Order }>(`/api/admin/orders/${selected.id}/status`, {
        method: 'PUT',
        body: JSON.stringify({
          orderStatus: nextStatus,
          trackingNumber: tracking,
          courierName: courier,
          estimatedDelivery: estDelivery,
          paymentStatus: payStatus,
        }),
      });
      setSelected(res.order);
      notify(`Order ${res.order.orderNumber} updated to ${res.order.orderStatus}.`, 'success');
      onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update order.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const exportOrdersCsv = () => {
    const headers = ['order_number', 'date', 'customer', 'email', 'payment_method', 'payment_status', 'order_status', 'total_inr'];
    const rows = filtered.map((o) => [
      o.orderNumber,
      o.createdAt.slice(0, 10),
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.customerEmail,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.totalAmount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `osmskart-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Order ID, customer name, or email..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg"
          >
            <option value="all">All Statuses</option>
            {ORDER_STATUSES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={exportOrdersCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-lg hover:bg-slate-50"
        >
          <Download className="w-3.5 h-3.5" /> Export Orders CSV
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto no-print">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Order ID</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Date</th>
              <th className="px-4 py-3 font-semibold">Payment</th>
              <th className="px-4 py-3 font-semibold">Order Status</th>
              <th className="px-4 py-3 font-semibold text-right">Amount</th>
              <th className="px-4 py-3 font-semibold text-right">Inspect</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-bold text-slate-900">{o.orderNumber}</td>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{o.customerName}</div>
                  <div className="text-[11px] text-slate-500">{o.customerEmail}</div>
                </td>
                <td className="px-4 py-3 font-mono text-slate-500">{formatDateTime(o.createdAt)}</td>
                <td className="px-4 py-3 font-mono uppercase">
                  {o.paymentMethod} ·{' '}
                  <span className={o.paymentStatus === 'paid' ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>
                    {o.paymentStatus}
                  </span>
                </td>
                <td className="px-4 py-3 font-semibold text-slate-800">{o.orderStatus}</td>
                <td className="px-4 py-3 font-mono font-bold text-right tabular-nums">{formatINR(o.totalAmount)}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => openOrder(o)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-100"
                  >
                    <Eye className="w-3.5 h-3.5" /> Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Order Detail + Printable Invoice Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="font-mono text-xs text-slate-500">TAX INVOICE & FULFILLMENT</div>
                <h3 className="font-display text-xl font-bold text-slate-900">Order #{selected.orderNumber}</h3>
                <div className="text-xs text-slate-500 mt-0.5">
                  {settings?.storeName || 'OSMSKART'} · GSTIN {settings?.gstin || '29AABCO4812K1Z5'}
                </div>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / Save PDF Invoice
                </button>
                <button type="button" onClick={() => setSelected(null)} className="p-1.5 text-slate-400 hover:text-slate-700">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div>
                <div className="font-semibold text-slate-500">Customer & Shipping Address</div>
                <div className="font-bold text-slate-900 mt-1 text-sm">{selected.customerName}</div>
                <div className="text-slate-600 mt-0.5">{selected.customerEmail} · {selected.customerPhone}</div>
                <div className="text-slate-700 mt-1">
                  {selected.shippingAddress.line1}, {selected.shippingAddress.city}, {selected.shippingAddress.state} -{' '}
                  <span className="font-mono">{selected.shippingAddress.pinCode}</span>
                </div>
              </div>
              <div className="sm:text-right">
                <div className="font-semibold text-slate-500">Order Totals</div>
                <div className="mt-1 space-y-0.5 font-mono">
                  <div>Subtotal: {formatINR(selected.subtotal)}</div>
                  {selected.discountAmount > 0 && <div>Discount: -{formatINR(selected.discountAmount)}</div>}
                  <div>Shipping: {formatINR(selected.shippingCharge)}</div>
                  <div>Included GST: {formatINR(selected.taxAmount)}</div>
                  <div className="text-sm font-bold text-slate-900 pt-1">Total: {formatINR(selected.totalAmount)}</div>
                </div>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">SKU</th>
                    <th className="px-4 py-2.5 font-semibold">Item</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Unit Price</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Qty</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selected.items?.map((it) => (
                    <tr key={it.id}>
                      <td className="px-4 py-2.5 font-mono text-slate-600">{it.sku}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {it.productName} <span className="text-slate-500">({it.variantLabel})</span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-right tabular-nums">{formatINR(it.unitPrice)}</td>
                      <td className="px-4 py-2.5 font-mono text-right tabular-nums">{it.quantity}</td>
                      <td className="px-4 py-2.5 font-mono font-semibold text-right tabular-nums">{formatINR(it.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form onSubmit={handleUpdateOrder} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4 no-print">
              <h4 className="font-display text-sm font-bold text-slate-900">Update Fulfillment & Payment Status</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order Status</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Status</label>
                  <select
                    value={payStatus}
                    onChange={(e) => setPayStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Courier Partner</label>
                  <input type="text" value={courier} onChange={(e) => setCourier(e.target.value)} className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tracking Number</label>
                  <input type="text" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="BD883920114IN" className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estimated Delivery Date</label>
                  <input type="date" value={estDelivery} onChange={(e) => setEstDelivery(e.target.value)} className="w-full px-3 py-2 font-mono bg-white border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="submit" disabled={saving} className="px-5 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  {saving ? 'Updating...' : 'Save Order Update & Notify Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminCustomersTab({
  customers,
  onRefresh,
  notify,
}: {
  customers: AdminCustomerRow[];
  onRefresh: () => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [q, setQ] = useState('');
  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(q.toLowerCase()) ||
      c.email.toLowerCase().includes(q.toLowerCase())
  );

  const toggleBlock = async (c: AdminCustomerRow) => {
    const next = c.status === 'active' ? 'blocked' : 'active';
    await apiFetch(`/api/admin/customers/${c.id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: next }),
    });
    notify(`${c.name} is now ${next}.`, 'info');
    onRefresh();
  };

  return (
    <div className="space-y-4">
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search registered customers..."
          className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg"
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Phone</th>
              <th className="px-4 py-3 font-semibold">Joined</th>
              <th className="px-4 py-3 font-semibold text-right">Orders</th>
              <th className="px-4 py-3 font-semibold text-right">Total Spent</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Access</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No registered customers match your search yet.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{c.name}</div>
                    <div className="text-[11px] text-slate-500">{c.email}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-600">{c.phone || '—'}</td>
                  <td className="px-4 py-3 font-mono text-slate-500">{formatDateTime(c.createdAt)}</td>
                  <td className="px-4 py-3 font-mono text-right tabular-nums">{c.orderCount}</td>
                  <td className="px-4 py-3 font-mono font-bold text-right tabular-nums">{formatINR(c.totalSpent)}</td>
                  <td className="px-4 py-3">
                    <span className={`font-semibold ${c.status === 'active' ? 'text-emerald-700' : 'text-red-600'}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void toggleBlock(c)}
                      className="px-3 py-1 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      {c.status === 'active' ? 'Block' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCouponsAndShippingTab({
  coupons,
  zones,
  categories,
  onRefresh,
  notify,
}: {
  coupons: Coupon[];
  zones: ShippingZone[];
  categories: Category[];
  onRefresh: () => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState(15);
  const [minOrder, setMinOrder] = useState(999);
  const [maxDiscount, setMaxDiscount] = useState(1500);
  const [catId, setCatId] = useState('');
  const [usageLimit, setUsageLimit] = useState(100);

  const [pinPrefix, setPinPrefix] = useState('');
  const [zoneCity, setZoneCity] = useState('');
  const [zoneState, setZoneState] = useState('');
  const [zoneCharge, setZoneCharge] = useState(79);
  const [zoneDays, setZoneDays] = useState('2–3 Business Days');

  const createCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code,
          discountType,
          discountValue,
          minOrderAmount: minOrder,
          maxDiscount,
          categoryId: catId || null,
          usageLimit,
        }),
      });
      setCode('');
      notify('Coupon created.', 'success');
      onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to create coupon.', 'error');
    }
  };

  const toggleCoupon = async (c: Coupon) => {
    await apiFetch(`/api/admin/coupons/${c.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status: c.status === 'active' ? 'inactive' : 'active' }),
    });
    onRefresh();
  };

  const deleteCoupon = async (id: string) => {
    await apiFetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  const createZone = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/admin/shipping-zones', {
      method: 'POST',
      body: JSON.stringify({
        pinPrefix,
        city: zoneCity,
        state: zoneState,
        deliveryCharge: zoneCharge,
        estimatedDays: zoneDays,
      }),
    });
    setPinPrefix('');
    setZoneCity('');
    setZoneState('');
    notify('Shipping zone added.', 'success');
    onRefresh();
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-4 py-3 border-b border-slate-200 font-display text-sm font-bold text-slate-900">
            Active & Scheduled Coupons
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Code</th>
                <th className="px-4 py-2.5 font-semibold">Discount</th>
                <th className="px-4 py-2.5 font-semibold text-right">Min Order</th>
                <th className="px-4 py-2.5 font-semibold text-right">Used</th>
                <th className="px-4 py-2.5 font-semibold">Status</th>
                <th className="px-4 py-2.5 font-semibold text-right">Delete</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-2.5 font-mono font-bold text-slate-900">{c.code}</td>
                  <td className="px-4 py-2.5 font-mono">
                    {c.discountType === 'percentage' ? `${c.discountValue}%` : formatINR(c.discountValue)}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-right tabular-nums">{formatINR(c.minOrderAmount)}</td>
                  <td className="px-4 py-2.5 font-mono text-right tabular-nums">
                    {c.usedCount}/{c.usageLimit || '∞'}
                  </td>
                  <td className="px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => void toggleCoupon(c)}
                      className={`font-semibold ${c.status === 'active' ? 'text-emerald-700' : 'text-slate-400'}`}
                    >
                      {c.status}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button type="button" onClick={() => void deleteCoupon(c.id)} className="text-slate-400 hover:text-red-600 p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={createCoupon} className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
          <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> Create Coupon
          </h3>
          <input type="text" required placeholder="Code (e.g. FESTIVE20)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg uppercase" />
          <div className="grid grid-cols-2 gap-2">
            <select value={discountType} onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')} className="px-3 py-2 border border-slate-300 rounded-lg bg-white">
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed (₹)</option>
            </select>
            <input type="number" required min={1} value={discountValue} onChange={(e) => setDiscountValue(Number(e.target.value))} className="px-3 py-2 font-mono border border-slate-300 rounded-lg" />
            <input type="number" placeholder="Min Order ₹" value={minOrder} onChange={(e) => setMinOrder(Number(e.target.value))} className="px-3 py-2 font-mono border border-slate-300 rounded-lg" />
            <input type="number" placeholder="Max Discount ₹" value={maxDiscount} onChange={(e) => setMaxDiscount(Number(e.target.value))} className="px-3 py-2 font-mono border border-slate-300 rounded-lg" />
          </div>
          <select value={catId} onChange={(e) => setCatId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
            <option value="">All Categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <input type="number" placeholder="Usage Limit" value={usageLimit} onChange={(e) => setUsageLimit(Number(e.target.value))} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
          <button type="submit" className="w-full py-2.5 font-semibold bg-blue-600 text-white rounded-lg">Create Coupon</button>
        </form>
      </div>

      {/* Shipping Zones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <div className="px-4 py-3 border-b border-slate-200 font-display text-sm font-bold text-slate-900">
            PIN-Code Shipping Zones
          </div>
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-semibold">PIN Prefix</th>
                <th className="px-4 py-2.5 font-semibold">City / State</th>
                <th className="px-4 py-2.5 font-semibold">ETA</th>
                <th className="px-4 py-2.5 font-semibold text-right">Fee</th>
                <th className="px-4 py-2.5 font-semibold">COD</th>
                <th className="px-4 py-2.5 font-semibold text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {zones.map((z) => (
                <tr key={z.id}>
                  <td className="px-4 py-2.5 font-mono font-bold">{z.pinPrefix}xxx</td>
                  <td className="px-4 py-2.5">{z.city}, {z.state}</td>
                  <td className="px-4 py-2.5">{z.estimatedDays}</td>
                  <td className="px-4 py-2.5 font-mono text-right">{formatINR(z.deliveryCharge)}</td>
                  <td className="px-4 py-2.5">{z.codAvailable ? 'Yes' : 'No'}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/admin/shipping-zones/${z.id}`, { method: 'DELETE' });
                        onRefresh();
                      }}
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <form onSubmit={createZone} className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
          <h3 className="font-display text-sm font-bold text-slate-900">Add PIN Shipping Zone</h3>
          <input type="text" required maxLength={6} placeholder="PIN Prefix (e.g. 302)" value={pinPrefix} onChange={(e) => setPinPrefix(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
          <div className="grid grid-cols-2 gap-2">
            <input type="text" required placeholder="City" value={zoneCity} onChange={(e) => setZoneCity(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
            <input type="text" required placeholder="State" value={zoneState} onChange={(e) => setZoneState(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" required placeholder="Fee ₹" value={zoneCharge} onChange={(e) => setZoneCharge(Number(e.target.value))} className="px-3 py-2 font-mono border border-slate-300 rounded-lg" />
            <input type="text" required placeholder="ETA" value={zoneDays} onChange={(e) => setZoneDays(e.target.value)} className="px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <button type="submit" className="w-full py-2.5 font-semibold bg-slate-900 text-white rounded-lg">Add Zone</button>
        </form>
      </div>
    </div>
  );
}

export function AdminNotificationsAndSettingsTab({
  mode,
  notifications,
  banners,
  settings,
  onRefresh,
  notify,
}: {
  mode: 'alerts' | 'settings';
  notifications: NotificationItem[];
  banners: Banner[];
  settings: StoreSettings | null;
  onRefresh: () => void;
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const [form, setForm] = useState<StoreSettings>(
    settings || {
      storeName: 'OSMSKART',
      tagline: '',
      supportEmail: '',
      supportPhone: '',
      businessAddress: '',
      gstin: '',
      currency: 'INR',
      taxPercent: 18,
      defaultShippingCharge: 99,
      freeShippingThreshold: 1999,
      codEnabled: true,
      razorpayKeyId: '',
      razorpayConfigured: false,
      emailNotificationsEnabled: true,
      smsWebhookReady: true,
      whatsappWebhookReady: true,
      socialInstagram: '',
      socialTwitter: '',
      socialYoutube: '',
    }
  );
  const [razorpaySecret, setRazorpaySecret] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSub, setBannerSub] = useState('');

  if (mode === 'alerts') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">Notifications & Alert Stream</h3>
              <p className="text-xs text-slate-500">Order confirmations, payment receipts, low-stock alerts, and email dispatches.</p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await apiFetch('/api/admin/notifications/read-all', { method: 'PUT' });
                onRefresh();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <CheckCheck className="w-3.5 h-3.5" /> Mark Admin Alerts Read
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            {notifications.map((n) => (
              <div key={n.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">
                    {n.title} <span className="font-mono text-[11px] text-slate-400 ml-1">[{n.recipientType} · {n.channel}]</span>
                  </div>
                  <div className="text-slate-600 mt-0.5">{n.message}</div>
                </div>
                <span className="font-mono text-slate-400 shrink-0">{formatDateTime(n.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">Storefront Banners</h3>
          <div className="divide-y divide-slate-100">
            {banners.map((b) => (
              <div key={b.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">{b.title}</div>
                  <div className="text-slate-500">{b.placement} · {b.ctaLabel}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/admin/banners/${b.id}`, {
                      method: 'PUT',
                      body: JSON.stringify({ status: b.status === 'active' ? 'inactive' : 'active' }),
                    });
                    onRefresh();
                  }}
                  className={`px-3 py-1 font-semibold rounded border ${b.status === 'active' ? 'border-emerald-200 text-emerald-700' : 'border-slate-200 text-slate-400'}`}
                >
                  {b.status}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/admin/banners', {
                method: 'POST',
                body: JSON.stringify({ title: bannerTitle, subtitle: bannerSub, placement: 'promo_strip' }),
              });
              setBannerTitle('');
              setBannerSub('');
              notify('Banner created.', 'success');
              onRefresh();
            }}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2 border-t border-slate-100 text-xs"
          >
            <input type="text" required placeholder="New promo announcement text..." value={bannerTitle} onChange={(e) => setBannerTitle(e.target.value)} className="sm:col-span-6 px-3 py-2 border border-slate-300 rounded-lg" />
            <input type="text" placeholder="Subtitle" value={bannerSub} onChange={(e) => setBannerSub(e.target.value)} className="sm:col-span-4 px-3 py-2 border border-slate-300 rounded-lg" />
            <button type="submit" className="sm:col-span-2 py-2 font-semibold bg-slate-900 text-white rounded-lg">Add Banner</button>
          </form>
        </div>
      </div>
    );
  }

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          ...form,
          razorpayKeySecret: razorpaySecret.trim() || undefined,
        }),
      });
      setRazorpaySecret('');
      notify('Store settings and payment configuration saved.', 'success');
      onRefresh();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    }
  };

  return (
    <form onSubmit={handleSaveSettings} className="max-w-4xl space-y-6 text-sm">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-slate-900">Store Profile, GST & Currency</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Store Name</label>
            <input type="text" value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN</label>
            <input type="text" value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
            <input type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Support Phone</label>
            <input type="text" value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Business Address</label>
            <input type="text" value={form.businessAddress} onChange={(e) => setForm({ ...form, businessAddress: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tax Rate (GST %)</label>
            <input type="number" value={form.taxPercent} onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Free Shipping Threshold (INR)</label>
            <input type="number" value={form.freeShippingThreshold} onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })} className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg" />
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">Razorpay Payment Gateway</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Status: {form.razorpayConfigured ? 'Live Credentials Connected' : 'Sandbox Verification Mode (add keys below or via Secrets)'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Razorpay Key ID</label>
            <input type="text" value={form.razorpayKeyId} onChange={(e) => setForm({ ...form, razorpayKeyId: e.target.value })} placeholder="rzp_live_... or rzp_test_..." className="w-full px-3 py-2 font-mono text-xs border border-slate-300 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Razorpay Key Secret (stored server-side only)</label>
            <input type="password" value={razorpaySecret} onChange={(e) => setRazorpaySecret(e.target.value)} placeholder="Leave blank to keep existing" className="w-full px-3 py-2 font-mono text-xs border border-slate-300 rounded-lg" />
          </div>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <input type="checkbox" checked={form.codEnabled} onChange={(e) => setForm({ ...form, codEnabled: e.target.checked })} />
          Enable Cash on Delivery (COD) checkout
        </label>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-slate-900">Notification Channels</h3>
        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input type="checkbox" checked={form.emailNotificationsEnabled} onChange={(e) => setForm({ ...form, emailNotificationsEnabled: e.target.checked })} />
          Email notifications for order confirmations & status updates
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input type="checkbox" checked={form.smsWebhookReady} onChange={(e) => setForm({ ...form, smsWebhookReady: e.target.checked })} />
          SMS gateway webhook dispatch architecture enabled
        </label>
        <label className="flex items-center gap-2 text-xs text-slate-700">
          <input type="checkbox" checked={form.whatsappWebhookReady} onChange={(e) => setForm({ ...form, whatsappWebhookReady: e.target.checked })} />
          WhatsApp Business order alert webhook ready
        </label>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">Appwrite Cloud & Sites Configuration</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Configured client endpoint, project ID, and static site origin for Appwrite Sites deployment.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const res = await pingAppwrite();
              notify(res.message, res.ok ? 'success' : 'error');
            }}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Test Appwrite Ping
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Appwrite Project ID</label>
            <input type="text" readOnly value={appwriteConfig.projectId} className="w-full px-3 py-2 font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">API Endpoint</label>
            <input type="text" readOnly value={appwriteConfig.endpoint} className="w-full px-3 py-2 font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Appwrite Site URL</label>
            <input type="text" readOnly value={appwriteConfig.siteUrl} className="w-full px-3 py-2 font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700" />
          </div>
        </div>
      </div>

      <button type="submit" className="px-6 py-3 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700">
        Save Store Settings
      </button>
    </form>
  );
}
