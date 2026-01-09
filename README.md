# 🍽️ Bulk Food Ordering Platform

A comprehensive web application for connecting customers with restaurants for bulk event catering services.

## 🌟 Features

### For Customers
- **User Registration & Authentication** - Secure account creation and login
- **Event Request Creation** - Detailed bulk food order requests with menu selection
- **Quote Comparison** - View and compare quotes from multiple restaurants
- **Order Management** - Accept quotes and manage confirmed orders
- **Menu Selection** - Choose from comprehensive catering menu with live stations, handy displays, and other items

### For Restaurants
- **Restaurant Registration** - Register with cuisine types and business details
- **Request Viewing** - Browse available customer requests
- **Professional Quoting** - Submit detailed itemized quotes with pricing
- **Order Tracking** - Manage accepted orders and delivery schedules

### For Administrators
- **User Management** - View all registered customers and restaurants
- **System Statistics** - Monitor platform usage and activity
- **Data Oversight** - Access to all requests, quotes, and orders

## 🏗️ Architecture

### Frontend Options
1. **Simple Frontend** (`simple-frontend/index.html`) - Single-page HTML application
2. **React Frontend** (`frontend/`) - Full React TypeScript application

### Backend
- **Local Server** (`local-server/`) - Express.js API server with file-based storage
- **Serverless Backend** (`src/`) - AWS Lambda functions with DynamoDB (production-ready)

### Key Components
- **Authentication System** - JWT-based with role-based access control
- **Menu Management** - Comprehensive catering menu with 15+ items
- **Quote System** - Professional itemized pricing with delivery charges
- **Data Persistence** - File-based storage for development, DynamoDB for production

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd bulk-food-ordering-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   cd local-server && npm install
   cd ../frontend && npm install
   ```

3. **Start the local server**
   ```bash
   cd local-server
   npm start
   ```
   Server will run on http://localhost:3001

4. **Open the application**
   - **Simple Version**: Open `simple-frontend/index.html` in your browser
   - **React Version**: 
     ```bash
     cd frontend
     npm start
     ```

## 📋 Menu Categories

### Live Stations
- Pav Bhaji Live Station - $16 (400 servings)
- Chat Samosa/Papdi Live Station - $22 (400 servings)
- Poori with Aloo Curry - $11 (700 half portions)
- Butter Chapati with Aloo Chana - $7 (400 pieces)
- Jaleri Live Station - $7 (400 pieces)
- Basundi - $7 (300 servings)
- Cot Mirchi Chat - $7 (400 servings)

### Handy Display
- Pachi Mirchi Paneer Pulav - $15 (300 servings)
- Methi Chaman - $10 (500 servings)

### Other Items
- Dal (Mixed) - $2 (100 servings)
- Roti Pachadi - $1 (150 servings)
- Onion Yogurt Chutney - $0.50 (100 servings)
- Chai - $4 (100 cups)
- Mango Lassi - $12 (400 glasses)
- White Rice - $1 (100 servings)

## 🔐 Demo Accounts

### Customers
- **Email**: john@company.com
- **Password**: password123

### Restaurants
- **Italian Delight**: mario@italiandelight.com / password123
- **Spice Kitchen**: chef@spicekitchen.com / password123
- **Taco Fiesta**: owner@tacofiesta.com / password123

## 🛠️ API Endpoints

### Authentication
- `POST /auth/register/customer` - Register new customer
- `POST /auth/register/restaurant` - Register new restaurant
- `POST /auth/login` - User login

### Menu
- `GET /menu` - Get all active menu items
- `GET /menu/:id` - Get specific menu item

### Requests
- `POST /requests` - Create new request (authenticated)
- `GET /requests` - Get user's requests (authenticated)
- `GET /requests/:id` - Get specific request (authenticated)

### Quotes
- `POST /quotes` - Submit quote (restaurant only)
- `GET /quotes` - Get quotes (authenticated)
- `POST /quotes/:id/accept` - Accept quote (customer only)

### Orders
- `GET /orders` - Get user's orders (authenticated)
- `GET /orders/:id` - Get specific order (authenticated)

## 📁 Project Structure

```
bulk-food-ordering-platform/
├── simple-frontend/           # Single-page HTML application
│   └── index.html            # Main application file
├── frontend/                 # React TypeScript application
│   ├── src/
│   │   ├── components/       # Reusable components
│   │   ├── pages/           # Page components
│   │   ├── contexts/        # React contexts
│   │   └── services/        # API services
│   └── package.json
├── local-server/            # Express.js development server
│   ├── data/               # JSON data files
│   ├── server.js           # Main server file
│   └── package.json
├── src/                    # AWS Lambda serverless backend
│   ├── handlers/           # Lambda function handlers
│   ├── services/           # Business logic services
│   ├── models/             # Data models and types
│   └── utils/              # Utility functions
├── .kiro/                  # Kiro IDE specifications
│   └── specs/              # Feature specifications
└── README.md
```

## 🔧 Development

### Running Tests
```bash
npm test
```

### Building for Production
```bash
npm run build
```

### Deploying to AWS
```bash
npm run deploy
```

## 🌐 Deployment Options

### Local Development
- Use `local-server/` with file-based storage
- Perfect for development and testing

### Production (AWS)
- Deploy `src/` Lambda functions
- Use DynamoDB for data storage
- CloudFormation template included (`template.yaml`)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Built with Express.js, React, and AWS Lambda
- Designed for scalable bulk catering operations
- Comprehensive menu system based on authentic Indian cuisine
- Professional quote management system

## 📞 Support

For support, email your-email@example.com or create an issue in this repository.

---

**Made with ❤️ for the catering industry**