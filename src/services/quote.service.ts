/**
 * Quote Service
 * Requirements: 6.1, 6.2, 6.3, 6.5, 6.6, 7.2, 7.3
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { Quote, CreateQuoteInput } from '../models/Quote';
import { Order, CreateOrderInput } from '../models/Order';
import { sanitizeObject, ValidationError } from '../utils/sanitization';
import type { Quote as IQuote, QuoteStatus, ItemPrice, Request as IRequest } from '../models/types';

/**
 * Quote filters for querying
 */
export interface QuoteFilters {
  status?: QuoteStatus;
  minRating?: number;
  sortByPrice?: 'asc' | 'desc';
}

/**
 * Update quote input
 */
export interface UpdateQuoteInput {
  itemPrices?: ItemPrice[];
  deliveryCharge?: number;
  preparationTime?: number;
  comments?: string;
}

/**
 * Quote service error
 */
export class QuoteServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'QuoteServiceError';
  }
}


/**
 * Quote Service
 * Handles CRUD operations for restaurant quotes
 */
export class QuoteService {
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

    this.tableName = config?.tableName || process.env.QUOTES_TABLE || 'Quotes';
  }

  /**
   * Submit a new quote or update existing one
   * Requirements 6.1, 6.2, 6.3, 6.5, 6.6
   */
  async submitQuote(input: CreateQuoteInput): Promise<Quote> {
    // Sanitize input
    const sanitizeResult = sanitizeObject(input as unknown as Record<string, unknown>);
    if (sanitizeResult.threats.length > 0) {
      throw new ValidationError(
        `Potentially malicious content detected: ${sanitizeResult.threats.join(', ')}`,
        'input',
        'MALICIOUS_INPUT'
      );
    }
    const sanitizedInput = sanitizeResult.value as unknown as CreateQuoteInput;

    // Check for existing quote from same restaurant for same request (Requirement 6.5)
    const existingQuote = await this.getQuoteByRestaurantAndRequest(
      sanitizedInput.restaurantId,
      sanitizedInput.requestId
    );

    if (existingQuote) {
      // Update existing quote instead of creating duplicate
      return this.updateQuote(existingQuote.quoteId, {
        itemPrices: sanitizedInput.itemPrices,
        deliveryCharge: sanitizedInput.deliveryCharge,
        preparationTime: sanitizedInput.preparationTime,
        comments: sanitizedInput.comments,
      });
    }

    // Create new quote (validates prices and calculates totals)
    const quote = Quote.create(sanitizedInput);

    // Persist to DynamoDB (Requirement 6.3)
    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: quote.toObject(),
        ConditionExpression: 'attribute_not_exists(quoteId)',
      })
    );

    return quote;
  }


  /**
   * Get a quote by ID
   */
  async getQuote(quoteId: string): Promise<Quote | null> {
    const result = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { quoteId },
      })
    );

    if (!result.Item) {
      return null;
    }

    return new Quote(result.Item as IQuote);
  }

  /**
   * Get quote by restaurant and request (for upsert logic)
   * Requirement 6.5
   */
  async getQuoteByRestaurantAndRequest(
    restaurantId: string,
    requestId: string
  ): Promise<Quote | null> {
    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'restaurant-index',
        KeyConditionExpression: 'restaurantId = :restaurantId',
        FilterExpression: 'requestId = :requestId',
        ExpressionAttributeValues: {
          ':restaurantId': restaurantId,
          ':requestId': requestId,
        },
        Limit: 1,
      })
    );

    if (!result.Items || result.Items.length === 0) {
      return null;
    }

    return new Quote(result.Items[0] as IQuote);
  }

  /**
   * Get all quotes for a request
   * Requirements 7.1, 7.2, 7.3
   */
  async getQuotesForRequest(
    requestId: string,
    filters?: QuoteFilters
  ): Promise<Quote[]> {
    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'request-index',
        KeyConditionExpression: 'requestId = :requestId',
        FilterExpression: filters?.status ? '#status = :status' : undefined,
        ExpressionAttributeValues: {
          ':requestId': requestId,
          ...(filters?.status && { ':status': filters.status }),
        },
        ExpressionAttributeNames: filters?.status ? { '#status': 'status' } : undefined,
      })
    );

    let quotes = (result.Items || []).map((item) => new Quote(item as IQuote));

    // Sort by price (Requirement 7.2)
    if (filters?.sortByPrice) {
      quotes = quotes.sort((a, b) => {
        return filters.sortByPrice === 'asc'
          ? a.totalAmount - b.totalAmount
          : b.totalAmount - a.totalAmount;
      });
    }

    return quotes;
  }


  /**
   * Get all quotes for a restaurant
   */
  async getRestaurantQuotes(
    restaurantId: string,
    filters?: QuoteFilters
  ): Promise<Quote[]> {
    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'restaurant-index',
        KeyConditionExpression: 'restaurantId = :restaurantId',
        FilterExpression: filters?.status ? '#status = :status' : undefined,
        ExpressionAttributeValues: {
          ':restaurantId': restaurantId,
          ...(filters?.status && { ':status': filters.status }),
        },
        ExpressionAttributeNames: filters?.status ? { '#status': 'status' } : undefined,
        ScanIndexForward: false,
      })
    );

    return (result.Items || []).map((item) => new Quote(item as IQuote));
  }

  /**
   * Update a quote
   */
  async updateQuote(quoteId: string, input: UpdateQuoteInput): Promise<Quote> {
    // Sanitize input
    const sanitizeResult = sanitizeObject(input as unknown as Record<string, unknown>);
    if (sanitizeResult.threats.length > 0) {
      throw new ValidationError(
        `Potentially malicious content detected: ${sanitizeResult.threats.join(', ')}`,
        'input',
        'MALICIOUS_INPUT'
      );
    }
    const sanitizedInput = sanitizeResult.value as unknown as UpdateQuoteInput;

    // Build update expression
    const updateExpressions: string[] = ['updatedAt = :updatedAt'];
    const expressionAttributeValues: Record<string, unknown> = {
      ':updatedAt': new Date().toISOString(),
    };

    if (sanitizedInput.itemPrices) {
      // Validate prices (Requirement 6.6)
      for (const item of sanitizedInput.itemPrices) {
        if (item.unitPrice < 0 || item.totalPrice < 0) {
          throw new ValidationError(
            'Price values cannot be negative',
            'itemPrices',
            'INVALID_PRICE'
          );
        }
      }

      // Recalculate totals
      const subtotal = Quote.calculateSubtotal(sanitizedInput.itemPrices);
      const deliveryCharge = sanitizedInput.deliveryCharge ?? 0;
      const totalAmount = Quote.calculateTotal(subtotal, deliveryCharge);

      updateExpressions.push('itemPrices = :itemPrices');
      updateExpressions.push('subtotal = :subtotal');
      updateExpressions.push('totalAmount = :totalAmount');
      expressionAttributeValues[':itemPrices'] = sanitizedInput.itemPrices;
      expressionAttributeValues[':subtotal'] = subtotal;
      expressionAttributeValues[':totalAmount'] = totalAmount;
    }

    if (sanitizedInput.deliveryCharge !== undefined) {
      updateExpressions.push('deliveryCharge = :deliveryCharge');
      expressionAttributeValues[':deliveryCharge'] = sanitizedInput.deliveryCharge;
    }

    if (sanitizedInput.preparationTime !== undefined) {
      updateExpressions.push('preparationTime = :preparationTime');
      expressionAttributeValues[':preparationTime'] = sanitizedInput.preparationTime;
    }

    if (sanitizedInput.comments !== undefined) {
      updateExpressions.push('comments = :comments');
      expressionAttributeValues[':comments'] = sanitizedInput.comments;
    }

    const result = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { quoteId },
        UpdateExpression: `SET ${updateExpressions.join(', ')}`,
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: 'ALL_NEW',
      })
    );

    if (!result.Attributes) {
      throw new QuoteServiceError('Quote not found', 'NOT_FOUND', 404);
    }

    return new Quote(result.Attributes as IQuote);
  }


  /**
   * Update quote status
   */
  async updateStatus(quoteId: string, status: QuoteStatus): Promise<Quote> {
    const result = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { quoteId },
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
      throw new QuoteServiceError('Quote not found', 'NOT_FOUND', 404);
    }

    return new Quote(result.Attributes as IQuote);
  }

  /**
   * Reject all pending quotes for a request except the accepted one
   * Requirement 8.3
   */
  async rejectOtherQuotes(requestId: string, acceptedQuoteId: string): Promise<void> {
    // Get all pending quotes for the request
    const quotes = await this.getQuotesForRequest(requestId, { status: 'pending' });

    // Reject all except the accepted one
    const rejectPromises = quotes
      .filter((q) => q.quoteId !== acceptedQuoteId)
      .map((q) => this.updateStatus(q.quoteId, 'rejected'));

    await Promise.all(rejectPromises);
  }

  /**
   * Accept a quote and create an order
   * Requirements 8.1, 8.3, 8.4
   */
  async acceptQuote(
    quoteId: string,
    customerId: string,
    request: IRequest
  ): Promise<{ order: Order; quote: Quote }> {
    // Get the quote
    const quote = await this.getQuote(quoteId);
    if (!quote) {
      throw new QuoteServiceError('Quote not found', 'NOT_FOUND', 404);
    }

    // Verify the quote is for the customer's request
    if (quote.requestId !== request.requestId) {
      throw new QuoteServiceError('Quote does not match request', 'INVALID_QUOTE', 400);
    }

    // Verify the quote is still pending
    if (quote.status !== 'pending') {
      throw new QuoteServiceError(
        `Quote cannot be accepted (status: ${quote.status})`,
        'INVALID_STATUS',
        400
      );
    }

    // Create order from quote (Requirement 8.1)
    const orderInput: CreateOrderInput = {
      requestId: quote.requestId,
      quoteId: quote.quoteId,
      customerId: customerId,
      restaurantId: quote.restaurantId,
      customerName: request.customerName,
      restaurantName: quote.restaurantName,
      eventDate: request.eventDate,
      eventTime: request.eventTime,
      serviceType: request.serviceType,
      deliveryAddress: request.deliveryAddress,
      items: quote.itemPrices,
      subtotal: quote.subtotal,
      deliveryCharge: quote.deliveryCharge,
      totalAmount: quote.totalAmount,
    };

    const order = Order.create(orderInput);

    // Update quote status to accepted
    const acceptedQuote = await this.updateStatus(quoteId, 'accepted');

    // Reject all other pending quotes (Requirement 8.3)
    await this.rejectOtherQuotes(quote.requestId, quoteId);

    return { order, quote: acceptedQuote };
  }
}
