/**
 * Notification Model with Serialization
 */

import { v4 as uuidv4 } from 'uuid';
import { NotificationSchema } from './schemas';
import type { Notification as INotification, NotificationType } from './types';

/**
 * Input for creating a new Notification
 */
export interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  actionUrl?: string;
}

/**
 * Notification class with serialization support
 */
export class Notification implements INotification {
  readonly notificationId: string;
  readonly userId: string;
  readonly title: string;
  readonly message: string;
  readonly type: NotificationType;
  readonly actionUrl?: string;
  readonly isRead: boolean;
  readonly createdAt: string;

  constructor(data: INotification) {
    this.notificationId = data.notificationId;
    this.userId = data.userId;
    this.title = data.title;
    this.message = data.message;
    this.type = data.type;
    this.actionUrl = data.actionUrl;
    this.isRead = data.isRead;
    this.createdAt = data.createdAt;
  }

  /**
   * Create a new Notification
   */
  static create(input: CreateNotificationInput): Notification {
    const now = new Date().toISOString();
    const data: INotification = {
      notificationId: uuidv4(),
      userId: input.userId,
      title: input.title,
      message: input.message,
      type: input.type,
      actionUrl: input.actionUrl,
      isRead: false,
      createdAt: now,
    };

    return new Notification(data);
  }


  /**
   * Mark notification as read
   */
  markAsRead(): Notification {
    const data: INotification = {
      ...this.toObject(),
      isRead: true,
    };
    return new Notification(data);
  }

  /**
   * Serialize Notification to JSON string
   */
  toJSON(): string {
    const obj: INotification = {
      notificationId: this.notificationId,
      userId: this.userId,
      title: this.title,
      message: this.message,
      type: this.type,
      actionUrl: this.actionUrl,
      isRead: this.isRead,
      createdAt: this.createdAt,
    };
    return JSON.stringify(obj);
  }

  /**
   * Deserialize Notification from JSON string
   */
  static fromJSON(json: string): Notification {
    const parsed = JSON.parse(json);
    const validated = NotificationSchema.parse(parsed);
    return new Notification(validated);
  }

  /**
   * Convert to plain object (for DynamoDB storage)
   */
  toObject(): INotification {
    return {
      notificationId: this.notificationId,
      userId: this.userId,
      title: this.title,
      message: this.message,
      type: this.type,
      actionUrl: this.actionUrl,
      isRead: this.isRead,
      createdAt: this.createdAt,
    };
  }

  /**
   * Validate a Notification object against the schema
   */
  static validate(data: unknown): INotification {
    return NotificationSchema.parse(data);
  }
}
