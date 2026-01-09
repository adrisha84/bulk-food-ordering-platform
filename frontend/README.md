# Bulk Food Ordering Platform - Frontend

A React TypeScript frontend for the bulk event food ordering platform.

## Features

- **Customer Portal**: Register, create requests, compare quotes
- **Restaurant Portal**: View requests, submit quotes
- **Authentication**: Login/register with role-based access
- **Responsive Design**: Works on desktop and mobile

## Quick Start

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```

2. **Configure API URL:**
   ```bash
   cp .env.example .env
   # Edit .env and set REACT_APP_API_URL to your deployed API
   ```

3. **Start development server:**
   ```bash
   npm start
   ```

4. **Open browser:**
   Visit `http://localhost:3000`

## Demo Accounts

- **Customer**: customer1@demo.com / Demo123!
- **Restaurant**: restaurant1@demo.com / Demo123!

## Build for Production

```bash
npm run build
```

The build folder will contain the optimized production files.

## Deployment

Deploy the `build` folder to:
- AWS S3 + CloudFront
- Netlify
- Vercel
- Any static hosting service