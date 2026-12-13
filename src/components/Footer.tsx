import React, { useState } from 'react';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

export function Footer() {
  const { route, navigate, settings, notify } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (route.split('?')[0].startsWith('/admin')) {
    return null;
  }

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      notify(res.message, 'success');
      setEmail('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to subscribe.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-4">
          <div className="font-display text-xl font-extrabold tracking-tight text-white">
            {settings?.storeName || 'OSMSKART'}
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            {settings?.tagline || 'Curated everyday electronics, workspace hardware, and homeware backed by verified warranty and pan-India delivery.'}
          </p>
          <div className="space-y-2 text-xs text-slate-400">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
              <span>{settings?.businessAddress || '108 Indiranagar 100 Feet Road, Bengaluru 560038'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-slate-500 shrink-0" />
              <span>{settings?.supportPhone || '+91 80 4120 8899'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-slate-500 shrink-0" />
              <span>{settings?.supportEmail || 'support@osmskart.in'}</span>
            </div>
          </div>
        </div>

        <div>
          <h4 className="font-display text-sm font-semibold text-white mb-4">Storefront</h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li><button type="button" onClick={() => navigate('/shop')} className="hover:text-white transition-colors">All Products</button></li>
            <li><button type="button" onClick={() => navigate('/categories')} className="hover:text-white transition-colors">Browse Categories</button></li>
            <li><button type="button" onClick={() => navigate('/track')} className="hover:text-white transition-colors">Track Your Order</button></li>
            <li><button type="button" onClick={() => navigate('/about')} className="hover:text-white transition-colors">About OSMSKART</button></li>
            <li><button type="button" onClick={() => navigate('/contact')} className="hover:text-white transition-colors">Contact Support</button></li>
            <li><button type="button" onClick={() => navigate('/faq')} className="hover:text-white transition-colors">Help & FAQs</button></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-semibold text-white mb-4">Policies & Legal</h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li><button type="button" onClick={() => navigate('/shipping')} className="hover:text-white transition-colors">Shipping Policy</button></li>
            <li><button type="button" onClick={() => navigate('/returns')} className="hover:text-white transition-colors">Return & Refund Policy</button></li>
            <li><button type="button" onClick={() => navigate('/privacy')} className="hover:text-white transition-colors">Privacy Policy</button></li>
            <li><button type="button" onClick={() => navigate('/terms')} className="hover:text-white transition-colors">Terms & Conditions</button></li>
            <li><button type="button" onClick={() => navigate('/admin')} className="hover:text-white transition-colors">Merchant Admin Portal</button></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm font-semibold text-white mb-4">Newsletter</h4>
          <p className="text-sm text-slate-400 mb-3">
            Receive product release notes and seasonal coupon codes. Zero spam.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.in"
              className="flex-1 min-w-0 px-3 py-2 text-sm bg-slate-900 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={submitting}
              aria-label="Subscribe to newsletter"
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
          <div className="flex items-center gap-4 mt-5 text-xs text-slate-400">
            <a href={settings?.socialInstagram || '#'} target="_blank" rel="noreferrer" className="hover:text-white">Instagram</a>
            <span aria-hidden="true">·</span>
            <a href={settings?.socialTwitter || '#'} target="_blank" rel="noreferrer" className="hover:text-white">X / Twitter</a>
            <span aria-hidden="true">·</span>
            <a href={settings?.socialYoutube || '#'} target="_blank" rel="noreferrer" className="hover:text-white">YouTube</a>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} OSMSKART Retail Pvt. Ltd. · GSTIN {settings?.gstin || '29AABCO4812K1Z5'}</span>
          <span>Payments secured via Razorpay & Insured Cash on Delivery</span>
        </div>
      </div>
    </footer>
  );
}
