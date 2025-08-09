const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Ledger = sequelize.define('Ledger', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(200),
    allowNull: false,
    validate: {
      len: [1, 200]
    }
  },
  category: {
    type: DataTypes.ENUM('customer', 'supplier'),
    allowNull: false
  },
  openingBalance: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  currentBalance: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  state: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  pincode: {
    type: DataTypes.STRING(10),
    allowNull: true,
    validate: {
      len: [6, 10]
    }
  },
  phone1: {
    type: DataTypes.STRING(15),
    allowNull: true,
    validate: {
      len: [10, 15]
    }
  },
  phone2: {
    type: DataTypes.STRING(15),
    allowNull: true,
    validate: {
      len: [10, 15]
    }
  },
  aadhar: {
    type: DataTypes.STRING(12),
    allowNull: true,
    validate: {
      len: [12, 12]
    }
  },
  pan: {
    type: DataTypes.STRING(10),
    allowNull: true,
    validate: {
      len: [10, 10]
    }
  },
  gstNo: {
    type: DataTypes.STRING(15),
    allowNull: true,
    validate: {
      len: [15, 15]
    }
  },
  email: {
    type: DataTypes.STRING(100),
    allowNull: true,
    validate: {
      isEmail: true
    }
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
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
  tableName: 'ledgers',
  indexes: [
    {
      fields: ['name']
    },
    {
      fields: ['category']
    },
    {
      fields: ['phone1']
    },
    {
      fields: ['gst_no']
    }
  ]
});

// Instance methods
Ledger.prototype.updateBalance = async function(amount, type = 'debit') {
  const oldBalance = this.currentBalance;
  
  if (type === 'debit') {
    this.currentBalance += amount;
  } else if (type === 'credit') {
    this.currentBalance -= amount;
  }
  
  await this.save();
  return { oldBalance, newBalance: this.currentBalance };
};

Ledger.prototype.getBalanceType = function() {
  if (this.currentBalance > 0) {
    return this.category === 'customer' ? 'receivable' : 'payable';
  } else if (this.currentBalance < 0) {
    return this.category === 'customer' ? 'payable' : 'receivable';
  }
  return 'balanced';
};

// Class methods
Ledger.getCustomers = async function() {
  return await this.findAll({
    where: { category: 'customer', isActive: true },
    order: [['name', 'ASC']]
  });
};

Ledger.getSuppliers = async function() {
  return await this.findAll({
    where: { category: 'supplier', isActive: true },
    order: [['name', 'ASC']]
  });
};

Ledger.findByPhone = async function(phone) {
  return await this.findOne({
    where: {
      [sequelize.Op.or]: [
        { phone1: phone },
        { phone2: phone }
      ],
      isActive: true
    }
  });
};

module.exports = Ledger; 