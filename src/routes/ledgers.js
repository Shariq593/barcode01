const express = require('express');
const router = express.Router();
const ledgerController = require('../controllers/ledgerController');
const { authenticateToken, requireCashier, requireViewer } = require('../middleware/auth');
const { 
  validateLedger, 
  validateUUID, 
  validatePagination, 
  validateDateRange 
} = require('../middleware/validation');

// Protected routes
router.get('/', authenticateToken, requireViewer, validatePagination, ledgerController.getAllLedgers);
router.get('/customers', authenticateToken, requireViewer, ledgerController.getCustomers);
router.get('/suppliers', authenticateToken, requireViewer, ledgerController.getSuppliers);
router.get('/outstanding', authenticateToken, requireViewer, ledgerController.getOutstandingAmounts);
router.get('/phone/:phone', authenticateToken, requireViewer, ledgerController.getLedgerByPhone);
router.get('/:id', authenticateToken, requireViewer, validateUUID, ledgerController.getLedgerById);
router.get('/:id/statement', authenticateToken, requireViewer, validateUUID, validateDateRange, ledgerController.getLedgerStatement);
router.get('/:id/invoices', authenticateToken, requireViewer, validateUUID, validateDateRange, ledgerController.getLedgerInvoices);
router.get('/:id/summary', authenticateToken, requireViewer, validateUUID, ledgerController.getLedgerSummary);

// Cashier and Admin routes
router.post('/', authenticateToken, requireCashier, validateLedger, ledgerController.createLedger);
router.put('/:id', authenticateToken, requireCashier, validateUUID, validateLedger, ledgerController.updateLedger);
router.delete('/:id', authenticateToken, requireCashier, validateUUID, ledgerController.deleteLedger);
router.post('/transactions', authenticateToken, requireCashier, ledgerController.createTransaction);

module.exports = router; 