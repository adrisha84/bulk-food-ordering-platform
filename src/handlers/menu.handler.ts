/**
 * Menu Lambda Handlers
 * Requirements: 12.1, 12.2, 12.3
 */

import type { APIGatewayProxyResult } from 'aws-lambda';
import { MenuService, MenuServiceError } from '../services/menu.service';
import { withAuth, withAdminRole, AuthenticatedEvent } from '../middleware/auth.middleware';
import { ValidationError } from '../utils/sanitization';

const menuService = new MenuService();

function response(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    body: JSON.stringify(body),
  };
}

function handleError(error: unknown): APIGatewayProxyResult {
  if (error instanceof MenuServiceError) {
    return response(error.statusCode, { error: { code: error.code, message: error.message } });
  }
  if (error instanceof ValidationError) {
    return response(400, { error: { code: error.code, message: error.message, field: error.field } });
  }
  return response(500, { error: { code: 'INTERNAL_ERROR', message: 'An error occurred' } });
}

/**
 * GET /menu - Get all active menu items
 */
export const getMenuItems = withAuth(async (event: AuthenticatedEvent) => {
  try {
    const filters = event.queryStringParameters || {};
    const items = await menuService.getMenuItems({ ...filters, isActive: true } as any);
    return response(200, items.map((i) => i.toObject()));
  } catch (error) {
    return handleError(error);
  }
});

/**
 * GET /menu/{id} - Get a single menu item
 */
export const getMenuItem = withAuth(async (event: AuthenticatedEvent) => {
  try {
    const itemId = event.pathParameters?.id;
    if (!itemId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Item ID is required' } });
    }

    const item = await menuService.getMenuItem(itemId);
    if (!item) {
      return response(404, { error: { code: 'NOT_FOUND', message: 'Menu item not found' } });
    }

    return response(200, item.toObject());
  } catch (error) {
    return handleError(error);
  }
});

/**
 * POST /menu - Create a menu item (admin only)
 */
export const createMenuItem = withAdminRole(async (event: AuthenticatedEvent) => {
  try {
    const body = JSON.parse(event.body || '{}');
    const item = await menuService.createMenuItem(body);
    return response(201, item.toObject());
  } catch (error) {
    return handleError(error);
  }
});

/**
 * PUT /menu/{id} - Update a menu item (admin only)
 */
export const updateMenuItem = withAdminRole(async (event: AuthenticatedEvent) => {
  try {
    const itemId = event.pathParameters?.id;
    if (!itemId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Item ID is required' } });
    }

    const body = JSON.parse(event.body || '{}');
    const item = await menuService.updateMenuItem(itemId, body);
    return response(200, item.toObject());
  } catch (error) {
    return handleError(error);
  }
});

/**
 * DELETE /menu/{id} - Deactivate a menu item (admin only)
 */
export const deactivateMenuItem = withAdminRole(async (event: AuthenticatedEvent) => {
  try {
    const itemId = event.pathParameters?.id;
    if (!itemId) {
      return response(400, { error: { code: 'MISSING_ID', message: 'Item ID is required' } });
    }

    const item = await menuService.deactivateMenuItem(itemId);
    return response(200, item.toObject());
  } catch (error) {
    return handleError(error);
  }
});
