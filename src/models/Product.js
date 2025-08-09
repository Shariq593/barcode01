const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  srNo: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  category: {
    type: DataTypes.STRING(100),
    allowNull: false,
    validate: {
      len: [1, 100]
    }
  },
  productName: {
    type: DataTypes.STRING(200),
    allowNull: false,
    validate: {
      len: [1, 200]
    }
  },
  size: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  HSNCode: {
    type: DataTypes.STRING(20),
    allowNull: true
  },
  stockPcs: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0,
    validate: {
      min: 0
    }
  },
  pcsPerBox: {
    type: DataTypes.INTEGER,
    allowNull: true,
    defaultValue: 1,
    validate: {
      min: 1
    }
  },
  pRate: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  sRate: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  MRP: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    validate: {
      min: 0
    }
  },
  articleNo: {
    type: DataTypes.STRING(50),
    allowNull: true
  },
  barcodeNo: {
    type: DataTypes.STRING(50),
    allowNull: true,
    unique: true,
    validate: {
      len: [1, 50]
    }
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  lowStockThreshold: {
    type: DataTypes.INTEGER,
    defaultValue: 10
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
  tableName: 'products',
  indexes: [
    {
      fields: ['barcode_no']
    },
    {
      fields: ['category']
    },
    {
      fields: ['product_name']
    }
  ]
});

// Instance methods
Product.prototype.isLowStock = function() {
  return this.stockPcs <= this.lowStockThreshold;
};

Product.prototype.updateStock = async function(quantity, type = 'adjustment') {
  const oldStock = this.stockPcs;
  
  if (type === 'sale' || type === 'return') {
    this.stockPcs -= quantity;
  } else if (type === 'purchase') {
    this.stockPcs += quantity;
  } else if (type === 'adjustment') {
    this.stockPcs = quantity;
  }
  
  if (this.stockPcs < 0) {
    throw new Error('Insufficient stock');
  }
  
  await this.save();
  return { oldStock, newStock: this.stockPcs };
};

// Class methods
Product.findByBarcode = async function(barcodeNo) {
  return await this.findOne({
    where: { barcodeNo, isActive: true }
  });
};

Product.getLowStockProducts = async function() {
  return await this.findAll({
    where: {
      isActive: true,
      stockPcs: {
        [sequelize.Op.lte]: sequelize.col('lowStockThreshold')
      }
    }
  });
};

module.exports = Product; 