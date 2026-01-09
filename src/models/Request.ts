/**
 * Request Model with Serialization
 * Requirements: 13.1, 13.2, 13.3
 */

import { v4 as uuidv4 } from 'uuid';
import { RequestSchema } from './schemas';
import type {
  Request as IRequest,
  RequestMenuItem,
  MealType,
  ServiceType,
  RequestStatus,
} from './types';

/**
 * Input for creating a new Request
 */
export interface CreateRequestInput {
  customerId: string;
  customerName: string;
  eventDate: string;
  eventTime: string;
  mealType: MealType;
  serviceType: ServiceType;
  deliveryAddress?: string;
  menuItems: RequestMenuItem[];
  notes?: string;
}

/**
 * Request class with serialization support
 */
export class Request implements IRequest {
  readonly requestId: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly eventDate: string;
  readonly eventTime: string;
  readonly mealType: MealType;
  readonly serviceType: ServiceType;
  readonly deliveryAddress?: string;
  readonly menuItems: RequestMenuItem[];
  readonly notes?: string;
  readonly status: RequestStatus;
  readonly quoteCount: number;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(data: IRequest) {
    this.requestId = data.requestId;
    this.customerId = data.customerId;
    this.customerName = data.customerName;
    this.eventDate = data.eventDate;
    this.eventTime = data.eventTime;
    this.mealType = data.mealType;
    this.serviceType = data.serviceType;
    this.deliveryAddress = data.deliveryAddress;
    this.menuItems = data.menuItems;
    this.notes = data.notes;
    this.status = data.status;
    this.quoteCount = data.quoteCount;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }


  /**
   * Create a new Request from input data
   * Validates delivery address requirement for delivery service type
   */
  static create(input: CreateRequestInput): Request {
    // Validate delivery address requirement (Requirement 3.2)
    if (input.serviceType === 'delivery' && !input.deliveryAddress) {
      throw new Error('Delivery address is required for delivery service type');
    }

    // Validate event date is not in the past (Requirement 3.5)
    const eventDateTime = new Date(`${input.eventDate}T${input.eventTime}`);
    if (eventDateTime < new Date()) {
      throw new Error('Event date cannot be in the past');
    }

    // Validate menu items
    if (!input.menuItems || input.menuItems.length === 0) {
      throw new Error('At least one menu item is required');
    }

    const now = new Date().toISOString();
    const data: IRequest = {
      requestId: uuidv4(),
      customerId: input.customerId,
      customerName: input.customerName,
      eventDate: input.eventDate,
      eventTime: input.eventTime,
      mealType: input.mealType,
      serviceType: input.serviceType,
      deliveryAddress: input.deliveryAddress,
      menuItems: input.menuItems,
      notes: input.notes,
      status: 'pending',
      quoteCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    return new Request(data);
  }

  /**
   * Serialize Request to JSON string
   * Requirement 13.1: Include all required fields in a consistent format
   * Requirement 13.3: Produce valid JSON that can be parsed by standard JSON parsers
   */
  toJSON(): string {
    const obj: IRequest = {
      requestId: this.requestId,
      customerId: this.customerId,
      customerName: this.customerName,
      eventDate: this.eventDate,
      eventTime: this.eventTime,
      mealType: this.mealType,
      serviceType: this.serviceType,
      deliveryAddress: this.deliveryAddress,
      menuItems: this.menuItems,
      notes: this.notes,
      status: this.status,
      quoteCount: this.quoteCount,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
    return JSON.stringify(obj);
  }

  /**
   * Deserialize Request from JSON string
   * Requirement 13.2: Reconstruct the request object with all original data intact
   */
  static fromJSON(json: string): Request {
    const parsed = JSON.parse(json);
    const validated = RequestSchema.parse(parsed);
    return new Request(validated);
  }

  /**
   * Convert to plain object (for DynamoDB storage)
   */
  toObject(): IRequest {
    return {
      requestId: this.requestId,
      customerId: this.customerId,
      customerName: this.customerName,
      eventDate: this.eventDate,
      eventTime: this.eventTime,
      mealType: this.mealType,
      serviceType: this.serviceType,
      deliveryAddress: this.deliveryAddress,
      menuItems: this.menuItems,
      notes: this.notes,
      status: this.status,
      quoteCount: this.quoteCount,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Validate a Request object against the schema
   */
  static validate(data: unknown): IRequest {
    return RequestSchema.parse(data);
  }
}
