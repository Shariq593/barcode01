const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');
const { authenticateToken, requireCashier, requireViewer } = require('../middleware/auth');
const { 
  validateInvoice, 
  validateUUID, 
  validatePagination, 
  validateDateRange 
} = require('../middleware/validation');

// Protected routes
router.get('/', authenticateToken, requireViewer, validatePagination, validateDateRange, invoiceController.getAllInvoices);
router.get('/stats', authenticateToken, requireViewer, validateDateRange, invoiceController.getInvoiceStats);
router.get('/sales-report', authenticateToken, requireViewer, validateDateRange, invoiceController.getSalesReport);
router.get('/:id', authenticateToken, requireViewer, validateUUID, invoiceController.getInvoiceById);

// Cashier and Admin routes
router.post('/', authenticateToken, requireCashier, validateInvoice, invoiceController.createInvoice);
router.put('/:id/payment', authenticateToken, requireCashier, validateUUID, invoiceController.updatePayment);
router.put('/:id/cancel', authenticateToken, requireCashier, validateUUID, invoiceController.cancelInvoice);

module.exports = router; 