const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'your-secret-key-for-development';

// Middleware
app.use(cors());
app.use(express.json());

// File-based storage system
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const REQUESTS_FILE = path.join(DATA_DIR, 'requests.json');
const QUOTES_FILE = path.join(DATA_DIR, 'quotes.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Storage functions
function loadData(filePath, defaultValue = []) {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error(`Error loading data from ${filePath}:`, error);
  }
  return defaultValue;
}

function saveData(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return true;
  } catch (error) {
    console.error(`Error saving data to ${filePath}:`, error);
    return false;
  }
}

// Load existing data or initialize with empty arrays
let users = loadData(USERS_FILE, []);
let requests = loadData(REQUESTS_FILE, []);
let quotes = loadData(QUOTES_FILE, []);
let orders = loadData(ORDERS_FILE, []);

// Initialize sample users with proper password hashing (only if no users exist)
async function initializeSampleData() {
  if (users.length === 0) {
    console.log('🔄 Initializing sample users...');
    const hashedPassword = await bcrypt.hash('password123', 10);
    
    // Sample restaurants
    users.push({
      userId: 'rest-1',
      email: 'mario@italiandelight.com',
      password: hashedPassword,
      role: 'restaurant',
      name: 'Mario Rossi',
      phoneNumber: '+1-555-0101',
      address: '123 Little Italy St, New York, NY',
      restaurantName: 'Italian Delight',
      cuisineTypes: ['Italian', 'Mediterranean'],
      isApproved: true,
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    users.push({
      userId: 'rest-2',
      email: 'chef@spicekitchen.com',
      password: hashedPassword,
      role: 'restaurant',
      name: 'Priya Sharma',
      phoneNumber: '+1-555-0102',
      address: '456 Curry Lane, San Francisco, CA',
      restaurantName: 'Spice Kitchen',
      cuisineTypes: ['Indian', 'Asian', 'Vegetarian'],
      isApproved: true,
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    users.push({
      userId: 'rest-3',
      email: 'owner@tacofiesta.com',
      password: hashedPassword,
      role: 'restaurant',
      name: 'Carlos Rodriguez',
      phoneNumber: '+1-555-0103',
      address: '789 Fiesta Blvd, Austin, TX',
      restaurantName: 'Taco Fiesta',
      cuisineTypes: ['Mexican', 'Tex-Mex'],
      isApproved: true,
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Sample customer
    users.push({
      userId: 'cust-1',
      email: 'john@company.com',
      password: hashedPassword,
      role: 'customer',
      name: 'John Smith',
      phoneNumber: '+1-555-0201',
      address: '100 Corporate Plaza, Business City, NY',
      isApproved: true,
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Save sample users to file
    saveData(USERS_FILE, users);
    console.log('✅ Sample users initialized and saved to file');
  } else {
    console.log(`✅ Loaded ${users.length} existing users from file`);
  }

  // Initialize sample requests and quotes if none exist
  if (requests.length === 0) {
    requests.push({
      requestId: 'req-1',
      customerId: 'cust-1',
      customerName: 'John Smith',
      eventDate: '2025-12-20',
      eventTime: '12:00',
      guestCount: 50,
      mealType: 'lunch',
      serviceType: 'delivery',
      deliveryAddress: '100 Corporate Plaza, Business City, NY',
      menuItems: [
        { itemId: 'live-1', itemName: 'Pav Bhaji Live Station', quantity: 1, unitPrice: 16, servings: 400, servingUnit: 'servings', totalPrice: 16 },
        { itemId: 'live-2', itemName: 'Chat Samosa/Papdi Live Station', quantity: 1, unitPrice: 22, servings: 400, servingUnit: 'servings', totalPrice: 22 }
      ],
      notes: 'Corporate lunch for 50 people. Please include vegetarian options.',
      status: 'quoted',
      quoteCount: 2,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    quotes.push({
      quoteId: 'quote-1',
      requestId: 'req-1',
      restaurantId: 'rest-1',
      restaurantName: 'Italian Delight',
      itemPrices: [
        { itemId: 'live-1', itemName: 'Pav Bhaji Live Station', quantity: 1, unitPrice: 16, totalPrice: 16 },
        { itemId: 'live-2', itemName: 'Chat Samosa/Papdi Live Station', quantity: 1, unitPrice: 22, totalPrice: 22 }
      ],
      subtotal: 38,
      deliveryCharge: 5,
      totalAmount: 43,
      preparationTime: 120,
      comments: 'Fresh ingredients, authentic flavors. Can accommodate dietary restrictions.',
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    quotes.push({
      quoteId: 'quote-2',
      requestId: 'req-1',
      restaurantId: 'rest-2',
      restaurantName: 'Spice Kitchen',
      itemPrices: [
        { itemId: 'live-1', itemName: 'Pav Bhaji Live Station', quantity: 1, unitPrice: 15, totalPrice: 15 },
        { itemId: 'live-2', itemName: 'Chat Samosa/Papdi Live Station', quantity: 1, unitPrice: 21, totalPrice: 21 }
      ],
      subtotal: 36,
      deliveryCharge: 4,
      totalAmount: 40,
      preparationTime: 90,
      comments: 'Authentic Indian flavors with vegetarian options. Includes complimentary chutneys.',
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    saveData(REQUESTS_FILE, requests);
    saveData(QUOTES_FILE, quotes);
    console.log('✅ Sample requests and quotes initialized');
  }
}


const menuItems = [
  // Live Stations
  {
    itemId: 'live-1',
    name: 'Pav Bhaji Live Station',
    category: 'Live Station',
    description: 'Fresh pav bhaji prepared live with authentic spices',
    servingUnit: 'servings',
    basePrice: 16, // ~$16 for 400 servings
    servings: 400,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'live-2',
    name: 'Chat Samosa/Papdi Live Station',
    category: 'Live Station',
    description: 'Live chat counter with samosa and papdi chaat',
    servingUnit: 'servings',
    basePrice: 22, // ~$22 for 400 servings
    servings: 400,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'live-3',
    name: 'Poori with Aloo Curry',
    category: 'Live Station',
    description: 'Fresh poori with spiced potato curry - 700 half portions',
    servingUnit: 'half portions',
    basePrice: 11, // ~$11 for 700 half portions
    servings: 700,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'live-4',
    name: 'Butter Chapati with Aloo Chana',
    category: 'Live Station',
    description: 'Fresh butter chapati with aloo chana curry',
    servingUnit: 'pieces',
    basePrice: 7, // ~$7 for 400 pieces
    servings: 400,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'live-5',
    name: 'Jaleri Live Station',
    category: 'Live Station',
    description: 'Fresh jaleri prepared live',
    servingUnit: 'pieces',
    basePrice: 7, // ~$7 for 400 pieces
    servings: 400,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'live-6',
    name: 'Basundi',
    category: 'Live Station',
    description: 'Traditional basundi dessert',
    servingUnit: 'servings',
    basePrice: 7, // ~$7 for 300 servings
    servings: 300,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'live-7',
    name: 'Cot Mirchi Chat',
    category: 'Live Station',
    description: 'Spicy cot mirchi chat',
    servingUnit: 'servings',
    basePrice: 7, // ~$7 for 400 servings
    servings: 400,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },

  // Handy Display Items
  {
    itemId: 'handy-1',
    name: 'Pachi Mirchi Paneer Pulav',
    category: 'Handy Display',
    description: 'Spiced paneer pulav with pachi mirchi',
    servingUnit: 'servings',
    basePrice: 15, // ~$15 for 300 servings
    servings: 300,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'handy-2',
    name: 'Methi Chaman',
    category: 'Handy Display',
    description: 'Fenugreek leaves with paneer curry',
    servingUnit: 'servings',
    basePrice: 10, // ~$10 for 500 servings
    servings: 500,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },

  // Other Items
  {
    itemId: 'other-1',
    name: 'Dal (Mixed)',
    category: 'Other',
    description: 'Mixed dal preparation',
    servingUnit: 'servings',
    basePrice: 2, // ~$2 for 100 servings
    servings: 100,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'other-2',
    name: 'Roti Pachadi',
    category: 'Other',
    description: 'Traditional roti pachadi',
    servingUnit: 'servings',
    basePrice: 1, // ~$1 for 150 servings
    servings: 150,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'other-3',
    name: 'Onion Yogurt Chutney',
    category: 'Other',
    description: 'Fresh onion yogurt chutney',
    servingUnit: 'servings',
    basePrice: 0.5, // ~$0.50 for 100 servings
    servings: 100,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'other-4',
    name: 'Chai',
    category: 'Other',
    description: 'Traditional Indian tea',
    servingUnit: 'cups',
    basePrice: 4, // ~$4 for 100 cups
    servings: 100,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'other-5',
    name: 'Mango Lassi',
    category: 'Other',
    description: 'Fresh mango lassi',
    servingUnit: 'glasses',
    basePrice: 12, // ~$12 for 400 glasses
    servings: 400,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    itemId: 'other-6',
    name: 'White Rice',
    category: 'Other',
    description: 'Steamed white rice',
    servingUnit: 'servings',
    basePrice: 1, // ~$1 for 100 servings
    servings: 100,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Auth middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Invalid token' } });
    }
    req.user = user;
    next();
  });
};

// Auth Routes
app.post('/auth/register/customer', async (req, res) => {
  try {
    const { name, email, password, phoneNumber, address } = req.body;
    
    // Check if user already exists
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      return res.status(409).json({ error: { code: 'USER_EXISTS', message: 'User already exists' } });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    
    const user = {
      userId,
      email,
      password: hashedPassword,
      role: 'customer',
      name,
      phoneNumber,
      address,
      isApproved: true,
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    users.push(user);
    saveData(USERS_FILE, users);

    res.status(201).json({
      userId,
      email,
      message: 'Registration successful',
      requiresVerification: false
    });
  } catch (error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Registration failed' } });
  }
});

app.post('/auth/register/restaurant', async (req, res) => {
  try {
    const { restaurantName, ownerName, email, password, phoneNumber, address, cuisineTypes } = req.body;
    
    // Check if user already exists
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      return res.status(409).json({ error: { code: 'USER_EXISTS', message: 'User already exists' } });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    
    const user = {
      userId,
      email,
      password: hashedPassword,
      role: 'restaurant',
      name: ownerName,
      phoneNumber,
      address,
      restaurantName,
      cuisineTypes,
      isApproved: true, // Auto-approve for demo
      isEmailVerified: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    users.push(user);
    saveData(USERS_FILE, users);

    res.status(201).json({
      userId,
      email,
      message: 'Registration successful',
      requiresVerification: false
    });
  } catch (error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Registration failed' } });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' } });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' } });
    }

    const token = jwt.sign(
      { userId: user.userId, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      accessToken: token,
      refreshToken: token, // Same for demo
      expiresIn: 86400,
      user: {
        userId: user.userId,
        email: user.email,
        role: user.role,
        name: user.name,
        restaurantName: user.restaurantName
      }
    });
  } catch (error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Login failed' } });
  }
});

// Menu Routes
app.get('/menu', (req, res) => {
  res.json(menuItems.filter(item => item.isActive));
});

app.get('/menu/:id', (req, res) => {
  const item = menuItems.find(m => m.itemId === req.params.id);
  if (!item) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Menu item not found' } });
  }
  res.json(item);
});

// Request Routes
app.post('/requests', authenticateToken, (req, res) => {
  try {
    console.log('Received request body:', req.body);
    console.log('User:', req.user);
    
    const { 
      customerName, 
      eventDate, 
      eventTime, 
      guestCount,
      mealType, 
      serviceType, 
      deliveryAddress, 
      budget,
      menuItems, 
      dietaryRestrictions,
      notes 
    } = req.body;
    
    const requestId = uuidv4();
    const request = {
      requestId,
      customerId: req.user.userId,
      customerName,
      eventDate,
      eventTime,
      guestCount,
      mealType,
      serviceType,
      deliveryAddress,
      budget,
      menuItems,
      dietaryRestrictions,
      notes,
      status: 'pending',
      quoteCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    console.log('Created request:', request);
    requests.push(request);
    saveData(REQUESTS_FILE, requests);
    console.log('Total requests now:', requests.length);
    
    res.status(201).json(request);
  } catch (error) {
    console.error('Error creating request:', error);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to create request' } });
  }
});

app.get('/requests', authenticateToken, (req, res) => {
  let userRequests;
  
  if (req.user.role === 'customer') {
    userRequests = requests.filter(r => r.customerId === req.user.userId);
  } else if (req.user.role === 'restaurant') {
    userRequests = requests.filter(r => r.status === 'pending' || r.status === 'quoted');
  } else {
    userRequests = requests;
  }

  res.json(userRequests);
});

app.get('/requests/:id', authenticateToken, (req, res) => {
  const request = requests.find(r => r.requestId === req.params.id);
  if (!request) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Request not found' } });
  }
  res.json(request);
});

// Quote Routes
app.post('/quotes', authenticateToken, (req, res) => {
  try {
    const { requestId, itemPrices, deliveryCharge = 0, preparationTime, comments } = req.body;
    
    const request = requests.find(r => r.requestId === requestId);
    if (!request) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Request not found' } });
    }

    const restaurant = users.find(u => u.userId === req.user.userId);
    const subtotal = itemPrices.reduce((sum, item) => sum + item.totalPrice, 0);
    const totalAmount = subtotal + deliveryCharge;

    const quoteId = uuidv4();
    const quote = {
      quoteId,
      requestId,
      restaurantId: req.user.userId,
      restaurantName: restaurant.restaurantName || restaurant.name,
      itemPrices,
      subtotal,
      deliveryCharge,
      totalAmount,
      preparationTime,
      comments,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    quotes.push(quote);
    saveData(QUOTES_FILE, quotes);

    // Update request quote count
    request.quoteCount += 1;
    if (request.status === 'pending') {
      request.status = 'quoted';
    }
    saveData(REQUESTS_FILE, requests);

    res.status(201).json(quote);
  } catch (error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to create quote' } });
  }
});

app.get('/quotes', authenticateToken, (req, res) => {
  const { requestId } = req.query;
  
  let userQuotes;
  
  if (requestId) {
    userQuotes = quotes.filter(q => q.requestId === requestId);
  } else if (req.user.role === 'customer') {
    const customerRequests = requests.filter(r => r.customerId === req.user.userId);
    const requestIds = customerRequests.map(r => r.requestId);
    userQuotes = quotes.filter(q => requestIds.includes(q.requestId));
  } else if (req.user.role === 'restaurant') {
    userQuotes = quotes.filter(q => q.restaurantId === req.user.userId);
  } else {
    userQuotes = quotes;
  }

  res.json(userQuotes);
});

app.post('/quotes/:id/accept', authenticateToken, (req, res) => {
  try {
    const quote = quotes.find(q => q.quoteId === req.params.id);
    if (!quote) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Quote not found' } });
    }

    const request = requests.find(r => r.requestId === quote.requestId);
    if (!request || request.customerId !== req.user.userId) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied' } });
    }

    // Accept the quote
    quote.status = 'accepted';

    // Reject other quotes for the same request
    quotes.forEach(q => {
      if (q.requestId === quote.requestId && q.quoteId !== quote.quoteId) {
        q.status = 'rejected';
      }
    });

    // Update request status
    request.status = 'confirmed';

    // Create order
    const orderId = uuidv4();
    const order = {
      orderId,
      requestId: request.requestId,
      quoteId: quote.quoteId,
      customerId: request.customerId,
      restaurantId: quote.restaurantId,
      customerName: request.customerName,
      restaurantName: quote.restaurantName,
      eventDate: request.eventDate,
      eventTime: request.eventTime,
      serviceType: request.serviceType,
      deliveryAddress: request.deliveryAddress,
      items: quote.itemPrices,
      subtotal: quote.subtotal,
      deliveryCharge: quote.deliveryCharge,
      totalAmount: quote.totalAmount,
      status: 'confirmed',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    orders.push(order);
    saveData(ORDERS_FILE, orders);
    saveData(QUOTES_FILE, quotes);
    saveData(REQUESTS_FILE, requests);

    res.json({ quote, order });
  } catch (error) {
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to accept quote' } });
  }
});

// Order Routes
app.get('/orders', authenticateToken, (req, res) => {
  let userOrders;
  
  if (req.user.role === 'customer') {
    userOrders = orders.filter(o => o.customerId === req.user.userId);
  } else if (req.user.role === 'restaurant') {
    userOrders = orders.filter(o => o.restaurantId === req.user.userId);
  } else {
    userOrders = orders;
  }

  res.json(userOrders);
});

app.get('/orders/:id', authenticateToken, (req, res) => {
  const order = orders.find(o => o.orderId === req.params.id);
  if (!order) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Order not found' } });
  }
  res.json(order);
});

// Restaurant Routes
app.get('/restaurants', (req, res) => {
  const restaurants = users.filter(u => u.role === 'restaurant').map(r => ({
    userId: r.userId,
    restaurantName: r.restaurantName,
    ownerName: r.name,
    cuisineTypes: r.cuisineTypes,
    address: r.address,
    phoneNumber: r.phoneNumber
  }));
  res.json(restaurants);
});

app.get('/restaurants/:id', (req, res) => {
  const restaurant = users.find(u => u.userId === req.params.id && u.role === 'restaurant');
  if (!restaurant) {
    return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Restaurant not found' } });
  }
  
  const restaurantData = {
    userId: restaurant.userId,
    restaurantName: restaurant.restaurantName,
    ownerName: restaurant.name,
    cuisineTypes: restaurant.cuisineTypes,
    address: restaurant.address,
    phoneNumber: restaurant.phoneNumber,
    email: restaurant.email
  };
  
  res.json(restaurantData);
});

// Admin Routes (for development)
app.get('/admin/users', (req, res) => {
  // Return users without passwords for security
  const safeUsers = users.map(user => ({
    userId: user.userId,
    email: user.email,
    role: user.role,
    name: user.name,
    restaurantName: user.restaurantName,
    phoneNumber: user.phoneNumber,
    address: user.address,
    cuisineTypes: user.cuisineTypes,
    createdAt: user.createdAt
  }));
  res.json(safeUsers);
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, async () => {
  console.log(`🚀 Bulk Food Ordering API Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📋 Menu items: ${menuItems.length} items loaded`);
  
  // Initialize sample data
  await initializeSampleData();
});