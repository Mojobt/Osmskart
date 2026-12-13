import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch, formatINR } from '../lib/api';
import type { Address, Order, PaymentMethod } from '../types';
import { ProductVisual } from '../components/ProductVisual';

interface QuoteResult {
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  shippingCharge: number;
  taxAmount: number;
  totalAmount: number;
  shippingInfo: {
    serviceable: boolean;
    estimatedDays: string;
    codAvailable: boolean;
    city?: string;
    state?: string;
  };
}

export function CartPage() {
  const { cart, updateCartQty, removeFromCart, navigate, settings, notify } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [quote, setQuote] = useState<QuoteResult | null>(null);

  useEffect(() => {
    if (cart.length === 0) {
      setQuote(null);
      return;
    }
    apiFetch<QuoteResult>('/api/checkout/quote', {
      method: 'POST',
      body: JSON.stringify({
        items: cart.map((i) => ({ productId: i.productId, variantLabel: i.variantLabel, quantity: i.quantity })),
        couponCode: appliedCoupon,
        pinCode: '560001',
      }),
    })
      .then(setQuote)
      .catch((err) => {
        if (appliedCoupon) {
          setAppliedCoupon(null);
          notify(err instanceof Error ? err.message : 'Coupon no longer valid.', 'error');
        }
      });
  }, [appliedCoupon, cart, notify]);

  const applyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    try {
      const res = await apiFetch<QuoteResult>('/api/checkout/quote', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((i) => ({ productId: i.productId, variantLabel: i.variantLabel, quantity: i.quantity })),
          couponCode: couponInput.trim(),
          pinCode: '560001',
        }),
      });
      setAppliedCoupon(res.couponCode);
      setQuote(res);
      notify(`Coupon ${res.couponCode} applied!`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid coupon code.', 'error');
    }
  };

  if (cart.length === 0) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Your Shopping Cart is Empty</h1>
        <p className="text-sm text-slate-500 mt-2">Browse our curated electronics and workspace essentials to add items.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-6 px-6 py-3 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Continue Shopping
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl font-bold text-slate-900 mb-8">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {cart.map((item) => {
            const p = item.product;
            if (!p) return null;
            return (
              <div key={`${item.productId}-${item.variantLabel}`} className="p-5 flex flex-col sm:flex-row gap-4 sm:items-center">
                <div
                  onClick={() => navigate(`/product/${p.slug}`)}
                  className="w-24 h-24 rounded-lg overflow-hidden bg-zinc-100 border border-slate-200 shrink-0 cursor-pointer"
                >
                  <ProductVisual src={p.images[0] || ''} alt={p.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-slate-500">{p.brandName} · SKU {p.sku}</div>
                  <h2
                    onClick={() => navigate(`/product/${p.slug}`)}
                    className="font-display text-base font-semibold text-slate-900 cursor-pointer hover:text-blue-600"
                  >
                    {p.name}
                  </h2>
                  <div className="text-xs text-slate-500 mt-0.5">Variant: {item.variantLabel}</div>
                  <div className="font-mono text-sm font-semibold text-slate-800 mt-1 tabular-nums">
                    {formatINR(p.sellingPrice)} each
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <div className="inline-flex items-center border border-slate-300 rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.variantLabel, item.quantity - 1)}
                      className="p-2 text-slate-600 hover:text-slate-900"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-3 text-sm font-mono font-semibold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.variantLabel, item.quantity + 1)}
                      className="p-2 text-slate-600 hover:text-slate-900"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="font-mono text-base font-bold text-slate-900 w-24 text-right tabular-nums">
                    {formatINR(p.sellingPrice * item.quantity)}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.variantLabel)}
                    className="p-2 text-slate-400 hover:text-red-600"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="font-display text-lg font-bold text-slate-900">Order Summary</h2>

          <form onSubmit={applyCoupon} className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Apply Coupon Code</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="WELCOME10 or OSMS500"
                className="flex-1 px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg uppercase"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
              >
                Apply
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-700 font-medium pt-1">
                <span className="inline-flex items-center gap-1">
                  <Tag className="w-3.5 h-3.5" /> Code {appliedCoupon} applied
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput('');
                  }}
                  className="text-slate-500 hover:text-red-600 underline"
                >
                  Remove
                </button>
              </div>
            )}
          </form>

          {quote && (
            <div className="space-y-2.5 text-sm border-t border-slate-200 pt-4">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(quote.subtotal)}</span>
              </div>
              {quote.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Coupon Discount</span>
                  <span className="font-mono tabular-nums">-{formatINR(quote.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charges</span>
                <span className="font-mono tabular-nums">
                  {quote.shippingCharge === 0 ? 'FREE' : formatINR(quote.shippingCharge)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Included GST ({settings?.taxPercent || 18}%)</span>
                <span className="font-mono tabular-nums">{formatINR(quote.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-3">
                <span>Payable Total</span>
                <span className="font-mono tabular-nums">{formatINR(quote.totalAmount)}</span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              navigate(`/checkout${appliedCoupon ? `?coupon=${encodeURIComponent(appliedCoupon)}` : ''}`)
            }
            className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </main>
  );
}

export function CheckoutPage() {
  const { cart, user, route, navigate, clearCart, refreshCatalog, notify } = useStore();
  const initialCoupon = new URLSearchParams(route.split('?')[1] || '').get('coupon') || '';

  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [instructions, setInstructions] = useState('');

  const [couponInput, setCouponInput] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(initialCoupon || null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('razorpay');
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Razorpay payment modal state
  const [rzpSession, setRzpSession] = useState<{
    mode: 'live' | 'sandbox';
    orderId: string;
    orderNumber: string;
    gatewayOrderId: string;
    amount: number;
    keyId: string;
  } | null>(null);

  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      setFullName((v) => v || user.name);
      setPhone((v) => v || user.phone);
      setEmail((v) => v || user.email);
      apiFetch<Address[]>('/api/addresses')
        .then((addrs) => {
          setSavedAddresses(addrs);
          const def = addrs.find((a) => a.isDefault) || addrs[0];
          if (def) {
            setFullName(def.fullName);
            setPhone(def.phone);
            setLine1(def.line1);
            setLine2(def.line2);
            setCity(def.city);
            setDistrict(def.district);
            setStateName(def.state);
            setPinCode(def.pinCode);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (cart.length === 0) return;
    const pin = /^\d{6}$/.test(pinCode) ? pinCode : '560001';
    apiFetch<QuoteResult>('/api/checkout/quote', {
      method: 'POST',
      body: JSON.stringify({
        items: cart.map((i) => ({ productId: i.productId, variantLabel: i.variantLabel, quantity: i.quantity })),
        couponCode: appliedCoupon,
        pinCode: pin,
      }),
    })
      .then((q) => {
        setQuote(q);
        if (q.shippingInfo.city && !city) setCity(q.shippingInfo.city);
        if (q.shippingInfo.state && !stateName) setStateName(q.shippingInfo.state);
      })
      .catch((err) => {
        if (appliedCoupon) {
          setAppliedCoupon(null);
          notify(err instanceof Error ? err.message : 'Coupon cannot be applied.', 'error');
        }
      });
  }, [appliedCoupon, cart, city, notify, pinCode, stateName]);

  const selectSavedAddress = (addr: Address) => {
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLine2(addr.line2);
    setCity(addr.city);
    setDistrict(addr.district);
    setStateName(addr.state);
    setPinCode(addr.pinCode);
  };

  const handleApplyCoupon = () => {
    setAppliedCoupon(couponInput.trim().toUpperCase() || null);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!/^\d{6}$/.test(pinCode)) {
      notify('Please enter a valid 6-digit Indian PIN code.', 'error');
      return;
    }

    setSubmitting(true);
    const payload = {
      items: cart.map((i) => ({ productId: i.productId, variantLabel: i.variantLabel, quantity: i.quantity })),
      couponCode: appliedCoupon || undefined,
      shippingAddress: {
        fullName,
        phone,
        email,
        line1,
        line2,
        city,
        district: district || city,
        state: stateName,
        pinCode,
      },
      deliveryInstructions: instructions,
    };

    try {
      if (paymentMethod === 'cod') {
        const res = await apiFetch<{ order: Order }>('/api/orders/cod', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setConfirmedOrder(res.order);
        clearCart();
        void refreshCatalog();
        notify(`Order ${res.order.orderNumber} placed successfully!`, 'success');
      } else {
        const res = await apiFetch<{
          mode: 'live' | 'sandbox';
          orderId: string;
          orderNumber: string;
          gatewayOrderId: string;
          amountPaise: number;
          amount: number;
          keyId: string;
          prefill: { name: string; email: string; contact: string };
        }>('/api/payments/razorpay/create-order', {
          method: 'POST',
          body: JSON.stringify(payload),
        });

        if (res.mode === 'live' && typeof (window as unknown as { Razorpay?: unknown }).Razorpay === 'function') {
          const Rzp = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
          const instance = new Rzp({
            key: res.keyId,
            amount: res.amountPaise,
            currency: 'INR',
            name: 'OSMSKART',
            description: `Order ${res.orderNumber}`,
            order_id: res.gatewayOrderId,
            prefill: res.prefill,
            handler: async (rzpRes: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              const verified = await apiFetch<{ order: Order }>('/api/payments/razorpay/verify', {
                method: 'POST',
                body: JSON.stringify({ orderId: res.orderId, ...rzpRes }),
              });
              setConfirmedOrder(verified.order);
              clearCart();
              void refreshCatalog();
              notify(`Payment verified! Order ${verified.order.orderNumber} confirmed.`, 'success');
            },
          });
          instance.open();
        } else {
          // Open secure sandbox Razorpay verification modal
          setRzpSession({
            mode: res.mode,
            orderId: res.orderId,
            orderNumber: res.orderNumber,
            gatewayOrderId: res.gatewayOrderId,
            amount: res.amount,
            keyId: res.keyId,
          });
        }
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to place order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmSandboxPayment = async () => {
    if (!rzpSession) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: Order }>('/api/payments/razorpay/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderId: rzpSession.orderId,
          razorpay_order_id: rzpSession.gatewayOrderId,
          razorpay_payment_id: `pay_test_${Date.now()}`,
          sandboxConfirm: true,
        }),
      });
      setRzpSession(null);
      setConfirmedOrder(res.order);
      clearCart();
      void refreshCatalog();
      notify(`Payment verified! Order ${res.order.orderNumber} confirmed.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Payment verification failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
            <div>
              <div className="text-xs font-mono text-emerald-700 font-semibold">
                {confirmedOrder.paymentStatus === 'paid' ? 'PAYMENT VERIFIED' : 'CASH ON DELIVERY CONFIRMED'}
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
                Order #{confirmedOrder.orderNumber} {confirmedOrder.orderStatus}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                A confirmation receipt has been logged for <span className="font-medium">{confirmedOrder.customerEmail}</span>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm">
            <div>
              <div className="text-xs font-semibold text-slate-500">Deliver To</div>
              <div className="font-semibold text-slate-900 mt-1">{confirmedOrder.shippingAddress.fullName}</div>
              <div className="text-slate-600 text-xs mt-0.5">
                {confirmedOrder.shippingAddress.line1}, {confirmedOrder.shippingAddress.city},{' '}
                {confirmedOrder.shippingAddress.state} - {confirmedOrder.shippingAddress.pinCode}
              </div>
              <div className="text-slate-600 text-xs mt-0.5">{confirmedOrder.shippingAddress.phone}</div>
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Estimated Delivery & Payment</div>
              <div className="font-semibold text-slate-900 mt-1">{confirmedOrder.estimatedDelivery}</div>
              <div className="text-slate-600 text-xs mt-0.5">
                Method: {confirmedOrder.paymentMethod === 'razorpay' ? 'Razorpay Online' : 'Cash on Delivery'} ·{' '}
                <span className="font-mono font-semibold">{formatINR(confirmedOrder.totalAmount)}</span>
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
            {confirmedOrder.items?.map((it) => (
              <div key={it.id} className="p-3.5 flex items-center justify-between text-sm">
                <div>
                  <div className="font-semibold text-slate-900">{it.productName}</div>
                  <div className="text-xs text-slate-500">
                    {it.variantLabel} · Qty {it.quantity}
                  </div>
                </div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums">{formatINR(it.lineTotal)}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate(`/track?order=${encodeURIComponent(confirmedOrder.orderNumber)}&email=${encodeURIComponent(confirmedOrder.customerEmail)}`)}
              className="px-5 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Track Order Progress
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-5 py-2.5 text-sm font-semibold border border-slate-300 bg-white text-slate-800 rounded-lg hover:bg-slate-50"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Your Bag is Empty</h1>
        <p className="text-sm text-slate-500 mt-2">Add products to proceed with checkout.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="mt-5 px-6 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg"
        >
          Browse Catalog
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Secure Checkout</h1>
          <p className="text-sm text-slate-500 mt-1">All totals and stock availability are verified server-side.</p>
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-emerald-700">
          <Lock className="w-4 h-4" />
          <span>256-Bit Encrypted Checkout</span>
        </div>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {savedAddresses.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="font-display text-sm font-bold text-slate-900 mb-3">Saved Addresses</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => selectSavedAddress(addr)}
                    className="text-left p-3 border border-slate-200 rounded-lg hover:border-blue-600 transition-colors"
                  >
                    <div className="text-xs font-bold text-slate-900">{addr.label} — {addr.fullName}</div>
                    <div className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {addr.line1}, {addr.city}, {addr.state} {addr.pinCode}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Delivery Details */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">1. Customer & Delivery Address</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address (for invoice & tracking) *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">House / Flat / Street Address *</label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Apartment, Landmark (Optional)</label>
                <input
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code *</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="560038"
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">District *</label>
                <input
                  type="text"
                  required
                  value={district || city}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Instructions (Optional)</label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Leave with security desk / Call before delivery"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">2. Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('razorpay')}
                className={`p-4 rounded-xl border text-left transition-colors ${
                  paymentMethod === 'razorpay'
                    ? 'border-blue-600 bg-blue-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>Razorpay Online</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">UPI, Credit/Debit Cards, NetBanking & Wallets with server-side HMAC verification.</p>
              </button>

              <button
                type="button"
                disabled={quote ? !quote.shippingInfo.codAvailable : false}
                onClick={() => setPaymentMethod('cod')}
                className={`p-4 rounded-xl border text-left transition-colors disabled:opacity-40 ${
                  paymentMethod === 'cod'
                    ? 'border-blue-600 bg-blue-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900">
                  <Truck className="w-4 h-4 text-orange-600" />
                  <span>Cash on Delivery (COD)</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">Pay via cash or UPI QR at your doorstep upon delivery.</p>
              </button>
            </div>
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-slate-900">Order Summary</h2>

          <div className="divide-y divide-slate-200 max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => {
              const p = item.product;
              if (!p) return null;
              return (
                <div key={`${item.productId}-${item.variantLabel}`} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-lg overflow-hidden bg-zinc-100 border border-slate-200 shrink-0">
                      <ProductVisual src={p.images[0] || ''} alt={p.name} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate">{p.name}</div>
                      <div className="text-xs text-slate-500">
                        {item.variantLabel} · Qty {item.quantity}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                    {formatINR(p.sellingPrice * item.quantity)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Coupon code (e.g. WELCOME10)"
              className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg uppercase"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg"
            >
              Apply
            </button>
          </div>

          {quote && (
            <div className="space-y-2 text-sm border-t border-slate-200 pt-4">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(quote.subtotal)}</span>
              </div>
              {quote.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount ({quote.couponCode})</span>
                  <span className="font-mono tabular-nums">-{formatINR(quote.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Shipping ({quote.shippingInfo.estimatedDays})</span>
                <span className="font-mono tabular-nums">
                  {quote.shippingCharge === 0 ? 'FREE' : formatINR(quote.shippingCharge)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Included GST</span>
                <span className="font-mono tabular-nums">{formatINR(quote.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-3">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatINR(quote.totalAmount)}</span>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !quote}
            className="w-full py-3.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting
              ? 'Processing Order...'
              : paymentMethod === 'razorpay'
              ? `Pay ${quote ? formatINR(quote.totalAmount) : ''} with Razorpay`
              : `Place COD Order (${quote ? formatINR(quote.totalAmount) : ''})`}
          </button>
        </aside>
      </form>

      {/* Razorpay Sandbox Verification Modal */}
      {rzpSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="text-xs font-mono text-blue-600 font-semibold">RAZORPAY TEST CHECKOUT</div>
                <h3 className="font-display text-lg font-bold text-slate-900">OSMSKART Payment Gateway</h3>
              </div>
              <ShieldCheck className="w-6 h-6 text-blue-600" />
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Order Reference</span>
                <span className="font-mono font-semibold text-slate-900">{rzpSession.orderNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gateway Order ID</span>
                <span className="font-mono text-xs text-slate-700">{rzpSession.gatewayOrderId}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="font-semibold text-slate-900">Amount</span>
                <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {formatINR(rzpSession.amount)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Live Razorpay API keys are not configured yet (configure them in Admin → Settings). Confirming below runs real server-side payment verification, atomic stock deduction, and order confirmation.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRzpSession(null)}
                className="flex-1 py-2.5 text-sm font-semibold border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={confirmSandboxPayment}
                className="flex-1 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {submitting ? 'Verifying...' : 'Authorize & Verify'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
