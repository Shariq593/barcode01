# Vyapar Billing Backend

A complete, production-ready backend for a Vyapar-style offline-first retail billing application with multi-LAN sync and barcode support.

## 🚀 Features

- **Product Management**: Complete product catalog with barcode support
- **Customer & Supplier Ledger**: Financial tracking for customers and suppliers
- **Invoice Generation**: GST-compliant invoice creation with automatic calculations
- **Stock Management**: Real-time stock tracking with movement history
- **Multi-LAN Sync**: Offline-first architecture with peer-to-peer synchronization
- **Barcode System**: EAN-13 barcode generation, validation, and scanning
- **Role-Based Access**: Admin, Cashier, and Viewer roles with proper permissions
- **Comprehensive Reporting**: Sales reports, ledger statements, and analytics

## 🛠️ Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **ORM**: Sequelize (supports SQLite and MySQL)
- **Authentication**: JWT with bcrypt
- **Validation**: express-validator
- **Security**: Helmet, CORS
- **Database**: SQLite (single-PC) / MySQL (multi-PC LAN)

## 📋 Prerequisites

- Node.js 16+ 
- npm or yarn
- SQLite (included) or MySQL (for multi-PC setup)

## 🚀 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd vyapar-billing-backend
npm install
```

### 2. Environment Setup

Copy the environment file and configure:

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```env
# Database Configuration
DB_TYPE=sqlite
DB_PATH=./database.sqlite

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h

# Server Configuration
PORT=3000
NODE_ENV=development

# Sync Configuration
SYNC_INTERVAL=30000
SYNC_ENABLED=true
NODE_ID=node-001

# Barcode Configuration
BARCODE_PREFIX=890
```

### 3. Start the Server

```bash
npm start
```

The server will start on `http://localhost:3000`

### 4. Default Login

A default admin user is created automatically:
- **Username**: admin
- **Password**: admin123

⚠️ **Important**: Change the default password after first login!

## 📚 API Documentation

### Authentication

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

#### Register (Admin only)
```http
POST /api/auth/register
Authorization: Bearer <token>
Content-Type: application/json

{
  "username": "cashier1",
  "email": "cashier@store.com",
  "password": "password123",
  "role": "cashier"
}
```

### Products

#### Get All Products
```http
GET /api/products?page=1&limit=20&category=electronics&search=laptop
Authorization: Bearer <token>
```

#### Create Product
```http
POST /api/products
Authorization: Bearer <token>
Content-Type: application/json

{
  "category": "Electronics",
  "productName": "Laptop Dell XPS 13",
  "size": "13 inch",
  "HSNCode": "8471",
  "stockPcs": 10,
  "pcsPerBox": 1,
  "pRate": 45000,
  "sRate": 50000,
  "MRP": 55000,
  "articleNo": "DELL-XPS-13",
  "barcodeNo": "8901234567890",
  "lowStockThreshold": 5
}
```

#### Scan Barcode
```http
GET /api/products/scan/8901234567890
```

### Invoices

#### Create Invoice
```http
POST /api/invoices
Authorization: Bearer <token>
Content-Type: application/json

{
  "type": "sale",
  "customerId": "customer-uuid",
  "invoiceDate": "2024-01-15",
  "items": [
    {
      "productId": "product-uuid",
      "quantity": 2,
      "unitPrice": 50000,
      "discountPercentage": 5
    }
  ],
  "discountPercentage": 2,
  "paymentMode": "cash",
  "notes": "Customer requested discount"
}
```

#### Get Invoice
```http
GET /api/invoices/invoice-uuid
Authorization: Bearer <token>
```

### Ledgers

#### Create Customer
```http
POST /api/ledgers
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "John Doe",
  "category": "customer",
  "openingBalance": 0,
  "address": "123 Main St, City",
  "state": "Maharashtra",
  "pincode": "400001",
  "phone1": "9876543210",
  "gstNo": "27ABCDE1234F1Z5",
  "email": "john@example.com"
}
```

