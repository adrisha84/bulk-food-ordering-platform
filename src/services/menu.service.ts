/**
 * Menu Service
 * Requirements: 12.1, 12.2, 12.3
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand,
  ScanCommand,
} from '@aws-sdk/lib-dynamodb';
import { MenuItem, CreateMenuItemInput } from '../models/MenuItem';
import { sanitizeObject, ValidationError } from '../utils/sanitization';
import type { MenuItem as IMenuItem, TraySizeConfig } from '../models/types';

/**
 * Menu filters for querying
 */
export interface MenuFilters {
  category?: string;
  isActive?: boolean;
  search?: string;
}

/**
 * Update menu item input
 */
export interface UpdateMenuItemInput {
  name?: string;
  category?: string;
  description?: string;
  traySizes?: TraySizeConfig[];
}

/**
 * Menu service error
 */
export class MenuServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'MenuServiceError';
  }
}


/**
 * Menu Service
 * Handles CRUD operations for menu items
 */
export class MenuService {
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

    this.tableName = config?.tableName || process.env.MENU_ITEMS_TABLE || 'MenuItems';
  }

  /**
   * Create a new menu item
   * Requirement 12.1: Store item with name, category, and default tray sizes
   */
  async createMenuItem(input: CreateMenuItemInput): Promise<MenuItem> {
    // Sanitize input
    const sanitizeResult = sanitizeObject(input as unknown as Record<string, unknown>);
    if (sanitizeResult.threats.length > 0) {
      throw new ValidationError(
        `Potentially malicious content detected: ${sanitizeResult.threats.join(', ')}`,
        'input',
        'MALICIOUS_INPUT'
      );
    }
    const sanitizedInput = sanitizeResult.value as unknown as CreateMenuItemInput;

    const menuItem = MenuItem.create(sanitizedInput);

    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: menuItem.toObject(),
        ConditionExpression: 'attribute_not_exists(itemId)',
      })
    );

    return menuItem;
  }

  /**
   * Get a menu item by ID
   */
  async getMenuItem(itemId: string): Promise<MenuItem | null> {
    const result = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { itemId },
      })
    );

    if (!result.Item) {
      return null;
    }

    return new MenuItem(result.Item as IMenuItem);
  }


  /**
   * Get all menu items with optional filters
   * Requirement 12.2: Populate item dropdown with all active menu items
   */
  async getMenuItems(filters?: MenuFilters): Promise<MenuItem[]> {
    // If filtering by category, use the GSI
    if (filters?.category) {
      const result = await this.docClient.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: 'category-index',
          KeyConditionExpression: 'category = :category',
          FilterExpression: filters.isActive !== undefined ? 'isActive = :isActive' : undefined,
          ExpressionAttributeValues: {
            ':category': filters.category,
            ...(filters.isActive !== undefined && { ':isActive': filters.isActive }),
          },
        })
      );

      return (result.Items || []).map((item) => new MenuItem(item as IMenuItem));
    }

    // Otherwise, scan the table
    let filterExpression = '';
    const expressionAttributeValues: Record<string, unknown> = {};

    if (filters?.isActive !== undefined) {
      filterExpression = 'isActive = :isActive';
      expressionAttributeValues[':isActive'] = filters.isActive;
    }

    const result = await this.docClient.send(
      new ScanCommand({
        TableName: this.tableName,
        FilterExpression: filterExpression || undefined,
        ExpressionAttributeValues: Object.keys(expressionAttributeValues).length > 0
          ? expressionAttributeValues
          : undefined,
      })
    );

    let items = (result.Items || []).map((item) => new MenuItem(item as IMenuItem));

    // Filter by search term if provided
    if (filters?.search) {
      const searchLower = filters.search.toLowerCase();
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(searchLower) ||
          item.category.toLowerCase().includes(searchLower) ||
          item.description?.toLowerCase().includes(searchLower)
      );
    }

    return items;
  }

  /**
   * Update a menu item
   */
  async updateMenuItem(itemId: string, input: UpdateMenuItemInput): Promise<MenuItem> {
    // Sanitize input
    const sanitizeResult = sanitizeObject(input as unknown as Record<string, unknown>);
    if (sanitizeResult.threats.length > 0) {
      throw new ValidationError(
        `Potentially malicious content detected: ${sanitizeResult.threats.join(', ')}`,
        'input',
        'MALICIOUS_INPUT'
      );
    }
    const sanitizedInput = sanitizeResult.value as unknown as UpdateMenuItemInput;

    const updateExpressions: string[] = ['updatedAt = :updatedAt'];
    const expressionAttributeValues: Record<string, unknown> = {
      ':updatedAt': new Date().toISOString(),
    };

    if (sanitizedInput.name) {
      updateExpressions.push('#name = :name');
      expressionAttributeValues[':name'] = sanitizedInput.name;
    }

    if (sanitizedInput.category) {
      updateExpressions.push('category = :category');
      expressionAttributeValues[':category'] = sanitizedInput.category;
    }

    if (sanitizedInput.description !== undefined) {
      updateExpressions.push('description = :description');
      expressionAttributeValues[':description'] = sanitizedInput.description;
    }

    if (sanitizedInput.traySizes) {
      updateExpressions.push('traySizes = :traySizes');
      expressionAttributeValues[':traySizes'] = sanitizedInput.traySizes;
    }

    const result = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { itemId },
        UpdateExpression: `SET ${updateExpressions.join(', ')}`,
        ExpressionAttributeNames: sanitizedInput.name ? { '#name': 'name' } : undefined,
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: 'ALL_NEW',
      })
    );

    if (!result.Attributes) {
      throw new MenuServiceError('Menu item not found', 'NOT_FOUND', 404);
    }

    return new MenuItem(result.Attributes as IMenuItem);
  }

  /**
   * Deactivate a menu item
   * Requirement 12.3: Exclude item from future request forms while preserving historical data
   */
  async deactivateMenuItem(itemId: string): Promise<MenuItem> {
    const result = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { itemId },
        UpdateExpression: 'SET isActive = :isActive, updatedAt = :updatedAt',
        ExpressionAttributeValues: {
          ':isActive': false,
          ':updatedAt': new Date().toISOString(),
        },
        ReturnValues: 'ALL_NEW',
      })
    );

    if (!result.Attributes) {
      throw new MenuServiceError('Menu item not found', 'NOT_FOUND', 404);
    }

    return new MenuItem(result.Attributes as IMenuItem);
  }
}
