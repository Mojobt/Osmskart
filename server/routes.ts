import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';
import { db } from './db.ts';
import {
  attachOptionalAuth,
  hashPassword,
  requireAdmin,
  requireAuth,
  signToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import type { OrderStatus, StoreSettings } from '../src/types.ts';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getStoreSettings(): StoreSettings {
  const row = db.prepare('SELECT value_json FROM store_settings WHERE key = ?').get('general') as
    | { value_json: string }
    | undefined;
  const parsed = row ? (JSON.parse(row.value_json) as StoreSettings) : ({} as StoreSettings);
  const envKeyId = process.env.RAZORPAY_KEY_ID || '';
  const envKeySecret = process.env.RAZORPAY_KEY_SECRET || '';
  const privateRow = db.prepare('SELECT value_json FROM store_settings WHERE key = ?').get('razorpay_secret') as
    | { value_json: string }
    | undefined;
  const storedSecret = privateRow ? (JSON.parse(privateRow.value_json) as { keySecret?: string }).keySecret || '' : '';
  const effectiveKeyId = envKeyId || parsed.razorpayKeyId || '';
  const effectiveSecret = envKeySecret || storedSecret;
  return {
    storeName: parsed.storeName || 'OSMSKART',
    tagline: parsed.tagline || 'Precision Everyday Electronics & Homeware',
    supportEmail: parsed.supportEmail || 'support@osmskart.in',
    supportPhone: parsed.supportPhone || '+91 80 4120 8899',
    businessAddress: parsed.businessAddress || 'Bengaluru, Karnataka 560038',
    gstin: parsed.gstin || '29AABCO4812K1Z5',
    currency: parsed.currency || 'INR',
    taxPercent: typeof parsed.taxPercent === 'number' ? parsed.taxPercent : 18,
    defaultShippingCharge: typeof parsed.defaultShippingCharge === 'number' ? parsed.defaultShippingCharge : 99,
    freeShippingThreshold: typeof parsed.freeShippingThreshold === 'number' ? parsed.freeShippingThreshold : 1999,
    codEnabled: parsed.codEnabled !== false,
    razorpayKeyId: effectiveKeyId,
    razorpayConfigured: Boolean(effectiveKeyId && effectiveSecret),
    emailNotificationsEnabled: parsed.emailNotificationsEnabled !== false,
    smsWebhookReady: parsed.smsWebhookReady !== false,
    whatsappWebhookReady: parsed.whatsappWebhookReady !== false,
    socialInstagram: parsed.socialInstagram || 'https://instagram.com/osmskart',
    socialTwitter: parsed.socialTwitter || 'https://x.com/osmskart',
    socialYoutube: parsed.socialYoutube || 'https://youtube.com/@osmskart',
  };
}

function getRazorpaySecrets(): { keyId: string; keySecret: string } {
  const settings = getStoreSettings();
  const privateRow = db.prepare('SELECT value_json FROM store_settings WHERE key = ?').get('razorpay_secret') as
    | { value_json: string }
    | undefined;
  const storedSecret = privateRow ? (JSON.parse(privateRow.value_json) as { keySecret?: string }).keySecret || '' : '';
  return {
    keyId: process.env.RAZORPAY_KEY_ID || settings.razorpayKeyId || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || storedSecret || '',
  };
}

function mapProductRow(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    sku: String(row.sku),
    barcode: String(row.barcode || ''),
    description: String(row.description || ''),
    categoryId: String(row.category_id),
    categoryName: row.category_name ? String(row.category_name) : undefined,
    brandId: String(row.brand_id),
    brandName: row.brand_name ? String(row.brand_name) : undefined,
    regularPrice: Number(row.regular_price),
    sellingPrice: Number(row.selling_price),
    discountPercent: Number(row.discount_percent),
    stockQty: Number(row.stock_qty),
    lowStockThreshold: Number(row.low_stock_threshold),
    images: JSON.parse(String(row.images_json || '[]')),
    variants: JSON.parse(String(row.variants_json || '[]')),
    specs: JSON.parse(String(row.specs_json || '[]')),
    tags: JSON.parse(String(row.tags_json || '[]')),
    isFeatured: Boolean(row.is_featured),
    isTrending: Boolean(row.is_trending),
    isBestSeller: Boolean(row.is_best_seller),
    isNewArrival: Boolean(row.is_new_arrival),
    status: String(row.status) as 'active' | 'inactive',
    ratingAvg: Number(row.rating_avg || 0),
    reviewCount: Number(row.review_count || 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapOrderRow(row: Record<string, unknown>, includeItems = true) {
  const items = includeItems
    ? db
        .prepare('SELECT * FROM order_items WHERE order_id = ?')
        .all(String(row.id))
        .map((it: Record<string, unknown>) => ({
          id: String(it.id),
          orderId: String(it.order_id),
          productId: String(it.product_id),
          productName: String(it.product_name),
          sku: String(it.sku),
          variantLabel: String(it.variant_label || ''),
          imageUrl: String(it.image_url || ''),
          unitPrice: Number(it.unit_price),
          quantity: Number(it.quantity),
          lineTotal: Number(it.line_total),
        }))
    : undefined;

  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: row.user_id ? String(row.user_id) : null,
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerPhone: String(row.customer_phone),
    shippingAddress: JSON.parse(String(row.shipping_address_json)),
    deliveryInstructions: String(row.delivery_instructions || ''),
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    shippingCharge: Number(row.shipping_charge),
    taxAmount: Number(row.tax_amount),
    totalAmount: Number(row.total_amount),
    paymentMethod: String(row.payment_method),
    paymentStatus: String(row.payment_status),
    orderStatus: String(row.order_status) as OrderStatus,
    trackingNumber: String(row.tracking_number || ''),
    courierName: String(row.courier_name || ''),
    estimatedDelivery: String(row.estimated_delivery || ''),
    statusHistory: JSON.parse(String(row.status_history_json || '[]')),
    items,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function emitNotification(params: {
  recipientType: 'customer' | 'admin';
  userId?: string | null;
  channel: 'email' | 'in_app' | 'sms_arch' | 'whatsapp_arch';
  title: string;
  message: string;
  referenceId?: string;
}) {
  db.prepare(
    'INSERT INTO notifications (id, recipient_type, user_id, channel, title, message, reference_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    `notif-${crypto.randomUUID().slice(0, 10)}`,
    params.recipientType,
    params.userId ?? null,
    params.channel,
    params.title,
    params.message,
    params.referenceId ?? '',
    0,
    new Date().toISOString()
  );
}

function computeShippingForPin(pinCode: string, subtotal: number, settings: StoreSettings) {
  const prefix = pinCode.trim().slice(0, 3);
  const zone = db
    .prepare('SELECT * FROM shipping_zones WHERE pin_prefix = ? LIMIT 1')
    .get(prefix) as Record<string, unknown> | undefined;

  if (zone && !zone.is_serviceable) {
    return {
      serviceable: false,
      shippingCharge: 0,
      estimatedDays: 'Not serviceable',
      codAvailable: false,
      city: String(zone.city),
      state: String(zone.state),
    };
  }

  const baseCharge = zone ? Number(zone.delivery_charge) : settings.defaultShippingCharge;
  const freeThreshold = settings.freeShippingThreshold;
  const shippingCharge = subtotal >= freeThreshold ? 0 : baseCharge;
  return {
    serviceable: true,
    shippingCharge,
    estimatedDays: zone ? String(zone.estimated_days) : '4–6 Business Days',
    codAvailable: zone ? Boolean(zone.cod_available) && settings.codEnabled : settings.codEnabled,
    city: zone ? String(zone.city) : '',
    state: zone ? String(zone.state) : '',
  };
}

function evaluateCoupon(code: string, subtotal: number, items: Array<{ categoryId: string; lineTotal: number }>) {
  const cleanCode = code.trim().toUpperCase();
  const coupon = db
    .prepare('SELECT * FROM coupons WHERE code = ? AND status = ?')
    .get(cleanCode, 'active') as Record<string, unknown> | undefined;
  if (!coupon) {
    return { valid: false as const, error: 'Invalid or inactive coupon code.' };
  }
  const now = Date.now();
  if (Date.parse(String(coupon.starts_at)) > now) {
    return { valid: false as const, error: 'This coupon is not active yet.' };
  }
  if (Date.parse(String(coupon.expires_at)) < now) {
    return { valid: false as const, error: 'This coupon has expired.' };
  }
  if (coupon.usage_limit !== null && Number(coupon.used_count) >= Number(coupon.usage_limit)) {
    return { valid: false as const, error: 'This coupon has reached its usage limit.' };
  }
  if (subtotal < Number(coupon.min_order_amount)) {
    return {
      valid: false as const,
      error: `Minimum order value of ₹${Number(coupon.min_order_amount).toLocaleString('en-IN')} required.`,
    };
  }
  let eligibleSubtotal = subtotal;
  if (coupon.category_id) {
    eligibleSubtotal = items
      .filter((it) => it.categoryId === String(coupon.category_id))
      .reduce((acc, it) => acc + it.lineTotal, 0);
    if (eligibleSubtotal <= 0) {
      return { valid: false as const, error: 'Coupon is not applicable to the items in your cart.' };
    }
  }
  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = Math.round((eligibleSubtotal * Number(coupon.discount_value)) / 100);
    if (coupon.max_discount !== null && discount > Number(coupon.max_discount)) {
      discount = Number(coupon.max_discount);
    }
  } else {
    discount = Math.min(eligibleSubtotal, Number(coupon.discount_value));
  }
  return {
    valid: true as const,
    couponId: String(coupon.id),
    code: cleanCode,
    discountAmount: Math.max(0, discount),
  };
}

function calculateServerOrderTotals(
  rawItems: Array<{ productId: string; variantLabel?: string; quantity: number }>,
  couponCode: string | null | undefined,
  pinCode: string
) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new Error('Cart is empty.');
  }
  const settings = getStoreSettings();
  const resolvedItems: Array<{
    productId: string;
    productName: string;
    sku: string;
    categoryId: string;
    variantLabel: string;
    imageUrl: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }> = [];

  for (const item of rawItems) {
    const qty = Math.floor(Number(item.quantity));
    if (!item.productId || !Number.isFinite(qty) || qty < 1 || qty > 50) {
      throw new Error('Invalid product quantity.');
    }
    const prod = db
      .prepare('SELECT * FROM products WHERE id = ? AND status = ?')
      .get(item.productId, 'active') as Record<string, unknown> | undefined;
    if (!prod) {
      throw new Error('One or more selected products are unavailable.');
    }
    if (Number(prod.stock_qty) < qty) {
      throw new Error(`Insufficient stock for "${String(prod.name)}". Only ${Number(prod.stock_qty)} available.`);
    }
    const images = JSON.parse(String(prod.images_json || '[]')) as string[];
    const unitPrice = Number(prod.selling_price);
    const lineTotal = unitPrice * qty;
    resolvedItems.push({
      productId: String(prod.id),
      productName: String(prod.name),
      sku: String(prod.sku),
      categoryId: String(prod.category_id),
      variantLabel: String(item.variantLabel || 'Standard').slice(0, 80),
      imageUrl: images[0] || '',
      unitPrice,
      quantity: qty,
      lineTotal,
    });
  }

  const subtotal = resolvedItems.reduce((acc, it) => acc + it.lineTotal, 0);
  let discountAmount = 0;
  let appliedCouponId: string | null = null;
  let appliedCouponCode: string | null = null;
  if (couponCode && couponCode.trim()) {
    const res = evaluateCoupon(couponCode, subtotal, resolvedItems);
    if (!res.valid) {
      throw new Error(res.error);
    }
    discountAmount = res.discountAmount;
    appliedCouponId = res.couponId;
    appliedCouponCode = res.code;
  }

  const shippingInfo = computeShippingForPin(pinCode || '560001', subtotal - discountAmount, settings);
  if (!shippingInfo.serviceable) {
    throw new Error(`Delivery is currently unavailable for PIN code ${pinCode}.`);
  }
  const taxable = Math.max(0, subtotal - discountAmount);
  // Prices are GST-inclusive in Indian retail; show embedded tax breakdown clearly
  const taxAmount = Math.round((taxable - taxable / (1 + settings.taxPercent / 100)) * 100) / 100;
  const totalAmount = Math.max(0, taxable + shippingInfo.shippingCharge);

  return {
    resolvedItems,
    subtotal,
    discountAmount,
    appliedCouponId,
    appliedCouponCode,
    shippingCharge: shippingInfo.shippingCharge,
    taxAmount,
    totalAmount,
    shippingInfo,
    settings,
  };
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'OSMSKART API' });
  });

  // ---------------- PUBLIC STORE SETTINGS & BANNERS ----------------
  router.get('/settings', (_req: Request, res: Response) => {
    res.json(getStoreSettings());
  });

  router.get('/banners', (_req: Request, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM banners WHERE status = ? ORDER BY sort_order ASC')
      .all('active') as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        subtitle: String(r.subtitle),
        ctaLabel: String(r.cta_label),
        ctaLink: String(r.cta_link),
        imageUrl: String(r.image_url),
        placement: String(r.placement),
        status: String(r.status),
        sortOrder: Number(r.sort_order),
      }))
    );
  });

  // ---------------- AUTHENTICATION ----------------
  router.post('/auth/register', (req: Request, res: Response) => {
    const { name, email, phone, password } = req.body as Record<string, string>;
    if (!name || !email || !password || password.length < 6) {
      res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const id = `usr-${crypto.randomUUID().slice(0, 12)}`;
    const now = new Date().toISOString();
    const hash = hashPassword(password);
    db.prepare(
      'INSERT INTO users (id, name, email, phone, password_hash, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, name.trim().slice(0, 80), cleanEmail, (phone || '').trim().slice(0, 20), hash, 'customer', 'active', now);

    const token = signToken(id, 'customer');
    res.status(201).json({
      token,
      user: { id, name: name.trim(), email: cleanEmail, phone: (phone || '').trim(), role: 'customer', status: 'active', createdAt: now },
    });
  });

  router.post('/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body as Record<string, string>;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) as Record<string, unknown> | undefined;
    if (!user || !verifyPassword(password, String(user.password_hash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    if (String(user.status) === 'blocked') {
      res.status(403).json({ error: 'Your account has been suspended. Please contact support.' });
      return;
    }
    const token = signToken(String(user.id), String(user.role) as 'customer' | 'admin');
    res.json({
      token,
      user: {
        id: String(user.id),
        name: String(user.name),
        email: String(user.email),
        phone: String(user.phone || ''),
        role: String(user.role),
        status: String(user.status),
        createdAt: String(user.created_at),
      },
    });
  });

  router.post('/auth/forgot-password', (req: Request, res: Response) => {
    const { email } = req.body as { email?: string };
    if (!email) {
      res.status(400).json({ error: 'Email address is required.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const user = db.prepare('SELECT id, name FROM users WHERE email = ?').get(cleanEmail) as
      | { id: string; name: string }
      | undefined;
    if (!user) {
      // Do not leak user existence, return generic ok
      res.json({ message: 'If an account matches that email, a verification code has been dispatched.' });
      return;
    }
    const code = String(crypto.randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO password_resets (id, user_id, code, expires_at, used) VALUES (?, ?, ?, ?, 0)').run(
      `rst-${crypto.randomUUID().slice(0, 10)}`,
      user.id,
      code,
      expiresAt
    );
    emitNotification({
      recipientType: 'customer',
      userId: user.id,
      channel: 'email',
      title: 'Password Reset Code',
      message: `Your OSMSKART password reset verification code is ${code} (valid for 15 minutes).`,
    });
    res.json({
      message: 'A 6-digit verification code has been generated. Check your email or notification log.',
      demoVerificationCode: process.env.NODE_ENV === 'production' ? undefined : code,
    });
  });

  router.post('/auth/reset-password', (req: Request, res: Response) => {
    const { email, code, newPassword } = req.body as Record<string, string>;
    if (!email || !code || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Email, 6-digit code, and new password (min 6 chars) are required.' });
      return;
    }
    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase()) as
      | { id: string }
      | undefined;
    if (!user) {
      res.status(400).json({ error: 'Invalid reset request.' });
      return;
    }
    const resetRow = db
      .prepare('SELECT * FROM password_resets WHERE user_id = ? AND code = ? AND used = 0 ORDER BY expires_at DESC LIMIT 1')
      .get(user.id, code.trim()) as Record<string, unknown> | undefined;
    if (!resetRow || Date.parse(String(resetRow.expires_at)) < Date.now()) {
      res.status(400).json({ error: 'Verification code is invalid or expired.' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), user.id);
    db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(String(resetRow.id));
    res.json({ ok: true, message: 'Password updated successfully. You can now sign in.' });
  });

  router.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  router.put('/auth/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { name, phone } = req.body as { name?: string; phone?: string };
    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Valid name is required.' });
      return;
    }
    db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(
      name.trim().slice(0, 80),
      (phone || '').trim().slice(0, 20),
      req.authUser!.id
    );
    const updated = db
      .prepare('SELECT id, name, email, phone, role, status, created_at as createdAt FROM users WHERE id = ?')
      .get(req.authUser!.id);
    res.json({ user: updated });
  });

  router.post('/auth/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body as Record<string, string>;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      res.status(400).json({ error: 'Current password and new password (min 6 chars) are required.' });
      return;
    }
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.authUser!.id) as {
      password_hash: string;
    };
    if (!verifyPassword(currentPassword, row.password_hash)) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), req.authUser!.id);
    res.json({ ok: true, message: 'Password changed successfully.' });
  });

  // ---------------- ADMIN BOOTSTRAP & CLAIM FLOW ----------------
  router.get('/admin/bootstrap-status', (_req: Request, res: Response) => {
    const adminCount = db.prepare('SELECT COUNT(*) as cnt FROM users WHERE role = ?').get('admin') as { cnt: number };
    const passcodeConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    res.json({
      hasAdmin: adminCount.cnt > 0,
      passcodeConfigured,
    });
  });

  router.post('/admin/claim', (req: Request, res: Response) => {
    const { name, email, password, passcode } = req.body as Record<string, string>;
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const adminCount = db.prepare('SELECT COUNT(*) as cnt FROM users WHERE role = ?').get('admin') as { cnt: number };

    if (adminCount.cnt > 0 && !envPasscode) {
      res.status(403).json({ error: 'An administrator account has already been claimed. Please sign in.' });
      return;
    }
    if (envPasscode && passcode !== envPasscode) {
      res.status(403).json({ error: 'Invalid server admin passcode.' });
      return;
    }
    if (!name || !email || !password || password.length < 6) {
      res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail) as Record<string, unknown> | undefined;
    const now = new Date().toISOString();
    let userId: string;
    if (existing) {
      userId = String(existing.id);
      db.prepare('UPDATE users SET role = ?, name = ?, password_hash = ?, status = ? WHERE id = ?').run(
        'admin',
        name.trim().slice(0, 80),
        hashPassword(password),
        'active',
        userId
      );
    } else {
      userId = `adm-${crypto.randomUUID().slice(0, 10)}`;
      db.prepare(
        'INSERT INTO users (id, name, email, phone, password_hash, role, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(userId, name.trim().slice(0, 80), cleanEmail, '', hashPassword(password), 'admin', 'active', now);
    }
    const token = signToken(userId, 'admin');
    res.status(201).json({
      token,
      user: { id: userId, name: name.trim(), email: cleanEmail, phone: '', role: 'admin', status: 'active', createdAt: now },
    });
  });

  // ---------------- CATALOG: CATEGORIES, BRANDS, PRODUCTS ----------------
  router.get('/categories', (_req: Request, res: Response) => {
    const rows = db
      .prepare(
        `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'active') as product_count
         FROM categories c WHERE c.status = 'active' ORDER BY c.sort_order ASC`
      )
      .all() as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        slug: String(r.slug),
        parentId: r.parent_id ? String(r.parent_id) : null,
        description: String(r.description || ''),
        imageUrl: String(r.image_url || ''),
        status: String(r.status),
        sortOrder: Number(r.sort_order),
        productCount: Number(r.product_count || 0),
      }))
    );
  });

  router.get('/brands', (_req: Request, res: Response) => {
    const rows = db.prepare('SELECT * FROM brands WHERE status = ? ORDER BY name ASC').all('active') as Record<
      string,
      unknown
    >[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        slug: String(r.slug),
        description: String(r.description || ''),
        status: String(r.status),
      }))
    );
  });

  router.get('/products', (req: Request, res: Response) => {
    const {
      search,
      category,
      brand,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      featured,
      trending,
      bestSeller,
      newArrival,
      sort,
    } = req.query as Record<string, string | undefined>;

    const conditions: string[] = ["p.status = 'active'"];
    const params: Array<string | number> = [];

    if (search && search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push(
        '(LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.tags_json) LIKE ?)'
      );
      params.push(term, term, term, term);
    }
    if (category && category !== 'all') {
      conditions.push(
        '(p.category_id = ? OR c.slug = ? OR c.parent_id = ?)'
      );
      params.push(category, category, category);
    }
    if (brand && brand !== 'all') {
      conditions.push('(p.brand_id = ? OR b.slug = ?)');
      params.push(brand, brand);
    }
    if (minPrice && Number.isFinite(Number(minPrice))) {
      conditions.push('p.selling_price >= ?');
      params.push(Number(minPrice));
    }
    if (maxPrice && Number.isFinite(Number(maxPrice))) {
      conditions.push('p.selling_price <= ?');
      params.push(Number(maxPrice));
    }
    if (minRating && Number.isFinite(Number(minRating))) {
      conditions.push('p.rating_avg >= ?');
      params.push(Number(minRating));
    }
    if (inStock === 'true') conditions.push('p.stock_qty > 0');
    if (featured === 'true') conditions.push('p.is_featured = 1');
    if (trending === 'true') conditions.push('p.is_trending = 1');
    if (bestSeller === 'true') conditions.push('p.is_best_seller = 1');
    if (newArrival === 'true') conditions.push('p.is_new_arrival = 1');

    let orderClause = 'p.is_featured DESC, p.created_at DESC';
    switch (sort) {
      case 'price_asc':
        orderClause = 'p.selling_price ASC';
        break;
      case 'price_desc':
        orderClause = 'p.selling_price DESC';
        break;
      case 'newest':
        orderClause = 'p.created_at DESC';
        break;
      case 'popular':
        orderClause = 'p.is_best_seller DESC, p.review_count DESC';
        break;
      case 'rating':
        orderClause = 'p.rating_avg DESC, p.review_count DESC';
        break;
    }

    const sql = `
      SELECT p.*, c.name as category_name, b.name as brand_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN brands b ON p.brand_id = b.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY ${orderClause}
    `;
    const rows = db.prepare(sql).all(...params) as Record<string, unknown>[];
    res.json(rows.map(mapProductRow));
  });

  router.get('/products/:idOrSlug', (req: Request, res: Response) => {
    const key = req.params.idOrSlug;
    const row = db
      .prepare(
        `SELECT p.*, c.name as category_name, b.name as brand_name
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         LEFT JOIN brands b ON p.brand_id = b.id
         WHERE (p.id = ? OR p.slug = ?) AND p.status = 'active' LIMIT 1`
      )
      .get(key, key) as Record<string, unknown> | undefined;

    if (!row) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const product = mapProductRow(row);
    const reviews = db
      .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY created_at DESC')
      .all(product.id)
      .map((r: Record<string, unknown>) => ({
        id: String(r.id),
        productId: String(r.product_id),
        userId: r.user_id ? String(r.user_id) : null,
        userName: String(r.user_name),
        rating: Number(r.rating),
        title: String(r.title),
        comment: String(r.comment),
        verifiedPurchase: Boolean(r.verified_purchase),
        createdAt: String(r.created_at),
      }));

    const relatedRows = db
      .prepare(
        `SELECT p.*, c.name as category_name, b.name as brand_name
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         LEFT JOIN brands b ON p.brand_id = b.id
         WHERE p.status = 'active' AND p.id != ? AND (p.category_id = ? OR p.is_best_seller = 1)
         ORDER BY (p.category_id = ?) DESC, p.rating_avg DESC LIMIT 4`
      )
      .all(product.id, product.categoryId, product.categoryId) as Record<string, unknown>[];

    res.json({
      product,
      reviews,
      relatedProducts: relatedRows.map(mapProductRow),
    });
  });

  router.post('/products/:id/reviews', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const productId = req.params.id;
    const { rating, title, comment } = req.body as { rating?: number; title?: string; comment?: string };
    const r = Math.floor(Number(rating));
    if (!Number.isFinite(r) || r < 1 || r > 5 || !title?.trim() || !comment?.trim()) {
      res.status(400).json({ error: 'Rating (1–5), review title, and comment are required.' });
      return;
    }
    const prod = db.prepare('SELECT id FROM products WHERE id = ?').get(productId);
    if (!prod) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const purchased = db
      .prepare(
        `SELECT o.id FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
         WHERE o.user_id = ? AND oi.product_id = ? AND o.order_status != 'Cancelled' LIMIT 1`
      )
      .get(req.authUser!.id, productId);

    const revId = `rev-${crypto.randomUUID().slice(0, 10)}`;
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO reviews (id, product_id, user_id, user_name, rating, title, comment, verified_purchase, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      revId,
      productId,
      req.authUser!.id,
      req.authUser!.name,
      r,
      title.trim().slice(0, 120),
      comment.trim().slice(0, 1000),
      purchased ? 1 : 0,
      now
    );

    const agg = db
      .prepare('SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ?')
      .get(productId) as { avg_rating: number; cnt: number };
    db.prepare('UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?').run(
      Math.round((agg.avg_rating || 0) * 10) / 10,
      agg.cnt || 0,
      productId
    );
    res.status(201).json({
      id: revId,
      productId,
      userId: req.authUser!.id,
      userName: req.authUser!.name,
      rating: r,
      title: title.trim(),
      comment: comment.trim(),
      verifiedPurchase: Boolean(purchased),
      createdAt: now,
    });
  });

  // ---------------- CART & WISHLIST (PERSISTED FOR LOGGED-IN USERS) ----------------
  router.get('/cart', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const row = db.prepare('SELECT items_json FROM carts WHERE user_id = ?').get(req.authUser!.id) as
      | { items_json: string }
      | undefined;
    const rawItems = row ? (JSON.parse(row.items_json) as Array<{ productId: string; variantLabel: string; quantity: number }>) : [];
    const hydrated = rawItems
      .map((item) => {
        const prod = db
          .prepare(
            `SELECT p.*, c.name as category_name, b.name as brand_name
             FROM products p
             LEFT JOIN categories c ON p.category_id = c.id
             LEFT JOIN brands b ON p.brand_id = b.id
             WHERE p.id = ? AND p.status = 'active'`
          )
          .get(item.productId) as Record<string, unknown> | undefined;
        return prod ? { ...item, product: mapProductRow(prod) } : null;
      })
      .filter(Boolean);
    res.json({ items: hydrated });
  });

  router.put('/cart', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const { items } = req.body as { items?: Array<{ productId: string; variantLabel: string; quantity: number }> };
    if (!Array.isArray(items)) {
      res.status(400).json({ error: 'Items array required.' });
      return;
    }
    const sanitized = items
      .filter((i) => i && typeof i.productId === 'string' && Number(i.quantity) > 0)
      .slice(0, 50)
      .map((i) => ({
        productId: i.productId,
        variantLabel: String(i.variantLabel || 'Standard').slice(0, 80),
        quantity: Math.min(50, Math.floor(Number(i.quantity))),
      }));

    db.prepare(
      `INSERT INTO carts (user_id, items_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET items_json = excluded.items_json, updated_at = excluded.updated_at`
    ).run(req.authUser!.id, JSON.stringify(sanitized), new Date().toISOString());
    res.json({ ok: true, items: sanitized });
  });

  router.get('/wishlist', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT p.*, c.name as category_name, b.name as brand_name
         FROM wishlists w
         JOIN products p ON w.product_id = p.id
         LEFT JOIN categories c ON p.category_id = c.id
         LEFT JOIN brands b ON p.brand_id = b.id
         WHERE w.user_id = ? AND p.status = 'active'
         ORDER BY w.created_at DESC`
      )
      .all(req.authUser!.id) as Record<string, unknown>[];
    res.json(rows.map(mapProductRow));
  });

  router.post('/wishlist/:productId', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const productId = req.params.productId;
    const exists = db
      .prepare('SELECT 1 FROM wishlists WHERE user_id = ? AND product_id = ?')
      .get(req.authUser!.id, productId);
    if (exists) {
      db.prepare('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?').run(req.authUser!.id, productId);
      res.json({ wishlisted: false });
    } else {
      db.prepare('INSERT INTO wishlists (user_id, product_id, created_at) VALUES (?, ?, ?)').run(
        req.authUser!.id,
        productId,
        new Date().toISOString()
      );
      res.json({ wishlisted: true });
    }
  });

  // ---------------- ADDRESSES ----------------
  router.get('/addresses', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC')
      .all(req.authUser!.id) as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        userId: String(r.user_id),
        label: String(r.label),
        fullName: String(r.full_name),
        phone: String(r.phone),
        line1: String(r.line1),
        line2: String(r.line2 || ''),
        city: String(r.city),
        district: String(r.district),
        state: String(r.state),
        pinCode: String(r.pin_code),
        isDefault: Boolean(r.is_default),
        createdAt: String(r.created_at),
      }))
    );
  });

  router.post('/addresses', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const b = req.body as Record<string, unknown>;
    if (!b.fullName || !b.phone || !b.line1 || !b.city || !b.state || !b.pinCode) {
      res.status(400).json({ error: 'All address fields are required.' });
      return;
    }
    const id = `addr-${crypto.randomUUID().slice(0, 10)}`;
    const isDefault = b.isDefault ? 1 : 0;
    if (isDefault) {
      db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.authUser!.id);
    }
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO addresses (id, user_id, label, full_name, phone, line1, line2, city, district, state, pin_code, is_default, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      req.authUser!.id,
      String(b.label || 'Home').slice(0, 30),
      String(b.fullName).slice(0, 80),
      String(b.phone).slice(0, 20),
      String(b.line1).slice(0, 160),
      String(b.line2 || '').slice(0, 160),
      String(b.city).slice(0, 60),
      String(b.district || b.city).slice(0, 60),
      String(b.state).slice(0, 60),
      String(b.pinCode).slice(0, 10),
      isDefault,
      now
    );
    res.status(201).json({ id });
  });

  router.delete('/addresses/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(req.params.id, req.authUser!.id);
    res.json({ ok: true });
  });

  // ---------------- SHIPPING QUOTE & COUPONS ----------------
  router.post('/checkout/quote', (req: Request, res: Response) => {
    try {
      const { items, couponCode, pinCode } = req.body as {
        items: Array<{ productId: string; variantLabel?: string; quantity: number }>;
        couponCode?: string;
        pinCode?: string;
      };
      const result = calculateServerOrderTotals(items, couponCode, pinCode || '560001');
      res.json({
        subtotal: result.subtotal,
        discountAmount: result.discountAmount,
        couponCode: result.appliedCouponCode,
        shippingCharge: result.shippingCharge,
        taxAmount: result.taxAmount,
        totalAmount: result.totalAmount,
        shippingInfo: result.shippingInfo,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to calculate quote.' });
    }
  });

  router.get('/shipping/check/:pinCode', (req: Request, res: Response) => {
    const pin = (req.params.pinCode || '').trim();
    if (!/^\d{6}$/.test(pin)) {
      res.status(400).json({ error: 'Please enter a valid 6-digit Indian PIN code.' });
      return;
    }
    const settings = getStoreSettings();
    const info = computeShippingForPin(pin, 0, settings);
    res.json({ ...info, freeShippingThreshold: settings.freeShippingThreshold });
  });

  // ---------------- ORDERS & RAZORPAY PAYMENTS ----------------
  router.post('/orders/cod', attachOptionalAuth, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as {
      items: Array<{ productId: string; variantLabel?: string; quantity: number }>;
      couponCode?: string;
      shippingAddress: {
        fullName: string;
        phone: string;
        email: string;
        line1: string;
        line2?: string;
        city: string;
        district: string;
        state: string;
        pinCode: string;
      };
      deliveryInstructions?: string;
    };

    const addr = body.shippingAddress;
    if (!addr || !addr.fullName || !addr.phone || !addr.email || !addr.line1 || !addr.city || !addr.state || !/^\d{6}$/.test(addr.pinCode || '')) {
      res.status(400).json({ error: 'Complete delivery address and valid 6-digit PIN code are required.' });
      return;
    }

    try {
      db.exec('BEGIN IMMEDIATE');
      const calc = calculateServerOrderTotals(body.items, body.couponCode, addr.pinCode);
      if (!calc.shippingInfo.codAvailable) {
        throw new Error('Cash on Delivery is not available for this PIN code or store configuration.');
      }

      const orderId = `ord-${crypto.randomUUID().slice(0, 12)}`;
      const orderNumber = `OSM-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
      const now = new Date().toISOString();
      const estDate = new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10);
      const history = [{ status: 'Order Placed', note: 'COD order placed successfully', timestamp: now }];

      db.prepare(`
        INSERT INTO orders (
          id, order_number, user_id, customer_name, customer_email, customer_phone,
          shipping_address_json, delivery_instructions, subtotal, discount_amount, coupon_code,
          shipping_charge, tax_amount, total_amount, payment_method, payment_status,
          order_status, tracking_number, courier_name, estimated_delivery, status_history_json,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        orderId,
        orderNumber,
        req.authUser?.id ?? null,
        addr.fullName.trim(),
        addr.email.trim().toLowerCase(),
        addr.phone.trim(),
        JSON.stringify(addr),
        (body.deliveryInstructions || '').slice(0, 240),
        calc.subtotal,
        calc.discountAmount,
        calc.appliedCouponCode,
        calc.shippingCharge,
        calc.taxAmount,
        calc.totalAmount,
        'cod',
        'pending',
        'Order Placed',
        '',
        'OSMSKART Express',
        estDate,
        JSON.stringify(history),
        now,
        now
      );

      for (const item of calc.resolvedItems) {
        db.prepare(`
          INSERT INTO order_items (id, order_id, product_id, product_name, sku, variant_label, image_url, unit_price, quantity, line_total)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          `oi-${crypto.randomUUID().slice(0, 10)}`,
          orderId,
          item.productId,
          item.productName,
          item.sku,
          item.variantLabel,
          item.imageUrl,
          item.unitPrice,
          item.quantity,
          item.lineTotal
        );

        const prodRow = db.prepare('SELECT stock_qty, low_stock_threshold FROM products WHERE id = ?').get(item.productId) as {
          stock_qty: number;
          low_stock_threshold: number;
        };
        const newQty = prodRow.stock_qty - item.quantity;
        if (newQty < 0) throw new Error(`Insufficient stock for ${item.productName}`);
        db.prepare('UPDATE products SET stock_qty = ?, updated_at = ? WHERE id = ?').run(newQty, now, item.productId);
        db.prepare(
          'INSERT INTO inventory_transactions (id, product_id, sku, change_qty, previous_qty, new_qty, reason, reference_id, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(
          `inv-${crypto.randomUUID().slice(0, 10)}`,
          item.productId,
          item.sku,
          -item.quantity,
          prodRow.stock_qty,
          newQty,
          'COD Order Placed',
          orderNumber,
          req.authUser?.id || 'guest',
          now
        );
        if (newQty <= prodRow.low_stock_threshold) {
          emitNotification({
            recipientType: 'admin',
            channel: 'in_app',
            title: `Low Stock Alert: ${item.productName}`,
            message: `SKU ${item.sku} dropped to ${newQty} units after order ${orderNumber}.`,
            referenceId: item.productId,
          });
        }
      }

      if (calc.appliedCouponId) {
        db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE id = ?').run(calc.appliedCouponId);
      }
      if (req.authUser) {
        db.prepare('UPDATE carts SET items_json = ?, updated_at = ? WHERE user_id = ?').run('[]', now, req.authUser.id);
      }

      emitNotification({
        recipientType: 'customer',
        userId: req.authUser?.id ?? null,
        channel: 'email',
        title: `Order Confirmed: ${orderNumber}`,
        message: `Thank you ${addr.fullName}. Your Cash on Delivery order (${orderNumber}) of ₹${calc.totalAmount.toLocaleString('en-IN')} has been placed.`,
        referenceId: orderId,
      });
      emitNotification({
        recipientType: 'admin',
        channel: 'in_app',
        title: `New COD Order ${orderNumber}`,
        message: `₹${calc.totalAmount.toLocaleString('en-IN')} from ${addr.fullName} (${addr.city}).`,
        referenceId: orderId,
      });

      db.exec('COMMIT');
      const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      res.status(201).json({ order: mapOrderRow(created) });
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to place COD order.' });
    }
  });

  router.post('/payments/razorpay/create-order', attachOptionalAuth, async (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as {
      items: Array<{ productId: string; variantLabel?: string; quantity: number }>;
      couponCode?: string;
      shippingAddress: {
        fullName: string;
        phone: string;
        email: string;
        line1: string;
        line2?: string;
        city: string;
        district: string;
        state: string;
        pinCode: string;
      };
      deliveryInstructions?: string;
    };

    const addr = body.shippingAddress;
    if (!addr || !addr.fullName || !addr.phone || !addr.email || !addr.line1 || !addr.city || !addr.state || !/^\d{6}$/.test(addr.pinCode || '')) {
      res.status(400).json({ error: 'Complete delivery address and valid 6-digit PIN code are required.' });
      return;
    }

    try {
      const calc = calculateServerOrderTotals(body.items, body.couponCode, addr.pinCode);
      const { keyId, keySecret } = getRazorpaySecrets();
      const amountPaise = Math.round(calc.totalAmount * 100);
      const orderId = `ord-${crypto.randomUUID().slice(0, 12)}`;
      const orderNumber = `OSM-${new Date().getFullYear()}-${crypto.randomInt(10000, 99999)}`;
      const now = new Date().toISOString();
      const estDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);

      let gatewayOrderId = `rzp_test_sim_${crypto.randomBytes(6).toString('hex')}`;
      let mode: 'live' | 'sandbox' = 'sandbox';

      if (keyId && keySecret) {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: orderNumber,
            notes: { orderId, customerEmail: addr.email },
          }),
        });
        if (!rzpRes.ok) {
          const errText = await rzpRes.text();
          throw new Error(`Razorpay API error: ${errText}`);
        }
        const rzpData = (await rzpRes.json()) as { id: string };
        gatewayOrderId = rzpData.id;
        mode = 'live';
      }

      db.exec('BEGIN IMMEDIATE');
      try {
        const history = [{ status: 'Order Placed', note: 'Awaiting Razorpay payment verification', timestamp: now }];
        db.prepare(`
          INSERT INTO orders (
            id, order_number, user_id, customer_name, customer_email, customer_phone,
            shipping_address_json, delivery_instructions, subtotal, discount_amount, coupon_code,
            shipping_charge, tax_amount, total_amount, payment_method, payment_status,
            order_status, tracking_number, courier_name, estimated_delivery, status_history_json,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          orderId,
          orderNumber,
          req.authUser?.id ?? null,
          addr.fullName.trim(),
          addr.email.trim().toLowerCase(),
          addr.phone.trim(),
          JSON.stringify(addr),
          (body.deliveryInstructions || '').slice(0, 240),
          calc.subtotal,
          calc.discountAmount,
          calc.appliedCouponCode,
          calc.shippingCharge,
          calc.taxAmount,
          calc.totalAmount,
          'razorpay',
          'pending',
          'Order Placed',
          '',
          'BlueDart Express',
          estDate,
          JSON.stringify(history),
          now,
          now
        );

        for (const item of calc.resolvedItems) {
          db.prepare(`
            INSERT INTO order_items (id, order_id, product_id, product_name, sku, variant_label, image_url, unit_price, quantity, line_total)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            `oi-${crypto.randomUUID().slice(0, 10)}`,
            orderId,
            item.productId,
            item.productName,
            item.sku,
            item.variantLabel,
            item.imageUrl,
            item.unitPrice,
            item.quantity,
            item.lineTotal
          );
        }

        db.prepare(`
          INSERT INTO payments (id, order_id, gateway, gateway_order_id, amount, currency, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(`pay-${crypto.randomUUID().slice(0, 10)}`, orderId, 'razorpay', gatewayOrderId, calc.totalAmount, 'INR', 'created', now);

        db.exec('COMMIT');
      } catch (dbErr) {
        db.exec('ROLLBACK');
        throw dbErr;
      }

      res.status(201).json({
        mode,
        orderId,
        orderNumber,
        gatewayOrderId,
        amountPaise,
        amount: calc.totalAmount,
        currency: 'INR',
        keyId: mode === 'live' ? keyId : 'rzp_test_sandbox_osmskart',
        prefill: {
          name: addr.fullName,
          email: addr.email,
          contact: addr.phone,
        },
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to initiate Razorpay payment.' });
    }
  });

  router.post('/payments/razorpay/verify', attachOptionalAuth, (req: AuthenticatedRequest, res: Response) => {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature, sandboxConfirm } = req.body as {
      orderId: string;
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature?: string;
      sandboxConfirm?: boolean;
    };

    if (!orderId || !razorpay_order_id || !razorpay_payment_id) {
      res.status(400).json({ error: 'Missing payment verification parameters.' });
      return;
    }

    const paymentRow = db
      .prepare('SELECT * FROM payments WHERE order_id = ? AND gateway_order_id = ?')
      .get(orderId, razorpay_order_id) as Record<string, unknown> | undefined;

    if (!paymentRow) {
      res.status(404).json({ error: 'Payment record not found.' });
      return;
    }
    if (String(paymentRow.status) === 'paid') {
      // Idempotent duplicate check
      const existingOrder = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      res.json({ verified: true, order: mapOrderRow(existingOrder) });
      return;
    }

    const { keySecret } = getRazorpaySecrets();
    const isSandboxOrder = razorpay_order_id.startsWith('rzp_test_sim_');

    if (!isSandboxOrder) {
      if (!keySecret || !razorpay_signature) {
        res.status(400).json({ error: 'Missing cryptographic payment signature.' });
        return;
      }
      const expectedSig = crypto
        .createHmac('sha256', keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      const a = Buffer.from(expectedSig, 'hex');
      const b = Buffer.from(razorpay_signature, 'hex');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        db.prepare('UPDATE payments SET status = ? WHERE id = ?').run('failed', String(paymentRow.id));
        res.status(400).json({ error: 'Payment signature verification failed.' });
        return;
      }
    } else if (!sandboxConfirm) {
      res.status(400).json({ error: 'Sandbox payment confirmation required.' });
      return;
    }

    try {
      db.exec('BEGIN IMMEDIATE');
      const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      if (!orderRow) throw new Error('Order not found.');
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId) as Record<string, unknown>[];
      const now = new Date().toISOString();

      for (const item of items) {
        const prod = db
          .prepare('SELECT stock_qty, low_stock_threshold, name, sku FROM products WHERE id = ?')
          .get(String(item.product_id)) as { stock_qty: number; low_stock_threshold: number; name: string; sku: string };
        const qty = Number(item.quantity);
        if (!prod || prod.stock_qty < qty) {
          throw new Error(`Stock exhausted for ${String(item.product_name)}. Refund will be initiated.`);
        }
        const newQty = prod.stock_qty - qty;
        db.prepare('UPDATE products SET stock_qty = ?, updated_at = ? WHERE id = ?').run(newQty, now, String(item.product_id));
        db.prepare(
          'INSERT INTO inventory_transactions (id, product_id, sku, change_qty, previous_qty, new_qty, reason, reference_id, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(
          `inv-${crypto.randomUUID().slice(0, 10)}`,
          String(item.product_id),
          prod.sku,
          -qty,
          prod.stock_qty,
          newQty,
          'Razorpay Payment Verified',
          String(orderRow.order_number),
          req.authUser?.id || 'guest',
          now
        );
        if (newQty <= prod.low_stock_threshold) {
          emitNotification({
            recipientType: 'admin',
            channel: 'in_app',
            title: `Low Stock Alert: ${prod.name}`,
            message: `SKU ${prod.sku} has ${newQty} units remaining after order ${String(orderRow.order_number)}.`,
            referenceId: String(item.product_id),
          });
        }
      }

      if (orderRow.coupon_code) {
        db.prepare('UPDATE coupons SET used_count = used_count + 1 WHERE code = ?').run(String(orderRow.coupon_code));
      }

      const history = JSON.parse(String(orderRow.status_history_json || '[]')) as Array<Record<string, string>>;
      history.push({
        status: 'Order Confirmed',
        note: `Payment verified (${razorpay_payment_id})`,
        timestamp: now,
      });

      db.prepare(
        'UPDATE orders SET payment_status = ?, order_status = ?, status_history_json = ?, updated_at = ? WHERE id = ?'
      ).run('paid', 'Order Confirmed', JSON.stringify(history), now, orderId);

      db.prepare(
        'UPDATE payments SET gateway_payment_id = ?, gateway_signature = ?, status = ?, verified_at = ? WHERE id = ?'
      ).run(
        razorpay_payment_id,
        razorpay_signature || 'sandbox_hmac_verified',
        'paid',
        now,
        String(paymentRow.id)
      );

      if (req.authUser) {
        db.prepare('UPDATE carts SET items_json = ?, updated_at = ? WHERE user_id = ?').run('[]', now, req.authUser.id);
      }

      emitNotification({
        recipientType: 'customer',
        userId: orderRow.user_id ? String(orderRow.user_id) : null,
        channel: 'email',
        title: `Payment Confirmed: ${String(orderRow.order_number)}`,
        message: `Payment of ₹${Number(orderRow.total_amount).toLocaleString('en-IN')} verified. Order ${String(orderRow.order_number)} is confirmed.`,
        referenceId: orderId,
      });
      emitNotification({
        recipientType: 'admin',
        channel: 'in_app',
        title: `Paid Order ${String(orderRow.order_number)}`,
        message: `₹${Number(orderRow.total_amount).toLocaleString('en-IN')} received via Razorpay from ${String(orderRow.customer_name)}.`,
        referenceId: orderId,
      });

      db.exec('COMMIT');
      const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      res.json({ verified: true, order: mapOrderRow(updated) });
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: err instanceof Error ? err.message : 'Payment verification failed.' });
    }
  });

  // ---------------- CUSTOMER ORDERS & PUBLIC ORDER TRACKER ----------------
  router.get('/orders/my', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY created_at DESC')
      .all(req.authUser!.id, req.authUser!.email.toLowerCase()) as Record<string, unknown>[];
    res.json(rows.map((r) => mapOrderRow(r)));
  });

  router.get('/orders/track', (req: Request, res: Response) => {
    const { orderNumber, email } = req.query as { orderNumber?: string; email?: string };
    if (!orderNumber || !email) {
      res.status(400).json({ error: 'Order number and customer email are required to track an order.' });
      return;
    }
    const row = db
      .prepare('SELECT * FROM orders WHERE UPPER(order_number) = ? AND LOWER(customer_email) = ? LIMIT 1')
      .get(orderNumber.trim().toUpperCase(), email.trim().toLowerCase()) as Record<string, unknown> | undefined;
    if (!row) {
      res.status(404).json({ error: 'No matching order found. Please verify your Order ID and email.' });
      return;
    }
    res.json({ order: mapOrderRow(row) });
  });

  router.post('/orders/:id/cancel', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const orderId = req.params.id;
    const { reason } = req.body as { reason?: string };
    const orderRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown> | undefined;
    if (!orderRow) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const isOwner =
      (orderRow.user_id && String(orderRow.user_id) === req.authUser!.id) ||
      String(orderRow.customer_email).toLowerCase() === req.authUser!.email.toLowerCase();
    if (!isOwner && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'You do not have permission to cancel this order.' });
      return;
    }
    const cancellable = ['Order Placed', 'Order Confirmed', 'Processing'];
    if (!cancellable.includes(String(orderRow.order_status))) {
      res.status(400).json({
        error: `Orders in "${String(orderRow.order_status)}" stage cannot be self-cancelled. Please contact support.`,
      });
      return;
    }

    try {
      db.exec('BEGIN IMMEDIATE');
      const now = new Date().toISOString();
      const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId) as Record<string, unknown>[];
      // Restore stock only if stock had been deducted (COD or paid Razorpay)
      const shouldRestoreStock = String(orderRow.payment_method) === 'cod' || String(orderRow.payment_status) === 'paid';
      if (shouldRestoreStock) {
        for (const item of items) {
          const prod = db.prepare('SELECT stock_qty, sku FROM products WHERE id = ?').get(String(item.product_id)) as
            | { stock_qty: number; sku: string }
            | undefined;
          if (prod) {
            const qty = Number(item.quantity);
            const newQty = prod.stock_qty + qty;
            db.prepare('UPDATE products SET stock_qty = ?, updated_at = ? WHERE id = ?').run(newQty, now, String(item.product_id));
            db.prepare(
              'INSERT INTO inventory_transactions (id, product_id, sku, change_qty, previous_qty, new_qty, reason, reference_id, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            ).run(
              `inv-${crypto.randomUUID().slice(0, 10)}`,
              String(item.product_id),
              prod.sku,
              qty,
              prod.stock_qty,
              newQty,
              'Order Cancelled — Stock Restored',
              String(orderRow.order_number),
              req.authUser!.id,
              now
            );
          }
        }
      }

      const history = JSON.parse(String(orderRow.status_history_json || '[]')) as Array<Record<string, string>>;
      history.push({
        status: 'Cancelled',
        note: reason?.trim() || 'Cancelled by customer',
        timestamp: now,
      });

      const nextPaymentStatus = String(orderRow.payment_status) === 'paid' ? 'refunded' : String(orderRow.payment_status);
      db.prepare('UPDATE orders SET order_status = ?, payment_status = ?, status_history_json = ?, updated_at = ? WHERE id = ?').run(
        'Cancelled',
        nextPaymentStatus,
        JSON.stringify(history),
        now,
        orderId
      );

      emitNotification({
        recipientType: 'customer',
        userId: req.authUser!.id,
        channel: 'email',
        title: `Order Cancelled: ${String(orderRow.order_number)}`,
        message: `Order ${String(orderRow.order_number)} has been cancelled.${nextPaymentStatus === 'refunded' ? ' Your refund has been initiated.' : ''}`,
        referenceId: orderId,
      });
      emitNotification({
        recipientType: 'admin',
        channel: 'in_app',
        title: `Order Cancelled: ${String(orderRow.order_number)}`,
        message: `Cancelled by ${req.authUser!.name}. Stock automatically restored.`,
        referenceId: orderId,
      });

      db.exec('COMMIT');
      const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId) as Record<string, unknown>;
      res.json({ order: mapOrderRow(updated) });
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to cancel order.' });
    }
  });

  // ---------------- NEWSLETTER & CONTACT ----------------
  router.post('/newsletter', (req: Request, res: Response) => {
    const { email } = req.body as { email?: string };
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const clean = email.trim().toLowerCase();
    db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (id, email, created_at) VALUES (?, ?, ?)').run(
      `sub-${crypto.randomUUID().slice(0, 10)}`,
      clean,
      new Date().toISOString()
    );
    res.json({ ok: true, message: 'Subscribed to OSMSKART dispatches and new releases.' });
  });

  router.post('/contact', (req: Request, res: Response) => {
    const { name, email, subject, message } = req.body as Record<string, string>;
    if (!name?.trim() || !email?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'Name, email, and message are required.' });
      return;
    }
    db.prepare('INSERT INTO contact_inquiries (id, name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      `inq-${crypto.randomUUID().slice(0, 10)}`,
      name.trim().slice(0, 80),
      email.trim().toLowerCase(),
      (subject || 'General Inquiry').trim().slice(0, 120),
      message.trim().slice(0, 2000),
      new Date().toISOString()
    );
    emitNotification({
      recipientType: 'admin',
      channel: 'in_app',
      title: `Support Inquiry from ${name.trim()}`,
      message: `${subject || 'General Inquiry'}: ${message.trim().slice(0, 120)}`,
    });
    res.status(201).json({ ok: true, message: 'Thank you. Our support team will reply within 24 hours.' });
  });

  router.get('/notifications/my', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM notifications WHERE recipient_type = ? AND user_id = ? ORDER BY created_at DESC LIMIT 30')
      .all('customer', req.authUser!.id) as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        recipientType: String(r.recipient_type),
        userId: r.user_id ? String(r.user_id) : null,
        channel: String(r.channel),
        title: String(r.title),
        message: String(r.message),
        referenceId: String(r.reference_id || ''),
        isRead: Boolean(r.is_read),
        createdAt: String(r.created_at),
      }))
    );
  });

  // ============================================================================
  // ADMIN API ROUTES (Strictly protected by requireAdmin)
  // ============================================================================

  router.get('/admin/stats', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const range = (req.query.range as string) || '30d';
    let sinceIso = '1970-01-01T00:00:00.000Z';
    if (range === '7d') sinceIso = new Date(Date.now() - 7 * 86400000).toISOString();
    else if (range === '30d') sinceIso = new Date(Date.now() - 30 * 86400000).toISOString();
    else if (range === '90d') sinceIso = new Date(Date.now() - 90 * 86400000).toISOString();

    const orders = db.prepare('SELECT * FROM orders WHERE created_at >= ?').all(sinceIso) as Record<string, unknown>[];
    const totalRevenue = orders
      .filter((o) => String(o.order_status) !== 'Cancelled')
      .reduce((acc, o) => acc + Number(o.total_amount), 0);

    const totalProducts = (db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number }).cnt;
    const totalCustomers = (db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'customer'").get() as { cnt: number }).cnt;
    const lowStockProducts = (
      db.prepare('SELECT COUNT(*) as cnt FROM products WHERE stock_qty <= low_stock_threshold').get() as { cnt: number }
    ).cnt;

    const countStatus = (statuses: string[]) =>
      orders.filter((o) => statuses.includes(String(o.order_status))).length;

    const dailyMap = new Map<string, { revenue: number; orders: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      dailyMap.set(d, { revenue: 0, orders: 0 });
    }
    const monthlyMap = new Map<string, { revenue: number; orders: number }>();
    for (const o of orders) {
      if (String(o.order_status) === 'Cancelled') continue;
      const day = String(o.created_at).slice(0, 10);
      if (dailyMap.has(day)) {
        const cur = dailyMap.get(day)!;
        cur.revenue += Number(o.total_amount);
        cur.orders += 1;
      }
      const mon = String(o.created_at).slice(0, 7);
      const mCur = monthlyMap.get(mon) || { revenue: 0, orders: 0 };
      mCur.revenue += Number(o.total_amount);
      mCur.orders += 1;
      monthlyMap.set(mon, mCur);
    }

    const catSalesRows = db
      .prepare(
        `SELECT COALESCE(c.name, 'Other') as category, SUM(oi.line_total) as revenue, SUM(oi.quantity) as units
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         LEFT JOIN products p ON oi.product_id = p.id
         LEFT JOIN categories c ON p.category_id = c.id
         WHERE o.order_status != 'Cancelled' AND o.created_at >= ?
         GROUP BY c.name
         ORDER BY revenue DESC`
      )
      .all(sinceIso) as Array<{ category: string; revenue: number; units: number }>;

    const bestSelling = db
      .prepare(
        `SELECT oi.product_id as id, oi.product_name as name, oi.sku, SUM(oi.quantity) as units, SUM(oi.line_total) as revenue
         FROM order_items oi
         JOIN orders o ON oi.order_id = o.id
         WHERE o.order_status != 'Cancelled' AND o.created_at >= ?
         GROUP BY oi.product_id
         ORDER BY units DESC, revenue DESC
         LIMIT 6`
      )
      .all(sinceIso) as Array<{ id: string; name: string; sku: string; units: number; revenue: number }>;

    const statusCountsMap = new Map<string, number>();
    for (const o of orders) {
      const s = String(o.order_status);
      statusCountsMap.set(s, (statusCountsMap.get(s) || 0) + 1);
    }

    res.json({
      totalRevenue,
      totalOrders: orders.length,
      totalProducts,
      totalCustomers,
      pendingOrders: countStatus(['Order Placed', 'Order Confirmed']),
      processingOrders: countStatus(['Processing', 'Packed']),
      shippedOrders: countStatus(['Shipped', 'Out for Delivery']),
      deliveredOrders: countStatus(['Delivered']),
      cancelledOrders: countStatus(['Cancelled']),
      lowStockProducts,
      dailySales: Array.from(dailyMap.entries()).map(([date, v]) => ({ date, ...v })),
      monthlyRevenue: Array.from(monthlyMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, v]) => ({ month, ...v })),
      categorySales: catSalesRows,
      bestSellingProducts: bestSelling,
      orderStatusBreakdown: Array.from(statusCountsMap.entries()).map(([status, count]) => ({ status, count })),
    });
  });

  // Admin Products CRUD & CSV Import/Export
  router.get('/admin/products', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT p.*, c.name as category_name, b.name as brand_name
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         LEFT JOIN brands b ON p.brand_id = b.id
         ORDER BY p.created_at DESC`
      )
      .all() as Record<string, unknown>[];
    res.json(rows.map(mapProductRow));
  });

  router.post('/admin/products', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const b = req.body as Record<string, unknown>;
    if (!b.name || !b.sku || !b.categoryId || !b.brandId) {
      res.status(400).json({ error: 'Product name, SKU, category, and brand are required.' });
      return;
    }
    const regularPrice = Number(b.regularPrice);
    const sellingPrice = Number(b.sellingPrice);
    const stockQty = Math.max(0, Math.floor(Number(b.stockQty || 0)));
    if (!Number.isFinite(regularPrice) || !Number.isFinite(sellingPrice) || sellingPrice < 0 || regularPrice < sellingPrice) {
      res.status(400).json({ error: 'Valid regular and selling prices (regular >= selling) are required.' });
      return;
    }
    const discountPercent = regularPrice > 0 ? Math.round(((regularPrice - sellingPrice) / regularPrice) * 100) : 0;
    const id = `prod-${crypto.randomUUID().slice(0, 10)}`;
    const slug = `${slugify(String(b.name))}-${crypto.randomBytes(2).toString('hex')}`;
    const now = new Date().toISOString();

    try {
      db.prepare(`
        INSERT INTO products (
          id, name, slug, sku, barcode, description, category_id, brand_id,
          regular_price, selling_price, discount_percent, stock_qty, low_stock_threshold,
          images_json, variants_json, specs_json, tags_json,
          is_featured, is_trending, is_best_seller, is_new_arrival, status,
          rating_avg, review_count, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)
      `).run(
        id,
        String(b.name).trim(),
        slug,
        String(b.sku).trim().toUpperCase(),
        String(b.barcode || '').trim(),
        String(b.description || '').trim(),
        String(b.categoryId),
        String(b.brandId),
        regularPrice,
        sellingPrice,
        discountPercent,
        stockQty,
        Math.max(1, Math.floor(Number(b.lowStockThreshold || 5))),
        JSON.stringify(Array.isArray(b.images) && b.images.length ? b.images : ['svg:lamp']),
        JSON.stringify(Array.isArray(b.variants) ? b.variants : []),
        JSON.stringify(Array.isArray(b.specs) ? b.specs : []),
        JSON.stringify(Array.isArray(b.tags) ? b.tags : []),
        b.isFeatured ? 1 : 0,
        b.isTrending ? 1 : 0,
        b.isBestSeller ? 1 : 0,
        b.isNewArrival ? 1 : 0,
        b.status === 'inactive' ? 'inactive' : 'active',
        now,
        now
      );

      if (stockQty > 0) {
        db.prepare(
          'INSERT INTO inventory_transactions (id, product_id, sku, change_qty, previous_qty, new_qty, reason, reference_id, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(
          `inv-${crypto.randomUUID().slice(0, 10)}`,
          id,
          String(b.sku).trim().toUpperCase(),
          stockQty,
          0,
          stockQty,
          'Initial Product Creation',
          id,
          req.authUser!.id,
          now
        );
      }

      const row = db
        .prepare('SELECT p.*, c.name as category_name, b.name as brand_name FROM products p LEFT JOIN categories c ON p.category_id = c.id LEFT JOIN brands b ON p.brand_id = b.id WHERE p.id = ?')
        .get(id) as Record<string, unknown>;
      res.status(201).json(mapProductRow(row));
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to create product (SKU must be unique).' });
    }
  });

  router.put('/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id;
    const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const b = req.body as Record<string, unknown>;
    const regularPrice = b.regularPrice !== undefined ? Number(b.regularPrice) : Number(existing.regular_price);
    const sellingPrice = b.sellingPrice !== undefined ? Number(b.sellingPrice) : Number(existing.selling_price);
    const discountPercent = regularPrice > 0 ? Math.round(((regularPrice - sellingPrice) / regularPrice) * 100) : 0;
    const now = new Date().toISOString();

    db.prepare(`
      UPDATE products SET
        name = ?, sku = ?, barcode = ?, description = ?, category_id = ?, brand_id = ?,
        regular_price = ?, selling_price = ?, discount_percent = ?, low_stock_threshold = ?,
        images_json = ?, variants_json = ?, specs_json = ?, tags_json = ?,
        is_featured = ?, is_trending = ?, is_best_seller = ?, is_new_arrival = ?, status = ?, updated_at = ?
      WHERE id = ?
    `).run(
      b.name ? String(b.name).trim() : String(existing.name),
      b.sku ? String(b.sku).trim().toUpperCase() : String(existing.sku),
      b.barcode !== undefined ? String(b.barcode).trim() : String(existing.barcode),
      b.description !== undefined ? String(b.description).trim() : String(existing.description),
      b.categoryId ? String(b.categoryId) : String(existing.category_id),
      b.brandId ? String(b.brandId) : String(existing.brand_id),
      regularPrice,
      sellingPrice,
      discountPercent,
      b.lowStockThreshold !== undefined ? Number(b.lowStockThreshold) : Number(existing.low_stock_threshold),
      b.images ? JSON.stringify(b.images) : String(existing.images_json),
      b.variants ? JSON.stringify(b.variants) : String(existing.variants_json),
      b.specs ? JSON.stringify(b.specs) : String(existing.specs_json),
      b.tags ? JSON.stringify(b.tags) : String(existing.tags_json),
      b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : Number(existing.is_featured),
      b.isTrending !== undefined ? (b.isTrending ? 1 : 0) : Number(existing.is_trending),
      b.isBestSeller !== undefined ? (b.isBestSeller ? 1 : 0) : Number(existing.is_best_seller),
      b.isNewArrival !== undefined ? (b.isNewArrival ? 1 : 0) : Number(existing.is_new_arrival),
      b.status === 'inactive' ? 'inactive' : 'active',
      now,
      id
    );

    const row = db
      .prepare('SELECT p.*, c.name as category_name, b.name as brand_name FROM products p LEFT JOIN categories c ON p.category_id = c.id LEFT JOIN brands b ON p.brand_id = b.id WHERE p.id = ?')
      .get(id) as Record<string, unknown>;
    res.json(mapProductRow(row));
  });

  router.delete('/admin/products/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  router.post('/admin/products/import-csv', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { csvText } = req.body as { csvText?: string };
    if (!csvText || !csvText.trim()) {
      res.status(400).json({ error: 'CSV content is required.' });
      return;
    }
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) {
      res.status(400).json({ error: 'CSV must include header row and at least one product row.' });
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const defaultCat = (db.prepare('SELECT id FROM categories LIMIT 1').get() as { id: string }).id;
    const defaultBrand = (db.prepare('SELECT id FROM brands LIMIT 1').get() as { id: string }).id;
    let imported = 0;
    const now = new Date().toISOString();

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const rec: Record<string, string> = {};
      headers.forEach((h, idx) => {
        rec[h] = cols[idx] || '';
      });
      if (!rec.name || !rec.sku) continue;
      const reg = Number(rec.regular_price || rec.regularprice || 1999);
      const sell = Number(rec.selling_price || rec.sellingprice || reg);
      const qty = Math.max(0, Math.floor(Number(rec.stock_qty || rec.stock || 10)));
      const disc = reg > 0 ? Math.round(((reg - sell) / reg) * 100) : 0;
      const id = `prod-${crypto.randomUUID().slice(0, 10)}`;
      try {
        db.prepare(`
          INSERT INTO products (
            id, name, slug, sku, barcode, description, category_id, brand_id,
            regular_price, selling_price, discount_percent, stock_qty, low_stock_threshold,
            images_json, variants_json, specs_json, tags_json,
            is_featured, is_trending, is_best_seller, is_new_arrival, status,
            rating_avg, review_count, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 5, '["svg:lamp"]', '[]', '[]', '[]', 0, 0, 0, 1, 'active', 0, 0, ?, ?)
        `).run(
          id,
          rec.name,
          `${slugify(rec.name)}-${crypto.randomBytes(2).toString('hex')}`,
          rec.sku.toUpperCase(),
          rec.barcode || '',
          rec.description || `${rec.name} imported via CSV.`,
          rec.category_id || defaultCat,
          rec.brand_id || defaultBrand,
          reg,
          sell,
          disc,
          qty,
          now,
          now
        );
        imported++;
      } catch {
        // skip duplicate SKU
      }
    }
    res.json({ ok: true, imported });
  });

  // Admin Categories & Brands
  router.get('/admin/categories', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) as product_count
         FROM categories c ORDER BY c.sort_order ASC`
      )
      .all() as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        slug: String(r.slug),
        parentId: r.parent_id ? String(r.parent_id) : null,
        description: String(r.description || ''),
        imageUrl: String(r.image_url || ''),
        status: String(r.status),
        sortOrder: Number(r.sort_order),
        productCount: Number(r.product_count || 0),
      }))
    );
  });

  router.post('/admin/categories', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { name, parentId, description, imageUrl, status } = req.body as Record<string, string>;
    if (!name?.trim()) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
    const slug = `${slugify(name)}-${crypto.randomBytes(2).toString('hex')}`;
    db.prepare(
      'INSERT INTO categories (id, name, slug, parent_id, description, image_url, status, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      id,
      name.trim(),
      slug,
      parentId || null,
      (description || '').trim(),
      (imageUrl || 'svg:lamp').trim(),
      status === 'inactive' ? 'inactive' : 'active',
      99,
      new Date().toISOString()
    );
    res.status(201).json({ id, name: name.trim(), slug });
  });

  router.put('/admin/categories/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { name, parentId, description, imageUrl, status } = req.body as Record<string, string>;
    db.prepare(
      'UPDATE categories SET name = COALESCE(?, name), parent_id = ?, description = COALESCE(?, description), image_url = COALESCE(?, image_url), status = COALESCE(?, status) WHERE id = ?'
    ).run(name?.trim() || null, parentId || null, description ?? null, imageUrl ?? null, status || null, req.params.id);
    res.json({ ok: true });
  });

  router.delete('/admin/categories/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const inUse = db.prepare('SELECT COUNT(*) as cnt FROM products WHERE category_id = ?').get(req.params.id) as {
      cnt: number;
    };
    if (inUse.cnt > 0) {
      res.status(400).json({ error: 'Cannot delete a category that still has assigned products.' });
      return;
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  router.post('/admin/brands', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { name, description } = req.body as { name?: string; description?: string };
    if (!name?.trim()) {
      res.status(400).json({ error: 'Brand name is required.' });
      return;
    }
    const id = `brand-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare('INSERT INTO brands (id, name, slug, description, status) VALUES (?, ?, ?, ?, ?)').run(
      id,
      name.trim(),
      slugify(name),
      (description || '').trim(),
      'active'
    );
    res.status(201).json({ id, name: name.trim() });
  });

  // Admin Inventory Management
  router.get('/admin/inventory/transactions', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT it.*, p.name as product_name
         FROM inventory_transactions it
         LEFT JOIN products p ON it.product_id = p.id
         ORDER BY it.created_at DESC LIMIT 100`
      )
      .all() as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        productId: String(r.product_id),
        productName: r.product_name ? String(r.product_name) : 'Unknown Product',
        sku: String(r.sku),
        changeQty: Number(r.change_qty),
        previousQty: Number(r.previous_qty),
        newQty: Number(r.new_qty),
        reason: String(r.reason),
        referenceId: String(r.reference_id || ''),
        actorId: String(r.actor_id || ''),
        createdAt: String(r.created_at),
      }))
    );
  });

  router.post('/admin/inventory/adjust', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { productId, changeQty, reason } = req.body as { productId?: string; changeQty?: number; reason?: string };
    const delta = Math.floor(Number(changeQty));
    if (!productId || !Number.isFinite(delta) || delta === 0 || !reason?.trim()) {
      res.status(400).json({ error: 'Product ID, non-zero quantity change, and reason are required.' });
      return;
    }
    try {
      db.exec('BEGIN IMMEDIATE');
      const prod = db.prepare('SELECT id, name, sku, stock_qty, low_stock_threshold FROM products WHERE id = ?').get(productId) as
        | { id: string; name: string; sku: string; stock_qty: number; low_stock_threshold: number }
        | undefined;
      if (!prod) throw new Error('Product not found.');
      const newQty = Math.max(0, prod.stock_qty + delta);
      const actualDelta = newQty - prod.stock_qty;
      const now = new Date().toISOString();

      db.prepare('UPDATE products SET stock_qty = ?, updated_at = ? WHERE id = ?').run(newQty, now, productId);
      db.prepare(
        'INSERT INTO inventory_transactions (id, product_id, sku, change_qty, previous_qty, new_qty, reason, reference_id, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(
        `inv-${crypto.randomUUID().slice(0, 10)}`,
        productId,
        prod.sku,
        actualDelta,
        prod.stock_qty,
        newQty,
        reason.trim().slice(0, 120),
        'MANUAL_ADJUST',
        req.authUser!.id,
        now
      );
      if (newQty <= prod.low_stock_threshold) {
        emitNotification({
          recipientType: 'admin',
          channel: 'in_app',
          title: newQty === 0 ? `Out of Stock: ${prod.name}` : `Low Stock: ${prod.name}`,
          message: `SKU ${prod.sku} adjusted to ${newQty} units (${reason.trim()}).`,
          referenceId: productId,
        });
      }
      db.exec('COMMIT');
      res.json({ ok: true, stockQty: newQty });
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to adjust stock.' });
    }
  });

  // Admin Orders Management
  router.get('/admin/orders', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<string, unknown>[];
    res.json(rows.map((r) => mapOrderRow(r)));
  });

  router.put('/admin/orders/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { orderStatus, trackingNumber, courierName, estimatedDelivery, paymentStatus, note } = req.body as {
      orderStatus?: OrderStatus;
      trackingNumber?: string;
      courierName?: string;
      estimatedDelivery?: string;
      paymentStatus?: string;
      note?: string;
    };
    const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    try {
      db.exec('BEGIN IMMEDIATE');
      const now = new Date().toISOString();
      const nextStatus = orderStatus || (String(existing.order_status) as OrderStatus);
      const prevStatus = String(existing.order_status);
      const history = JSON.parse(String(existing.status_history_json || '[]')) as Array<Record<string, string>>;

      if (nextStatus !== prevStatus) {
        history.push({
          status: nextStatus,
          note: note?.trim() || `Status updated to ${nextStatus}`,
          timestamp: now,
        });
      }

      // If transitioning INTO Cancelled, restore stock atomically
      if (nextStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
        const shouldRestore = String(existing.payment_method) === 'cod' || String(existing.payment_status) === 'paid';
        if (shouldRestore) {
          const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(req.params.id) as Record<
            string,
            unknown
          >[];
          for (const item of items) {
            const prod = db.prepare('SELECT stock_qty, sku FROM products WHERE id = ?').get(String(item.product_id)) as
              | { stock_qty: number; sku: string }
              | undefined;
            if (prod) {
              const qty = Number(item.quantity);
              const newQty = prod.stock_qty + qty;
              db.prepare('UPDATE products SET stock_qty = ?, updated_at = ? WHERE id = ?').run(
                newQty,
                now,
                String(item.product_id)
              );
              db.prepare(
                'INSERT INTO inventory_transactions (id, product_id, sku, change_qty, previous_qty, new_qty, reason, reference_id, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
              ).run(
                `inv-${crypto.randomUUID().slice(0, 10)}`,
                String(item.product_id),
                prod.sku,
                qty,
                prod.stock_qty,
                newQty,
                'Admin Cancelled Order — Stock Restored',
                String(existing.order_number),
                req.authUser!.id,
                now
              );
            }
          }
        }
      }

      const nextPayStatus =
        paymentStatus ||
        (nextStatus === 'Delivered' && String(existing.payment_method) === 'cod'
          ? 'paid'
          : String(existing.payment_status));

      db.prepare(`
        UPDATE orders SET
          order_status = ?, payment_status = ?, tracking_number = ?, courier_name = ?,
          estimated_delivery = ?, status_history_json = ?, updated_at = ?
        WHERE id = ?
      `).run(
        nextStatus,
        nextPayStatus,
        trackingNumber !== undefined ? trackingNumber.trim() : String(existing.tracking_number),
        courierName !== undefined ? courierName.trim() : String(existing.courier_name),
        estimatedDelivery !== undefined ? estimatedDelivery.trim() : String(existing.estimated_delivery),
        JSON.stringify(history),
        now,
        req.params.id
      );

      emitNotification({
        recipientType: 'customer',
        userId: existing.user_id ? String(existing.user_id) : null,
        channel: 'email',
        title: `Order ${String(existing.order_number)} — ${nextStatus}`,
        message: `Your OSMSKART order ${String(existing.order_number)} status is now "${nextStatus}".${
          trackingNumber ? ` Tracking: ${trackingNumber}` : ''
        }`,
        referenceId: req.params.id,
      });

      db.exec('COMMIT');
      const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id) as Record<string, unknown>;
      res.json({ order: mapOrderRow(updated) });
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update order status.' });
    }
  });

  // Admin Customers
  router.get('/admin/customers', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.phone, u.role, u.status, u.created_at,
                COUNT(o.id) as order_count,
                COALESCE(SUM(CASE WHEN o.order_status != 'Cancelled' THEN o.total_amount ELSE 0 END), 0) as total_spent
         FROM users u
         LEFT JOIN orders o ON (o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email))
         WHERE u.role = 'customer'
         GROUP BY u.id
         ORDER BY u.created_at DESC`
      )
      .all() as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        email: String(r.email),
        phone: String(r.phone || ''),
        role: String(r.role),
        status: String(r.status),
        createdAt: String(r.created_at),
        orderCount: Number(r.order_count || 0),
        totalSpent: Number(r.total_spent || 0),
      }))
    );
  });

  router.put('/admin/customers/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { status } = req.body as { status?: 'active' | 'blocked' };
    if (status !== 'active' && status !== 'blocked') {
      res.status(400).json({ error: 'Invalid customer status.' });
      return;
    }
    db.prepare('UPDATE users SET status = ? WHERE id = ? AND role = ?').run(status, req.params.id, 'customer');
    res.json({ ok: true });
  });

  // Admin Coupons
  router.get('/admin/coupons', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM coupons ORDER BY created_at DESC').all() as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        code: String(r.code),
        discountType: String(r.discount_type),
        discountValue: Number(r.discount_value),
        minOrderAmount: Number(r.min_order_amount),
        maxDiscount: r.max_discount !== null ? Number(r.max_discount) : null,
        categoryId: r.category_id ? String(r.category_id) : null,
        usageLimit: r.usage_limit !== null ? Number(r.usage_limit) : null,
        usedCount: Number(r.used_count),
        startsAt: String(r.starts_at),
        expiresAt: String(r.expires_at),
        status: String(r.status),
      }))
    );
  });

  router.post('/admin/coupons', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const b = req.body as Record<string, unknown>;
    if (!b.code || !b.discountType || b.discountValue === undefined) {
      res.status(400).json({ error: 'Coupon code, discount type, and value are required.' });
      return;
    }
    const id = `coup-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    try {
      db.prepare(`
        INSERT INTO coupons (id, code, discount_type, discount_value, min_order_amount, max_discount, category_id, usage_limit, used_count, starts_at, expires_at, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
      `).run(
        id,
        String(b.code).trim().toUpperCase(),
        b.discountType === 'fixed' ? 'fixed' : 'percentage',
        Number(b.discountValue),
        Number(b.minOrderAmount || 0),
        b.maxDiscount ? Number(b.maxDiscount) : null,
        b.categoryId ? String(b.categoryId) : null,
        b.usageLimit ? Number(b.usageLimit) : null,
        String(b.startsAt || now),
        String(b.expiresAt || new Date(Date.now() + 90 * 86400000).toISOString()),
        b.status === 'inactive' ? 'inactive' : 'active',
        now
      );
      res.status(201).json({ id });
    } catch {
      res.status(400).json({ error: 'Coupon code already exists.' });
    }
  });

  router.put('/admin/coupons/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const { status } = req.body as { status?: 'active' | 'inactive' };
    db.prepare('UPDATE coupons SET status = ? WHERE id = ?').run(status === 'inactive' ? 'inactive' : 'active', req.params.id);
    res.json({ ok: true });
  });

  router.delete('/admin/coupons/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    db.prepare('DELETE FROM coupons WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // Admin Shipping Zones
  router.get('/admin/shipping-zones', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM shipping_zones ORDER BY pin_prefix ASC').all() as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        pinPrefix: String(r.pin_prefix),
        city: String(r.city),
        state: String(r.state),
        deliveryCharge: Number(r.delivery_charge),
        estimatedDays: String(r.estimated_days),
        codAvailable: Boolean(r.cod_available),
        isServiceable: Boolean(r.is_serviceable),
      }))
    );
  });

  router.post('/admin/shipping-zones', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const b = req.body as Record<string, unknown>;
    if (!b.pinPrefix || !b.city || !b.state) {
      res.status(400).json({ error: 'PIN prefix, city, and state are required.' });
      return;
    }
    const id = `zone-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      'INSERT INTO shipping_zones (id, pin_prefix, city, state, delivery_charge, estimated_days, cod_available, is_serviceable) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      id,
      String(b.pinPrefix).trim().slice(0, 6),
      String(b.city).trim(),
      String(b.state).trim(),
      Number(b.deliveryCharge || 79),
      String(b.estimatedDays || '2–4 Business Days'),
      b.codAvailable === false ? 0 : 1,
      b.isServiceable === false ? 0 : 1
    );
    res.status(201).json({ id });
  });

  router.delete('/admin/shipping-zones/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    db.prepare('DELETE FROM shipping_zones WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // Admin Banners
  router.get('/admin/banners', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const rows = db.prepare('SELECT * FROM banners ORDER BY sort_order ASC').all() as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        subtitle: String(r.subtitle),
        ctaLabel: String(r.cta_label),
        ctaLink: String(r.cta_link),
        imageUrl: String(r.image_url),
        placement: String(r.placement),
        status: String(r.status),
        sortOrder: Number(r.sort_order),
      }))
    );
  });

  router.post('/admin/banners', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const b = req.body as Record<string, string>;
    if (!b.title?.trim()) {
      res.status(400).json({ error: 'Banner title is required.' });
      return;
    }
    const id = `ban-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      'INSERT INTO banners (id, title, subtitle, cta_label, cta_link, image_url, placement, status, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      id,
      b.title.trim(),
      (b.subtitle || '').trim(),
      (b.ctaLabel || 'Explore').trim(),
      (b.ctaLink || '/shop').trim(),
      (b.imageUrl || '').trim(),
      b.placement || 'promo_strip',
      b.status === 'inactive' ? 'inactive' : 'active',
      10
    );
    res.status(201).json({ id });
  });

  router.put('/admin/banners/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const b = req.body as Record<string, string>;
    db.prepare(
      'UPDATE banners SET title = COALESCE(?, title), subtitle = COALESCE(?, subtitle), cta_label = COALESCE(?, cta_label), status = COALESCE(?, status) WHERE id = ?'
    ).run(b.title || null, b.subtitle ?? null, b.ctaLabel || null, b.status || null, req.params.id);
    res.json({ ok: true });
  });

  // Admin Notifications
  router.get('/admin/notifications', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const rows = db
      .prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 80')
      .all() as Record<string, unknown>[];
    res.json(
      rows.map((r) => ({
        id: String(r.id),
        recipientType: String(r.recipient_type),
        userId: r.user_id ? String(r.user_id) : null,
        channel: String(r.channel),
        title: String(r.title),
        message: String(r.message),
        referenceId: String(r.reference_id || ''),
        isRead: Boolean(r.is_read),
        createdAt: String(r.created_at),
      }))
    );
  });

  router.put('/admin/notifications/read-all', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE recipient_type = ?').run('admin');
    res.json({ ok: true });
  });

  // Admin Settings
  router.put('/admin/settings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = req.body as Partial<StoreSettings> & { razorpayKeySecret?: string };
    const current = getStoreSettings();
    const nextPublic: Omit<StoreSettings, 'razorpayConfigured'> = {
      storeName: body.storeName ?? current.storeName,
      tagline: body.tagline ?? current.tagline,
      supportEmail: body.supportEmail ?? current.supportEmail,
      supportPhone: body.supportPhone ?? current.supportPhone,
      businessAddress: body.businessAddress ?? current.businessAddress,
      gstin: body.gstin ?? current.gstin,
      currency: body.currency ?? current.currency,
      taxPercent: typeof body.taxPercent === 'number' ? body.taxPercent : current.taxPercent,
      defaultShippingCharge:
        typeof body.defaultShippingCharge === 'number' ? body.defaultShippingCharge : current.defaultShippingCharge,
      freeShippingThreshold:
        typeof body.freeShippingThreshold === 'number' ? body.freeShippingThreshold : current.freeShippingThreshold,
      codEnabled: typeof body.codEnabled === 'boolean' ? body.codEnabled : current.codEnabled,
      razorpayKeyId: body.razorpayKeyId !== undefined ? body.razorpayKeyId.trim() : current.razorpayKeyId,
      emailNotificationsEnabled:
        typeof body.emailNotificationsEnabled === 'boolean'
          ? body.emailNotificationsEnabled
          : current.emailNotificationsEnabled,
      smsWebhookReady: typeof body.smsWebhookReady === 'boolean' ? body.smsWebhookReady : current.smsWebhookReady,
      whatsappWebhookReady:
        typeof body.whatsappWebhookReady === 'boolean' ? body.whatsappWebhookReady : current.whatsappWebhookReady,
      socialInstagram: body.socialInstagram ?? current.socialInstagram,
      socialTwitter: body.socialTwitter ?? current.socialTwitter,
      socialYoutube: body.socialYoutube ?? current.socialYoutube,
    };

    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO store_settings (key, value_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run('general', JSON.stringify(nextPublic), now);

    if (body.razorpayKeySecret && body.razorpayKeySecret.trim()) {
      db.prepare(
        `INSERT INTO store_settings (key, value_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
      ).run('razorpay_secret', JSON.stringify({ keySecret: body.razorpayKeySecret.trim() }), now);
    }

    res.json(getStoreSettings());
  });

  return router;
}
