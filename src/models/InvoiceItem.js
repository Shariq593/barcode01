const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const InvoiceItem = sequelize.define('InvoiceItem', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  invoiceId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'invoices',
      key: 'id'
    }
  },
  productId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'products',
      key: 'id'
    }
  },
  quantity: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0.01
    }
  },
  unitPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  discountPercentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 100
    }
  },
  discountAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  taxableAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  cgstPercentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0
  },
  cgstAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  sgstPercentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0
  },
  sgstAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  igstPercentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0
  },
  igstAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  totalAmount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  hsnCode: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  syncVersion: {
    type: DataTypes.INTEGER,
    defaultValue: 1
  },
  sourceId: {
    type: DataTypes.STRING,
    defaultValue: process.env.NODE_ID || 'node-001'
  }
}, {
  tableName: 'invoice_items',
  indexes: [
    {
      fields: ['invoice_id']
    },
    {
      fields: ['product_id']
    }
  ]
});

// Instance methods
InvoiceItem.prototype.calculateTotals = function() {
  // Calculate discount amount
  this.discountAmount = (this.quantity * this.unitPrice * this.discountPercentage) / 100;
  
  // Calculate taxable amount (after discount)
  this.taxableAmount = (this.quantity * this.unitPrice) - this.discountAmount;
  
  // Calculate GST amounts
  this.cgstAmount = (this.taxableAmount * this.cgstPercentage) / 100;
  this.sgstAmount = (this.taxableAmount * this.sgstPercentage) / 100;
  this.igstAmount = (this.taxableAmount * this.igstPercentage) / 100;
  
  // Calculate total amount
  this.totalAmount = this.taxableAmount + this.cgstAmount + this.sgstAmount + this.igstAmount;
  
  return this;
};

InvoiceItem.prototype.setGSTRates = function(cgstRate = 0, sgstRate = 0, igstRate = 0) {
  this.cgstPercentage = cgstRate;
  this.sgstPercentage = sgstRate;
  this.igstPercentage = igstRate;
  return this;
};

module.exports = InvoiceItem; 