/**
 * Zod validation schemas for the Bulk Food Ordering Platform
 * Requirements: 13.1, 14.1
 */

import { z } from 'zod';

// Base type schemas
export const UserRoleSchema = z.enum(['customer', 'restaurant', 'admin']);
export const MealTypeSchema = z.enum(['breakfast', 'lunch', 'dinner']);
export const ServiceTypeSchema = z.enum(['pickup', 'delivery']);
export const TraySizeSchema = z.enum(['small', 'medium', 'large']);
export const RequestStatusSchema = z.enum(['pending', 'quoted', 'confirmed', 'completed', 'cancelled']);
export const QuoteStatusSchema = z.enum(['pending', 'accepted', 'rejected', 'expired']);
export const OrderStatusSchema = z.enum(['confirmed', 'preparing', 'ready', 'delivered', 'completed', 'cancelled']);
export const NotificationTypeSchema = z.enum(['request', 'quote', 'order', 'system']);

// ISO 8601 date string validation
const isoDateString = z.string().refine(
  (val) => !isNaN(Date.parse(val)),
  { message: 'Invalid ISO 8601 date string' }
);

// Tray size configuration schema
export const TraySizeConfigSchema = z.object({
  size: TraySizeSchema,
  servings: z.number().int().positive(),
  description: z.string().min(1),
});

// User schema
export const UserSchema = z.object({
  userId: z.string().uuid(),
  email: z.string().email(),
  role: UserRoleSchema,
  name: z.string().min(1),
  phoneNumber: z.string().min(1),
  address: z.string().optional(),
  isApproved: z.boolean(),
  isEmailVerified: z.boolean(),
  createdAt: isoDateString,
  updatedAt: isoDateString,
});

// Restaurant user schema (extends User)
export const RestaurantUserSchema = UserSchema.extend({
  role: z.literal('restaurant'),
  restaurantName: z.string().min(1),
  ownerName: z.string().min(1),
  cuisineTypes: z.array(z.string().min(1)).min(1),
  rating: z.number().min(0).max(5).optional(),
});

// Menu item schema
export const MenuItemSchema = z.object({
  itemId: z.string().uuid(),
  name: z.string().min(1),
  category: z.string().min(1),
  description: z.string().optional(),
  traySizes: z.array(TraySizeConfigSchema),
  isActive: z.boolean(),
  createdAt: isoDateString,
  updatedAt: isoDateString,
});

// Request menu item schema
export const RequestMenuItemSchema = z.object({
  itemId: z.string().uuid(),
  itemName: z.string().min(1),
  quantity: z.number().int().positive(),
  traySize: TraySizeSchema.optional(),
  notes: z.string().optional(),
});

// Request schema
export const RequestSchema = z.object({
  requestId: z.string().uuid(),
  customerId: z.string().uuid(),
  customerName: z.string().min(1),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Event date must be in YYYY-MM-DD format'),
  eventTime: z.string().regex(/^\d{2}:\d{2}$/, 'Event time must be in HH:mm format'),
  mealType: MealTypeSchema,
  serviceType: ServiceTypeSchema,
  deliveryAddress: z.string().optional(),
  menuItems: z.array(RequestMenuItemSchema).min(1),
  notes: z.string().optional(),
  status: RequestStatusSchema,
  quoteCount: z.number().int().min(0),
  createdAt: isoDateString,
  updatedAt: isoDateString,
});

// Item price schema (for quotes)
export const ItemPriceSchema = z.object({
  itemId: z.string().uuid(),
  itemName: z.string().min(1),
  quantity: z.number().int().positive(),
  traySize: z.string().optional(),
  unitPrice: z.number().min(0),
  totalPrice: z.number().min(0),
});

// Quote schema
export const QuoteSchema = z.object({
  quoteId: z.string().uuid(),
  requestId: z.string().uuid(),
  restaurantId: z.string().uuid(),
  restaurantName: z.string().min(1),
  itemPrices: z.array(ItemPriceSchema).min(1),
  subtotal: z.number().min(0),
  deliveryCharge: z.number().min(0),
  totalAmount: z.number().min(0),
  preparationTime: z.number().int().positive(),
  comments: z.string().optional(),
  status: QuoteStatusSchema,
  createdAt: isoDateString,
  updatedAt: isoDateString,
});

// Order schema
export const OrderSchema = z.object({
  orderId: z.string().uuid(),
  requestId: z.string().uuid(),
  quoteId: z.string().uuid(),
  customerId: z.string().uuid(),
  restaurantId: z.string().uuid(),
  customerName: z.string().min(1),
  restaurantName: z.string().min(1),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Event date must be in YYYY-MM-DD format'),
  eventTime: z.string().regex(/^\d{2}:\d{2}$/, 'Event time must be in HH:mm format'),
  serviceType: ServiceTypeSchema,
  deliveryAddress: z.string().optional(),
  items: z.array(ItemPriceSchema),
  subtotal: z.number().min(0),
  deliveryCharge: z.number().min(0),
  totalAmount: z.number().min(0),
  status: OrderStatusSchema,
  createdAt: isoDateString,
  updatedAt: isoDateString,
});

// Notification schema
export const NotificationSchema = z.object({
  notificationId: z.string().uuid(),
  userId: z.string().uuid(),
  title: z.string().min(1),
  message: z.string().min(1),
  type: NotificationTypeSchema,
  actionUrl: z.string().url().optional(),
  isRead: z.boolean(),
  createdAt: isoDateString,
});
