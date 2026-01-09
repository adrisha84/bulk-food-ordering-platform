/**
 * Request Service
 * Requirements: 3.1, 3.2, 3.3, 3.5, 3.6, 4.2, 4.3, 5.1, 5.2, 5.3
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { Request, CreateRequestInput } from '../models/Request';
import { sanitizeObject, ValidationError } from '../utils/sanitization';
import type {
  Request as IRequest,
  RequestStatus,
  MealType,
  ServiceType,
} from '../models/types';

/**
 * Request filters for querying
 */
export interface RequestFilters {
  status?: RequestStatus;
  dateFrom?: string;
  dateTo?: string;
  mealType?: MealType;
  serviceType?: ServiceType;
  location?: string;
}

/**
 * Update request input
 */
export interface UpdateRequestInput {
  eventDate?: string;
  eventTime?: string;
  mealType?: MealType;
  serviceType?: ServiceType;
  deliveryAddress?: string;
  notes?: string;
}


/**
 * Request service error
 */
export class RequestServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'RequestServiceError';
  }
}

/**
 * Request Service
 * Handles CRUD operations for food order requests
 */
export class RequestService {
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

    this.tableName = config?.tableName || process.env.REQUESTS_TABLE || 'Requests';
  }

  /**
   * Create a new request
   * Requirements 3.1, 3.2, 3.3, 3.5, 3.6
   */
  async createRequest(input: CreateRequestInput): Promise<Request> {
    // Sanitize input - cast through unknown for type safety
    const sanitizeResult = sanitizeObject(input as unknown as Record<string, unknown>);
    if (sanitizeResult.threats.length > 0) {
      throw new ValidationError(
        `Potentially malicious content detected: ${sanitizeResult.threats.join(', ')}`,
        'input',
        'MALICIOUS_INPUT'
      );
    }
    const sanitizedInput = sanitizeResult.value as unknown as CreateRequestInput;

    // Create request (validates delivery address and date)
    const request = Request.create(sanitizedInput);

    // Persist to DynamoDB (Requirement 3.6)
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: request.toObject(),
        ConditionExpression: 'attribute_not_exists(requestId)',
      })
    );

    return request;
  }


  /**
   * Get a request by ID
   * Requirements 4.2, 5.2
   */
  async getRequest(requestId: string): Promise<Request | null> {
    const result = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { requestId },
      })
    );

    if (!result.Item) {
      return null;
    }

    return new Request(result.Item as IRequest);
  }

  /**
   * Get all requests for a customer
   * Requirements 4.1, 4.2, 4.3
   */
  async getCustomerRequests(
    customerId: string,
    filters?: RequestFilters
  ): Promise<Request[]> {
    let filterExpression = '';
    const expressionAttributeValues: Record<string, unknown> = {
      ':customerId': customerId,
    };
    const expressionAttributeNames: Record<string, string> = {};

    // Build filter expression for status (Requirement 4.3)
    if (filters?.status) {
      filterExpression += '#status = :status';
      expressionAttributeValues[':status'] = filters.status;
      expressionAttributeNames['#status'] = 'status';
    }

    // Build filter for date range
    if (filters?.dateFrom) {
      if (filterExpression) filterExpression += ' AND ';
      filterExpression += 'eventDate >= :dateFrom';
      expressionAttributeValues[':dateFrom'] = filters.dateFrom;
    }

    if (filters?.dateTo) {
      if (filterExpression) filterExpression += ' AND ';
      filterExpression += 'eventDate <= :dateTo';
      expressionAttributeValues[':dateTo'] = filters.dateTo;
    }

    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'customer-index',
        KeyConditionExpression: 'customerId = :customerId',
        FilterExpression: filterExpression || undefined,
        ExpressionAttributeValues: expressionAttributeValues,
        ExpressionAttributeNames: Object.keys(expressionAttributeNames).length > 0
          ? expressionAttributeNames
          : undefined,
        ScanIndexForward: false, // Most recent first
      })
    );

    return (result.Items || []).map((item) => new Request(item as IRequest));
  }


  /**
   * Get all pending requests for restaurants
   * Requirements 5.1, 5.2, 5.3
   */
  async getRestaurantRequests(filters?: RequestFilters): Promise<Request[]> {
    let filterExpression = '#status = :pendingStatus';
    const expressionAttributeValues: Record<string, unknown> = {
      ':pendingStatus': 'pending',
    };
    const expressionAttributeNames: Record<string, string> = {
      '#status': 'status',
    };

    // Filter by date (Requirement 5.3)
    if (filters?.dateFrom) {
      filterExpression += ' AND eventDate >= :dateFrom';
      expressionAttributeValues[':dateFrom'] = filters.dateFrom;
    }

    if (filters?.dateTo) {
      filterExpression += ' AND eventDate <= :dateTo';
      expressionAttributeValues[':dateTo'] = filters.dateTo;
    }

    // Filter by meal type (Requirement 5.3)
    if (filters?.mealType) {
      filterExpression += ' AND mealType = :mealType';
      expressionAttributeValues[':mealType'] = filters.mealType;
    }

    // Filter by service type
    if (filters?.serviceType) {
      filterExpression += ' AND serviceType = :serviceType';
      expressionAttributeValues[':serviceType'] = filters.serviceType;
    }

    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'status-index',
        KeyConditionExpression: '#status = :pendingStatus',
        FilterExpression: filterExpression !== '#status = :pendingStatus'
          ? filterExpression.replace('#status = :pendingStatus AND ', '')
          : undefined,
        ExpressionAttributeValues: expressionAttributeValues,
        ExpressionAttributeNames: expressionAttributeNames,
        ScanIndexForward: true, // Earliest events first
      })
    );

    return (result.Items || []).map((item) => new Request(item as IRequest));
  }


  /**
   * Update a request
   */
  async updateRequest(
    requestId: string,
    customerId: string,
    input: UpdateRequestInput
  ): Promise<Request> {
    // Sanitize input - cast through unknown for type safety
    const sanitizeResult = sanitizeObject(input as unknown as Record<string, unknown>);
    if (sanitizeResult.threats.length > 0) {
      throw new ValidationError(
        `Potentially malicious content detected: ${sanitizeResult.threats.join(', ')}`,
        'input',
        'MALICIOUS_INPUT'
      );
    }
    const sanitizedInput = sanitizeResult.value as unknown as UpdateRequestInput;

    // Validate delivery address if service type is delivery
    if (
      sanitizedInput.serviceType === 'delivery' &&
      !sanitizedInput.deliveryAddress
    ) {
      // Get existing request to check current delivery address
      const existing = await this.getRequest(requestId);
      if (!existing?.deliveryAddress) {
        throw new ValidationError(
          'Delivery address is required for delivery service type',
          'deliveryAddress',
          'REQUIRED_FIELD'
        );
      }
    }

    // Validate event date is not in the past
    if (sanitizedInput.eventDate && sanitizedInput.eventTime) {
      const eventDateTime = new Date(
        `${sanitizedInput.eventDate}T${sanitizedInput.eventTime}`
      );
      if (eventDateTime < new Date()) {
        throw new ValidationError(
          'Event date cannot be in the past',
          'eventDate',
          'INVALID_DATE'
        );
      }
    }

    // Build update expression
    const updateExpressions: string[] = ['updatedAt = :updatedAt'];
    const expressionAttributeValues: Record<string, unknown> = {
      ':updatedAt': new Date().toISOString(),
      ':customerId': customerId,
    };

    if (sanitizedInput.eventDate) {
      updateExpressions.push('eventDate = :eventDate');
      expressionAttributeValues[':eventDate'] = sanitizedInput.eventDate;
    }

    if (sanitizedInput.eventTime) {
      updateExpressions.push('eventTime = :eventTime');
      expressionAttributeValues[':eventTime'] = sanitizedInput.eventTime;
    }

    if (sanitizedInput.mealType) {
      updateExpressions.push('mealType = :mealType');
      expressionAttributeValues[':mealType'] = sanitizedInput.mealType;
    }

    if (sanitizedInput.serviceType) {
      updateExpressions.push('serviceType = :serviceType');
      expressionAttributeValues[':serviceType'] = sanitizedInput.serviceType;
    }

    if (sanitizedInput.deliveryAddress !== undefined) {
      updateExpressions.push('deliveryAddress = :deliveryAddress');
      expressionAttributeValues[':deliveryAddress'] = sanitizedInput.deliveryAddress;
    }

    if (sanitizedInput.notes !== undefined) {
      updateExpressions.push('notes = :notes');
      expressionAttributeValues[':notes'] = sanitizedInput.notes;
    }

    const result = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { requestId },
        UpdateExpression: `SET ${updateExpressions.join(', ')}`,
        ConditionExpression: 'customerId = :customerId',
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: 'ALL_NEW',
      })
    );

    if (!result.Attributes) {
      throw new RequestServiceError(
        'Request not found or unauthorized',
        'NOT_FOUND',
        404
      );
    }

    return new Request(result.Attributes as IRequest);
  }


  /**
   * Cancel a request
   */
  async cancelRequest(requestId: string, customerId: string): Promise<void> {
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { requestId },
        UpdateExpression: 'SET #status = :cancelled, updatedAt = :updatedAt',
        ConditionExpression: 'customerId = :customerId AND #status = :pending',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':cancelled': 'cancelled',
          ':pending': 'pending',
          ':customerId': customerId,
          ':updatedAt': new Date().toISOString(),
        },
        ReturnValues: 'NONE',
      })
    );
  }

  /**
   * Update request status (internal use)
   */
  async updateStatus(
    requestId: string,
    status: RequestStatus
  ): Promise<Request> {
    const result = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { requestId },
        UpdateExpression: 'SET #status = :status, updatedAt = :updatedAt',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':status': status,
          ':updatedAt': new Date().toISOString(),
        },
        ReturnValues: 'ALL_NEW',
      })
    );

    if (!result.Attributes) {
      throw new RequestServiceError(
        'Request not found',
        'NOT_FOUND',
        404
      );
    }

    return new Request(result.Attributes as IRequest);
  }

  /**
   * Increment quote count for a request
   */
  async incrementQuoteCount(requestId: string): Promise<void> {
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { requestId },
        UpdateExpression: 'SET quoteCount = quoteCount + :inc, #status = :quoted, updatedAt = :updatedAt',
        ExpressionAttributeNames: {
          '#status': 'status',
        },
        ExpressionAttributeValues: {
          ':inc': 1,
          ':quoted': 'quoted',
          ':updatedAt': new Date().toISOString(),
        },
      })
    );
  }
}
