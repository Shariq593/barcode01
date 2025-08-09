const { body, param, query, validationResult } = require('express-validator');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

// Product validation rules
const validateProduct = [
  body('category').trim().isLength({ min: 1, max: 100 }).withMessage('Category is required (max 100 chars)'),
  body('productName').trim().isLength({ min: 1, max: 200 }).withMessage('Product name is required (max 200 chars)'),
  body('size').optional().trim().isLength({ max: 50 }).withMessage('Size must be less than 50 chars'),
  body('HSNCode').optional().trim().isLength({ max: 20 }).withMessage('HSN Code must be less than 20 chars'),
  body('stockPcs').isFloat({ min: 0 }).withMessage('Stock must be a positive number'),
  body('pcsPerBox').optional().isInt({ min: 1 }).withMessage('Pieces per box must be a positive integer'),
  body('pRate').isFloat({ min: 0 }).withMessage('Purchase rate must be a positive number'),
  body('sRate').isFloat({ min: 0 }).withMessage('Selling rate must be a positive number'),
  body('MRP').isFloat({ min: 0 }).withMessage('MRP must be a positive number'),
  body('articleNo').optional().trim().isLength({ max: 50 }).withMessage('Article number must be less than 50 chars'),
  body('barcodeNo').optional().trim().isLength({ min: 1, max: 50 }).withMessage('Barcode must be between 1-50 chars'),
  body('lowStockThreshold').optional().isInt({ min: 0 }).withMessage('Low stock threshold must be a non-negative integer'),
  handleValidationErrors
];

// Ledger validation rules
const validateLedger = [
  body('name').trim().isLength({ min: 1, max: 200 }).withMessage('Name is required (max 200 chars)'),
  body('category').isIn(['customer', 'supplier']).withMessage('Category must be customer or supplier'),
  body('openingBalance').isFloat().withMessage('Opening balance must be a number'),
  body('address').optional().trim().isLength({ max: 1000 }).withMessage('Address must be less than 1000 chars'),
  body('state').optional().trim().isLength({ max: 50 }).withMessage('State must be less than 50 chars'),
  body('pincode').optional().trim().isLength({ min: 6, max: 10 }).withMessage('Pincode must be 6-10 digits'),
  body('phone1').optional().trim().isLength({ min: 10, max: 15 }).withMessage('Phone must be 10-15 digits'),
  body('phone2').optional().trim().isLength({ min: 10, max: 15 }).withMessage('Phone must be 10-15 digits'),
  body('aadhar').optional().trim().isLength({ min: 12, max: 12 }).withMessage('Aadhar must be 12 digits'),
  body('pan').optional().trim().isLength({ min: 10, max: 10 }).withMessage('PAN must be 10 characters'),
  body('gstNo').optional().trim().isLength({ min: 15, max: 15 }).withMessage('GST number must be 15 characters'),
  body('email').optional().isEmail().withMessage('Invalid email format'),
  handleValidationErrors
];

// Invoice validation rules
const validateInvoice = [
  body('type').isIn(['sale', 'return', 'purchase']).withMessage('Type must be sale, return, or purchase'),
  body('customerId').optional().isUUID().withMessage('Invalid customer ID'),
  body('supplierId').optional().isUUID().withMessage('Invalid supplier ID'),
  body('invoiceDate').optional().isISO8601().withMessage('Invalid date format'),
  body('dueDate').optional().isISO8601().withMessage('Invalid due date format'),
  body('discountPercentage').optional().isFloat({ min: 0, max: 100 }).withMessage('Discount percentage must be 0-100'),
  body('paymentMode').optional().isIn(['cash', 'card', 'upi', 'bank_transfer', 'cheque']).withMessage('Invalid payment mode'),
  body('notes').optional().trim().isLength({ max: 1000 }).withMessage('Notes must be less than 1000 chars'),
  handleValidationErrors
];

// Invoice item validation rules
const validateInvoiceItem = [
  body('productId').isUUID().withMessage('Invalid product ID'),
  body('quantity').isFloat({ min: 0.01 }).withMessage('Quantity must be greater than 0'),
  body('unitPrice').isFloat({ min: 0 }).withMessage('Unit price must be positive'),
  body('discountPercentage').optional().isFloat({ min: 0, max: 100 }).withMessage('Discount percentage must be 0-100'),
  body('cgstPercentage').optional().isFloat({ min: 0, max: 100 }).withMessage('CGST percentage must be 0-100'),
  body('sgstPercentage').optional().isFloat({ min: 0, max: 100 }).withMessage('SGST percentage must be 0-100'),
  body('igstPercentage').optional().isFloat({ min: 0, max: 100 }).withMessage('IGST percentage must be 0-100'),
  handleValidationErrors
];

// User validation rules
const validateUser = [
  body('username').trim().isLength({ min: 3, max: 50 }).withMessage('Username must be 3-50 characters'),
  body('email').isEmail().withMessage('Invalid email format'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').optional().isIn(['admin', 'cashier', 'viewer']).withMessage('Invalid role'),
  handleValidationErrors
];

// Login validation rules
const validateLogin = [
  body('username').trim().notEmpty().withMessage('Username is required'),
  body('password').notEmpty().withMessage('Password is required'),
  handleValidationErrors
];

// UUID parameter validation
const validateUUID = [
  param('id').isUUID().withMessage('Invalid ID format'),
  handleValidationErrors
];

// Pagination validation
const validatePagination = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
  handleValidationErrors
];

// Date range validation
const validateDateRange = [
  query('startDate').optional().isISO8601().withMessage('Invalid start date format'),
  query('endDate').optional().isISO8601().withMessage('Invalid end date format'),
  handleValidationErrors
];

// Barcode validation
const validateBarcode = [
  param('code').trim().isLength({ min: 1, max: 50 }).withMessage('Barcode must be 1-50 characters'),
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  validateProduct,
  validateLedger,
  validateInvoice,
  validateInvoiceItem,
  validateUser,
  validateLogin,
  validateUUID,
  validatePagination,
  validateDateRange,
  validateBarcode
}; 