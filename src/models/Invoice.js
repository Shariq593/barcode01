const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Invoice = sequelize.define('Invoice', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  invoiceNumber: {
    type: DataTypes.STRING(20),
    allowNull: false,
    unique: true
  },
  type: {
    type: DataTypes.ENUM('sale', 'return', 'purchase'),
    allowNull: false,
    defaultValue: 'sale'
  },
  customerId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'ledgers',
      key: 'id'
    }
  },
  supplierId: {
    type: DataTypes.UUID,
    allowNull: true,
    references: {
      model: 'ledgers',
      key: 'id'
    }
  },
  invoiceDate: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  dueDate: {
    type: DataTypes.DATE,
    allowNull: true
  },
  subtotal: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  discountAmount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  discountPercentage: {
    type: DataTypes.DECIMAL(5, 2),
    allowNull: false,
    defaultValue: 0
  },
  cgstAmount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  sgstAmount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  igstAmount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  totalAmount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  paidAmount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  balanceAmount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  paymentMode: {
    type: DataTypes.ENUM('cash', 'card', 'upi', 'bank_transfer', 'cheque'),
    allowNull: true
  },
  referenceNumber: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  status: {
    type: DataTypes.ENUM('draft', 'confirmed', 'cancelled', 'paid'),
    allowNull: false,
    defaultValue: 'confirmed'
  },
  createdBy: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'users',
      key: 'id'
    }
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
  tableName: 'invoices',
  indexes: [
    {
      fields: ['invoice_number']
    },
    {
      fields: ['invoice_date']
    },
    {
      fields: ['customer_id']
    },
    {
      fields: ['supplier_id']
    },
    {
      fields: ['status']
    }
  ]
});

// Instance methods
Invoice.prototype.calculateTotals = function() {
  this.subtotal = 0;
  this.cgstAmount = 0;
  this.sgstAmount = 0;
  this.igstAmount = 0;
  
  // This will be calculated when line items are processed
  return this;
};

Invoice.prototype.updatePayment = async function(amount, mode = 'cash', reference = null) {
  this.paidAmount += amount;
  this.balanceAmount = this.totalAmount - this.paidAmount;
  this.paymentMode = mode;
  this.referenceNumber = reference;
  
  if (this.balanceAmount <= 0) {
    this.status = 'paid';
  }
  
  await this.save();
  return this;
};

Invoice.prototype.cancel = async function() {
  this.status = 'cancelled';
  await this.save();
  return this;
};

// Class methods
Invoice.generateInvoiceNumber = async function(type = 'sale') {
  const prefix = type === 'sale' ? 'INV' : type === 'return' ? 'RET' : 'PUR';
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  
  // Get the last invoice number for this month
  const lastInvoice = await this.findOne({
    where: {
      invoiceNumber: {
        [sequelize.Op.like]: `${prefix}${year}${month}%`
      }
    },
    order: [['invoiceNumber', 'DESC']]
  });
  
  let sequence = 1;
  if (lastInvoice) {
    const lastSequence = parseInt(lastInvoice.invoiceNumber.slice(-4));
    sequence = lastSequence + 1;
  }
  
  return `${prefix}${year}${month}${String(sequence).padStart(4, '0')}`;
};

Invoice.getSalesReport = async function(startDate, endDate) {
  return await this.findAll({
    where: {
      type: 'sale',
      status: 'confirmed',
      invoiceDate: {
        [sequelize.Op.between]: [startDate, endDate]
      }
    },
    attributes: [
      'id',
      'invoiceNumber',
      'invoiceDate',
      'subtotal',
      'totalAmount',
      'paidAmount',
      'balanceAmount'
    ],
    order: [['invoiceDate', 'ASC']]
  });
};

module.exports = Invoice; 