/**
 * Request Lambda Handlers
 * Requirements: 3.1, 4.1, 4.2, 5.1, 5.2
 */

import type { APIGatewayProxyResult } from 'aws-lambda';
import { RequestService, RequestServiceError } from '../services/request.service';
import { withAuth, withCustomerRole, AuthenticatedEvent } from '../middleware/auth.middleware';
import { ValidationError } from '../utils/sanitization';

const requestService = new RequestService();

function response(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(body),
  };
}

function handleError(error: unknown): APIGatewayProxyResult {
  if (error instanceof RequestServiceError) {
    return response(error.statusCode, { error: { code: error.code, message: error.message } });
  }
  if (error instanceof ValidationError) {
    return response(400, { error: { code: error.code, message: error.message, field: error.field } });
  }
  return response(500, { error: { code: 'INTERNAL_ERROR', message: 'An error occurred' } });
}

/**
 * POST /requests - Create a new request (customer only)
 */
export const createRequest = withCustomerRole(async (event: AuthenticatedEvent) => {
  try {
    const body = JSON.parse(event.body || '{}');
    const request = await requestService.createRequest({
      ...body,
      customerId: event.user!.userId,
      customerName: body.customerName || 'Customer',
    });
    return response(201, request.toObject());
  } catch (error) {
    return handleError(error);
  }
});

/**
 * GET /requests - Get requests (customer or restaurant)
 */
export const getRequests = withAuth(async (event: AuthenticatedEvent) => {
  try {
    const user = event.user!;
    const filters = event.queryStringParameters || {};

    if (user.role === 'customer') {
      const requests = await requestService.getCustomerRequests(user.userId, filters as any);
      return response(200, requests.map((r) => r.toObject()));
    } else {
      const requests = await requestService.getRestaurantRequests(filters as any);
      return response(200, requests.map((r) => r.toObject()));
    }
  } catch (error) {
    return handleError(error);
  }
});


/**
 * GET /requests/{id} - Get a single request
 */
export const getRequest = withAuth(async (event: AuthenticatedEvent) => {
  try {
    const requestId = event.pathParameters?.id;
    if (!requestId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Request ID is required' } });
    }

    const request = await requestService.getRequest(requestId);
    if (!request) {
      return response(404, { error: { code: 'NOT_FOUND', message: 'Request not found' } });
    }

    return response(200, request.toObject());
  } catch (error) {
    return handleError(error);
  }
});

/**
 * PUT /requests/{id} - Update a request (customer only)
 */
export const updateRequest = withCustomerRole(async (event: AuthenticatedEvent) => {
  try {
    const requestId = event.pathParameters?.id;
    if (!requestId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Request ID is required' } });
    }

    const body = JSON.parse(event.body || '{}');
    const request = await requestService.updateRequest(requestId, event.user!.userId, body);
    return response(200, request.toObject());
  } catch (error) {
    return handleError(error);
  }
});

/**
 * DELETE /requests/{id} - Cancel a request (customer only)
 */
export const deleteRequest = withCustomerRole(async (event: AuthenticatedEvent) => {
  try {
    const requestId = event.pathParameters?.id;
    if (!requestId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Request ID is required' } });
    }

    await requestService.cancelRequest(requestId, event.user!.userId);
    return response(204, null);
  } catch (error) {
    return handleError(error);
  }
});
