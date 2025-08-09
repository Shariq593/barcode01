const User = require('./User');
const Product = require('./Product');
const Ledger = require('./Ledger');
const Invoice = require('./Invoice');
const InvoiceItem = require('./InvoiceItem');
const ProductLedger = require('./ProductLedger');
const FinancialLedger = require('./FinancialLedger');

// User associations
User.hasMany(Invoice, { foreignKey: 'createdBy', as: 'Invoices' });
User.hasMany(ProductLedger, { foreignKey: 'createdBy', as: 'ProductLedgerEntries' });
User.hasMany(FinancialLedger, { foreignKey: 'createdBy', as: 'FinancialLedgerEntries' });

// Product associations
Product.hasMany(InvoiceItem, { foreignKey: 'productId', as: 'InvoiceItems' });
Product.hasMany(ProductLedger, { foreignKey: 'productId', as: 'StockMovements' });

// Ledger associations
Ledger.hasMany(Invoice, { foreignKey: 'customerId', as: 'CustomerInvoices' });
Ledger.hasMany(Invoice, { foreignKey: 'supplierId', as: 'SupplierInvoices' });
Ledger.hasMany(FinancialLedger, { foreignKey: 'ledgerId', as: 'FinancialTransactions' });

// Invoice associations
Invoice.belongsTo(User, { foreignKey: 'createdBy', as: 'CreatedBy' });
Invoice.belongsTo(Ledger, { foreignKey: 'customerId', as: 'Customer' });
Invoice.belongsTo(Ledger, { foreignKey: 'supplierId', as: 'Supplier' });
Invoice.hasMany(InvoiceItem, { foreignKey: 'invoiceId', as: 'Items' });

// InvoiceItem associations
InvoiceItem.belongsTo(Invoice, { foreignKey: 'invoiceId', as: 'Invoice' });
InvoiceItem.belongsTo(Product, { foreignKey: 'productId', as: 'Product' });

// ProductLedger associations
ProductLedger.belongsTo(Product, { foreignKey: 'productId', as: 'Product' });
ProductLedger.belongsTo(User, { foreignKey: 'createdBy', as: 'CreatedBy' });

// FinancialLedger associations
FinancialLedger.belongsTo(Ledger, { foreignKey: 'ledgerId', as: 'Ledger' });
FinancialLedger.belongsTo(User, { foreignKey: 'createdBy', as: 'CreatedBy' });

module.exports = {
  User,
  Product,
  Ledger,
  Invoice,
  InvoiceItem,
  ProductLedger,
  FinancialLedger
}; 