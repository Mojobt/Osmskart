/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { StoreProvider, useStore } from './context/StoreContext';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { ToastStack } from './components/ToastStack';
import { HomePage } from './pages/HomePage';
import { CatalogPage } from './pages/CatalogPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage, CheckoutPage } from './pages/CartAndCheckoutPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { AccountPage } from './pages/AccountPage';
import { InfoPage } from './pages/InfoAndPolicyPages';
import { AdminDashboard } from './pages/admin/AdminDashboard';

function AppRoutes() {
  const { route } = useStore();
  const path = route.split('?')[0] || '/';

  if (path.startsWith('/admin')) {
    return <AdminDashboard />;
  }

  let view = <InfoPage page="404" />;

  if (path === '/') {
    view = <HomePage />;
  } else if (path === '/shop') {
    view = <CatalogPage mode="shop" />;
  } else if (path === '/categories') {
    view = <CatalogPage mode="categories" />;
  } else if (path.startsWith('/category/')) {
    const slug = path.replace('/category/', '').split('/')[0];
    view = <CatalogPage mode="category" categorySlug={slug} />;
  } else if (path.startsWith('/product/')) {
    const idOrSlug = path.replace('/product/', '').split('/')[0];
    view = <ProductDetailPage idOrSlug={idOrSlug} />;
  } else if (path === '/cart') {
    view = <CartPage />;
  } else if (path === '/checkout') {
    view = <CheckoutPage />;
  } else if (path === '/track') {
    view = <TrackOrderPage />;
  } else if (path === '/account') {
    view = <AccountPage />;
  } else if (path === '/about') {
    view = <InfoPage page="about" />;
  } else if (path === '/contact') {
    view = <InfoPage page="contact" />;
  } else if (path === '/faq') {
    view = <InfoPage page="faq" />;
  } else if (path === '/privacy') {
    view = <InfoPage page="privacy" />;
  } else if (path === '/terms') {
    view = <InfoPage page="terms" />;
  } else if (path === '/shipping') {
    view = <InfoPage page="shipping" />;
  } else if (path === '/returns') {
    view = <InfoPage page="returns" />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header />
      <div className="flex-1">{view}</div>
      <Footer />
      <CartDrawer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRoutes />
      <ToastStack />
    </StoreProvider>
  );
}
