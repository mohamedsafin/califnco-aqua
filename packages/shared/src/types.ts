// Domain types shared across the app, admin panel and API.
// Firestore timestamps differ between client and admin SDKs, so they are typed loosely here.
export type TimestampLike = { seconds: number; nanoseconds: number } | Date | null;

export type Role = 'customer' | 'dealer' | 'admin';
export type DealerStatus = 'pending' | 'approved' | 'rejected';
export type Category = 'purifier' | 'dispenser' | 'pump' | 'filter' | 'spare';
export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';
export type ServiceType = 'installation' | 'repair' | 'filter_change' | 'amc';
export type ServiceStatus = 'open' | 'assigned' | 'completed' | 'cancelled';
export type Slot = 'morning' | 'afternoon' | 'evening';

export interface Address {
  label?: string;
  line: string;
  city?: string;
  pincode?: string;
  lat: number;
  lng: number;
}

export interface UserDoc {
  uid: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
  dealerStatus?: DealerStatus;
  businessName?: string;
  gstin?: string;
  fcmTokens: string[];
  addresses: Address[];
  referralCode: string;
  referredBy?: string | null;
  walletCredit: number;
  createdAt?: TimestampLike;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: Category;
  brand: string;
  description: string;
  highlights: string[];
  specs: Record<string, string>;
  mrp: number;
  price: number;
  dealerPrice: number;
  minDealerQty: number;
  stock: number;
  images: string[];
  rating: number;
  reviewCount: number;
  featured: boolean;
  postedToSocialAt?: TimestampLike;
}

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  qty: number;
  unitPrice: number;
}

export interface StatusEvent {
  status: OrderStatus;
  at: TimestampLike | string;
  by: string;
}

export interface Order {
  orderId: string;
  uid: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  role: 'customer' | 'dealer';
  isBulk: boolean;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  address: Address;
  status: OrderStatus;
  razorpay: { orderId: string; paymentId?: string };
  statusHistory: StatusEvent[];
  createdAt?: TimestampLike;
  updatedAt?: TimestampLike;
}

export interface ServiceRequest {
  id: string;
  uid: string;
  customerName: string;
  phone: string;
  productId?: string;
  productName?: string;
  type: ServiceType;
  preferredDate: string; // YYYY-MM-DD
  slot: Slot;
  address: Address;
  notes?: string;
  status: ServiceStatus;
  technician?: string;
  createdAt?: TimestampLike;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  purifier: 'Water Purifiers',
  dispenser: 'Dispensers',
  pump: 'Pumps',
  filter: 'Filters',
  spare: 'Spares',
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  paid: 'Paid',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const SERVICE_TYPE_LABELS: Record<ServiceType, string> = {
  installation: 'Installation',
  repair: 'Repair',
  filter_change: 'Filter change',
  amc: 'Annual maintenance (AMC)',
};
