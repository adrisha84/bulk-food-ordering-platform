/**
 * User Model with Serialization
 */

import { v4 as uuidv4 } from 'uuid';
import { UserSchema, RestaurantUserSchema } from './schemas';
import type { User as IUser, RestaurantUser as IRestaurantUser, UserRole } from './types';

/**
 * Input for creating a new Customer
 */
export interface CreateCustomerInput {
  email: string;
  name: string;
  phoneNumber: string;
  address?: string;
}

/**
 * Input for creating a new Restaurant
 */
export interface CreateRestaurantInput {
  email: string;
  name: string;
  phoneNumber: string;
  address: string;
  restaurantName: string;
  ownerName: string;
  cuisineTypes: string[];
}

/**
 * User class with serialization support
 */
export class User implements IUser {
  readonly userId: string;
  readonly email: string;
  readonly role: UserRole;
  readonly name: string;
  readonly phoneNumber: string;
  readonly address?: string;
  readonly isApproved: boolean;
  readonly isEmailVerified: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(data: IUser) {
    this.userId = data.userId;
    this.email = data.email;
    this.role = data.role;
    this.name = data.name;
    this.phoneNumber = data.phoneNumber;
    this.address = data.address;
    this.isApproved = data.isApproved;
    this.isEmailVerified = data.isEmailVerified;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }


  /**
   * Create a new Customer user
   */
  static createCustomer(input: CreateCustomerInput): User {
    const now = new Date().toISOString();
    const data: IUser = {
      userId: uuidv4(),
      email: input.email,
      role: 'customer',
      name: input.name,
      phoneNumber: input.phoneNumber,
      address: input.address,
      isApproved: true, // Customers are auto-approved
      isEmailVerified: false,
      createdAt: now,
      updatedAt: now,
    };

    return new User(data);
  }

  /**
   * Serialize User to JSON string
   */
  toJSON(): string {
    const obj: IUser = {
      userId: this.userId,
      email: this.email,
      role: this.role,
      name: this.name,
      phoneNumber: this.phoneNumber,
      address: this.address,
      isApproved: this.isApproved,
      isEmailVerified: this.isEmailVerified,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
    return JSON.stringify(obj);
  }

  /**
   * Deserialize User from JSON string
   */
  static fromJSON(json: string): User {
    const parsed = JSON.parse(json);
    const validated = UserSchema.parse(parsed);
    return new User(validated);
  }

  /**
   * Convert to plain object (for DynamoDB storage)
   */
  toObject(): IUser {
    return {
      userId: this.userId,
      email: this.email,
      role: this.role,
      name: this.name,
      phoneNumber: this.phoneNumber,
      address: this.address,
      isApproved: this.isApproved,
      isEmailVerified: this.isEmailVerified,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Validate a User object against the schema
   */
  static validate(data: unknown): IUser {
    return UserSchema.parse(data);
  }
}

/**
 * RestaurantUser class with serialization support
 */
export class RestaurantUser implements IRestaurantUser {
  readonly userId: string;
  readonly email: string;
  readonly role: 'restaurant';
  readonly name: string;
  readonly phoneNumber: string;
  readonly address?: string;
  readonly isApproved: boolean;
  readonly isEmailVerified: boolean;
  readonly restaurantName: string;
  readonly ownerName: string;
  readonly cuisineTypes: string[];
  readonly rating?: number;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(data: IRestaurantUser) {
    this.userId = data.userId;
    this.email = data.email;
    this.role = data.role;
    this.name = data.name;
    this.phoneNumber = data.phoneNumber;
    this.address = data.address;
    this.isApproved = data.isApproved;
    this.isEmailVerified = data.isEmailVerified;
    this.restaurantName = data.restaurantName;
    this.ownerName = data.ownerName;
    this.cuisineTypes = data.cuisineTypes;
    this.rating = data.rating;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }

  /**
   * Create a new Restaurant user
   * Requirement 2.1: Restaurant accounts are pending admin approval
   */
  static create(input: CreateRestaurantInput): RestaurantUser {
    const now = new Date().toISOString();
    const data: IRestaurantUser = {
      userId: uuidv4(),
      email: input.email,
      role: 'restaurant',
      name: input.name,
      phoneNumber: input.phoneNumber,
      address: input.address,
      isApproved: false, // Restaurants require admin approval
      isEmailVerified: false,
      restaurantName: input.restaurantName,
      ownerName: input.ownerName,
      cuisineTypes: input.cuisineTypes,
      createdAt: now,
      updatedAt: now,
    };

    return new RestaurantUser(data);
  }

  /**
   * Serialize RestaurantUser to JSON string
   */
  toJSON(): string {
    const obj: IRestaurantUser = {
      userId: this.userId,
      email: this.email,
      role: this.role,
      name: this.name,
      phoneNumber: this.phoneNumber,
      address: this.address,
      isApproved: this.isApproved,
      isEmailVerified: this.isEmailVerified,
      restaurantName: this.restaurantName,
      ownerName: this.ownerName,
      cuisineTypes: this.cuisineTypes,
      rating: this.rating,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
    return JSON.stringify(obj);
  }

  /**
   * Deserialize RestaurantUser from JSON string
   */
  static fromJSON(json: string): RestaurantUser {
    const parsed = JSON.parse(json);
    const validated = RestaurantUserSchema.parse(parsed);
    return new RestaurantUser(validated);
  }

  /**
   * Convert to plain object (for DynamoDB storage)
   */
  toObject(): IRestaurantUser {
    return {
      userId: this.userId,
      email: this.email,
      role: this.role,
      name: this.name,
      phoneNumber: this.phoneNumber,
      address: this.address,
      isApproved: this.isApproved,
      isEmailVerified: this.isEmailVerified,
      restaurantName: this.restaurantName,
      ownerName: this.ownerName,
      cuisineTypes: this.cuisineTypes,
      rating: this.rating,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Validate a RestaurantUser object against the schema
   */
  static validate(data: unknown): IRestaurantUser {
    return RestaurantUserSchema.parse(data);
  }
}
