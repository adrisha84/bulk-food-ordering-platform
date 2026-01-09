/**
 * MenuItem Model with Serialization
 * Requirements: 12.1, 12.2, 12.3
 */

import { v4 as uuidv4 } from 'uuid';
import { MenuItemSchema } from './schemas';
import type { MenuItem as IMenuItem, TraySizeConfig } from './types';

/**
 * Input for creating a new MenuItem
 */
export interface CreateMenuItemInput {
  name: string;
  category: string;
  description?: string;
  traySizes: TraySizeConfig[];
}

/**
 * MenuItem class with serialization support
 */
export class MenuItem implements IMenuItem {
  readonly itemId: string;
  readonly name: string;
  readonly category: string;
  readonly description?: string;
  readonly traySizes: TraySizeConfig[];
  readonly isActive: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;

  constructor(data: IMenuItem) {
    this.itemId = data.itemId;
    this.name = data.name;
    this.category = data.category;
    this.description = data.description;
    this.traySizes = data.traySizes;
    this.isActive = data.isActive;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }

  /**
   * Create a new MenuItem
   * Requirement 12.1: Store item with name, category, and default tray sizes
   */
  static create(input: CreateMenuItemInput): MenuItem {
    const now = new Date().toISOString();
    const data: IMenuItem = {
      itemId: uuidv4(),
      name: input.name,
      category: input.category,
      description: input.description,
      traySizes: input.traySizes,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    return new MenuItem(data);
  }


  /**
   * Deactivate a menu item
   * Requirement 12.3: Exclude item from future request forms while preserving historical data
   */
  deactivate(): MenuItem {
    const data: IMenuItem = {
      ...this.toObject(),
      isActive: false,
      updatedAt: new Date().toISOString(),
    };
    return new MenuItem(data);
  }

  /**
   * Serialize MenuItem to JSON string
   */
  toJSON(): string {
    const obj: IMenuItem = {
      itemId: this.itemId,
      name: this.name,
      category: this.category,
      description: this.description,
      traySizes: this.traySizes,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
    return JSON.stringify(obj);
  }

  /**
   * Deserialize MenuItem from JSON string
   */
  static fromJSON(json: string): MenuItem {
    const parsed = JSON.parse(json);
    const validated = MenuItemSchema.parse(parsed);
    return new MenuItem(validated);
  }

  /**
   * Convert to plain object (for DynamoDB storage)
   */
  toObject(): IMenuItem {
    return {
      itemId: this.itemId,
      name: this.name,
      category: this.category,
      description: this.description,
      traySizes: this.traySizes,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }

  /**
   * Validate a MenuItem object against the schema
   */
  static validate(data: unknown): IMenuItem {
    return MenuItemSchema.parse(data);
  }
}
