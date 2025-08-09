const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const FinancialLedger = sequelize.define('FinancialLedger', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  ledgerId: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: 'ledgers',
      key: 'id'
    }
  },
  date: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  type: {
    type: DataTypes.ENUM('sale', 'purchase', 'payment', 'receipt', 'opening', 'adjustment'),
    allowNull: false
  },
  amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false
  },
  balanceBefore: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  balanceAfter: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  referenceId: {
    type: DataTypes.UUID,
    allowNull: true,
    comment: 'Invoice ID or Payment ID'
  },
  referenceType: {
    type: DataTypes.STRING(20),
    allowNull: true,
    comment: 'invoice, payment, receipt, purchase'
  },
  referenceNumber: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  paymentMode: {
    type: DataTypes.ENUM('cash', 'card', 'upi', 'bank_transfer', 'cheque'),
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
  tableName: 'financial_ledgers',
  indexes: [
    {
      fields: ['ledger_id']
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
FinancialLedger.prototype.calculateBalance = function() {
  if (this.type === 'sale' || this.type === 'payment') {
    // For customers: sale increases balance (debit), payment decreases balance (credit)
    // For suppliers: sale decreases balance (credit), payment increases balance (debit)
    this.balanceAfter = this.balanceBefore + this.amount;
  } else if (this.type === 'purchase' || this.type === 'receipt') {
    // For customers: purchase decreases balance (credit), receipt increases balance (debit)
    // For suppliers: purchase increases balance (debit), receipt decreases balance (credit)
    this.balanceAfter = this.balanceBefore - this.amount;
  } else if (this.type === 'opening' || this.type === 'adjustment') {
    this.balanceAfter = this.amount;
  }
  
  return this;
};

// Class methods
FinancialLedger.getLedgerStatement = async function(ledgerId, startDate, endDate) {
  return await this.findAll({
    where: {
      ledgerId,
      date: {
        [sequelize.Op.between]: [startDate, endDate]
      }
    },
    order: [['date', 'ASC'], ['createdAt', 'ASC']]
  });
};

FinancialLedger.getCurrentBalance = async function(ledgerId) {
  const lastEntry = await this.findOne({
    where: { ledgerId },
    order: [['date', 'DESC'], ['createdAt', 'DESC']]
  });
  
  return lastEntry ? lastEntry.balanceAfter : 0;
};

FinancialLedger.createTransaction = async function(data) {
  const { ledgerId, type, amount, referenceId, referenceType, referenceNumber, paymentMode, notes, createdBy } = data;
  
  // Get current balance
  const currentBalance = await this.getCurrentBalance(ledgerId);
  
  // Create ledger entry
  const ledgerEntry = await this.create({
    ledgerId,
    type,
    amount,
    referenceId,
    referenceType,
    referenceNumber,
    paymentMode,
    balanceBefore: currentBalance,
    notes,
    createdBy
  });
  
  // Calculate new balance
  ledgerEntry.calculateBalance();
  await ledgerEntry.save();
  
  return ledgerEntry;
};

FinancialLedger.getOutstandingAmounts = async function(category = null) {
  const whereClause = {};
  if (category) {
    whereClause['$Ledger.category$'] = category;
  }
  
  return await this.findAll({
    include: [{
      model: sequelize.models.Ledger,
      as: 'Ledger',
      attributes: ['id', 'name', 'category']
    }],
    where: whereClause,
    attributes: [
      'ledgerId',
      [sequelize.fn('SUM', sequelize.col('balanceAfter')), 'outstandingAmount']
    ],
    group: ['ledgerId'],
    having: sequelize.literal('SUM(balanceAfter) != 0')
  });
};

module.exports = FinancialLedger; 