/**
 * Quote Model with Serialization
 * Requirements: 14.1, 14.2, 14.3, 6.1, 6.2
 */

import { v4 as uuidv4 } from 'uuid';
import { QuoteSchema } from './schemas';
import type { Quote as IQuote, ItemPrice, QuoteStatus } from './types';

/**
 * Input for creating a new Quote
 */
export interface CreateQuoteInput {
  requestId: string;
  restaurantId: string;
  restaurantName: string;
  itemPrices: ItemPrice[];
  deliveryCharge?: number;
  preparationTime: number;
  comments?: string;
}

/**
 * Quote class with serialization support
 */
export class Quote implements IQuote {
  readonly quoteId: string;
  readonly requestId: string;
  readonly restaurantId: string;
  readonly restaurantName: string;
  readonly itemPrices: ItemPrice[];
  readonly subtotal: number;
  readonly deliveryCharge: number;
  readonly totalAmount: number;
  readonly preparationTime: number;
  readonly comments?: string;
  readonly status: QuoteStatus;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(data: IQuote) {
    this.quoteId = data.quoteId;
    this.requestId = data.requestId;
    this.restaurantId = data.restaurantId;
    this.restaurantName = data.restaurantName;
    this.itemPrices = data.itemPrices;
    this.subtotal = data.subtotal;
    this.deliveryCharge = data.deliveryCharge;
    this.totalAmount = data.totalAmount;
    this.preparationTime = data.preparationTime;
    this.comments = data.comments;
    this.status = data.status;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }


  /**
   * Calculate subtotal from item prices
   * Requirement 6.1: Calculate the total amount automatically
   */
  static calculateSubtotal(itemPrices: ItemPrice[]): number {
    return itemPrices.reduce((sum, item) => sum + item.totalPrice, 0);
  }

  /**
   * Calculate total amount including delivery charge
   * Requirement 6.2: Include delivery charges in the total calculation
   */
  static calculateTotal(subtotal: number, deliveryCharge: number): number {
    return subtotal + deliveryCharge;
  }

  /**
   * Create a new Quote from input data
   * Validates prices and calculates totals automatically
   */
  static create(input: CreateQuoteInput): Quote {
    // Validate item prices (Requirement 6.6)
    for (const item of input.itemPrices) {
      if (item.unitPrice < 0 || item.totalPrice < 0) {
        throw new Error('Price values cannot be negative');
      }
      if (!Number.isFinite(item.unitPrice) || !Number.isFinite(item.totalPrice)) {
        throw new Error('Price values must be valid numbers');
      }
    }

    // Validate delivery charge
    const deliveryCharge = input.deliveryCharge ?? 0;
    if (deliveryCharge < 0) {
      throw new Error('Delivery charge cannot be negative');
    }

    // Calculate totals (Requirements 6.1, 6.2)
    const subtotal = Quote.calculateSubtotal(input.itemPrices);
    const totalAmount = Quote.calculateTotal(subtotal, deliveryCharge);

    const now = new Date().toISOString();
    const data: IQuote = {
      quoteId: uuidv4(),
      requestId: input.requestId,
      restaurantId: input.restaurantId,
      restaurantName: input.restaurantName,
      itemPrices: input.itemPrices,
      subtotal,
      deliveryCharge,
      totalAmount,
      preparationTime: input.preparationTime,
      comments: input.comments,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    return new Quote(data);
  }

  /**
   * Serialize Quote to JSON string
   * Requirement 14.1: Include all pricing details and metadata in a consistent format
   * Requirement 14.3: Produce valid JSON that can be parsed by standard JSON parsers
   */
  toJSON(): string {
    const obj: IQuote = {
      quoteId: this.quoteId,
      requestId: this.requestId,
      restaurantId: this.restaurantId,
      restaurantName: this.restaurantName,
      itemPrices: this.itemPrices,
      subtotal: this.subtotal,
      deliveryCharge: this.deliveryCharge,
      totalAmount: this.totalAmount,
      preparationTime: this.preparationTime,
      comments: this.comments,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
    return JSON.stringify(obj);
  }

  /**
   * Deserialize Quote from JSON string
   * Requirement 14.2: Reconstruct the quote object with all original data intact
   */
  static fromJSON(json: string): Quote {
    const parsed = JSON.parse(json);
    const validated = QuoteSchema.parse(parsed);
    return new Quote(validated);
  }

  /**
   * Convert to plain object (for DynamoDB storage)
   */
  toObject(): IQuote {
    return {
      quoteId: this.quoteId,
      requestId: this.requestId,
      restaurantId: this.restaurantId,
      restaurantName: this.restaurantName,
      itemPrices: this.itemPrices,
      subtotal: this.subtotal,
      deliveryCharge: this.deliveryCharge,
      totalAmount: this.totalAmount,
      preparationTime: this.preparationTime,
      comments: this.comments,
      status: this.status,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Validate a Quote object against the schema
   */
  static validate(data: unknown): IQuote {
    return QuoteSchema.parse(data);
  }
}
