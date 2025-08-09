const { Ledger, FinancialLedger, Invoice } = require('../models');
const { AppError } = require('../middleware/errorHandler');
const { sequelize } = require('../config/database');

// Get all ledgers with filters
const getAllLedgers = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      search,
      sortBy = 'name',
      sortOrder = 'ASC'
    } = req.query;

    const offset = (page - 1) * limit;
    const whereClause = { isActive: true };

    // Category filter
    if (category) {
      whereClause.category = category;
    }

    // Search filter
    if (search) {
      whereClause[sequelize.Op.or] = [
        { name: { [sequelize.Op.like]: `%${search}%` } },
        { phone1: { [sequelize.Op.like]: `%${search}%` } },
        { phone2: { [sequelize.Op.like]: `%${search}%` } },
        { gstNo: { [sequelize.Op.like]: `%${search}%` } }
      ];
    }

    const { count, rows: ledgers } = await Ledger.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sortBy, sortOrder.toUpperCase()]]
    });

    res.status(200).json({
      success: true,
      data: {
        ledgers,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: count,
          pages: Math.ceil(count / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get ledger by ID
const getLedgerById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const ledger = await Ledger.findByPk(id);
    if (!ledger) {
      throw new AppError('Ledger not found', 404);
    }

    res.status(200).json({
      success: true,
      data: { ledger }
    });
  } catch (error) {
    next(error);
  }
};

// Create new ledger
const createLedger = async (req, res, next) => {
  try {
    const ledgerData = req.body;

    // Check if phone or GST already exists
    if (ledgerData.phone1) {
      const existingLedger = await Ledger.findByPhone(ledgerData.phone1);
      if (existingLedger) {
        throw new AppError('Phone number already exists', 409);
      }
    }

    if (ledgerData.gstNo) {
      const existingLedger = await Ledger.findOne({
        where: { gstNo: ledgerData.gstNo, isActive: true }
      });
      if (existingLedger) {
        throw new AppError('GST number already exists', 409);
      }
    }

    const ledger = await Ledger.create(ledgerData);

    // Create opening balance entry if provided
    if (ledgerData.openingBalance && ledgerData.openingBalance !== 0) {
      await FinancialLedger.createTransaction({
        ledgerId: ledger.id,
        type: 'opening',
        amount: Math.abs(ledgerData.openingBalance),
        notes: 'Opening balance',
        createdBy: req.user.id
      });
    }

    res.status(201).json({
      success: true,
      message: 'Ledger created successfully',
      data: { ledger }
    });
  } catch (error) {
    next(error);
  }
};

// Update ledger
const updateLedger = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const ledger = await Ledger.findByPk(id);
    if (!ledger) {
      throw new AppError('Ledger not found', 404);
    }

    // Check if phone is being changed and if it already exists
    if (updateData.phone1 && updateData.phone1 !== ledger.phone1) {
      const existingLedger = await Ledger.findByPhone(updateData.phone1);
      if (existingLedger) {
        throw new AppError('Phone number already exists', 409);
      }
    }

    // Check if GST is being changed and if it already exists
    if (updateData.gstNo && updateData.gstNo !== ledger.gstNo) {
      const existingLedger = await Ledger.findOne({
        where: { gstNo: updateData.gstNo, isActive: true }
      });
      if (existingLedger) {
        throw new AppError('GST number already exists', 409);
      }
    }

    await ledger.update(updateData);

    res.status(200).json({
      success: true,
      message: 'Ledger updated successfully',
      data: { ledger }
    });
  } catch (error) {
    next(error);
  }
};

