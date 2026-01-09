/**
 * Core type definitions for the Bulk Food Ordering Platform
 */

// User roles
export type UserRole = 'customer' | 'restaurant' | 'admin';

// Meal types
export type MealType = 'breakfast' | 'lunch' | 'dinner';

// Service types
export type ServiceType = 'pickup' | 'delivery';

// Tray sizes
export type TraySize = 'small' | 'medium' | 'large';

// Request status
export type RequestStatus = 'pending' | 'quoted' | 'confirmed' | 'completed' | 'cancelled';

// Quote status
export type QuoteStatus = 'pending' | 'accepted' | 'rejected' | 'expired';

// Order status
export type OrderStatus = 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'completed' | 'cancelled';

// Notification types
export type NotificationType = 'request' | 'quote' | 'order' | 'system';

/**
 * Base user interface
 */
export interface User {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
  phoneNumber: string;
  address?: string;
  isApproved: boolean;
  isEmailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Restaurant-specific user fields
 */
export interface RestaurantUser extends User {
  role: 'restaurant';
  restaurantName: string;
  ownerName: string;
  cuisineTypes: string[];
  rating?: number;
}

/**
 * Menu item tray size configuration
 */
export interface TraySizeConfig {
  size: TraySize;
  servings: number;
  description: string;
}

/**
 * Menu item
 */
export interface MenuItem {
  itemId: string;
  name: string;
  category: string;
  description?: string;
  traySizes: TraySizeConfig[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Menu item in a request
 */
export interface RequestMenuItem {
  itemId: string;
  itemName: string;
  quantity: number;
  traySize?: TraySize;
  notes?: string;
}

/**
 * Food order request
 */
export interface Request {
  requestId: string;
  customerId: string;
  customerName: string;
  eventDate: string;
  eventTime: string;
  mealType: MealType;
  serviceType: ServiceType;
  deliveryAddress?: string;
  menuItems: RequestMenuItem[];
  notes?: string;
  status: RequestStatus;
  quoteCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Item price in a quote
 */
export interface ItemPrice {
  itemId: string;
  itemName: string;
  quantity: number;
  traySize?: string;
  unitPrice: number;
  totalPrice: number;
}

/**
 * Quote from a restaurant
 */
export interface Quote {
  quoteId: string;
  requestId: string;
  restaurantId: string;
  restaurantName: string;
  itemPrices: ItemPrice[];
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  preparationTime: number;
  comments?: string;
  status: QuoteStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Confirmed order
 */
export interface Order {
  orderId: string;
  requestId: string;
  quoteId: string;
  customerId: string;
  restaurantId: string;
  customerName: string;
  restaurantName: string;
  eventDate: string;
  eventTime: string;
  serviceType: ServiceType;
  deliveryAddress?: string;
  items: ItemPrice[];
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Notification
 */
export interface Notification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  actionUrl?: string;
  isRead: boolean;
  createdAt: string;
}

/**
 * Authentication tokens
 */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Token payload
 */
export interface TokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  isApproved: boolean;
}
