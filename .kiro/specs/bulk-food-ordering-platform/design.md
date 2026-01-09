# Design Document

## Overview

The Bulk Event Food Ordering Platform is a serverless web application built on AWS that connects customers planning events with restaurants that can fulfill bulk food orders. The system automates the quote collection process, enabling customers to submit a single request that is broadcast to multiple restaurants, receive competitive quotes, and select the best option.

### Key Goals
- Automate bulk food order quote collection from multiple restaurants
- Provide secure, role-based access for customers and restaurants
- Enable real-time notifications for request and quote updates
- Ensure highest security standards with encryption at rest and in transit
- Deploy using AWS serverless components for scalability and cost efficiency

## Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐      │
│  │   Customer Web   │    │  Restaurant Web  │    │   Admin Panel    │      │
│  │   Application    │    │   Application    │    │   (Future)       │      │
│  │   (React/Next)   │    │   (React/Next)   │    │                  │      │
│  └────────┬─────────┘    └────────┬─────────┘    └────────┬─────────┘      │
└───────────┼──────────────────────┼──────────────────────┼──────────────────┘
            │                      │                      │
            ▼                      ▼                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           AWS CLOUD INFRASTRUCTURE                           │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                        EDGE / CDN LAYER                              │   │
│  │  ┌─────────────────┐    ┌─────────────────┐    ┌────────────────┐   │   │
│  │  │   CloudFront    │    │      WAF        │    │   Route 53     │   │   │
│  │  │   Distribution  │    │   (Firewall)    │    │   (DNS)        │   │   │
│  │  └────────┬────────┘    └────────┬────────┘    └────────────────┘   │   │
│  └───────────┼──────────────────────┼──────────────────────────────────┘   │
│              │                      │                                       │
│              ▼                      ▼                                       │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                        API LAYER                                     │   │
│  │  ┌─────────────────────────────────────────────────────────────┐    │   │
│  │  │                    API Gateway (REST)                        │    │   │
│  │  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐            │    │   │
│  │  │  │ /auth/*     │ │ /requests/* │ │ /quotes/*   │            │    │   │
│  │  │  │ /users/*    │ │ /orders/*   │ │ /menu/*     │            │    │   │
│  │  │  └─────────────┘ └─────────────┘ └─────────────┘            │    │   │
│  │  └─────────────────────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│              │                                                              │
│              ▼                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     AUTHENTICATION LAYER                             │   │
│  │  ┌─────────────────────────────────────────────────────────────┐    │   │
│  │  │                    AWS Cognito                               │    │   │
│  │  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐            │    │   │
│  │  │  │ User Pool   │ │ Identity    │ │ OAuth       │            │    │   │
│  │  │  │ (JWT)       │ │ Pool        │ │ (Google/FB) │            │    │   │
│  │  │  └─────────────┘ └─────────────┘ └─────────────┘            │    │   │
│  │  └─────────────────────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│              │                                                              │
│              ▼                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                        COMPUTE LAYER                                 │   │
│  │  ┌─────────────────────────────────────────────────────────────┐    │   │
│  │  │                    AWS Lambda Functions                      │    │   │
│  │  │                                                              │    │   │
│  │  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │    │   │
│  │  │  │ Auth         │  │ Request      │  │ Quote        │       │    │   │
│  │  │  │ Functions    │  │ Functions    │  │ Functions    │       │    │   │
│  │  │  │ - register   │  │ - create     │  │ - submit     │       │    │   │
│  │  │  │ - login      │  │ - list       │  │ - list       │       │    │   │
│  │  │  │ - verify     │  │ - get        │  │ - get        │       │    │   │
│  │  │  │ - refresh    │  │ - update     │  │ - accept     │       │    │   │
│  │  │  └──────────────┘  └──────────────┘  └──────────────┘       │    │   │
│  │  │                                                              │    │   │
│  │  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │    │   │
│  │  │  │ Order        │  │ Notification │  │ Menu         │       │    │   │
│  │  │  │ Functions    │  │ Functions    │  │ Functions    │       │    │   │
│  │  │  │ - create     │  │ - send       │  │ - list       │       │    │   │
│  │  │  │ - list       │  │ - broadcast  │  │ - get        │       │    │   │
│  │  │  │ - get        │  │              │  │ - create     │       │    │   │
│  │  │  └──────────────┘  └──────────────┘  └──────────────┘       │    │   │
│  │  └─────────────────────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│              │                                                              │
│              ▼                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                        DATA LAYER                                    │   │
│  │  ┌─────────────────────────────────────────────────────────────┐    │   │
│  │  │                    DynamoDB Tables                           │    │   │
│  │  │                                                              │    │   │
│  │  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │    │   │
│  │  │  │ Users        │  │ Requests     │  │ Quotes       │       │    │   │
│  │  │  │ PK: userId   │  │ PK: requestId│  │ PK: quoteId  │       │    │   │
│  │  │  │ GSI: email   │  │ GSI: customer│  │ GSI: request │       │    │   │
│  │  │  │ GSI: role    │  │ GSI: status  │  │ GSI: restaur │       │    │   │
│  │  │  └──────────────┘  └──────────────┘  └──────────────┘       │    │   │
│  │  │                                                              │    │   │
│  │  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │    │   │
│  │  │  │ Orders       │  │ MenuItems    │  │ Notifications│       │    │   │
│  │  │  │ PK: orderId  │  │ PK: itemId   │  │ PK: notifId  │       │    │   │
│  │  │  │ GSI: customer│  │ GSI: category│  │ GSI: userId  │       │    │   │
│  │  │  │ GSI: restaur │  │              │  │ GSI: read    │       │    │   │
│  │  │  └──────────────┘  └──────────────┘  └──────────────┘       │    │   │
│  │  └─────────────────────────────────────────────────────────────┘    │   │
│  │                                                                      │   │
│  │  ┌─────────────────────────────────────────────────────────────┐    │   │
│  │  │                    AWS KMS (Encryption)                      │    │   │
│  │  └─────────────────────────────────────────────────────────────┘    │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│              │                                                              │
│              ▼                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     MESSAGING LAYER                                  │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │   │
│  │  │ SES          │  │ SNS          │  │ EventBridge  │               │   │
│  │  │ (Email)      │  │ (SMS/Push)   │  │ (Events)     │               │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘               │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                     MONITORING & SECURITY                            │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐               │   │
│  │  │ CloudWatch   │  │ CloudTrail   │  │ Secrets      │               │   │
│  │  │ (Logs/Metric)│  │ (Audit)      │  │ Manager      │               │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘               │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| Frontend | React/Next.js | Single Page Application |
| CDN | CloudFront | Static asset delivery, caching |
| DNS | Route 53 | Domain management |
| Firewall | AWS WAF | DDoS protection, SQL injection prevention |
| API | API Gateway | REST API management, throttling |
| Auth | Cognito | User authentication, OAuth, JWT |
| Compute | Lambda (Node.js/TypeScript) | Business logic |
| Database | DynamoDB | NoSQL data storage |
| Encryption | KMS | Key management, encryption |
| Email | SES | Transactional emails |
| SMS | SNS | SMS notifications |
| Events | EventBridge | Event-driven architecture |
| Monitoring | CloudWatch | Logs, metrics, alarms |
| Audit | CloudTrail | API audit logging |
| Secrets | Secrets Manager | Credential storage |
| IaC | AWS SAM/CloudFormation | Infrastructure as Code |

## Components and Interfaces

### 1. Authentication Service

```typescript
interface AuthService {
  // Customer registration
  registerCustomer(data: CustomerRegistration): Promise<AuthResult>;
  
  // Restaurant registration
  registerRestaurant(data: RestaurantRegistration): Promise<AuthResult>;
  
  // Login methods
  loginWithEmail(email: string, password: string): Promise<AuthTokens>;
  loginWithGoogle(token: string): Promise<AuthTokens>;
  loginWithFacebook(token: string): Promise<AuthTokens>;
  
  // Token management
  refreshToken(refreshToken: string): Promise<AuthTokens>;
  verifyToken(accessToken: string): Promise<TokenPayload>;
  
  // Email verification
  verifyEmail(userId: string, code: string): Promise<void>;
  resendVerification(email: string): Promise<void>;
}

interface CustomerRegistration {
  name: string;
  phoneNumber: string;
  email: string;
  password: string;
  address?: string;
}

interface RestaurantRegistration {
  restaurantName: string;
  ownerName: string;
  phoneNumber: string;
  email: string;
  password: string;
  address: string;
  cuisineTypes: string[];
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

interface TokenPayload {
  userId: string;
  email: string;
  role: 'customer' | 'restaurant' | 'admin';
  isApproved: boolean;
}
```

### 2. Request Service

```typescript
interface RequestService {
  // Create new request
  createRequest(customerId: string, data: CreateRequestInput): Promise<Request>;
  
  // Get requests
  getRequest(requestId: string): Promise<Request>;
  getCustomerRequests(customerId: string, filters?: RequestFilters): Promise<Request[]>;
  getRestaurantRequests(restaurantId: string, filters?: RequestFilters): Promise<Request[]>;
  
  // Update request
  updateRequest(requestId: string, data: UpdateRequestInput): Promise<Request>;
  cancelRequest(requestId: string): Promise<void>;
  
  // Broadcast to restaurants
  broadcastRequest(requestId: string): Promise<void>;
}

interface CreateRequestInput {
  eventDate: string;
  eventTime: string;
  mealType: 'breakfast' | 'lunch' | 'dinner';
  serviceType: 'pickup' | 'delivery';
  deliveryAddress?: string;
  menuItems: MenuItemInput[];
  notes?: string;
}

interface MenuItemInput {
  itemId: string;
  itemName: string;
  quantity: number;
  traySize?: 'small' | 'medium' | 'large';
  notes?: string;
}

interface Request {
  requestId: string;
  customerId: string;
  customerName: string;
  eventDate: string;
  eventTime: string;
  mealType: string;
  serviceType: string;
  deliveryAddress?: string;
  menuItems: MenuItem[];
  notes?: string;
  status: 'pending' | 'quoted' | 'confirmed' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

interface RequestFilters {
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  mealType?: string;
}
```

### 3. Quote Service

```typescript
interface QuoteService {
  // Submit quote
  submitQuote(restaurantId: string, data: SubmitQuoteInput): Promise<Quote>;
  
  // Get quotes
  getQuote(quoteId: string): Promise<Quote>;
  getQuotesForRequest(requestId: string): Promise<Quote[]>;
  getRestaurantQuotes(restaurantId: string): Promise<Quote[]>;
  
  // Update quote
  updateQuote(quoteId: string, data: UpdateQuoteInput): Promise<Quote>;
  
  // Accept quote
  acceptQuote(quoteId: string, customerId: string): Promise<Order>;
  rejectQuote(quoteId: string): Promise<void>;
}

interface SubmitQuoteInput {
  requestId: string;
  itemPrices: ItemPrice[];
  deliveryCharge?: number;
  preparationTime: number; // minutes
  comments?: string;
}

interface ItemPrice {
  itemId: string;
  itemName: string;
  quantity: number;
  traySize?: string;
  unitPrice: number;
  totalPrice: number;
}

interface Quote {
  quoteId: string;
  requestId: string;
  restaurantId: string;
  restaurantName: string;
  itemPrices: ItemPrice[];
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  preparationTime: number;
  comments?: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  createdAt: string;
  updatedAt: string;
}
```

### 4. Order Service

```typescript
interface OrderService {
  // Create order (from accepted quote)
  createOrder(quoteId: string, customerId: string): Promise<Order>;
  
  // Get orders
  getOrder(orderId: string): Promise<Order>;
  getCustomerOrders(customerId: string): Promise<Order[]>;
  getRestaurantOrders(restaurantId: string): Promise<Order[]>;
  
  // Update order status
  updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order>;
}

interface Order {
  orderId: string;
  requestId: string;
  quoteId: string;
  customerId: string;
  restaurantId: string;
  customerName: string;
  restaurantName: string;
  eventDate: string;
  eventTime: string;
  serviceType: string;
  deliveryAddress?: string;
  items: ItemPrice[];
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

type OrderStatus = 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'completed' | 'cancelled';
```

### 5. Notification Service

```typescript
interface NotificationService {
  // Send notifications
  sendEmail(to: string, template: string, data: Record<string, any>): Promise<void>;
  sendSMS(phoneNumber: string, message: string): Promise<void>;
  sendInAppNotification(userId: string, notification: InAppNotification): Promise<void>;
  
  // Broadcast notifications
  broadcastToRestaurants(requestId: string): Promise<void>;
  
  // Get notifications
  getUserNotifications(userId: string): Promise<Notification[]>;
  markAsRead(notificationId: string): Promise<void>;
}

interface InAppNotification {
  title: string;
  message: string;
  type: 'request' | 'quote' | 'order' | 'system';
  actionUrl?: string;
}

interface Notification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}
```

### 6. Menu Service

```typescript
interface MenuService {
  // Get menu items
  getMenuItems(filters?: MenuFilters): Promise<MenuItem[]>;
  getMenuItem(itemId: string): Promise<MenuItem>;
  
  // Admin operations
  createMenuItem(data: CreateMenuItemInput): Promise<MenuItem>;
  updateMenuItem(itemId: string, data: UpdateMenuItemInput): Promise<MenuItem>;
  deactivateMenuItem(itemId: string): Promise<void>;
}

interface MenuItem {
  itemId: string;
  name: string;
  category: string;
  description?: string;
  traySizes: TraySize[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface TraySize {
  size: 'small' | 'medium' | 'large';
  servings: number;
  description: string;
}

interface MenuFilters {
  category?: string;
  isActive?: boolean;
  search?: string;
}
```

## Data Models

### DynamoDB Table Schemas

#### Users Table
```
Table: Users
Primary Key: PK (userId)
GSI1: email-index (email)
GSI2: role-index (role, createdAt)

Attributes:
- userId: string (UUID)
- email: string
- role: 'customer' | 'restaurant' | 'admin'
- name: string
- phoneNumber: string
- address?: string
- isApproved: boolean
- isEmailVerified: boolean
- createdAt: string (ISO 8601)
- updatedAt: string (ISO 8601)

For Restaurants (additional):
- restaurantName: string
- ownerName: string
- cuisineTypes: string[]
- rating?: number
```

#### Requests Table
```
Table: Requests
Primary Key: PK (requestId)
GSI1: customer-index (customerId, createdAt)
GSI2: status-index (status, eventDate)

Attributes:
- requestId: string (UUID)
- customerId: string
- customerName: string
- eventDate: string (YYYY-MM-DD)
- eventTime: string (HH:mm)
- mealType: 'breakfast' | 'lunch' | 'dinner'
- serviceType: 'pickup' | 'delivery'
- deliveryAddress?: string
- menuItems: MenuItem[]
- notes?: string
- status: 'pending' | 'quoted' | 'confirmed' | 'completed' | 'cancelled'
- quoteCount: number
- createdAt: string (ISO 8601)
- updatedAt: string (ISO 8601)
```

#### Quotes Table
```
Table: Quotes
Primary Key: PK (quoteId)
GSI1: request-index (requestId, createdAt)
GSI2: restaurant-index (restaurantId, createdAt)

Attributes:
- quoteId: string (UUID)
- requestId: string
- restaurantId: string
- restaurantName: string
- itemPrices: ItemPrice[]
- subtotal: number
- deliveryCharge: number
- totalAmount: number
- preparationTime: number
- comments?: string
- status: 'pending' | 'accepted' | 'rejected' | 'expired'
- createdAt: string (ISO 8601)
- updatedAt: string (ISO 8601)
```

#### Orders Table
```
Table: Orders
Primary Key: PK (orderId)
GSI1: customer-index (customerId, createdAt)
GSI2: restaurant-index (restaurantId, createdAt)

Attributes:
- orderId: string (UUID)
- requestId: string
- quoteId: string
- customerId: string
- restaurantId: string
- customerName: string
- restaurantName: string
- eventDate: string
- eventTime: string
- serviceType: string
- deliveryAddress?: string
- items: ItemPrice[]
- subtotal: number
- deliveryCharge: number
- totalAmount: number
- status: OrderStatus
- createdAt: string (ISO 8601)
- updatedAt: string (ISO 8601)
```

#### MenuItems Table
```
Table: MenuItems
Primary Key: PK (itemId)
GSI1: category-index (category, name)

Attributes:
- itemId: string (UUID)
- name: string
- category: string
- description?: string
- traySizes: TraySize[]
- isActive: boolean
- createdAt: string (ISO 8601)
- updatedAt: string (ISO 8601)
```

#### Notifications Table
```
Table: Notifications
Primary Key: PK (notificationId)
GSI1: user-index (userId, createdAt)
GSI2: unread-index (userId, isRead)

Attributes:
- notificationId: string (UUID)
- userId: string
- title: string
- message: string
- type: 'request' | 'quote' | 'order' | 'system'
- actionUrl?: string
- isRead: boolean
- createdAt: string (ISO 8601)
```



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Request Serialization Round Trip
*For any* valid Request object, serializing to JSON and then deserializing should produce an equivalent Request object with all fields intact.
**Validates: Requirements 13.1, 13.2, 13.3**

### Property 2: Quote Serialization Round Trip
*For any* valid Quote object, serializing to JSON and then deserializing should produce an equivalent Quote object with all pricing details and metadata intact.
**Validates: Requirements 14.1, 14.2, 14.3**

### Property 3: Quote Total Calculation
*For any* set of item prices and optional delivery charge, the calculated total amount should equal the sum of all item totals plus the delivery charge.
**Validates: Requirements 6.1, 6.2**

### Property 4: Valid Credentials Authentication
*For any* registered user (customer or restaurant) with valid email and password, authentication should succeed and return a valid JWT token containing the correct user ID and role.
**Validates: Requirements 1.4, 2.2**

### Property 5: Invalid Credentials Rejection
*For any* authentication attempt with invalid credentials (wrong password, non-existent email), the system should reject the attempt and return an error.
**Validates: Requirements 1.5, 2.4**

### Property 6: Expired Token Rejection
*For any* expired JWT token, all protected API endpoints should reject the request and require re-authentication.
**Validates: Requirements 1.6, 2.5**

### Property 7: Role-Based Access Control
*For any* authenticated user, attempting to access resources restricted to a different role should result in a 403 Forbidden response.
**Validates: Requirements 11.2, 11.3**

### Property 8: Unauthenticated Request Rejection
*For any* API request to a protected endpoint without a valid authentication token, the system should return a 401 Unauthorized response.
**Validates: Requirements 11.4**

### Property 9: Request Creation with Valid Data
*For any* valid request input (future event date, valid meal type, valid service type, and at least one menu item), the system should create a request record with all fields preserved and return a confirmation with request ID.
**Validates: Requirements 3.1, 3.3, 3.6**

### Property 10: Past Date Request Rejection
*For any* request submission with an event date in the past, the system should reject the submission with a validation error.
**Validates: Requirements 3.5**

### Property 11: Delivery Address Requirement
*For any* request with service type "delivery", the system should require a delivery address; requests without a delivery address should be rejected.
**Validates: Requirements 3.2**

### Property 12: Request Status Filtering
*For any* customer and status filter, querying requests should return only requests belonging to that customer with the matching status.
**Validates: Requirements 4.3**

### Property 13: Restaurant Request Filtering
*For any* filter combination (date, meal type, location), querying requests should return only requests matching all specified filter criteria.
**Validates: Requirements 5.3**

### Property 14: Quote Persistence and Association
*For any* valid quote submission, the quote should be persisted and correctly associated with the request, retrievable by both request ID and restaurant ID.
**Validates: Requirements 6.3**

### Property 15: Single Quote Per Restaurant Per Request
*For any* restaurant submitting multiple quotes for the same request, only one quote should exist (the latest submission should update the existing quote).
**Validates: Requirements 6.5**

### Property 16: Invalid Price Rejection
*For any* quote submission with invalid price values (negative numbers, non-numeric values), the system should reject the submission with validation errors.
**Validates: Requirements 6.6**

### Property 17: Quote Sorting
*For any* list of quotes sorted by price, the resulting order should be monotonically increasing (or decreasing based on sort direction).
**Validates: Requirements 7.2**

### Property 18: Quote Rating Filter
*For any* rating filter applied to quotes, all returned quotes should be from restaurants with ratings meeting or exceeding the filter criteria.
**Validates: Requirements 7.3**

### Property 19: Quote Acceptance Creates Order
*For any* accepted quote, an order record should be created with all quote details, and the associated request status should be updated to "confirmed".
**Validates: Requirements 8.1, 8.4**

### Property 20: Quote Acceptance Rejects Others
*For any* accepted quote, all other pending quotes for the same request should be marked as "rejected".
**Validates: Requirements 8.3**

### Property 21: Unapproved Restaurant Access Denial
*For any* restaurant account that is not yet approved, attempting to access the restaurant portal should be denied with pending approval status.
**Validates: Requirements 2.3**

### Property 22: Menu Item Deactivation
*For any* deactivated menu item, it should not appear in the list of active menu items, but historical requests containing that item should preserve the item data.
**Validates: Requirements 12.3**

### Property 23: Input Sanitization
*For any* user input containing potentially malicious content (SQL injection, XSS), the system should sanitize or reject the input before processing.
**Validates: Requirements 11.5**

### Property 24: Request Data Completeness
*For any* request retrieval (by customer or restaurant), the response should include all event details, menu items, and associated quotes.
**Validates: Requirements 4.2, 5.2**

## Error Handling

### Error Categories

| Category | HTTP Status | Description |
|----------|-------------|-------------|
| Validation Error | 400 | Invalid input data, missing required fields |
| Authentication Error | 401 | Missing or invalid authentication token |
| Authorization Error | 403 | User lacks permission for the requested resource |
| Not Found | 404 | Requested resource does not exist |
| Conflict | 409 | Resource state conflict (e.g., quote already accepted) |
| Rate Limit | 429 | Too many requests |
| Server Error | 500 | Internal server error |

### Error Response Format

```typescript
interface ErrorResponse {
  error: {
    code: string;           // Machine-readable error code
    message: string;        // Human-readable error message
    details?: ErrorDetail[]; // Additional error details
    requestId: string;      // Request ID for tracing
  };
}

interface ErrorDetail {
  field?: string;    // Field that caused the error
  code: string;      // Specific error code
  message: string;   // Detailed error message
}
```

### Error Handling Strategies

1. **Validation Errors**: Return 400 with detailed field-level errors
2. **Authentication Failures**: Return 401, log attempt (without sensitive data)
3. **Authorization Failures**: Return 403, log access attempt
4. **Database Failures**: Retry up to 3 times with exponential backoff, then return 500
5. **External Service Failures**: Circuit breaker pattern, graceful degradation
6. **Rate Limiting**: Return 429 with Retry-After header

### Retry Logic

```typescript
interface RetryConfig {
  maxRetries: 3;
  baseDelayMs: 100;
  maxDelayMs: 5000;
  backoffMultiplier: 2;
}
```

## Testing Strategy

### Dual Testing Approach

This project uses both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit tests** verify specific examples, edge cases, and error conditions
- **Property tests** verify universal properties that should hold across all inputs
- Together they provide comprehensive coverage: unit tests catch concrete bugs, property tests verify general correctness

### Testing Framework

- **Unit Testing**: Jest
- **Property-Based Testing**: fast-check (JavaScript/TypeScript PBT library)
- **Integration Testing**: Jest with AWS SDK mocks
- **E2E Testing**: Playwright (for frontend)

### Property-Based Testing Requirements

1. Each property-based test MUST run a minimum of 100 iterations
2. Each property-based test MUST be tagged with a comment referencing the correctness property:
   - Format: `**Feature: bulk-food-ordering-platform, Property {number}: {property_text}**`
3. Each correctness property MUST be implemented by a SINGLE property-based test
4. Generators should be designed to produce valid inputs that cover edge cases

### Test Categories

#### Unit Tests
- Service layer business logic
- Validation functions
- Utility functions
- Error handling

#### Property-Based Tests
- Serialization round trips (Properties 1, 2)
- Calculation correctness (Property 3)
- Authentication/authorization logic (Properties 4-8, 21)
- Data validation (Properties 9-11, 16, 23)
- Filtering and sorting (Properties 12, 13, 17, 18)
- State transitions (Properties 14, 15, 19, 20, 22)
- Data completeness (Property 24)

#### Integration Tests
- API endpoint integration
- DynamoDB operations
- Cognito authentication flows
- SES email delivery

### Test File Organization

```
src/
├── services/
│   ├── auth/
│   │   ├── auth.service.ts
│   │   ├── auth.service.test.ts      # Unit tests
│   │   └── auth.service.pbt.test.ts  # Property-based tests
│   ├── request/
│   │   ├── request.service.ts
│   │   ├── request.service.test.ts
│   │   └── request.service.pbt.test.ts
│   ├── quote/
│   │   ├── quote.service.ts
│   │   ├── quote.service.test.ts
│   │   └── quote.service.pbt.test.ts
│   └── ...
├── models/
│   ├── request.model.ts
│   ├── request.model.test.ts
│   ├── request.model.pbt.test.ts
│   └── ...
└── utils/
    ├── serialization.ts
    ├── serialization.test.ts
    └── serialization.pbt.test.ts
```

### Coverage Requirements

- Minimum 80% code coverage for unit tests
- All 24 correctness properties must have corresponding property-based tests
- Critical paths (authentication, payment, data persistence) require 100% coverage
