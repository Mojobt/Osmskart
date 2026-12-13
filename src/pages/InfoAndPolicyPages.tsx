import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

export function InfoPage({ page }: { page: 'about' | 'contact' | 'faq' | 'privacy' | 'terms' | 'shipping' | 'returns' | '404' }) {
  const { navigate, settings, notify } = useStore();
  const [cName, setCName] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cSubject, setCSubject] = useState('');
  const [cMessage, setCMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const submitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name: cName, email: cEmail, subject: cSubject, message: cMessage }),
      });
      notify(res.message, 'success');
      setCName('');
      setCEmail('');
      setCSubject('');
      setCMessage('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send inquiry.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (page === '404') {
    return (
      <main className="max-w-3xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="font-mono text-sm font-bold text-blue-600">404</div>
        <h1 className="font-display text-3xl font-bold text-slate-900">Page Not Found</h1>
        <p className="text-sm text-slate-600">The URL you visited does not exist on OSMSKART.</p>
        <div className="pt-2 flex justify-center gap-3">
          <button type="button" onClick={() => navigate('/')} className="px-5 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg">
            Return Home
          </button>
          <button type="button" onClick={() => navigate('/shop')} className="px-5 py-2.5 text-sm font-semibold border border-slate-300 rounded-lg">
            Browse Shop
          </button>
        </div>
      </main>
    );
  }

  if (page === 'contact') {
    return (
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <h1 className="font-display text-3xl font-bold text-slate-900">Contact Support</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Questions about product compatibility, bulk GST orders, or an existing shipment? Reach our Bengaluru team directly.
          </p>
          <div className="space-y-3 text-sm text-slate-700 pt-2">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-blue-600 mt-1 shrink-0" />
              <span>{settings?.businessAddress || '108 Indiranagar 100 Feet Road, Bengaluru 560038'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{settings?.supportPhone || '+91 80 4120 8899'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-blue-600 shrink-0" />
              <span>{settings?.supportEmail || 'support@osmskart.in'}</span>
            </div>
          </div>
        </div>

        <form onSubmit={submitContact} className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Send a Message</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input type="text" required placeholder="Your Name" value={cName} onChange={(e) => setCName(e.target.value)} className="px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
            <input type="email" required placeholder="Email Address" value={cEmail} onChange={(e) => setCEmail(e.target.value)} className="px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
          </div>
          <input type="text" required placeholder="Subject" value={cSubject} onChange={(e) => setCSubject(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
          <textarea rows={4} required placeholder="How can we help?" value={cMessage} onChange={(e) => setCMessage(e.target.value)} className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" />
          <button type="submit" disabled={sending} className="px-6 py-2.5 text-sm font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
            {sending ? 'Sending...' : 'Submit Inquiry'}
          </button>
        </form>
      </main>
    );
  }

  if (page === 'faq') {
    const faqs = [
      {
        q: 'How fast does OSMSKART ship across India?',
        a: 'In-stock orders placed before 2:00 PM IST dispatch the same business day. Metro cities (Bengaluru, Mumbai, Delhi NCR, Hyderabad, Chennai, Pune) receive deliveries in 1–3 business days.',
      },
      {
        q: 'Is Cash on Delivery (COD) available at my PIN code?',
        a: 'COD is supported on most serviceable PIN codes up to ₹25,000. You can verify PIN-code COD eligibility directly on any product page or at checkout.',
      },
      {
        q: 'How do I claim warranty or GST input tax credit?',
        a: 'Every OSMSKART order includes a GST-compliant tax invoice (downloadable from your Account or printed on dispatch) and full manufacturer warranty support.',
      },
      {
        q: 'Can I cancel my order after placing it?',
        a: 'Orders in Order Placed, Order Confirmed, or Processing stages can be cancelled immediately from your Account dashboard. Inventory is restored automatically and online payments are refunded within 5–7 business days.',
      },
    ];
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-display text-3xl font-bold text-slate-900">Frequently Asked Questions</h1>
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
          {faqs.map((f, idx) => (
            <div key={f.q} className="p-5">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full flex items-center justify-between text-left gap-4 font-display font-semibold text-slate-900"
              >
                <span>{f.q}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
              </button>
              {openFaq === idx && <p className="text-sm text-slate-600 mt-3 leading-relaxed">{f.a}</p>}
            </div>
          ))}
        </div>
      </main>
    );
  }

  const copyMap: Record<'about' | 'privacy' | 'terms' | 'shipping' | 'returns', { title: string; sections: Array<{ h: string; p: string }> }> = {
    about: {
      title: 'About OSMSKART',
      sections: [
        {
          h: 'Built for Focus & Longevity',
          p: 'OSMSKART curates precision electronics, tactile workspace instruments, and thermal homeware from independent engineering studios. Every item in our catalog undergoes acoustic, thermal, and durability testing before listing.',
        },
        {
          h: 'Transparent Pricing & Fulfillment',
          p: 'Operating from Bengaluru, we ship directly from climate-controlled warehouses with live stock telemetry, GST-compliant invoicing, and verified Razorpay and COD payment protection.',
        },
      ],
    },
    shipping: {
      title: 'Shipping Policy',
      sections: [
        {
          h: 'Complimentary Express Shipping',
          p: 'Orders of ₹1,999 or more qualify for free insured express shipping across India. Orders under ₹1,999 carry a flat ₹49–₹99 zone rate depending on destination PIN code.',
        },
        {
          h: 'Tracking & Delivery Attempts',
          p: 'Once packed, you receive a BlueDart, Delhivery, or XpressBees airwaybill tracking ID usable on our Track Order page.',
        },
      ],
    },
    returns: {
      title: 'Return & Refund Policy',
      sections: [
        {
          h: '14-Day Return Window',
          p: 'Unused products in original sealed or complete retail packaging can be returned within 14 calendar days of delivery.',
        },
        {
          h: 'Refund Timelines',
          p: 'Online Razorpay payments are refunded to the original source account within 5–7 business days of quality inspection. Cancelled orders before packing are refunded immediately.',
        },
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      sections: [
        {
          h: 'Data Minimization & Security',
          p: 'OSMSKART collects only the personal information required to process orders, issue GST invoices, and deliver shipments. Payment credentials are processed exclusively via Razorpay with server-side HMAC verification.',
        },
        {
          h: 'Your Rights',
          p: 'You may update your profile, remove saved delivery addresses, or contact support@osmskart.in to request account export or deletion.',
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      sections: [
        {
          h: 'Pricing & Stock Availability',
          p: 'All prices are listed in Indian Rupees (INR) inclusive of applicable GST. Inventory quantities are validated atomically at checkout to prevent overselling.',
        },
        {
          h: 'Limitation & Governing Law',
          p: 'Transactions on OSMSKART are governed by the laws of India with jurisdiction in Bengaluru, Karnataka.',
        },
      ],
    },
  };

  const doc = copyMap[page];
  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <h1 className="font-display text-3xl font-bold text-slate-900">{doc.title}</h1>
      <div className="space-y-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        {doc.sections.map((s) => (
          <section key={s.h} className="space-y-2">
            <h2 className="font-display text-lg font-bold text-slate-900">{s.h}</h2>
            <p className="text-sm text-slate-600 leading-relaxed">{s.p}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
