/**
 * Quote Lambda Handlers
 * Requirements: 6.1, 6.3, 7.1, 8.1
 */

import type { APIGatewayProxyResult } from 'aws-lambda';
import { QuoteService, QuoteServiceError } from '../services/quote.service';
import { RequestService } from '../services/request.service';
import { OrderService } from '../services/order.service';
import { withAuth, withCustomerRole, withRestaurantRole, AuthenticatedEvent } from '../middleware/auth.middleware';
import { ValidationError } from '../utils/sanitization';

const quoteService = new QuoteService();
const requestService = new RequestService();
const orderService = new OrderService();

function response(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(body),
  };
}

function handleError(error: unknown): APIGatewayProxyResult {
  if (error instanceof QuoteServiceError) {
    return response(error.statusCode, { error: { code: error.code, message: error.message } });
  }
  if (error instanceof ValidationError) {
    return response(400, { error: { code: error.code, message: error.message, field: error.field } });
  }
  return response(500, { error: { code: 'INTERNAL_ERROR', message: 'An error occurred' } });
}

/**
 * POST /quotes - Submit a quote (restaurant only)
 */
export const submitQuote = withRestaurantRole(async (event: AuthenticatedEvent) => {
  try {
    const body = JSON.parse(event.body || '{}');
    const quote = await quoteService.submitQuote({
      ...body,
      restaurantId: event.user!.userId,
      restaurantName: body.restaurantName || 'Restaurant',
    });

    // Increment quote count on request
    await requestService.incrementQuoteCount(quote.requestId);

    return response(201, quote.toObject());
  } catch (error) {
    return handleError(error);
  }
});


/**
 * GET /quotes - Get quotes
 */
export const getQuotes = withAuth(async (event: AuthenticatedEvent) => {
  try {
    const user = event.user!;
    const requestId = event.queryStringParameters?.requestId;
    const filters = event.queryStringParameters || {};

    if (requestId) {
      const quotes = await quoteService.getQuotesForRequest(requestId, filters as any);
      return response(200, quotes.map((q) => q.toObject()));
    }

    if (user.role === 'restaurant') {
      const quotes = await quoteService.getRestaurantQuotes(user.userId, filters as any);
      return response(200, quotes.map((q) => q.toObject()));
    }

    return response(400, { error: { code: 'MISSING_PARAM', message: 'requestId is required for customers' } });
  } catch (error) {
    return handleError(error);
  }
});

/**
 * GET /quotes/{id} - Get a single quote
 */
export const getQuote = withAuth(async (event: AuthenticatedEvent) => {
  try {
    const quoteId = event.pathParameters?.id;
    if (!quoteId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Quote ID is required' } });
    }

    const quote = await quoteService.getQuote(quoteId);
    if (!quote) {
      return response(404, { error: { code: 'NOT_FOUND', message: 'Quote not found' } });
    }

    return response(200, quote.toObject());
  } catch (error) {
    return handleError(error);
  }
});

/**
 * PUT /quotes/{id} - Update a quote (restaurant only)
 */
export const updateQuote = withRestaurantRole(async (event: AuthenticatedEvent) => {
  try {
    const quoteId = event.pathParameters?.id;
    if (!quoteId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Quote ID is required' } });
    }

    const body = JSON.parse(event.body || '{}');
    const quote = await quoteService.updateQuote(quoteId, body);
    return response(200, quote.toObject());
  } catch (error) {
    return handleError(error);
  }
});

/**
 * POST /quotes/{id}/accept - Accept a quote (customer only)
 */
export const acceptQuote = withCustomerRole(async (event: AuthenticatedEvent) => {
  try {
    const quoteId = event.pathParameters?.id;
    if (!quoteId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Quote ID is required' } });
    }

    // Get the quote first
    const quote = await quoteService.getQuote(quoteId);
    if (!quote) {
      return response(404, { error: { code: 'NOT_FOUND', message: 'Quote not found' } });
    }

    // Get the request
    const request = await requestService.getRequest(quote.requestId);
    if (!request) {
      return response(404, { error: { code: 'NOT_FOUND', message: 'Request not found' } });
    }

    // Verify ownership
    if (request.customerId !== event.user!.userId) {
      return response(403, { error: { code: 'FORBIDDEN', message: 'Not authorized' } });
    }

    // Accept quote and create order
    const { order, quote: acceptedQuote } = await quoteService.acceptQuote(
      quoteId,
      event.user!.userId,
      request.toObject()
    );

    // Save order to database
    await orderService.createOrder(order.toObject() as any);

    // Update request status
    await requestService.updateStatus(request.requestId, 'confirmed');

    return response(200, { order: order.toObject(), quote: acceptedQuote.toObject() });
  } catch (error) {
    return handleError(error);
  }
});
