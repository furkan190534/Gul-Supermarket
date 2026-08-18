export type Language = 'tr' | 'de' | 'en';

export interface MultilingualText {
  tr: string;
  de: string;
  en: string;
}

export interface Review {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Product {
  id: string;
  name: MultilingualText;
  description?: MultilingualText;
  price: number;
  stock: number;
  salesCount?: number;
  imageUrl: string;
  category: string;
  isToday: boolean;
  isNew: boolean;
  createdAt: string;
  reviews?: Review[];
  barcode?: string;
}

export interface Address {
  id: string;
  title: string;
  fullName: string;
  phone: string;
  city: string;
  district: string;
  street: string;
  houseNumber: string;
  doorNumber?: string;
  fullAddress: string;
  isDefault: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'user' | 'admin';
  addresses?: Address[];
  createdAt: string;
}

export interface Banner {
  id: string;
  imageUrl: string;
  link?: string;
  title?: MultilingualText;
  active: boolean;
}

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  name: string;
  address?: string;
  pickupTime?: string;
  note: string;
  status: 'pending' | 'preparing' | 'ready' | 'completed';
  createdAt: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  target: 'all' | 'segment';
  createdAt: string;
}

export interface Bundle {
  id: string;
  name: MultilingualText;
  productIds: string[];
  price: number;
}

export interface CartItem extends Product {
  quantity: number;
}
