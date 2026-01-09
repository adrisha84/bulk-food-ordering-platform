/**
 * Demo Data Seed Script
 * Requirements: 15.1, 15.2, 15.3
 */

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });
const docClient = DynamoDBDocumentClient.from(client);

// Demo customer accounts (Requirement 15.1)
const demoCustomers = [
  {
    userId: uuidv4(),
    email: 'customer1@demo.com',
    role: 'customer',
    name: 'John Smith',
    phoneNumber: '+1234567890',
    isApproved: true,
    isEmailVerified: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    userId: uuidv4(),
    email: 'customer2@demo.com',
    role: 'customer',
    name: 'Jane Doe',
    phoneNumber: '+1234567891',
    isApproved: true,
    isEmailVerified: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    userId: uuidv4(),
    email: 'customer3@demo.com',
    role: 'customer',
    name: 'Bob Wilson',
    phoneNumber: '+1234567892',
    isApproved: true,
    isEmailVerified: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];


// Demo restaurant accounts (Requirement 15.2)
const demoRestaurants = [
  {
    userId: uuidv4(),
    email: 'restaurant1@demo.com',
    role: 'restaurant',
    name: 'Mario Rossi',
    phoneNumber: '+1234567893',
    restaurantName: 'Italian Delights',
    cuisineTypes: ['Italian', 'Mediterranean'],
    address: '123 Main St, City',
    isApproved: true,
    isEmailVerified: true,
    rating: 4.5,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    userId: uuidv4(),
    email: 'restaurant2@demo.com',
    role: 'restaurant',
    name: 'Chen Wei',
    phoneNumber: '+1234567894',
    restaurantName: 'Golden Dragon',
    cuisineTypes: ['Chinese', 'Asian'],
    address: '456 Oak Ave, City',
    isApproved: true,
    isEmailVerified: true,
    rating: 4.2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// Demo menu items
const demoMenuItems = [
  {
    itemId: uuidv4(),
    name: 'Chicken Parmesan',
    category: 'Main Course',
    description: 'Breaded chicken with marinara and mozzarella',
    traySizes: [
      { size: 'small', servings: 10, description: 'Serves 10' },
      { size: 'medium', servings: 20, description: 'Serves 20' },
      { size: 'large', servings: 30, description: 'Serves 30' },
    ],
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    itemId: uuidv4(),
    name: 'Caesar Salad',
    category: 'Salad',
    description: 'Romaine lettuce with Caesar dressing',
    traySizes: [
      { size: 'small', servings: 10, description: 'Serves 10' },
      { size: 'large', servings: 25, description: 'Serves 25' },
    ],
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];


// Seed function
async function seedDemoData() {
  const usersTable = process.env.USERS_TABLE || 'Users';
  const menuItemsTable = process.env.MENU_ITEMS_TABLE || 'MenuItems';

  console.log('Seeding demo data...');

  // Seed customers
  for (const customer of demoCustomers) {
    await docClient.send(
      new PutCommand({ TableName: usersTable, Item: customer })
    );
    console.log(`Created customer: ${customer.email}`);
  }

  // Seed restaurants
  for (const restaurant of demoRestaurants) {
    await docClient.send(
      new PutCommand({ TableName: usersTable, Item: restaurant })
    );
    console.log(`Created restaurant: ${restaurant.restaurantName}`);
  }

  // Seed menu items
  for (const item of demoMenuItems) {
    await docClient.send(
      new PutCommand({ TableName: menuItemsTable, Item: item })
    );
    console.log(`Created menu item: ${item.name}`);
  }

  console.log('Demo data seeded successfully!');
  console.log('\nDemo Credentials:');
  console.log('Customers: customer1@demo.com, customer2@demo.com, customer3@demo.com');
  console.log('Restaurants: restaurant1@demo.com, restaurant2@demo.com');
  console.log('Password: Demo123! (set in Cognito)');
}

// Run if executed directly
seedDemoData().catch(console.error);

export { demoCustomers, demoRestaurants, demoMenuItems, seedDemoData };