#### Get Ledger Statement
```http
GET /api/ledgers/ledger-uuid/statement?startDate=2024-01-01&endDate=2024-01-31
Authorization: Bearer <token>
```

### Barcodes

#### Generate Barcode
```http
POST /api/barcodes/generate
Authorization: Bearer <token>
```

#### Bulk Import Barcodes
```http
POST /api/barcodes/bulk-import
Authorization: Bearer <token>
Content-Type: application/json

{
  "barcodeData": [
    {
      "productId": "product-uuid",
      "barcode": "8901234567890"
    }
  ]
}
```

### Sync

#### Get Sync Status
```http
GET /api/sync/status
Authorization: Bearer <token>
```

#### Push Sync Data
```http
POST /api/sync/push
Authorization: Bearer <token>
Content-Type: application/json

{
  "lastSyncTime": "2024-01-15T10:00:00Z"
}
```

## 🏗️ Database Schema

### Core Tables

- **users**: User accounts with role-based access
- **products**: Product catalog with inventory tracking
- **ledgers**: Customers and suppliers with financial data
- **invoices**: Sales and purchase invoices
- **invoice_items**: Line items in invoices
- **product_ledgers**: Stock movement history
- **financial_ledgers**: Financial transaction history

### Key Relationships

- Products → Invoice Items (one-to-many)
- Ledgers → Invoices (one-to-many)
- Invoices → Invoice Items (one-to-many)
- Products → Product Ledger (one-to-many)
- Ledgers → Financial Ledger (one-to-many)

## 🔄 Multi-LAN Sync

The application supports offline-first operation with peer-to-peer synchronization:

### Sync Features

- **Conflict Resolution**: Last-writer-wins strategy with timestamps
- **Incremental Sync**: Only sync changed data since last sync
- **Transaction Safety**: Database transactions ensure data consistency
- **Node Identification**: Unique node IDs prevent self-sync loops

### Sync Process

1. **Push**: Export local changes to other nodes
2. **Pull**: Import changes from other nodes
3. **Conflict Detection**: Identify concurrent modifications
4. **Resolution**: Apply conflict resolution strategy
5. **Validation**: Ensure data integrity

## 📊 Reporting

### Available Reports

- **Sales Report**: Daily/monthly sales with totals
- **Stock Report**: Current stock levels and movements
- **Ledger Statement**: Customer/supplier transaction history
- **Invoice Statistics**: Invoice counts and amounts by status
- **Barcode Coverage**: Products with/without barcodes

## 🔐 Security

### Authentication & Authorization

- **JWT Tokens**: Secure token-based authentication
- **Role-Based Access**: Admin, Cashier, Viewer roles
- **Password Hashing**: bcrypt with salt rounds
- **Input Validation**: Comprehensive request validation
- **SQL Injection Protection**: Sequelize ORM protection

### Security Headers

- **Helmet**: Security headers middleware
- **CORS**: Cross-origin resource sharing configuration
- **Rate Limiting**: Built-in Express rate limiting
- **Input Sanitization**: Validation and sanitization

## 🧪 Testing

### Run Tests
```bash
npm test
```

### Test Coverage
- Unit tests for controllers
- Integration tests for API endpoints
- Database transaction tests
- Authentication tests

## 📦 Deployment

### Production Setup

1. **Environment Variables**
   ```env
   NODE_ENV=production
   DB_TYPE=mysql
   DB_HOST=your-mysql-host
   DB_NAME=vyapar_billing
   DB_USERNAME=your-username
   DB_PASSWORD=your-password
   JWT_SECRET=your-production-secret
   ```

2. **Database Migration**
   ```bash
   npm run migrate
   ```

3. **Process Manager**
   ```bash
   npm install -g pm2
   pm2 start src/app.js --name vyapar-billing
   ```

### Docker Deployment

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the API documentation at `/api`
- Review the health check at `/health`

## 🔄 Changelog

### v1.0.0
- Initial release
- Complete billing system
- Multi-LAN sync support
- Barcode management
- Role-based access control
- Comprehensive reporting

---

**Built with ❤️ for retail businesses** 