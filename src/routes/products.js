const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { authenticateToken, requireCashier, requireViewer } = require('../middleware/auth');
const { 
  validateProduct, 
  validateUUID, 
  validatePagination, 
  validateDateRange,
  validateBarcode 
} = require('../middleware/validation');

// Public routes (for barcode scanning)
router.get('/scan/:code', validateBarcode, productController.getProductByBarcode);

// Protected routes
router.get('/', authenticateToken, requireViewer, validatePagination, productController.getAllProducts);
router.get('/categories', authenticateToken, requireViewer, productController.getCategories);
router.get('/low-stock', authenticateToken, requireViewer, productController.getLowStockProducts);
router.get('/:id', authenticateToken, requireViewer, validateUUID, productController.getProductById);
router.get('/:id/stock-history', authenticateToken, requireViewer, validateUUID, validateDateRange, productController.getStockHistory);

// Cashier and Admin routes
router.post('/', authenticateToken, requireCashier, validateProduct, productController.createProduct);
router.put('/:id', authenticateToken, requireCashier, validateUUID, validateProduct, productController.updateProduct);
router.delete('/:id', authenticateToken, requireCashier, validateUUID, productController.deleteProduct);
router.put('/:id/stock', authenticateToken, requireCashier, validateUUID, productController.updateStock);

// Admin only routes
router.post('/bulk-import', authenticateToken, requireCashier, productController.bulkImportProducts);

module.exports = router; 