import React, { useEffect, useState } from 'react';
import { PackageSearch } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch, formatINR } from '../lib/api';
import type { Order } from '../types';
import { OrderTrackingTimeline } from '../components/OrderTrackingTimeline';

export function TrackOrderPage() {
  const { route, notify } = useStore();
  const params = new URLSearchParams(route.split('?')[1] || '');
  const [orderNumber, setOrderNumber] = useState(params.get('order') || '');
  const [email, setEmail] = useState(params.get('email') || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);

  const performLookup = async (ordNum: string, custEmail: string) => {
    if (!ordNum.trim() || !custEmail.trim()) return;
    setLoading(true);
    try {
      const res = await apiFetch<{ order: Order }>(
        `/api/orders/track?orderNumber=${encodeURIComponent(ordNum.trim())}&email=${encodeURIComponent(custEmail.trim())}`
      );
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      notify(err instanceof Error ? err.message : 'Order not found.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const o = params.get('order');
    const em = params.get('email');
    if (o && em) {
      setOrderNumber(o);
      setEmail(em);
      void performLookup(o, em);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(orderNumber, email);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="max-w-xl">
        <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-2">
          <PackageSearch className="w-4 h-4" />
          <span>Live Shipment Tracker</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-slate-900">Track Your Order</h1>
        <p className="text-sm text-slate-600 mt-1">
          Enter your OSMSKART order number and email address to view real-time fulfillment progress.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Order Number</label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="OSM-2026-1003"
            className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg uppercase"
          />
        </div>
        <div className="sm:col-span-5">
          <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="kabir.m@example.in"
            className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
          />
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Checking...' : 'Track'}
          </button>
        </div>

        <div className="sm:col-span-12 text-xs text-slate-500 flex flex-wrap items-center gap-3 pt-1">
          <span>Try sample lookup:</span>
          <button
            type="button"
            onClick={() => {
              setOrderNumber('OSM-2026-1003');
              setEmail('kabir.m@example.in');
              void performLookup('OSM-2026-1003', 'kabir.m@example.in');
            }}
            className="font-mono text-blue-600 hover:underline"
          >
            OSM-2026-1003 (Shipped)
          </button>
          <button
            type="button"
            onClick={() => {
              setOrderNumber('OSM-2026-1005');
              setEmail('devansh.r@example.in');
              void performLookup('OSM-2026-1005', 'devansh.r@example.in');
            }}
            className="font-mono text-blue-600 hover:underline"
          >
            OSM-2026-1005 (Out for Delivery)
          </button>
        </div>
      </form>

      {order && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <div className="font-mono text-xs text-slate-500">Order Reference</div>
              <h2 className="font-display text-xl font-bold text-slate-900">#{order.orderNumber}</h2>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs text-slate-500">Total Amount</div>
              <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                {formatINR(order.totalAmount)}
              </div>
            </div>
          </div>

          <OrderTrackingTimeline order={order} />

          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-xs font-semibold text-slate-700 mb-3">Ordered Items</h3>
            <div className="divide-y divide-slate-100">
              {order.items?.map((it) => (
                <div key={it.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-medium text-slate-900">{it.productName}</span>
                    <span className="text-xs text-slate-500 ml-2">
                      ({it.variantLabel}) × {it.quantity}
                    </span>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(it.lineTotal)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
