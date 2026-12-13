export type UserRole = 'customer' | 'admin';
export type UserStatus = 'active' | 'blocked';

export const ORDER_STATUSES = [
  'Order Placed',
  'Order Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type PaymentMethod = 'razorpay' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description: string;
  imageUrl: string;
  status: 'active' | 'inactive';
  sortOrder: number;
  productCount?: number;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: 'active' | 'inactive';
}

export interface ProductVariant {
  name: string;
  options: string[];
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  barcode: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  brandId: string;
  brandName?: string;
  regularPrice: number;
  sellingPrice: number;
  discountPercent: number;
  stockQty: number;
  lowStockThreshold: number;
  images: string[];
  variants: ProductVariant[];
  specs: ProductSpec[];
  tags: string[];
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  status: 'active' | 'inactive';
  ratingAvg: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  variantLabel: string;
  quantity: number;
  product?: Product;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  categoryId: string | null;
  usageLimit: number | null;
  usedCount: number;
  startsAt: string;
  expiresAt: string;
  status: 'active' | 'inactive';
}

export interface ShippingAddressSnapshot {
  fullName: string;
  phone: string;
  email: string;
  line1: string;
  line2: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  note: string;
  timestamp: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  sku: string;
  variantLabel: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddressSnapshot;
  deliveryInstructions: string;
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  shippingCharge: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  trackingNumber: string;
  courierName: string;
  estimatedDelivery: string;
  statusHistory: OrderStatusEvent[];
  items?: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string | null;
  userName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaLink: string;
  imageUrl: string;
  placement: 'hero' | 'promo_strip' | 'mid_banner';
  status: 'active' | 'inactive';
  sortOrder: number;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  productName?: string;
  sku: string;
  changeQty: number;
  previousQty: number;
  newQty: number;
  reason: string;
  referenceId: string;
  actorId: string;
  createdAt: string;
}

export interface ShippingZone {
  id: string;
  pinPrefix: string;
  city: string;
  state: string;
  deliveryCharge: number;
  estimatedDays: string;
  codAvailable: boolean;
  isServiceable: boolean;
}

export interface NotificationItem {
  id: string;
  recipientType: 'customer' | 'admin';
  userId: string | null;
  channel: 'email' | 'in_app' | 'sms_arch' | 'whatsapp_arch';
  title: string;
  message: string;
  referenceId: string;
  isRead: boolean;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  businessAddress: string;
  gstin: string;
  currency: string;
  taxPercent: number;
  defaultShippingCharge: number;
  freeShippingThreshold: number;
  codEnabled: boolean;
  razorpayKeyId: string;
  razorpayConfigured: boolean;
  emailNotificationsEnabled: boolean;
  smsWebhookReady: boolean;
  whatsappWebhookReady: boolean;
  socialInstagram: string;
  socialTwitter: string;
  socialYoutube: string;
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
  pendingOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  lowStockProducts: number;
  dailySales: { date: string; revenue: number; orders: number }[];
  monthlyRevenue: { month: string; revenue: number; orders: number }[];
  categorySales: { category: string; revenue: number; units: number }[];
  bestSellingProducts: { id: string; name: string; sku: string; units: number; revenue: number }[];
  orderStatusBreakdown: { status: string; count: number }[];
}
