/**
 * Order Service
 * Requirements: 8.1, 8.4
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { Order, CreateOrderInput } from '../models/Order';
import type { Order as IOrder, OrderStatus } from '../models/types';

/**
 * Order service error
 */
export class OrderServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'OrderServiceError';
  }
}

/**
 * Order Service
 * Handles CRUD operations for orders
 */
export class OrderService {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(config?: {
    region?: string;
    tableName?: string;
  }) {
    const client = new DynamoDBClient({
      region: config?.region || process.env.AWS_REGION || 'us-east-1',
      maxAttempts: 3,
    });

    this.docClient = DynamoDBDocumentClient.from(client, {
      marshallOptions: {
        removeUndefinedValues: true,
      },
    });

    this.tableName = config?.tableName || process.env.ORDERS_TABLE || 'Orders';
  }


  /**
   * Create a new order (called from acceptQuote)
   * Requirement 8.1
   */
  async createOrder(input: CreateOrderInput): Promise<Order> {
    const order = Order.create(input);

    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: order.toObject(),
        ConditionExpression: 'attribute_not_exists(orderId)',
      })
    );

    return order;
  }

  /**
   * Get an order by ID
   */
  async getOrder(orderId: string): Promise<Order | null> {
    const result = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { orderId },
      })
    );

    if (!result.Item) {
      return null;
    }

    return new Order(result.Item as IOrder);
  }

  /**
   * Get all orders for a customer
   * Requirement 8.4
   */
  async getCustomerOrders(customerId: string): Promise<Order[]> {
    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'customer-index',
        KeyConditionExpression: 'customerId = :customerId',
        ExpressionAttributeValues: {
          ':customerId': customerId,
        },
        ScanIndexForward: false,
      })
    );

    return (result.Items || []).map((item) => new Order(item as IOrder));
  }

  /**
   * Get all orders for a restaurant
   * Requirement 8.4
   */
  async getRestaurantOrders(restaurantId: string): Promise<Order[]> {
    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'restaurant-index',
        KeyConditionExpression: 'restaurantId = :restaurantId',
        ExpressionAttributeValues: {
          ':restaurantId': restaurantId,
        },
        ScanIndexForward: false,
      })
    );

    return (result.Items || []).map((item) => new Order(item as IOrder));
  }

  /**
   * Update order status
   */
  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
    const result = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { orderId },
        UpdateExpression: 'SET #status = :status, updatedAt = :updatedAt',
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: {
          ':status': status,
          ':updatedAt': new Date().toISOString(),
        },
        ReturnValues: 'ALL_NEW',
      })
    );

    if (!result.Attributes) {
      throw new OrderServiceError('Order not found', 'NOT_FOUND', 404);
    }

    return new Order(result.Attributes as IOrder);
  }
}
