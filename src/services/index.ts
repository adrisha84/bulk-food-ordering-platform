/**
 * Services
 */

export {
  AuthService,
  AuthenticationError,
  type CustomerRegistrationInput,
  type RestaurantRegistrationInput,
  type AuthResult,
} from './auth.service';

export {
  RequestService,
  RequestServiceError,
  type RequestFilters,
  type UpdateRequestInput,
} from './request.service';

export {
  QuoteService,
  QuoteServiceError,
  type QuoteFilters,
  type UpdateQuoteInput,
} from './quote.service';

export { OrderService, OrderServiceError } from './order.service';

export {
  MenuService,
  MenuServiceError,
  type MenuFilters,
  type UpdateMenuItemInput,
} from './menu.service';

export {
  NotificationService,
  NotificationServiceError,
  type EmailTemplateData,
} from './notification.service';