// Delete ledger (soft delete)
const deleteLedger = async (req, res, next) => {
  try {
    const { id } = req.params;

    const ledger = await Ledger.findByPk(id);
    if (!ledger) {
      throw new AppError('Ledger not found', 404);
    }

    // Check if ledger has any transactions
    const transactionCount = await FinancialLedger.count({
      where: { ledgerId: id }
    });

    if (transactionCount > 0) {
      throw new AppError('Cannot delete ledger with existing transactions', 400);
    }

    await ledger.update({ isActive: false });

    res.status(200).json({
      success: true,
      message: 'Ledger deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Get ledger statement
const getLedgerStatement = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    const ledger = await Ledger.findByPk(id);
    if (!ledger) {
      throw new AppError('Ledger not found', 404);
    }

    const transactions = await FinancialLedger.getLedgerStatement(
      id,
      startDate || new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate || new Date()
    );

    // Get current balance
    const currentBalance = await FinancialLedger.getCurrentBalance(id);

    res.status(200).json({
      success: true,
      data: {
        ledger,
        transactions,
        currentBalance
      }
    });
  } catch (error) {
    next(error);
  }
};

// Create financial transaction
const createTransaction = async (req, res, next) => {
  try {
    const { ledgerId, type, amount, paymentMode, referenceNumber, notes } = req.body;

    const ledger = await Ledger.findByPk(ledgerId);
    if (!ledger) {
      throw new AppError('Ledger not found', 404);
    }

    const transaction = await FinancialLedger.createTransaction({
      ledgerId,
      type,
      amount,
      paymentMode,
      referenceNumber,
      notes,
      createdBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Transaction created successfully',
      data: { transaction }
    });
  } catch (error) {
    next(error);
  }
};

// Get outstanding amounts
const getOutstandingAmounts = async (req, res, next) => {
  try {
    const { category } = req.query;

    const outstanding = await FinancialLedger.getOutstandingAmounts(category);

    res.status(200).json({
      success: true,
      data: { outstanding }
    });
  } catch (error) {
    next(error);
  }
};

// Get customers
const getCustomers = async (req, res, next) => {
  try {
    const customers = await Ledger.getCustomers();

    res.status(200).json({
      success: true,
      data: { customers }
    });
  } catch (error) {
    next(error);
  }
};

// Get suppliers
const getSuppliers = async (req, res, next) => {
  try {
    const suppliers = await Ledger.getSuppliers();

    res.status(200).json({
      success: true,
      data: { suppliers }
    });
  } catch (error) {
    next(error);
  }
};

// Get ledger by phone
const getLedgerByPhone = async (req, res, next) => {
  try {
    const { phone } = req.params;

    const ledger = await Ledger.findByPhone(phone);
    if (!ledger) {
      throw new AppError('Ledger not found', 404);
    }

    res.status(200).json({
      success: true,
      data: { ledger }
    });
  } catch (error) {
    next(error);
  }
};

// Get ledger invoices
const getLedgerInvoices = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type, status, startDate, endDate } = req.query;

    const ledger = await Ledger.findByPk(id);
    if (!ledger) {
      throw new AppError('Ledger not found', 404);
    }

    const whereClause = {};
    if (type) whereClause.type = type;
    if (status) whereClause.status = status;
    if (startDate && endDate) {
      whereClause.invoiceDate = {
        [sequelize.Op.between]: [startDate, endDate]
      };
    }

    // Add ledger filter based on category
    if (ledger.category === 'customer') {
      whereClause.customerId = id;
    } else {
      whereClause.supplierId = id;
    }

    const invoices = await Invoice.findAll({
      where: whereClause,
      order: [['invoiceDate', 'DESC']]
    });

    res.status(200).json({
      success: true,
      data: { invoices }
    });
  } catch (error) {
    next(error);
  }
};

// Get ledger summary
const getLedgerSummary = async (req, res, next) => {
  try {
    const { id } = req.params;

    const ledger = await Ledger.findByPk(id);
    if (!ledger) {
      throw new AppError('Ledger not found', 404);
    }

    // Get current balance
    const currentBalance = await FinancialLedger.getCurrentBalance(id);

    // Get recent transactions
    const recentTransactions = await FinancialLedger.findAll({
      where: { ledgerId: id },
      order: [['date', 'DESC']],
      limit: 10
    });

    // Get invoice summary
    const invoiceWhereClause = ledger.category === 'customer' 
      ? { customerId: id }
      : { supplierId: id };

    const invoiceStats = await Invoice.findAll({
      where: invoiceWhereClause,
      attributes: [
        'type',
        'status',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
        [sequelize.fn('SUM', sequelize.col('totalAmount')), 'totalAmount'],
        [sequelize.fn('SUM', sequelize.col('paidAmount')), 'paidAmount']
      ],
      group: ['type', 'status']
    });

    res.status(200).json({
      success: true,
      data: {
        ledger,
        currentBalance,
        recentTransactions,
        invoiceStats
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllLedgers,
  getLedgerById,
  createLedger,
  updateLedger,
  deleteLedger,
  getLedgerStatement,
  createTransaction,
  getOutstandingAmounts,
  getCustomers,
  getSuppliers,
  getLedgerByPhone,
  getLedgerInvoices,
  getLedgerSummary
}; 