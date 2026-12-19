import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Boxes,
  FolderTree,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldAlert,
  ShoppingCart,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { apiFetch, setAuthToken } from '../../lib/api';
import type {
  AdminStats,
  Banner,
  Brand,
  Category,
  Coupon,
  InventoryTransaction,
  NotificationItem,
  Order,
  Product,
  ShippingZone,
  User,
} from '../../types';
import { AdminOverview } from './AdminCharts';
import { AdminCategoriesTab, AdminInventoryTab, AdminProductsTab } from './AdminCatalogAndInventory';
import {
  AdminCouponsAndShippingTab,
  AdminCustomersTab,
  AdminNotificationsAndSettingsTab,
  AdminOrdersTab,
  type AdminCustomerRow,
} from './AdminOrdersAndOps';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'alerts'
  | 'settings';

export function AdminDashboard() {
  const { user, login, setAdminSession, logout, navigate, refreshCatalog, settings, notify } = useStore();
  const [bootstrap, setBootstrap] = useState<{ hasAdmin: boolean; passcodeConfigured: boolean } | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [bootstrapLoading, setBootstrapLoading] = useState(false);

  // Admin auth form
  const [claimName, setClaimName] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimPasscode, setClaimPasscode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [range, setRange] = useState('30d');

  // Admin datasets
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminCategories, setAdminCategories] = useState<Category[]>([]);
  const [adminBrands, setAdminBrands] = useState<Brand[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [zones, setZones] = useState<ShippingZone[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);

  const checkBootstrap = useCallback(async () => {
    setBootstrapLoading(true);
    setBootstrapError(null);
    try {
      const res = await apiFetch<{ hasAdmin: boolean; passcodeConfigured: boolean }>('/api/admin/bootstrap-status');
      setBootstrap(res);
    } catch (err) {
      setBootstrap({ hasAdmin: true, passcodeConfigured: false });
      setBootstrapError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the OSMSKART backend API. Verify the server is running.'
      );
    } finally {
      setBootstrapLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkBootstrap();
  }, [checkBootstrap]);

  const loadAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    try {
      const [
        st,
        prods,
        cats,
        brs,
        txs,
        ords,
        custs,
        coups,
        zns,
        notifs,
        bans,
      ] = await Promise.all([
        apiFetch<AdminStats>(`/api/admin/stats?range=${range}`),
        apiFetch<Product[]>('/api/admin/products'),
        apiFetch<Category[]>('/api/admin/categories'),
        apiFetch<Brand[]>('/api/brands'),
        apiFetch<InventoryTransaction[]>('/api/admin/inventory/transactions'),
        apiFetch<Order[]>('/api/admin/orders'),
        apiFetch<AdminCustomerRow[]>('/api/admin/customers'),
        apiFetch<Coupon[]>('/api/admin/coupons'),
        apiFetch<ShippingZone[]>('/api/admin/shipping-zones'),
        apiFetch<NotificationItem[]>('/api/admin/notifications'),
        apiFetch<Banner[]>('/api/admin/banners'),
      ]);
      setStats(st);
      setAdminProducts(prods);
      setAdminCategories(cats);
      setAdminBrands(brs);
      setTransactions(txs);
      setOrders(ords);
      setCustomers(custs);
      setCoupons(coups);
      setZones(zns);
      setNotifications(notifs);
      setBanners(bans);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load admin data.', 'error');
    }
  }, [notify, range, user]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleRefreshAll = () => {
    void loadAdminData();
    void refreshCatalog();
  };

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      if (bootstrap && (!bootstrap.hasAdmin || bootstrap.passcodeConfigured)) {
        const res = await apiFetch<{ token: string; user: User }>('/api/admin/claim', {
          method: 'POST',
          body: JSON.stringify({
            name: claimName || 'Store Administrator',
            email: claimEmail,
            password: claimPassword,
            passcode: claimPasscode || undefined,
          }),
        });
        setAuthToken(res.token);
        setAdminSession(res.token, res.user);
        notify('Administrator session authenticated.', 'success');
      } else {
        const logged = await login(claimEmail, claimPassword);
        if (logged.role !== 'admin') {
          notify('This account does not have administrator permissions.', 'error');
        }
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Admin authentication failed.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  if (!user || user.role !== 'admin') {
    const isClaimMode = bootstrap ? !bootstrap.hasAdmin : false;
    return (
      <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-7 space-y-6 shadow-sm">
          <div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 mb-4"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to OSMSKART Storefront
            </button>
            <div className="flex items-center gap-2 text-xs font-mono text-blue-600 font-semibold">
              <ShieldAlert className="w-4 h-4" />
              <span>ADMIN PORTAL</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
              {isClaimMode ? 'Setup First Administrator' : 'Administrator Sign In'}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              {isClaimMode
                ? 'Claim the OSMSKART merchant dashboard by creating your primary administrator account.'
                : 'Sign in with your authorized store administrator credentials.'}
            </p>
          </div>

          {bootstrapError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-900 space-y-2">
              <div className="font-semibold">Backend API Unreachable</div>
              <p className="leading-relaxed">{bootstrapError}</p>
              <button
                type="button"
                onClick={() => void checkBootstrap()}
                disabled={bootstrapLoading}
                className="px-2.5 py-1 text-xs font-semibold bg-white border border-red-300 rounded text-red-800 hover:bg-red-100 disabled:opacity-50"
              >
                {bootstrapLoading ? 'Checking...' : 'Retry Connection'}
              </button>
            </div>
          )}

          {user && user.role !== 'admin' && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
              Currently signed in as customer <strong>{user.email}</strong>. Sign in with an admin account below.
            </div>
          )}

          <form onSubmit={handleClaimOrLogin} className="space-y-4">
            {(isClaimMode || bootstrap?.passcodeConfigured) && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Administrator Name</label>
                <input
                  type="text"
                  required={isClaimMode}
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  placeholder="Store Manager"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={claimEmail}
                onChange={(e) => setClaimEmail(e.target.value)}
                placeholder="admin@osmskart.in"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 6 chars)</label>
              <input
                type="password"
                required
                minLength={6}
                value={claimPassword}
                onChange={(e) => setClaimPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            {bootstrap?.passcodeConfigured && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Server Admin Passcode</label>
                <input
                  type="password"
                  required
                  value={claimPasscode}
                  onChange={(e) => setClaimPasscode(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            )}
            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-3 text-sm font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {authBusy ? 'Authenticating...' : isClaimMode ? 'Claim Admin Workspace' : 'Sign In to Admin'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const unreadAlerts = notifications.filter((n) => n.recipientType === 'admin' && !n.isRead).length;
  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'products', label: 'Products', icon: Package },
    { id: 'categories', label: 'Categories', icon: FolderTree },
    { id: 'inventory', label: 'Inventory', icon: Boxes, badge: stats?.lowStockProducts || undefined },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'coupons', label: 'Coupons & Shipping', icon: Tag },
    { id: 'alerts', label: 'Alerts & Banners', icon: Bell, badge: unreadAlerts || undefined },
    { id: 'settings', label: 'Store Settings', icon: Settings },
  ];

  const activeLabel = navItems.find((i) => i.id === activeTab)?.label || 'Overview';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-950 text-slate-200 flex flex-col border-r border-slate-800 transition-transform lg:static lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-display text-lg font-extrabold tracking-tight text-white"
          >
            OSMSKART
          </button>
          <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-lg transition-colors ${
                  active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge ? (
                  <span className="font-mono text-[11px] text-amber-300 tabular-nums">{item.badge}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <div className="text-xs text-slate-400 truncate">{user.email}</div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 py-2 text-xs font-semibold bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800"
            >
              Storefront
            </button>
            <button
              type="button"
              onClick={logout}
              className="p-2 text-slate-400 hover:text-white bg-slate-900 border border-slate-700 rounded-lg"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-700 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <span className="font-semibold text-slate-900">Admin</span>
              <span aria-hidden="true">/</span>
              <span>{activeLabel}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            View Live Store
          </button>
        </header>

        <div className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <AdminOverview
              stats={stats}
              range={range}
              onRangeChange={setRange}
              onNavigateTab={(t) => setActiveTab(t as AdminTab)}
            />
          )}
          {activeTab === 'products' && (
            <AdminProductsTab
              products={adminProducts}
              categories={adminCategories}
              brands={adminBrands}
              onRefresh={handleRefreshAll}
              notify={notify}
            />
          )}
          {activeTab === 'categories' && (
            <AdminCategoriesTab
              categories={adminCategories}
              brands={adminBrands}
              onRefresh={handleRefreshAll}
              notify={notify}
            />
          )}
          {activeTab === 'inventory' && (
            <AdminInventoryTab
              products={adminProducts}
              transactions={transactions}
              onRefresh={handleRefreshAll}
              notify={notify}
            />
          )}
          {activeTab === 'orders' && (
            <AdminOrdersTab
              orders={orders}
              settings={settings}
              onRefresh={handleRefreshAll}
              notify={notify}
            />
          )}
          {activeTab === 'customers' && (
            <AdminCustomersTab
              customers={customers}
              onRefresh={handleRefreshAll}
              notify={notify}
            />
          )}
          {activeTab === 'coupons' && (
            <AdminCouponsAndShippingTab
              coupons={coupons}
              zones={zones}
              categories={adminCategories}
              onRefresh={handleRefreshAll}
              notify={notify}
            />
          )}
          {(activeTab === 'alerts' || activeTab === 'settings') && (
            <AdminNotificationsAndSettingsTab
              mode={activeTab}
              notifications={notifications}
              banners={banners}
              settings={settings}
              onRefresh={handleRefreshAll}
              notify={notify}
            />
          )}
        </div>
      </div>
    </div>
  );
}
