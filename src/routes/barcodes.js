const express = require('express');
const router = express.Router();
const barcodeService = require('../services/barcodeService');
const { authenticateToken, requireCashier, requireViewer } = require('../middleware/auth');
const { validateBarcode } = require('../middleware/validation');

// Public routes (for barcode scanning)
router.get('/scan/:code', validateBarcode, async (req, res, next) => {
  try {
    const { code } = req.params;
    const product = await barcodeService.getProductByBarcode(code);
    
    res.status(200).json({
      success: true,
      data: { product }
    });
  } catch (error) {
    next(error);
  }
});

// Protected routes
router.get('/stats', authenticateToken, requireViewer, async (req, res, next) => {
  try {
    const stats = await barcodeService.getBarcodeStats();
    
    res.status(200).json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
});

router.get('/search/:pattern', authenticateToken, requireViewer, async (req, res, next) => {
  try {
    const { pattern } = req.params;
    const products = await barcodeService.searchByBarcodePattern(pattern);
    
    res.status(200).json({
      success: true,
      data: { products }
    });
  } catch (error) {
    next(error);
  }
});

router.get('/export', authenticateToken, requireViewer, async (req, res, next) => {
  try {
    const data = await barcodeService.exportBarcodeData();
    
    res.status(200).json({
      success: true,
      data: { barcodes: data }
    });
  } catch (error) {
    next(error);
  }
});

// Cashier and Admin routes
router.post('/generate', authenticateToken, requireCashier, async (req, res, next) => {
  try {
    const barcode = await barcodeService.generateBarcode();
    
    res.status(200).json({
      success: true,
      data: { barcode }
    });
  } catch (error) {
    next(error);
  }
});

router.post('/bulk-import', authenticateToken, requireCashier, async (req, res, next) => {
  try {
    const { barcodeData } = req.body;
    
    if (!Array.isArray(barcodeData)) {
      return res.status(400).json({
        success: false,
        message: 'Barcode data must be an array'
      });
    }
    
    const results = await barcodeService.bulkImportBarcodes(barcodeData);
    
    res.status(200).json({
      success: true,
      message: 'Bulk import completed',
      data: results
    });
  } catch (error) {
    next(error);
  }
});

router.post('/generate-missing', authenticateToken, requireCashier, async (req, res, next) => {
  try {
    const results = await barcodeService.generateMissingBarcodes();
    
    res.status(200).json({
      success: true,
      message: 'Missing barcodes generated',
      data: results
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router; 