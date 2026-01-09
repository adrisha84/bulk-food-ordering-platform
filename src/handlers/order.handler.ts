/**
 * Order Lambda Handlers
 * Requirement: 8.4
 */

import type { APIGatewayProxyResult } from 'aws-lambda';
import { OrderService, OrderServiceError } from '../services/order.service';
import { withAuth, withRestaurantRole, AuthenticatedEvent } from '../middleware/auth.middleware';

const orderService = new OrderService();

function response(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(body),
  };
}

function handleError(error: unknown): APIGatewayProxyResult {
  if (error instanceof OrderServiceError) {
    return response(error.statusCode, { error: { code: error.code, message: error.message } });
  }
  return response(500, { error: { code: 'INTERNAL_ERROR', message: 'An error occurred' } });
}

/**
 * GET /orders - Get orders
 */
export const getOrders = withAuth(async (event: AuthenticatedEvent) => {
  try {
    const user = event.user!;

    if (user.role === 'customer') {
      const orders = await orderService.getCustomerOrders(user.userId);
      return response(200, orders.map((o) => o.toObject()));
    } else {
      const orders = await orderService.getRestaurantOrders(user.userId);
      return response(200, orders.map((o) => o.toObject()));
    }
  } catch (error) {
    return handleError(error);
  }
});

/**
 * GET /orders/{id} - Get a single order
 */
export const getOrder = withAuth(async (event: AuthenticatedEvent) => {
  try {
    const orderId = event.pathParameters?.id;
    if (!orderId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Order ID is required' } });
    }

    const order = await orderService.getOrder(orderId);
    if (!order) {
      return response(404, { error: { code: 'NOT_FOUND', message: 'Order not found' } });
    }

    return response(200, order.toObject());
  } catch (error) {
    return handleError(error);
  }
});

/**
 * PUT /orders/{id}/status - Update order status (restaurant only)
 */
export const updateOrderStatus = withRestaurantRole(async (event: AuthenticatedEvent) => {
  try {
    const orderId = event.pathParameters?.id;
    if (!orderId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Order ID is required' } });
    }

    const body = JSON.parse(event.body || '{}');
    const order = await orderService.updateOrderStatus(orderId, body.status);
    return response(200, order.toObject());
  } catch (error) {
    return handleError(error);
  }
});
