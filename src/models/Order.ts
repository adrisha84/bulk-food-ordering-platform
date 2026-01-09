/**
 * Order Model with Serialization
 * Requirements: 8.1, 8.4
 */

import { v4 as uuidv4 } from 'uuid';
import { OrderSchema } from './schemas';
import type { Order as IOrder, ItemPrice, ServiceType, OrderStatus } from './types';

/**
 * Input for creating a new Order from an accepted quote
 */
export interface CreateOrderInput {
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
}

/**
 * Order class with serialization support
 */
export class Order implements IOrder {
  readonly orderId: string;
  readonly requestId: string;
  readonly quoteId: string;
  readonly customerId: string;
  readonly restaurantId: string;
  readonly customerName: string;
  readonly restaurantName: string;
  readonly eventDate: string;
  readonly eventTime: string;
  readonly serviceType: ServiceType;
  readonly deliveryAddress?: string;
  readonly items: ItemPrice[];
  readonly subtotal: number;
  readonly deliveryCharge: number;
  readonly totalAmount: number;
  readonly status: OrderStatus;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(data: IOrder) {
    this.orderId = data.orderId;
    this.requestId = data.requestId;
    this.quoteId = data.quoteId;
    this.customerId = data.customerId;
    this.restaurantId = data.restaurantId;
    this.customerName = data.customerName;
    this.restaurantName = data.restaurantName;
    this.eventDate = data.eventDate;
    this.eventTime = data.eventTime;
    this.serviceType = data.serviceType;
    this.deliveryAddress = data.deliveryAddress;
    this.items = data.items;
    this.subtotal = data.subtotal;
    this.deliveryCharge = data.deliveryCharge;
    this.totalAmount = data.totalAmount;
    this.status = data.status;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }


  /**
   * Create a new Order from input data
   * Requirement 8.1: Create an order record when a quote is accepted
   */
  static create(input: CreateOrderInput): Order {
    const now = new Date().toISOString();
    const data: IOrder = {
      orderId: uuidv4(),
      requestId: input.requestId,
      quoteId: input.quoteId,
      customerId: input.customerId,
      restaurantId: input.restaurantId,
      customerName: input.customerName,
      restaurantName: input.restaurantName,
      eventDate: input.eventDate,
      eventTime: input.eventTime,
      serviceType: input.serviceType,
      deliveryAddress: input.deliveryAddress,
      items: input.items,
      subtotal: input.subtotal,
      deliveryCharge: input.deliveryCharge,
      totalAmount: input.totalAmount,
      status: 'confirmed',
      createdAt: now,
      updatedAt: now,
    };

    return new Order(data);
  }

  /**
   * Serialize Order to JSON string
   */
  toJSON(): string {
    const obj: IOrder = {
      orderId: this.orderId,
      requestId: this.requestId,
      quoteId: this.quoteId,
      customerId: this.customerId,
      restaurantId: this.restaurantId,
      customerName: this.customerName,
      restaurantName: this.restaurantName,
      eventDate: this.eventDate,
      eventTime: this.eventTime,
      serviceType: this.serviceType,
      deliveryAddress: this.deliveryAddress,
      items: this.items,
      subtotal: this.subtotal,
      deliveryCharge: this.deliveryCharge,
      totalAmount: this.totalAmount,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
    return JSON.stringify(obj);
  }

  /**
   * Deserialize Order from JSON string
   */
  static fromJSON(json: string): Order {
    const parsed = JSON.parse(json);
    const validated = OrderSchema.parse(parsed);
    return new Order(validated);
  }

  /**
   * Convert to plain object (for DynamoDB storage)
   */
  toObject(): IOrder {
    return {
      orderId: this.orderId,
      requestId: this.requestId,
      quoteId: this.quoteId,
      customerId: this.customerId,
      restaurantId: this.restaurantId,
      customerName: this.customerName,
      restaurantName: this.restaurantName,
      eventDate: this.eventDate,
      eventTime: this.eventTime,
      serviceType: this.serviceType,
      deliveryAddress: this.deliveryAddress,
      items: this.items,
      subtotal: this.subtotal,
      deliveryCharge: this.deliveryCharge,
      totalAmount: this.totalAmount,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Validate an Order object against the schema
   */
  static validate(data: unknown): IOrder {
    return OrderSchema.parse(data);
  }
}
