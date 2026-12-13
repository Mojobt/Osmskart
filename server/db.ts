import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const db = new DatabaseSync(path.join(DATA_DIR, 'osmskart.db'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      code TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      label TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      line1 TEXT NOT NULL,
      line2 TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL,
      district TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      parent_id TEXT,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS brands (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active'
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      sku TEXT UNIQUE NOT NULL,
      barcode TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      category_id TEXT NOT NULL,
      brand_id TEXT NOT NULL,
      regular_price REAL NOT NULL,
      selling_price REAL NOT NULL,
      discount_percent REAL NOT NULL DEFAULT 0,
      stock_qty INTEGER NOT NULL DEFAULT 0,
      low_stock_threshold INTEGER NOT NULL DEFAULT 5,
      images_json TEXT NOT NULL DEFAULT '[]',
      variants_json TEXT NOT NULL DEFAULT '[]',
      specs_json TEXT NOT NULL DEFAULT '[]',
      tags_json TEXT NOT NULL DEFAULT '[]',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_trending INTEGER NOT NULL DEFAULT 0,
      is_best_seller INTEGER NOT NULL DEFAULT 0,
      is_new_arrival INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      rating_avg REAL NOT NULL DEFAULT 0,
      review_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (brand_id) REFERENCES brands(id)
    );

    CREATE TABLE IF NOT EXISTS inventory_transactions (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      sku TEXT NOT NULL,
      change_qty INTEGER NOT NULL,
      previous_qty INTEGER NOT NULL,
      new_qty INTEGER NOT NULL,
      reason TEXT NOT NULL,
      reference_id TEXT NOT NULL DEFAULT '',
      actor_id TEXT NOT NULL DEFAULT 'system',
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS carts (
      user_id TEXT PRIMARY KEY,
      items_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      user_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      discount_type TEXT NOT NULL,
      discount_value REAL NOT NULL,
      min_order_amount REAL NOT NULL DEFAULT 0,
      max_discount REAL,
      category_id TEXT,
      usage_limit INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      starts_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT UNIQUE NOT NULL,
      user_id TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      shipping_address_json TEXT NOT NULL,
      delivery_instructions TEXT NOT NULL DEFAULT '',
      subtotal REAL NOT NULL,
      discount_amount REAL NOT NULL DEFAULT 0,
      coupon_code TEXT,
      shipping_charge REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'pending',
      order_status TEXT NOT NULL DEFAULT 'Order Placed',
      tracking_number TEXT NOT NULL DEFAULT '',
      courier_name TEXT NOT NULL DEFAULT '',
      estimated_delivery TEXT NOT NULL DEFAULT '',
      status_history_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      sku TEXT NOT NULL,
      variant_label TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      line_total REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      gateway TEXT NOT NULL,
      gateway_order_id TEXT UNIQUE NOT NULL,
      gateway_payment_id TEXT,
      gateway_signature TEXT,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL,
      verified_at TEXT,
      raw_payload_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL,
      user_id TEXT,
      user_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      title TEXT NOT NULL,
      comment TEXT NOT NULL,
      verified_purchase INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS banners (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      cta_label TEXT NOT NULL,
      cta_link TEXT NOT NULL,
      image_url TEXT NOT NULL,
      placement TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      recipient_type TEXT NOT NULL,
      user_id TEXT,
      channel TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      reference_id TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS shipping_zones (
      id TEXT PRIMARY KEY,
      pin_prefix TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      delivery_charge REAL NOT NULL,
      estimated_days TEXT NOT NULL,
      cod_available INTEGER NOT NULL DEFAULT 1,
      is_serviceable INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

export function seedInitialData(): void {
  const existingCat = db.prepare('SELECT COUNT(*) as cnt FROM categories').get() as { cnt: number };
  if (existingCat.cnt > 0) return;

  const now = new Date().toISOString();
  const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

  // Categories & Subcategories
  const insertCat = db.prepare(
    'INSERT INTO categories (id, name, slug, parent_id, description, image_url, status, sort_order, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const categories: Array<[string, string, string, string | null, string, string, string, number]> = [
    ['cat-audio', 'Audio & Acoustics', 'audio-acoustics', null, 'Precision wireless headphones and studio microphones.', '/src/assets/images/product_wireless_headphones_1797174472786.jpg', 'active', 1],
    ['cat-audio-hp', 'Over-Ear Headphones', 'over-ear-headphones', 'cat-audio', 'Active noise-canceling studio wireless headphones.', '/src/assets/images/product_wireless_headphones_1797174472786.jpg', 'active', 2],
    ['cat-audio-mic', 'Studio Microphones', 'studio-microphones', 'cat-audio', 'Broadcast and desk condenser microphones.', 'svg:mic', 'active', 3],
    ['cat-desk', 'Workspace & Desk', 'workspace-desk', null, 'CNC mechanical keyboards, GaN hubs, and architectural lighting.', '/src/assets/images/product_mechanical_keyboard_1797174475261.jpg', 'active', 4],
    ['cat-desk-kb', 'Mechanical Keyboards', 'mechanical-keyboards', 'cat-desk', 'Tactile CNC aluminum mechanical keyboards.', '/src/assets/images/product_mechanical_keyboard_1797174475261.jpg', 'active', 5],
    ['cat-desk-pwr', 'Lighting & Power', 'lighting-power', 'cat-desk', 'Task lamps and GaN desktop chargers.', 'svg:lamp', 'active', 6],
    ['cat-wear', 'Wearables & Time', 'wearables-time', null, 'Sapphire titanium smartwatches and polarized optics.', '/src/assets/images/product_smart_watch_1797174473752.jpg', 'active', 7],
    ['cat-home', 'Home & Brew', 'home-brew', null, 'Precision pour-over kettles and insulated vessels.', '/src/assets/images/product_espresso_kettle_1797174473860.jpg', 'active', 8],
    ['cat-carry', 'Everyday Carry', 'everyday-carry', null, 'Ballistic nylon commuter packs and desk sleeves.', '/src/assets/images/product_commuter_pack_1797174475105.jpg', 'active', 9],
  ];
  for (const c of categories) {
    insertCat.run(...c, now);
  }

  // Brands
  const insertBrand = db.prepare('INSERT INTO brands (id, name, slug, description, status) VALUES (?, ?, ?, ?, ?)');
  const brands: Array<[string, string, string, string]> = [
    ['brand-sonicora', 'Sonicora', 'sonicora', 'Reference acoustic engineering from Bengaluru and Munich.'],
    ['brand-keycraft', 'Keycraft', 'keycraft', 'CNC-machined mechanical input instruments.'],
    ['brand-chronos', 'ChronosLab', 'chronoslab', 'Sapphire and grade-5 titanium wearable instruments.'],
    ['brand-brewform', 'BrewForm', 'brewform', 'Architectural thermal brew gear for modern kitchens.'],
    ['brand-kinetic', 'KineticPack', 'kineticpack', 'Weatherproof ballistic nylon carry systems.'],
    ['brand-luminaire', 'Luminaire', 'luminaire', 'High-CRI architectural task lighting and power hubs.'],
  ];
  for (const b of brands) {
    insertBrand.run(...b, 'active');
  }

  // Products
  const insertProd = db.prepare(`
    INSERT INTO products (
      id, name, slug, sku, barcode, description, category_id, brand_id,
      regular_price, selling_price, discount_percent, stock_qty, low_stock_threshold,
      images_json, variants_json, specs_json, tags_json,
      is_featured, is_trending, is_best_seller, is_new_arrival, status,
      rating_avg, review_count, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const productsData = [
    {
      id: 'prod-sonicora-anc',
      name: 'Sonicora Studio ANC Headphones',
      slug: 'sonicora-studio-anc-headphones',
      sku: 'OSM-AUD-101',
      barcode: '8901234500101',
      description: 'Reference-grade over-ear wireless headphones crafted with anodized aluminum yokes, memory-foam lambskin earcups, hybrid adaptive active noise cancellation (-42 dB), and 48-hour battery autonomy over USB-C lossless audio.',
      categoryId: 'cat-audio',
      brandId: 'brand-sonicora',
      regularPrice: 18999,
      sellingPrice: 14499,
      stockQty: 28,
      lowStockThreshold: 6,
      images: ['/src/assets/images/product_wireless_headphones_1797174472786.jpg', 'svg:headphones-detail'],
      variants: [
        { name: 'Finish', options: ['Slate Aluminum', 'Obsidian Matte'] },
        { name: 'Edition', options: ['Standard USB-C', 'Studio + Balanced Cable'] },
      ],
      specs: [
        { label: 'Driver Unit', value: '40mm Beryllium Dynamic' },
        { label: 'Noise Cancellation', value: 'Hybrid Adaptive -42 dB' },
        { label: 'Battery Life', value: '48 hrs ANC On / 65 hrs Off' },
        { label: 'Connectivity', value: 'Bluetooth 5.4, LDAC, USB-C DAC' },
        { label: 'Warranty', value: '2 Years OSMSKART Care' },
      ],
      tags: ['wireless', 'anc', 'headphones', 'audio'],
      featured: 1,
      trending: 1,
      bestSeller: 1,
      newArrival: 0,
      ratingAvg: 4.8,
      reviewCount: 2,
    },
    {
      id: 'prod-keycraft-75',
      name: 'Keycraft CNC-75 Mechanical Keyboard',
      slug: 'keycraft-cnc-75-mechanical-keyboard',
      sku: 'OSM-DSK-204',
      barcode: '8901234500204',
      description: 'Gasket-mounted 75% mechanical keyboard CNC-milled from solid 6063 aluminum with hot-swappable tactile switches, double-shot PBT keycaps, brass rotary encoder knob, and tri-mode wireless connectivity.',
      categoryId: 'cat-desk',
      brandId: 'brand-keycraft',
      regularPrice: 12999,
      sellingPrice: 9999,
      stockQty: 19,
      lowStockThreshold: 5,
      images: ['/src/assets/images/product_mechanical_keyboard_1797174475261.jpg', 'svg:keyboard-detail'],
      variants: [
        { name: 'Switch', options: ['Tactile Slate', 'Linear Ice', 'Silent Peach'] },
        { name: 'Keycap Set', options: ['Charcoal Cobalt', 'Chalk Monochrome'] },
      ],
      specs: [
        { label: 'Chassis', value: '6063 CNC Anodized Aluminum' },
        { label: 'Mount Style', value: 'Poron Gasket Mount' },
        { label: 'Battery', value: '4000 mAh Li-Po' },
        { label: 'Compatibility', value: 'macOS, Windows, Linux (QMK/VIA)' },
      ],
      tags: ['keyboard', 'mechanical', 'workspace', 'cnc'],
      featured: 1,
      trending: 1,
      bestSeller: 1,
      newArrival: 1,
      ratingAvg: 4.9,
      reviewCount: 2,
    },
    {
      id: 'prod-chronos-ti',
      name: 'ChronosLab Titanium S4 Watch',
      slug: 'chronoslab-titanium-s4-watch',
      sku: 'OSM-WRB-301',
      barcode: '8901234500301',
      description: 'Grade-5 brushed titanium wearable protected by flat sapphire crystal, featuring dual-frequency GNSS, ECG & SpO2 telemetry, 100m water resistance, and 10-day battery endurance with woven alpine strap.',
      categoryId: 'cat-wear',
      brandId: 'brand-chronos',
      regularPrice: 24999,
      sellingPrice: 19999,
      stockQty: 4,
      lowStockThreshold: 5,
      images: ['/src/assets/images/product_smart_watch_1797174473752.jpg', 'svg:watch-detail'],
      variants: [
        { name: 'Strap', options: ['Deep Navy Nylon', 'Graphite Fluoroelastomer'] },
        { name: 'Case Size', options: ['42mm', '46mm'] },
      ],
      specs: [
        { label: 'Case Material', value: 'Grade-5 Titanium + Sapphire Glass' },
        { label: 'Display', value: '1.92" LTPO OLED 2000 nits' },
        { label: 'Water Rating', value: '10 ATM / EN13319' },
        { label: 'Battery', value: 'Up to 10 Days Typical Use' },
      ],
      tags: ['smartwatch', 'titanium', 'wearable', 'fitness'],
      featured: 1,
      trending: 0,
      bestSeller: 1,
      newArrival: 1,
      ratingAvg: 4.7,
      reviewCount: 1,
    },
    {
      id: 'prod-brewform-kettle',
      name: 'BrewForm PID Gooseneck Kettle',
      slug: 'brewform-pid-gooseneck-kettle',
      sku: 'OSM-HOM-402',
      barcode: '8901234500402',
      description: 'Precision 1200W electric pour-over kettle with degree-accurate PID temperature control, solid American walnut handle, counterbalanced gooseneck spout, and built-in brew stopwatch.',
      categoryId: 'cat-home',
      brandId: 'brand-brewform',
      regularPrice: 8999,
      sellingPrice: 6799,
      stockQty: 22,
      lowStockThreshold: 5,
      images: ['/src/assets/images/product_espresso_kettle_1797174473860.jpg', 'svg:kettle-detail'],
      variants: [
        { name: 'Finish', options: ['Obsidian Walnut', 'Chalk Oak'] },
        { name: 'Capacity', options: ['0.9 Litre'] },
      ],
      specs: [
        { label: 'Power', value: '1200W Quick-Heat Element (230V)' },
        { label: 'Temperature Range', value: '40°C – 100°C (±0.5°C PID)' },
        { label: 'Body Material', value: '304 Surgical Stainless Steel' },
        { label: 'Hold Timer', value: '60-Minute Auto Keep-Warm' },
      ],
      tags: ['kettle', 'coffee', 'pour-over', 'kitchen'],
      featured: 1,
      trending: 1,
      bestSeller: 0,
      newArrival: 1,
      ratingAvg: 4.9,
      reviewCount: 1,
    },
    {
      id: 'prod-kinetic-pack',
      name: 'KineticPack 24L Tech Commuter',
      slug: 'kineticpack-24l-tech-commuter',
      sku: 'OSM-CRY-501',
      barcode: '8901234500501',
      description: 'Structured 24-litre urban commuter backpack built from 1680D water-repellent ballistic nylon, YKK AquaGuard zippers, suspended 16-inch laptop vault, and magnetic quick-release sternum clasp.',
      categoryId: 'cat-carry',
      brandId: 'brand-kinetic',
      regularPrice: 7499,
      sellingPrice: 5499,
      stockQty: 31,
      lowStockThreshold: 6,
      images: ['/src/assets/images/product_commuter_pack_1797174475105.jpg', 'svg:pack-detail'],
      variants: [
        { name: 'Color', options: ['Slate Navy', 'Carbon Black'] },
        { name: 'Capacity', options: ['24L Standard', '28L Travel'] },
      ],
      specs: [
        { label: 'Shell Fabric', value: '1680D Recycled Ballistic Nylon' },
        { label: 'Laptop Sleeve', value: 'Up to 16" Suspended Fleece' },
        { label: 'Weight', value: '1.18 kg' },
        { label: 'Weatherproofing', value: 'DWR Coating + AquaGuard Zippers' },
      ],
      tags: ['backpack', 'commuter', 'travel', 'carry'],
      featured: 1,
      trending: 1,
      bestSeller: 1,
      newArrival: 0,
      ratingAvg: 4.8,
      reviewCount: 1,
    },
    {
      id: 'prod-luminaire-lamp',
      name: 'Luminaire Arc Desk Task Lamp',
      slug: 'luminaire-arc-desk-task-lamp',
      sku: 'OSM-DSK-209',
      barcode: '8901234500209',
      description: 'Cantilevered aluminum architectural task lamp delivering CRI 97+ flicker-free illumination with stepless touch dimming, ambient light auto-compensation, and weighted cast-iron base.',
      categoryId: 'cat-desk',
      brandId: 'brand-luminaire',
      regularPrice: 6999,
      sellingPrice: 4999,
      stockQty: 16,
      lowStockThreshold: 4,
      images: ['svg:lamp'],
      variants: [
        { name: 'Finish', options: ['Brushed Silver', 'Anodized Graphite'] },
      ],
      specs: [
        { label: 'Color Accuracy', value: 'CRI 97+ Full Spectrum' },
        { label: 'Color Temp', value: '2700K – 5500K Stepless' },
        { label: 'Luminance', value: '950 Lumens @ 45cm' },
      ],
      tags: ['lamp', 'lighting', 'desk'],
      featured: 1,
      trending: 0,
      bestSeller: 0,
      newArrival: 1,
      ratingAvg: 4.6,
      reviewCount: 1,
    },
    {
      id: 'prod-luminaire-gan',
      name: 'Luminaire 140W GaN Desk Dock',
      slug: 'luminaire-140w-gan-desk-dock',
      sku: 'OSM-DSK-215',
      barcode: '8901234500215',
      description: 'Compact 4-port GaN desktop power station (3x USB-C PD 3.1 + 1x USB-A) capable of fast-charging two laptops and a phone simultaneously with live wattage OLED readout.',
      categoryId: 'cat-desk',
      brandId: 'brand-luminaire',
      regularPrice: 4999,
      sellingPrice: 3699,
      stockQty: 44,
      lowStockThreshold: 8,
      images: ['svg:gan'],
      variants: [
        { name: 'Color', options: ['Space Gray', 'Chalk White'] },
      ],
      specs: [
        { label: 'Total Output', value: '140W GaN Fast Charge' },
        { label: 'Ports', value: '3x USB-C PD 3.1, 1x USB-A QC' },
        { label: 'Protection', value: 'Surge, Thermal & Short-Circuit' },
      ],
      tags: ['charger', 'gan', 'usb-c', 'power'],
      featured: 0,
      trending: 1,
      bestSeller: 1,
      newArrival: 0,
      ratingAvg: 4.7,
      reviewCount: 1,
    },
    {
      id: 'prod-sonicora-mic',
      name: 'Sonicora Cardioid Studio Mic',
      slug: 'sonicora-cardioid-studio-mic',
      sku: 'OSM-AUD-112',
      barcode: '8901234500112',
      description: 'Broadcast-quality dual-interface XLR & USB-C cardioid condenser microphone with zero-latency headphone monitoring, internal pop shield, and machined desktop shock stand.',
      categoryId: 'cat-audio',
      brandId: 'brand-sonicora',
      regularPrice: 10999,
      sellingPrice: 8299,
      stockQty: 3,
      lowStockThreshold: 5,
      images: ['svg:mic'],
      variants: [
        { name: 'Color', options: ['Matte Obsidian', 'Brushed Nickel'] },
      ],
      specs: [
        { label: 'Capsule', value: '25mm Gold-Sputtered Condenser' },
        { label: 'Sample Rate', value: '24-bit / 192 kHz USB-C + XLR' },
        { label: 'Polar Pattern', value: 'Cardioid Studio' },
      ],
      tags: ['microphone', 'studio', 'podcast', 'audio'],
      featured: 0,
      trending: 1,
      bestSeller: 0,
      newArrival: 1,
      ratingAvg: 4.8,
      reviewCount: 1,
    },
    {
      id: 'prod-brewform-flask',
      name: 'BrewForm Vacuum Steel Carafe',
      slug: 'brewform-vacuum-steel-carafe',
      sku: 'OSM-HOM-408',
      barcode: '8901234500408',
      description: 'Double-walled ceramic-lined stainless steel thermal bottle keeping specialty coffee hot for 12 hours or iced drinks cold for 24 hours with zero metallic aftertaste.',
      categoryId: 'cat-home',
      brandId: 'brand-brewform',
      regularPrice: 2499,
      sellingPrice: 1899,
      stockQty: 56,
      lowStockThreshold: 10,
      images: ['svg:flask'],
      variants: [
        { name: 'Color', options: ['Stone', 'Cobalt', 'Obsidian'] },
        { name: 'Size', options: ['500ml', '750ml'] },
      ],
      specs: [
        { label: 'Interior', value: 'True-Taste Ceramic Lining' },
        { label: 'Insulation', value: '12h Hot / 24h Cold' },
        { label: 'Cap', value: 'Leakproof Twist Seal' },
      ],
      tags: ['bottle', 'flask', 'coffee', 'home'],
      featured: 0,
      trending: 0,
      bestSeller: 1,
      newArrival: 0,
      ratingAvg: 4.6,
      reviewCount: 1,
    },
    {
      id: 'prod-kinetic-mat',
      name: 'KineticPack Merino Wool Desk Mat',
      slug: 'kineticpack-merino-wool-desk-mat',
      sku: 'OSM-CRY-514',
      barcode: '8901234500514',
      description: 'Architectural 900x400mm desk mat combining tactile 4mm German merino felt with full-grain vegetable-tanned leather cable pass-through rail.',
      categoryId: 'cat-carry',
      brandId: 'brand-kinetic',
      regularPrice: 2999,
      sellingPrice: 2199,
      stockQty: 24,
      lowStockThreshold: 5,
      images: ['svg:deskmat'],
      variants: [
        { name: 'Color', options: ['Anthracite Felt', 'Heather Slate'] },
      ],
      specs: [
        { label: 'Dimensions', value: '900 x 400 x 4 mm' },
        { label: 'Materials', value: 'Merino Wool + Full-Grain Leather' },
      ],
      tags: ['deskmat', 'wool', 'workspace'],
      featured: 0,
      trending: 0,
      bestSeller: 0,
      newArrival: 1,
      ratingAvg: 4.7,
      reviewCount: 1,
    },
  ];

  for (const p of productsData) {
    const discountPct = Math.round(((p.regularPrice - p.sellingPrice) / p.regularPrice) * 100);
    insertProd.run(
      p.id,
      p.name,
      p.slug,
      p.sku,
      p.barcode,
      p.description,
      p.categoryId,
      p.brandId,
      p.regularPrice,
      p.sellingPrice,
      discountPct,
      p.stockQty,
      p.lowStockThreshold,
      JSON.stringify(p.images),
      JSON.stringify(p.variants),
      JSON.stringify(p.specs),
      JSON.stringify(p.tags),
      p.featured,
      p.trending,
      p.bestSeller,
      p.newArrival,
      'active',
      p.ratingAvg,
      p.reviewCount,
      daysAgo(14),
      now
    );

    db.prepare(
      'INSERT INTO inventory_transactions (id, product_id, sku, change_qty, previous_qty, new_qty, reason, reference_id, actor_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(
      `inv-init-${p.id}`,
      p.id,
      p.sku,
      p.stockQty,
      0,
      p.stockQty,
      'Initial catalog stock',
      'SEED',
      'system',
      daysAgo(14)
    );
  }

  // Coupons
  const insertCoupon = db.prepare(`
    INSERT INTO coupons (id, code, discount_type, discount_value, min_order_amount, max_discount, category_id, usage_limit, used_count, starts_at, expires_at, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const nextYear = new Date(Date.now() + 365 * 86400000).toISOString();
  insertCoupon.run('coup-welcome10', 'WELCOME10', 'percentage', 10, 999, 1500, null, 500, 14, daysAgo(30), nextYear, 'active', now);
  insertCoupon.run('coup-osms500', 'OSMS500', 'fixed', 500, 3999, 500, null, 250, 9, daysAgo(30), nextYear, 'active', now);
  insertCoupon.run('coup-audio15', 'AUDIO15', 'percentage', 15, 4999, 2500, 'cat-audio', 100, 3, daysAgo(30), nextYear, 'active', now);

  // Banners
  const insertBanner = db.prepare(
    'INSERT INTO banners (id, title, subtitle, cta_label, cta_link, image_url, placement, status, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  insertBanner.run(
    'ban-hero-1',
    'Precision Objects for Everyday Focus',
    'Curated wireless acoustics, CNC mechanical keyboards, sapphire wearables, and thermal brew essentials crafted for modern work and home.',
    'Explore Collection',
    '/shop',
    '/src/assets/images/hero_osmskart_flagship_1797174474081.jpg',
    'hero',
    'active',
    1
  );
  insertBanner.run(
    'ban-promo-1',
    'Complimentary Express Delivery on orders above ₹1,999 — Use code WELCOME10 for 10% off',
    'Pan-India insured shipping with Razorpay & Cash on Delivery.',
    'Shop Now',
    '/shop',
    '',
    'promo_strip',
    'active',
    1
  );

  // Shipping Zones
  const insertZone = db.prepare(
    'INSERT INTO shipping_zones (id, pin_prefix, city, state, delivery_charge, estimated_days, cod_available, is_serviceable) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const zones: Array<[string, string, string, string, number, string, number, number]> = [
    ['zone-blr', '560', 'Bengaluru', 'Karnataka', 49, '1–2 Business Days', 1, 1],
    ['zone-bom', '400', 'Mumbai', 'Maharashtra', 79, '2–3 Business Days', 1, 1],
    ['zone-del', '110', 'New Delhi', 'Delhi', 79, '2–3 Business Days', 1, 1],
    ['zone-maa', '600', 'Chennai', 'Tamil Nadu', 69, '2–3 Business Days', 1, 1],
    ['zone-hyd', '500', 'Hyderabad', 'Telangana', 69, '2–3 Business Days', 1, 1],
    ['zone-pun', '411', 'Pune', 'Maharashtra', 79, '2–4 Business Days', 1, 1],
    ['zone-ccu', '700', 'Kolkata', 'West Bengal', 89, '3–4 Business Days', 1, 1],
  ];
  for (const z of zones) insertZone.run(...z);

  // Reviews
  const insertReview = db.prepare(
    'INSERT INTO reviews (id, product_id, user_id, user_name, rating, title, comment, verified_purchase, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );
  insertReview.run('rev-1', 'prod-sonicora-anc', null, 'Rohan Deshmukh', 5, 'Studio clarity and zero cabin noise', 'Worn on two Bengaluru–Delhi flights already. The aluminum hinge feels solid and multipoint switching between laptop and phone is instant.', 1, daysAgo(6));
  insertReview.run('rev-2', 'prod-sonicora-anc', null, 'Meera Nair', 5, 'Balanced sound signature', 'No bloated bass, crisp vocals, and 40+ hours real battery life.', 1, daysAgo(3));
  insertReview.run('rev-3', 'prod-keycraft-75', null, 'Arjun Kulkarni', 5, 'Best gasket-mount feel under ₹10k', 'Zero ping from the aluminum case and the brass volume knob is super satisfying for timeline scrubbing.', 1, daysAgo(8));
  insertReview.run('rev-4', 'prod-keycraft-75', null, 'Ananya Iyer', 5, 'Clean desk upgrade', 'Pairs seamlessly over Bluetooth with my MacBook and USB-C on desktop.', 1, daysAgo(2));
  insertReview.run('rev-5', 'prod-chronos-ti', null, 'Vikram Malhotra', 5, 'Sapphire glass is scratch-proof', 'Light on the wrist despite the titanium build. GPS lock takes under 3 seconds.', 1, daysAgo(5));
  insertReview.run('rev-6', 'prod-brewform-kettle', null, 'Kavya Menon', 5, 'Pinpoint pour control', 'Holds 93°C reliably every morning for V60 pours.', 1, daysAgo(4));
  insertReview.run('rev-7', 'prod-kinetic-pack', null, 'Siddharth Verma', 5, 'Stands upright on its own', 'Survived Mumbai monsoon commute completely dry inside.', 1, daysAgo(7));

  // Seed 6 historical orders (no seeded admin credentials; only sample order history for analytics & tracking demos)
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      id, order_number, user_id, customer_name, customer_email, customer_phone,
      shipping_address_json, delivery_instructions, subtotal, discount_amount, coupon_code,
      shipping_charge, tax_amount, total_amount, payment_method, payment_status,
      order_status, tracking_number, courier_name, estimated_delivery, status_history_json,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertOrderItem = db.prepare(`
    INSERT INTO order_items (id, order_id, product_id, product_name, sku, variant_label, image_url, unit_price, quantity, line_total)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleOrders = [
    {
      id: 'ord-seed-1001',
      num: 'OSM-2026-1001',
      name: 'Aarav Sharma',
      email: 'aarav.sharma@example.in',
      phone: '+91 98450 11223',
      city: 'Bengaluru',
      state: 'Karnataka',
      pin: '560038',
      prod: productsData[0],
      qty: 1,
      method: 'razorpay',
      payStatus: 'paid',
      status: 'Delivered',
      days: 9,
      track: 'BD784910234IN',
      courier: 'BlueDart Express',
    },
    {
      id: 'ord-seed-1002',
      num: 'OSM-2026-1002',
      name: 'Priya Krishnan',
      email: 'priya.k@example.in',
      phone: '+91 98201 44556',
      city: 'Mumbai',
      state: 'Maharashtra',
      pin: '400001',
      prod: productsData[1],
      qty: 1,
      method: 'razorpay',
      payStatus: 'paid',
      status: 'Delivered',
      days: 7,
      track: 'DLV992817411',
      courier: 'Delhivery Air',
    },
    {
      id: 'ord-seed-1003',
      num: 'OSM-2026-1003',
      name: 'Kabir Mehta',
      email: 'kabir.m@example.in',
      phone: '+91 98111 77889',
      city: 'New Delhi',
      state: 'Delhi',
      pin: '110016',
      prod: productsData[2],
      qty: 1,
      method: 'razorpay',
      payStatus: 'paid',
      status: 'Shipped',
      days: 3,
      track: 'BD883920114IN',
      courier: 'BlueDart Express',
    },
    {
      id: 'ord-seed-1004',
      num: 'OSM-2026-1004',
      name: 'Neha Joshi',
      email: 'neha.j@example.in',
      phone: '+91 97654 22334',
      city: 'Pune',
      state: 'Maharashtra',
      pin: '411004',
      prod: productsData[3],
      qty: 1,
      method: 'cod',
      payStatus: 'pending',
      status: 'Processing',
      days: 1,
      track: '',
      courier: 'Delhivery Surface',
    },
    {
      id: 'ord-seed-1005',
      num: 'OSM-2026-1005',
      name: 'Devansh Rao',
      email: 'devansh.r@example.in',
      phone: '+91 99002 66778',
      city: 'Hyderabad',
      state: 'Telangana',
      pin: '500033',
      prod: productsData[4],
      qty: 2,
      method: 'razorpay',
      payStatus: 'paid',
      status: 'Out for Delivery',
      days: 2,
      track: 'XPB441928371',
      courier: 'XpressBees Priority',
    },
    {
      id: 'ord-seed-1006',
      num: 'OSM-2026-1006',
      name: 'Rhea Kapoor',
      email: 'rhea.k@example.in',
      phone: '+91 98330 99001',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pin: '600018',
      prod: productsData[6],
      qty: 1,
      method: 'cod',
      payStatus: 'pending',
      status: 'Order Placed',
      days: 0,
      track: '',
      courier: '',
    },
  ];

  for (const o of sampleOrders) {
    const subtotal = o.prod.sellingPrice * o.qty;
    const ship = subtotal >= 1999 ? 0 : 99;
    const tax = Math.round(subtotal * 0.18 * 100) / 100;
    const total = subtotal + ship;
    const createdAt = daysAgo(o.days);
    const addr = {
      fullName: o.name,
      phone: o.phone,
      email: o.email,
      line1: '42 Residency Road, Suite 4B',
      line2: 'Near Metro Station',
      city: o.city,
      district: o.city,
      state: o.state,
      pinCode: o.pin,
    };
    const history = [
      { status: 'Order Placed', note: 'Order received by OSMSKART', timestamp: createdAt },
      ...(o.status !== 'Order Placed'
        ? [{ status: o.status, note: `Updated to ${o.status}`, timestamp: createdAt }]
        : []),
    ];
    insertOrder.run(
      o.id,
      o.num,
      null,
      o.name,
      o.email,
      o.phone,
      JSON.stringify(addr),
      'Call on arrival',
      subtotal,
      0,
      null,
      ship,
      tax,
      total,
      o.method,
      o.payStatus,
      o.status,
      o.track,
      o.courier,
      new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10),
      JSON.stringify(history),
      createdAt,
      createdAt
    );
    insertOrderItem.run(
      `oi-${o.id}`,
      o.id,
      o.prod.id,
      o.prod.name,
      o.prod.sku,
      o.prod.variants[0]?.options[0] || 'Standard',
      o.prod.images[0] || '',
      o.prod.sellingPrice,
      o.qty,
      subtotal
    );
  }

  // Default Store Settings
  const defaultSettings = {
    storeName: 'OSMSKART',
    tagline: 'Precision Everyday Electronics & Homeware',
    supportEmail: 'support@osmskart.in',
    supportPhone: '+91 80 4120 8899',
    businessAddress: '108 Indiranagar 100 Feet Road, HAL 2nd Stage, Bengaluru, Karnataka 560038',
    gstin: '29AABCO4812K1Z5',
    currency: 'INR',
    taxPercent: 18,
    defaultShippingCharge: 99,
    freeShippingThreshold: 1999,
    codEnabled: true,
    razorpayKeyId: '',
    emailNotificationsEnabled: true,
    smsWebhookReady: true,
    whatsappWebhookReady: true,
    socialInstagram: 'https://instagram.com/osmskart',
    socialTwitter: 'https://x.com/osmskart',
    socialYoutube: 'https://youtube.com/@osmskart',
  };
  db.prepare('INSERT INTO store_settings (key, value_json, updated_at) VALUES (?, ?, ?)').run(
    'general',
    JSON.stringify(defaultSettings),
    now
  );

  // Admin low-stock alerts for initial low-stock items
  db.prepare(
    'INSERT INTO notifications (id, recipient_type, user_id, channel, title, message, reference_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    `notif-${crypto.randomUUID().slice(0, 8)}`,
    'admin',
    null,
    'in_app',
    'Low Stock Alert: ChronosLab Titanium S4 Watch',
    'SKU OSM-WRB-301 has 4 units remaining (threshold: 5).',
    'prod-chronos-ti',
    0,
    now
  );
  db.prepare(
    'INSERT INTO notifications (id, recipient_type, user_id, channel, title, message, reference_id, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(
    `notif-${crypto.randomUUID().slice(0, 8)}`,
    'admin',
    null,
    'in_app',
    'Low Stock Alert: Sonicora Cardioid Studio Mic',
    'SKU OSM-AUD-112 has 3 units remaining (threshold: 5).',
    'prod-sonicora-mic',
    0,
    now
  );
}

initSchema();
seedInitialData();
