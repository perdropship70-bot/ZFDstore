export type Lang = 'uz' | 'ru' | 'en';
export type UserRole = 'client' | 'seller' | 'admin' | 'manager' | 'boss';
export type UserStatus = 'active' | 'suspended';
export type OrderStatus = 'new' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'payme' | 'click' | 'uzum' | 'cash' | 'transfer';
export type PaymentStatus = 'pending' | 'paid' | 'settled' | 'refunded' | 'failed';

export type CategorySlug =
  | 'cement'
  | 'bricks'
  | 'sand'
  | 'gravel'
  | 'steel'
  | 'pipes'
  | 'roofing'
  | 'insulation'
  | 'paint'
  | 'tools'
  | 'electrical'
  | 'plumbing';

export interface LocalizedText {
  uz: string;
  ru: string;
  en: string;
}

export interface Category {
  slug: CategorySlug | string;
  name: LocalizedText;
  description: LocalizedText;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Seller {
  id: string;
  name: string;
  slug: string;
  city: string;
  phone: string;
  email: string;
  commissionRate: number; // percentage 0..50
  rating: number;
  verified: boolean;
  status: 'pending' | 'active' | 'suspended';
  createdAt: string;
}

export interface Product {
  id: string;
  sku: string;
  category: CategorySlug | string;
  sellerId: string;
  brand: string;
  name: LocalizedText;
  tagline: LocalizedText;
  description: LocalizedText;
  unit: LocalizedText;
  price: number; // UZS integer
  oldPrice?: number;
  rating: number;
  reviews: number;
  images: string[];
  badge?: LocalizedText;
  variants: string[]; // hex colors or finishes
  specs: Record<string, string>;
  stock: number;
  sales: number;
  views: number;
  isActive: boolean;
  addedAt: number; // epoch ms
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  status: UserStatus;
  avatarUrl?: string;
  authProvider: 'email' | 'google';
  language: Lang;
  createdAt: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  region: string;
  street: string;
  landmark: string;
  isDefault: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  sellerId: string;
  name: LocalizedText;
  unit: LocalizedText;
  price: number;
  quantity: number;
  image: string;
}

export interface TrackingEvent {
  status: OrderStatus;
  note: LocalizedText;
  timestamp: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  region: string;
  address: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  commissionTotal: number;
  total: number;
  promoCode?: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  trackingEvents: TrackingEvent[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string;
  sellerId: string;
  amount: number;
  commissionAmount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  reference: string;
  createdAt: string;
}

export interface PromoCode {
  code: string;
  percent: number;
  active: boolean;
}

export interface MerchantBankAccount {
  legalName: string;      // e.g. "QURILISHBOZOR" MChJ
  bankName: string;       // e.g. Kapitalbank ATB
  accountNumber: string;  // 20-digit settlement account (H/r)
  mfo: string;            // 5-digit MFO
  stir: string;           // 9-digit INN / STIR
  oked: string;           // 5-digit OKED
  paymeMerchantId: string;
  clickMerchantId: string;
  clickServiceId: string;
  uzumMerchantId: string;
  mode: 'test' | 'live';
}

export interface PlatformSettings {
  brandName: string;
  hotlinePhone: string;
  supportEmail: string;
  address: string;
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  defaultCommissionRate: number;
  promoCodes: PromoCode[];
  announcement: LocalizedText;
  maintenanceMode: boolean;
  bankAccount: MerchantBankAccount;
}

export interface Testimonial {
  name: string;
  city: LocalizedText;
  role: LocalizedText;
  text: LocalizedText;
  rating: number;
}

export interface DeliveryZone {
  id: string;
  name: LocalizedText;
  region: string;
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  baseFee: number;
  perKmFee: number;
  freeThreshold: number;
  estimatedHours: number;
  isActive: boolean;
}

export interface SmsLog {
  id: string;
  phone: string;
  provider: 'eskiz' | 'playmobile' | 'sandbox';
  eventType: string;
  messagePreview: string;
  status: 'queued' | 'sent' | 'failed' | 'sandbox';
  errorMessage?: string;
  createdAt: string;
}

export interface LoginHistoryEntry {
  id: string;
  userId: string;
  method: 'google' | 'email' | 'phone_otp';
  device: string;
  createdAt: string;
}

/** Tokenized card reference ONLY — never stores raw PAN or CVV */
export interface SavedPaymentMethod {
  id: string;
  userId: string;
  provider: 'payme' | 'click' | 'uzum';
  token: string;
  brand: 'uzcard' | 'humo' | 'visa' | 'mastercard';
  maskedPan: string;
  expMonth: string;
  expYear: string;
  isDefault: boolean;
  createdAt: string;
}

export interface RefundRequest {
  id: string;
  orderId: string;
  orderNumber: string;
  requestedBy: string;
  customerName: string;
  amountUZS: number;
  reason: string;
  status: 'requested' | 'approved' | 'processing' | 'completed' | 'rejected';
  resolutionNote?: string;
  createdAt: string;
}

export interface SellerPayout {
  id: string;
  sellerId: string;
  grossAmount: number;
  commissionDeducted: number;
  netPayout: number;
  reference: string;
  status: 'pending' | 'paid' | 'failed';
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  staffReply?: string;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string;
  details: string;
  createdAt: string;
}
