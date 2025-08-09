const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

// Import database and models
const { sequelize, testConnection } = require('./config/database');
require('./models'); // This loads all models and associations

// Import middleware
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Import routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const invoiceRoutes = require('./routes/invoices');
const ledgerRoutes = require('./routes/ledgers');
const syncRoutes = require('./routes/sync');
const barcodeRoutes = require('./routes/barcodes');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : true,
  credentials: true
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Vyapar Billing API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/ledgers', ledgerRoutes);
app.use('/api/sync', syncRoutes);
app.use('/api/barcodes', barcodeRoutes);

// API documentation endpoint
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'Vyapar Billing API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      products: '/api/products',
      invoices: '/api/invoices',
      ledgers: '/api/ledgers',
      sync: '/api/sync',
      barcodes: '/api/barcodes'
    },
    documentation: {
      description: 'Offline-first retail billing application with multi-LAN sync and barcode support',
      features: [
        'Product management with barcode support',
        'Customer and supplier ledger management',
        'Invoice generation with GST calculation',
        'Stock tracking and inventory management',
        'Multi-LAN synchronization',
        'Role-based access control',
        'Comprehensive reporting'
      ]
    }
  });
});

// 404 handler
app.use(notFound);

// Error handling middleware
app.use(errorHandler);

// Database initialization and server startup
const startServer = async () => {
  try {
    // Test database connection
    await testConnection();
    
    // Sync database models (create tables if they don't exist)
    await sequelize.sync({ alter: process.env.NODE_ENV === 'development' });
    console.log('Database synchronized successfully');

    // Create default admin user if no users exist
    const { User } = require('./models');
    const userCount = await User.count();
    
    if (userCount === 0) {
      const bcrypt = require('bcryptjs');
      const adminPassword = await bcrypt.hash('admin123', 12);
      
      await User.create({
        username: 'admin',
        email: 'admin@vyapar.com',
        password: adminPassword,
        role: 'admin',
        isActive: true
      });
      
      console.log('Default admin user created:');
      console.log('Username: admin');
      console.log('Password: admin123');
      console.log('Please change the password after first login!');
    }

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Vyapar Billing API server running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🗄️  Database: ${process.env.DB_TYPE || 'sqlite'}`);
      console.log(`🔗 API Documentation: http://localhost:${PORT}/api`);
      console.log(`❤️  Health Check: http://localhost:${PORT}/health`);
    });

  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await sequelize.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await sequelize.close();
  process.exit(0);
});

// Start the server
startServer();

module.exports = app; 