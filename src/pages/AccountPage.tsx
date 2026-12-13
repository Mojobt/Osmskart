import React, { useEffect, useState } from 'react';
import { Heart, KeyRound, LogOut, MapPin, Package, Plus, Printer, Trash2, User as UserIcon } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch, formatDateTime, formatINR } from '../lib/api';
import type { Address, NotificationItem, Order, Product } from '../types';
import { OrderTrackingTimeline } from '../components/OrderTrackingTimeline';
import { ProductCard } from '../components/ProductCard';

export function AccountPage() {
  const { user, login, register, logout, refreshUser, products, wishlistIds, navigate, notify } = useStore();
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'forgot'>('login');

  // Auth form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [demoCodeHint, setDemoCodeHint] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Dashboard tabs
  const [tab, setTab] = useState<'orders' | 'addresses' | 'wishlist' | 'profile'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');

  // Profile & password update
  const [profName, setProfName] = useState('');
  const [profPhone, setProfPhone] = useState('');
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const loadAccountData = async () => {
    try {
      const [ordList, addrList, notifList] = await Promise.all([
        apiFetch<Order[]>('/api/orders/my'),
        apiFetch<Address[]>('/api/addresses'),
        apiFetch<NotificationItem[]>('/api/notifications/my'),
      ]);
      setOrders(ordList);
      setAddresses(addrList);
      setNotifications(notifList);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (user) {
      setProfName(user.name);
      setProfPhone(user.phone);
      void loadAccountData();
    }
  }, [user]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      if (authMode === 'login') {
        await login(email, password);
      } else if (authMode === 'register') {
        await register(name, email, phone, password);
      } else if (authMode === 'forgot') {
        if (resetStep === 'request') {
          const res = await apiFetch<{ message: string; demoVerificationCode?: string }>('/api/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
          });
          notify(res.message, 'info');
          if (res.demoVerificationCode) setDemoCodeHint(res.demoVerificationCode);
          setResetStep('confirm');
        } else {
          const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({ email, code: resetCode, newPassword: password }),
          });
          notify(res.message, 'success');
          setAuthMode('login');
          setResetStep('request');
        }
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Authentication failed.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      const res = await apiFetch<{ order: Order }>(`/api/orders/${orderId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Customer requested cancellation' }),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      notify(`Order ${res.order.orderNumber} cancelled and stock restored.`, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to cancel order.', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: addrLabel,
          fullName: addrName,
          phone: addrPhone,
          line1: addrLine1,
          city: addrCity,
          district: addrCity,
          state: addrState,
          pinCode: addrPin,
          isDefault: addresses.length === 0,
        }),
      });
      setAddrLine1('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      notify('Address saved.', 'success');
      void loadAccountData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save address.', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    await apiFetch(`/api/addresses/${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    notify('Address deleted.', 'info');
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: profName, phone: profPhone }),
      });
      await refreshUser();
      notify('Profile updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: currPass, newPassword: newPass }),
      });
      setCurrPass('');
      setNewPass('');
      notify(res.message, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to change password.', 'error');
    }
  };

  if (!user) {
    return (
      <main className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-7 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {authMode === 'login' ? 'Sign In to OSMSKART' : authMode === 'register' ? 'Create Account' : 'Reset Password'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {authMode === 'login'
                ? 'Access your orders, saved addresses, and synced shopping bag.'
                : authMode === 'register'
                ? 'Join OSMSKART for faster checkout and real-time order tracking.'
                : 'Recover access to your customer account.'}
            </p>
          </div>

          <div className="flex gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`flex-1 py-2 rounded-md ${authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`flex-1 py-2 rounded-md ${authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            {authMode === 'forgot' && resetStep === 'confirm' && (
              <>
                {demoCodeHint && (
                  <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900">
                    Verification code (preview mode): <span className="font-mono font-bold">{demoCodeHint}</span>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit Code</label>
                  <input
                    type="text"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </>
            )}

            {(authMode !== 'forgot' || resetStep === 'confirm') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {authMode === 'forgot' ? 'New Password (min 6 chars)' : 'Password'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {authBusy
                ? 'Please wait...'
                : authMode === 'login'
                ? 'Sign In'
                : authMode === 'register'
                ? 'Create Account'
                : resetStep === 'request'
                ? 'Send Reset Code'
                : 'Update Password'}
            </button>
          </form>

          {authMode === 'login' && (
            <button
              type="button"
              onClick={() => {
                setAuthMode('forgot');
                setResetStep('request');
              }}
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Forgot your password?
            </button>
          )}
        </div>
      </main>
    );
  }

  const wishlistedProducts: Product[] = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Welcome, {user.name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {user.email} {user.role === 'admin' ? '· Store Administrator' : ''}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg"
            >
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-slate-300 bg-white text-slate-700 rounded-lg hover:bg-slate-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Dashboard Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {(
          [
            ['orders', 'My Orders', Package],
            ['addresses', 'Saved Addresses', MapPin],
            ['wishlist', `Wishlist (${wishlistedProducts.length})`, Heart],
            ['profile', 'Profile & Security', UserIcon],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              tab === key ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="font-display text-base font-bold text-slate-900">No orders placed yet</p>
              <p className="text-sm text-slate-500 mt-1">Once you place an order, you can track and manage it here.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="mt-4 px-5 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg"
              >
                Start Shopping
              </button>
            </div>
          ) : (
            orders.map((ord) => {
              const expanded = expandedOrderId === ord.id;
              const canCancel = ['Order Placed', 'Order Confirmed', 'Processing'].includes(ord.orderStatus);
              return (
                <div key={ord.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-mono text-sm font-bold text-slate-900">#{ord.orderNumber}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Placed {formatDateTime(ord.createdAt)} · {ord.paymentMethod.toUpperCase()} ({ord.paymentStatus})
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-800">
                        {ord.orderStatus}
                      </span>
                      <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                        {formatINR(ord.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedOrderId(expanded ? null : ord.id)}
                        className="px-3.5 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
                      >
                        {expanded ? 'Hide Tracking' : 'Details & Track'}
                      </button>
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => void handleCancelOrder(ord.id)}
                          className="px-3.5 py-1.5 text-xs font-semibold border border-red-200 text-red-600 rounded-lg hover:bg-red-50"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </div>

                  {expanded && (
                    <div className="pt-4 border-t border-slate-200 space-y-5">
                      <OrderTrackingTimeline order={ord} />
                      <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                        {ord.items?.map((it) => (
                          <div key={it.id} className="p-3 flex items-center justify-between text-sm">
                            <div>
                              <div className="font-medium text-slate-900">{it.productName}</div>
                              <div className="text-xs text-slate-500">
                                {it.variantLabel} · Qty {it.quantity}
                              </div>
                            </div>
                            <div className="font-mono font-semibold text-slate-900 tabular-nums">
                              {formatINR(it.lineTotal)}
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex justify-end no-print">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print Receipt
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            {addresses.length === 0 ? (
              <p className="text-sm text-slate-500">No saved addresses yet.</p>
            ) : (
              addresses.map((a) => (
                <div key={a.id} className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4">
                  <div className="text-sm">
                    <div className="font-semibold text-slate-900">
                      {a.label} — {a.fullName} {a.isDefault ? '· Default' : ''}
                    </div>
                    <div className="text-slate-600 mt-1">
                      {a.line1}, {a.city}, {a.state} - {a.pinCode}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">{a.phone}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAddress(a.id)}
                    className="p-2 text-slate-400 hover:text-red-600"
                    aria-label="Delete address"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddAddress} className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4" /> Add New Address
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <input type="text" required placeholder="Label (Home/Office)" value={addrLabel} onChange={(e) => setAddrLabel(e.target.value)} className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg" />
              <input type="text" required placeholder="Full Name" value={addrName} onChange={(e) => setAddrName(e.target.value)} className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg" />
              <input type="tel" required placeholder="Phone" value={addrPhone} onChange={(e) => setAddrPhone(e.target.value)} className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg" />
              <input type="text" required maxLength={6} placeholder="PIN Code" value={addrPin} onChange={(e) => setAddrPin(e.target.value.replace(/\D/g, ''))} className="px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg" />
              <input type="text" required placeholder="Street / Flat" value={addrLine1} onChange={(e) => setAddrLine1(e.target.value)} className="col-span-2 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg" />
              <input type="text" required placeholder="City" value={addrCity} onChange={(e) => setAddrCity(e.target.value)} className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg" />
              <input type="text" required placeholder="State" value={addrState} onChange={(e) => setAddrState(e.target.value)} className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg" />
            </div>
            <button type="submit" className="w-full py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg">
              Save Address
            </button>
          </form>
        </div>
      )}

      {tab === 'wishlist' && (
        <div>
          {wishlistedProducts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="font-display text-base font-bold text-slate-900">Your wishlist is empty</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="mt-4 px-5 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg"
              >
                Explore Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {wishlistedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <form onSubmit={handleUpdateProfile} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">Profile Details</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input type="text" required value={profName} onChange={(e) => setProfName(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
              <input type="tel" value={profPhone} onChange={(e) => setProfPhone(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
            </div>
            <button type="submit" className="px-5 py-2.5 text-sm font-semibold bg-slate-900 text-white rounded-lg">
              Save Profile
            </button>
          </form>

          <form onSubmit={handleChangePassword} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="w-4 h-4" /> Change Password
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
              <input type="password" required value={currPass} onChange={(e) => setCurrPass(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Password (min 6 chars)</label>
              <input type="password" required minLength={6} value={newPass} onChange={(e) => setNewPass(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
            </div>
            <button type="submit" className="px-5 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg">
              Update Password
            </button>
          </form>

          {notifications.length > 0 && (
            <div className="lg:col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-6">
              <h3 className="font-display text-base font-bold text-slate-900 mb-3">Recent Email & Order Notifications</h3>
              <div className="divide-y divide-slate-200">
                {notifications.map((n) => (
                  <div key={n.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                    <div>
                      <div className="font-semibold text-slate-900">{n.title}</div>
                      <div className="text-slate-600 mt-0.5">{n.message}</div>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0">{formatDateTime(n.createdAt)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
