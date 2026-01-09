/**
 * JWT Validation Middleware
 * Requirement 11.1: Validate JWT token before processing requests
 * Requirement 11.4: Return 401 for unauthenticated requests
 */

import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { AuthService, AuthenticationError } from '../services/auth.service';
import type { TokenPayload, UserRole } from '../models/types';

/**
 * Extended event with user context
 */
export interface AuthenticatedEvent extends APIGatewayProxyEvent {
  user?: TokenPayload;
}

/**
 * Middleware handler type
 */
export type MiddlewareHandler = (
  event: AuthenticatedEvent
) => Promise<APIGatewayProxyResult>;

/**
 * Error response helper
 */
function errorResponse(
  statusCode: number,
  code: string,
  message: string
): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
    body: JSON.stringify({
      error: {
        code,
        message,
      },
    }),
  };
}

/**
 * Extract Bearer token from Authorization header
 */
function extractToken(event: APIGatewayProxyEvent): string | null {
  const authHeader = event.headers?.Authorization || event.headers?.authorization;
  
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return null;
  }

  return parts[1];
}


/**
 * JWT validation middleware
 * Requirement 11.1: Validate JWT token before processing the request
 * Requirement 11.4: Return 401 Unauthorized for missing/invalid tokens
 */
export function withAuth(handler: MiddlewareHandler): MiddlewareHandler {
  const authService = new AuthService();

  return async (event: AuthenticatedEvent): Promise<APIGatewayProxyResult> => {
    const token = extractToken(event);

    if (!token) {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }

    try {
      const user = await authService.verifyToken(token);
      event.user = user;
      return handler(event);
    } catch (error) {
      if (error instanceof AuthenticationError) {
        return errorResponse(error.statusCode, error.code, error.message);
      }
      return errorResponse(401, 'INVALID_TOKEN', 'Invalid or expired token');
    }
  };
}

/**
 * Role-based access control middleware
 * Requirements 11.2, 11.3: Deny access based on role
 */
export function withRole(
  allowedRoles: UserRole[],
  handler: MiddlewareHandler
): MiddlewareHandler {
  return withAuth(async (event: AuthenticatedEvent): Promise<APIGatewayProxyResult> => {
    const user = event.user;

    if (!user) {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }

    if (!allowedRoles.includes(user.role)) {
      return errorResponse(
        403,
        'FORBIDDEN',
        'You do not have permission to access this resource'
      );
    }

    return handler(event);
  });
}

/**
 * Customer-only middleware
 * Requirement 11.3: Deny restaurant access to customer-only resources
 */
export function withCustomerRole(handler: MiddlewareHandler): MiddlewareHandler {
  return withRole(['customer'], handler);
}

/**
 * Restaurant-only middleware
 * Requirement 11.2: Deny customer access to restaurant-only resources
 */
export function withRestaurantRole(handler: MiddlewareHandler): MiddlewareHandler {
  return withRole(['restaurant'], async (event: AuthenticatedEvent): Promise<APIGatewayProxyResult> => {
    const user = event.user;

    if (!user) {
      return errorResponse(401, 'UNAUTHORIZED', 'Authentication required');
    }

    // Requirement 2.3: Check if restaurant is approved
    if (!user.isApproved) {
      return errorResponse(
        403,
        'PENDING_APPROVAL',
        'Your restaurant account is pending admin approval'
      );
    }

    return handler(event);
  });
}

/**
 * Admin-only middleware
 */
export function withAdminRole(handler: MiddlewareHandler): MiddlewareHandler {
  return withRole(['admin'], handler);
}

/**
 * Optional authentication middleware
 * Attaches user if token is present, but doesn't require it
 */
export function withOptionalAuth(handler: MiddlewareHandler): MiddlewareHandler {
  const authService = new AuthService();

  return async (event: AuthenticatedEvent): Promise<APIGatewayProxyResult> => {
    const token = extractToken(event);

    if (token) {
      try {
        const user = await authService.verifyToken(token);
        event.user = user;
      } catch {
        // Token invalid, but authentication is optional
      }
    }

    return handler(event);
  };
}
