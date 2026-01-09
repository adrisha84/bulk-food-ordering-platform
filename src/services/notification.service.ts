/**
 * Notification Service with SES Integration
 * Requirements: 9.1, 9.2, 9.3, 9.4, 3.4, 6.4, 8.2
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb';
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import { Notification, CreateNotificationInput } from '../models/Notification';
import type { Notification as INotification } from '../models/types';

/**
 * Email template data
 */
export interface EmailTemplateData {
  recipientName?: string;
  requestId?: string;
  quoteId?: string;
  orderId?: string;
  restaurantName?: string;
  customerName?: string;
  eventDate?: string;
  totalAmount?: number;
  [key: string]: unknown;
}

/**
 * Notification service error
 */
export class NotificationServiceError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400
  ) {
    super(message);
    this.name = 'NotificationServiceError';
  }
}


/**
 * Notification Service
 * Handles email and in-app notifications
 */
export class NotificationService {
  private readonly docClient: DynamoDBDocumentClient;
  private readonly sesClient: SESClient;
  private readonly tableName: string;
  private readonly senderEmail: string;

  constructor(config?: {
    region?: string;
    tableName?: string;
    senderEmail?: string;
  }) {
    const region = config?.region || process.env.AWS_REGION || 'us-east-1';

    const dynamoClient = new DynamoDBClient({
      region,
      maxAttempts: 3,
    });

    this.docClient = DynamoDBDocumentClient.from(dynamoClient, {
      marshallOptions: {
        removeUndefinedValues: true,
      },
    });

    this.sesClient = new SESClient({ region });
    this.tableName = config?.tableName || process.env.NOTIFICATIONS_TABLE || 'Notifications';
    this.senderEmail = config?.senderEmail || process.env.SENDER_EMAIL || 'noreply@example.com';
  }

  /**
   * Send email notification
   * Requirements 9.1, 9.2, 9.3
   */
  async sendEmail(
    to: string,
    template: string,
    data: EmailTemplateData
  ): Promise<void> {
    const { subject, body } = this.renderTemplate(template, data);

    await this.sesClient.send(
      new SendEmailCommand({
        Source: this.senderEmail,
        Destination: {
          ToAddresses: [to],
        },
        Message: {
          Subject: { Data: subject },
          Body: {
            Html: { Data: body },
            Text: { Data: this.stripHtml(body) },
          },
        },
      })
    );
  }

  /**
   * Send in-app notification
   * Requirement 9.4
   */
  async sendInAppNotification(input: CreateNotificationInput): Promise<Notification> {
    const notification = Notification.create(input);

    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: notification.toObject(),
      })
    );

    return notification;
  }


  /**
   * Broadcast notification to all restaurants
   * Requirement 3.4: Broadcast request to all registered and approved restaurants
   */
  async broadcastToRestaurants(
    restaurantEmails: string[],
    requestId: string,
    data: EmailTemplateData
  ): Promise<void> {
    const emailPromises = restaurantEmails.map((email) =>
      this.sendEmail(email, 'new_request', { ...data, requestId })
    );

    await Promise.all(emailPromises);
  }

  /**
   * Get user notifications
   */
  async getUserNotifications(userId: string): Promise<Notification[]> {
    const result = await this.docClient.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: 'user-index',
        KeyConditionExpression: 'userId = :userId',
        ExpressionAttributeValues: {
          ':userId': userId,
        },
        ScanIndexForward: false,
      })
    );

    return (result.Items || []).map((item) => new Notification(item as INotification));
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { notificationId },
        UpdateExpression: 'SET isRead = :isRead',
        ExpressionAttributeValues: {
          ':isRead': true,
        },
      })
    );
  }

  /**
   * Notify customer of new quote
   * Requirement 6.4
   */
  async notifyCustomerOfQuote(
    customerEmail: string,
    data: EmailTemplateData
  ): Promise<void> {
    await this.sendEmail(customerEmail, 'new_quote', data);
  }

  /**
   * Notify restaurant of accepted quote
   * Requirement 8.2
   */
  async notifyRestaurantOfAcceptance(
    restaurantEmail: string,
    data: EmailTemplateData
  ): Promise<void> {
    await this.sendEmail(restaurantEmail, 'quote_accepted', data);
  }


  /**
   * Render email template
   */
  private renderTemplate(
    template: string,
    data: EmailTemplateData
  ): { subject: string; body: string } {
    const templates: Record<string, { subject: string; body: string }> = {
      new_request: {
        subject: 'New Bulk Food Order Request',
        body: `
          <h2>New Order Request Available</h2>
          <p>A new bulk food order request has been submitted.</p>
          <p><strong>Request ID:</strong> ${data.requestId}</p>
          <p><strong>Customer:</strong> ${data.customerName}</p>
          <p><strong>Event Date:</strong> ${data.eventDate}</p>
          <p>Log in to your dashboard to view details and submit a quote.</p>
        `,
      },
      new_quote: {
        subject: 'New Quote Received for Your Order Request',
        body: `
          <h2>New Quote Received</h2>
          <p>Hi ${data.recipientName},</p>
          <p>You have received a new quote for your order request.</p>
          <p><strong>Restaurant:</strong> ${data.restaurantName}</p>
          <p><strong>Total Amount:</strong> $${data.totalAmount?.toFixed(2)}</p>
          <p>Log in to your dashboard to view and compare quotes.</p>
        `,
      },
      quote_accepted: {
        subject: 'Your Quote Has Been Accepted!',
        body: `
          <h2>Congratulations!</h2>
          <p>Your quote has been accepted by ${data.customerName}.</p>
          <p><strong>Order ID:</strong> ${data.orderId}</p>
          <p><strong>Event Date:</strong> ${data.eventDate}</p>
          <p><strong>Total Amount:</strong> $${data.totalAmount?.toFixed(2)}</p>
          <p>Log in to your dashboard to view order details.</p>
        `,
      },
    };

    const templateData = templates[template] || {
      subject: 'Notification',
      body: '<p>You have a new notification.</p>',
    };

    return templateData;
  }

  /**
   * Strip HTML tags for plain text email
   */
  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}
