const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ProductLedger = sequelize.define('ProductLedger', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  productId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'products',
      key: 'id'
    }
  },
  date: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  type: {
    type: DataTypes.ENUM('sale', 'purchase', 'adjustment', 'return', 'opening'),
    allowNull: false
  },
  quantity: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  referenceId: {
    type: DataTypes.UUID,
    allowNull: true,
    comment: 'Invoice ID or Purchase ID'
  },
  referenceType: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: 'invoice, purchase, adjustment'
  },
  balanceBefore: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  balanceAfter: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  unitPrice: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true
  },
  totalValue: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: true
  },
  notes: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  createdBy: {
    type: DataTypes.UUID,
    allowNull: true,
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
  tableName: 'product_ledgers',
  indexes: [
    {
      fields: ['product_id']
    },
    {
      fields: ['date']
    },
    {
      fields: ['type']
    },
    {
      fields: ['reference_id']
    }
  ]
});

// Instance methods
ProductLedger.prototype.calculateBalance = function() {
  if (this.type === 'sale' || this.type === 'return') {
    this.balanceAfter = this.balanceBefore - this.quantity;
  } else if (this.type === 'purchase' || this.type === 'adjustment' || this.type === 'opening') {
    this.balanceAfter = this.balanceBefore + this.quantity;
  }
  
  if (this.balanceAfter < 0) {
    throw new Error('Insufficient stock for this transaction');
  }
  
  return this;
};

// Class methods
ProductLedger.getProductHistory = async function(productId, startDate, endDate) {
  return await this.findAll({
    where: {
      productId,
      date: {
        [sequelize.Op.between]: [startDate, endDate]
      }
    },
    order: [['date', 'ASC'], ['createdAt', 'ASC']]
  });
};

ProductLedger.getCurrentBalance = async function(productId) {
  const lastEntry = await this.findOne({
    where: { productId },
    order: [['date', 'DESC'], ['createdAt', 'DESC']]
  });
  
  return lastEntry ? lastEntry.balanceAfter : 0;
};

ProductLedger.createStockMovement = async function(data) {
  const { productId, type, quantity, referenceId, referenceType, unitPrice, notes, createdBy } = data;
  
  // Get current balance
  const currentBalance = await this.getCurrentBalance(productId);
  
  // Create ledger entry
  const ledgerEntry = await this.create({
    productId,
    type,
    quantity,
    referenceId,
    referenceType,
    balanceBefore: currentBalance,
    unitPrice,
    totalValue: unitPrice ? quantity * unitPrice : null,
    notes,
    createdBy
  });
  
  // Calculate new balance
  ledgerEntry.calculateBalance();
  await ledgerEntry.save();
  
  return ledgerEntry;
};

module.exports = ProductLedger; 