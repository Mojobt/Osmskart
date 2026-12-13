import { Check, PackageCheck, Truck, XCircle } from 'lucide-react';
import { formatDateTime } from '../lib/api';
import type { Order } from '../types';

const TRACKING_STEPS = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
] as const;

export function OrderTrackingTimeline({ order }: { order: Order }) {
  const isCancelled = order.orderStatus === 'Cancelled';
  const currentIdx = TRACKING_STEPS.indexOf(order.orderStatus as (typeof TRACKING_STEPS)[number]);

  return (
    <div className="space-y-6">
      {isCancelled ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-900">
          <XCircle className="w-6 h-6 text-red-600 shrink-0" />
          <div>
            <div className="font-display font-bold text-sm">Order Cancelled</div>
            <div className="text-xs text-red-700 mt-0.5">
              This order has been cancelled. {order.paymentStatus === 'refunded' ? 'Refund has been processed.' : ''}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {TRACKING_STEPS.map((step, idx) => {
            const completed = currentIdx >= idx;
            const current = currentIdx === idx;
            return (
              <div
                key={step}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  current
                    ? 'border-blue-600 bg-blue-50/50'
                    : completed
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono text-[11px] font-bold text-slate-400">0{idx + 1}</span>
                  {completed ? (
                    <Check className={`w-4 h-4 ${current ? 'text-blue-600' : 'text-emerald-600'}`} />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-slate-200" />
                  )}
                </div>
                <div className={`text-xs font-semibold leading-tight ${completed ? 'text-slate-900' : 'text-slate-400'}`}>
                  {step}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs">
        <div className="flex items-start gap-2.5">
          <Truck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-slate-500 font-medium">Courier & Tracking</div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {order.courierName || 'OSMSKART Express'}
            </div>
            <div className="font-mono text-slate-700 mt-0.5">
              {order.trackingNumber || 'Awaiting airwaybill'}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <PackageCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <div className="text-slate-500 font-medium">Estimated Delivery</div>
            <div className="font-semibold text-slate-900 mt-0.5">
              {order.estimatedDelivery || '3–5 Business Days'}
            </div>
          </div>
        </div>

        <div>
          <div className="text-slate-500 font-medium">Payment Status</div>
          <div className="font-semibold text-slate-900 mt-0.5 uppercase font-mono">
            {order.paymentMethod} · {order.paymentStatus}
          </div>
        </div>
      </div>

      {order.statusHistory && order.statusHistory.length > 0 && (
        <div className="border-t border-slate-200 pt-4">
          <div className="text-xs font-semibold text-slate-700 mb-3">Shipment Activity Log</div>
          <div className="space-y-2.5">
            {[...order.statusHistory].reverse().map((ev, i) => (
              <div key={`${ev.timestamp}-${i}`} className="flex items-start justify-between gap-4 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{ev.status}</span>
                  <span className="text-slate-500"> — {ev.note}</span>
                </div>
                <span className="font-mono text-slate-400 shrink-0">{formatDateTime(ev.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
