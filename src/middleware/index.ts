/**
 * Middleware exports
 */

export {
  withAuth,
  withRole,
  withCustomerRole,
  withRestaurantRole,
  withAdminRole,
  withOptionalAuth,
  type AuthenticatedEvent,
  type MiddlewareHandler,
} from './auth.middleware';
