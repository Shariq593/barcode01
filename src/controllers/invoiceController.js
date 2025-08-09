const { 
  Invoice, 
  InvoiceItem, 
  Product, 
  Ledger, 
  ProductLedger, 
  FinancialLedger,
  User
} = require('../models');
const { AppError } = require('../middleware/errorHandler');
const { sequelize } = require('../config/database');

// Create new invoice
const createInvoice = async (req, res, next) => {
  try {
    const {
      type,
      customerId,
      supplierId,
      invoiceDate,
      dueDate,
      items,
      discountPercentage = 0,
      paymentMode,
      notes
    } = req.body;

    // Validate items
    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new AppError('Invoice items are required', 400);
    }

    // Use transaction for invoice creation
    const result = await sequelize.transaction(async (t) => {
      // Generate invoice number
      const invoiceNumber = await Invoice.generateInvoiceNumber(type);

      // Create invoice
      const invoice = await Invoice.create({
        invoiceNumber,
        type,
        customerId,
        supplierId,
        invoiceDate: invoiceDate || new Date(),
        dueDate,
        discountPercentage,
        paymentMode,
        notes,
        createdBy: req.user.id
      }, { transaction: t });

      let subtotal = 0;
      let totalCGST = 0;
      let totalSGST = 0;
      let totalIGST = 0;

      // Process each item
      for (const itemData of items) {
        const { productId, quantity, unitPrice, discountPercentage: itemDiscount = 0 } = itemData;

        // Get product
        const product = await Product.findByPk(productId, { transaction: t });
        if (!product) {
          throw new AppError(`Product not found: ${productId}`, 404);
        }

        // Check stock for sales
        if (type === 'sale' && product.stockPcs < quantity) {
          throw new AppError(`Insufficient stock for ${product.productName}`, 400);
        }

        // Create invoice item
        const invoiceItem = await InvoiceItem.create({
          invoiceId: invoice.id,
          productId,
          quantity,
          unitPrice,
          discountPercentage: itemDiscount,
          hsnCode: product.HSNCode
        }, { transaction: t });

        // Calculate GST rates (simplified - you can make this configurable)
        const gstRate = 18; // Default 18% GST
        const cgstRate = gstRate / 2;
        const sgstRate = gstRate / 2;
        const igstRate = 0; // For inter-state transactions

        invoiceItem.setGSTRates(cgstRate, sgstRate, igstRate);
        invoiceItem.calculateTotals();
        await invoiceItem.save({ transaction: t });

        // Update totals
        subtotal += invoiceItem.taxableAmount;
        totalCGST += invoiceItem.cgstAmount;
        totalSGST += invoiceItem.sgstAmount;
        totalIGST += invoiceItem.igstAmount;

        // Update product stock
        if (type === 'sale') {
          await product.updateStock(quantity, 'sale', t);
        } else if (type === 'purchase') {
          await product.updateStock(quantity, 'purchase', t);
        }

        // Create stock movement entry
        await ProductLedger.createStockMovement({
          productId,
          type: type === 'sale' ? 'sale' : 'purchase',
          quantity,
          referenceId: invoice.id,
          referenceType: 'invoice',
          unitPrice,
          notes: `${type} invoice ${invoiceNumber}`,
          createdBy: req.user.id
        }, { transaction: t });
      }

      // Calculate invoice totals
      const discountAmount = (subtotal * discountPercentage) / 100;
      const finalSubtotal = subtotal - discountAmount;
      const totalAmount = finalSubtotal + totalCGST + totalSGST + totalIGST;

      // Update invoice with totals
      await invoice.update({
        subtotal: finalSubtotal,
        discountAmount,
        cgstAmount: totalCGST,
        sgstAmount: totalSGST,
        igstAmount: totalIGST,
        totalAmount,
        balanceAmount: totalAmount
      }, { transaction: t });

      // Create financial ledger entry
      if (customerId || supplierId) {
        const ledgerId = customerId || supplierId;
        const ledgerType = type === 'sale' ? 'sale' : 'purchase';
        
        await FinancialLedger.createTransaction({
          ledgerId,
          type: ledgerType,
          amount: totalAmount,
          referenceId: invoice.id,
          referenceType: 'invoice',
          referenceNumber: invoiceNumber,
          paymentMode,
          notes: `${type} invoice ${invoiceNumber}`,
          createdBy: req.user.id
        }, { transaction: t });
      }

      return invoice;
    });

    // Get complete invoice with items
    const completeInvoice = await Invoice.findByPk(result.id, {
      include: [
        { model: InvoiceItem, as: 'Items', include: [{ model: Product, as: 'Product' }] },
        { model: Ledger, as: 'Customer' },
        { model: Ledger, as: 'Supplier' }
      ]
    });

    res.status(201).json({
      success: true,
      message: 'Invoice created successfully',
      data: { invoice: completeInvoice }
    });
  } catch (error) {
    next(error);
  }
};

// Get all invoices with filters
const getAllInvoices = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      status,
      customerId,
      supplierId,
      startDate,
      endDate,
      search
    } = req.query;

    const offset = (page - 1) * limit;
    const whereClause = {};

    // Apply filters
    if (type) whereClause.type = type;
    if (status) whereClause.status = status;
    if (customerId) whereClause.customerId = customerId;
    if (supplierId) whereClause.supplierId = supplierId;
    if (search) {
      whereClause.invoiceNumber = { [sequelize.Op.like]: `%${search}%` };
    }
    if (startDate && endDate) {
      whereClause.invoiceDate = {
        [sequelize.Op.between]: [startDate, endDate]
      };
    }

    const { count, rows: invoices } = await Invoice.findAndCountAll({
      where: whereClause,
      include: [
        { model: Ledger, as: 'Customer', attributes: ['id', 'name'] },
        { model: Ledger, as: 'Supplier', attributes: ['id', 'name'] }
      ],
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    res.status(200).json({
      success: true,
      data: {
        invoices,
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

// Get invoice by ID
const getInvoiceById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const invoice = await Invoice.findByPk(id, {
      include: [
        { model: InvoiceItem, as: 'Items', include: [{ model: Product, as: 'Product' }] },
        { model: Ledger, as: 'Customer' },
        { model: Ledger, as: 'Supplier' },
        { model: User, as: 'CreatedBy', attributes: ['id', 'username'] }
      ]
    });

    if (!invoice) {
      throw new AppError('Invoice not found', 404);
    }

    res.status(200).json({
      success: true,
      data: { invoice }
    });
  } catch (error) {
    next(error);
  }
};

// Update invoice payment
const updatePayment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, paymentMode, referenceNumber } = req.body;

    const invoice = await Invoice.findByPk(id);
    if (!invoice) {
      throw new AppError('Invoice not found', 404);
    }

    if (invoice.status === 'cancelled') {
      throw new AppError('Cannot update payment for cancelled invoice', 400);
    }

    await invoice.updatePayment(amount, paymentMode, referenceNumber);

    // Update financial ledger
    if (invoice.customerId || invoice.supplierId) {
      const ledgerId = invoice.customerId || invoice.supplierId;
      const transactionType = invoice.customerId ? 'payment' : 'receipt';

      await FinancialLedger.createTransaction({
        ledgerId,
        type: transactionType,
        amount,
        referenceId: invoice.id,
        referenceType: 'invoice',
        referenceNumber: invoice.invoiceNumber,
        paymentMode,
        notes: `Payment for invoice ${invoice.invoiceNumber}`,
        createdBy: req.user.id
      });
    }

    res.status(200).json({
      success: true,
      message: 'Payment updated successfully',
      data: { invoice }
    });
  } catch (error) {
    next(error);
  }
};

// Cancel invoice
const cancelInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const invoice = await Invoice.findByPk(id, {
      include: [{ model: InvoiceItem, as: 'Items' }]
    });

    if (!invoice) {
      throw new AppError('Invoice not found', 404);
    }

    if (invoice.status === 'cancelled') {
      throw new AppError('Invoice is already cancelled', 400);
    }

    // Use transaction for cancellation
    await sequelize.transaction(async (t) => {
      // Cancel invoice
      await invoice.update({ status: 'cancelled' }, { transaction: t });

      // Reverse stock movements
      for (const item of invoice.Items) {
        const product = await Product.findByPk(item.productId, { transaction: t });
        
        if (invoice.type === 'sale') {
          // Return stock for cancelled sale
          await product.updateStock(item.quantity, 'return', t);
        } else if (invoice.type === 'purchase') {
          // Remove stock for cancelled purchase
          await product.updateStock(item.quantity, 'sale', t);
        }

        // Create stock movement entry
        await ProductLedger.createStockMovement({
          productId: item.productId,
          type: 'return',
          quantity: item.quantity,
          referenceId: invoice.id,
          referenceType: 'invoice_cancellation',
          unitPrice: item.unitPrice,
          notes: `Cancelled ${invoice.type} invoice ${invoice.invoiceNumber} - ${reason}`,
          createdBy: req.user.id
        }, { transaction: t });
      }

      // Reverse financial ledger entry
      if (invoice.customerId || invoice.supplierId) {
        const ledgerId = invoice.customerId || invoice.supplierId;
        const transactionType = invoice.type === 'sale' ? 'payment' : 'receipt';

        await FinancialLedger.createTransaction({
          ledgerId,
          type: transactionType,
          amount: invoice.totalAmount,
          referenceId: invoice.id,
          referenceType: 'invoice_cancellation',
          referenceNumber: invoice.invoiceNumber,
          notes: `Cancelled ${invoice.type} invoice ${invoice.invoiceNumber} - ${reason}`,
          createdBy: req.user.id
        }, { transaction: t });
      }
    });

    res.status(200).json({
      success: true,
      message: 'Invoice cancelled successfully',
      data: { invoice }
    });
  } catch (error) {
    next(error);
  }
};

// Get sales report
const getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate, customerId } = req.query;

    const whereClause = {
      type: 'sale',
      status: 'confirmed'
    };

    if (customerId) whereClause.customerId = customerId;
    if (startDate && endDate) {
      whereClause.invoiceDate = {
        [sequelize.Op.between]: [startDate, endDate]
      };
    }

    const invoices = await Invoice.findAll({
      where: whereClause,
      include: [
        { model: Ledger, as: 'Customer', attributes: ['id', 'name'] }
      ],
      order: [['invoiceDate', 'ASC']]
    });

    // Calculate totals
    const totals = invoices.reduce((acc, invoice) => {
      acc.totalSales += parseFloat(invoice.totalAmount);
      acc.totalPaid += parseFloat(invoice.paidAmount);
      acc.totalPending += parseFloat(invoice.balanceAmount);
      acc.totalInvoices++;
      return acc;
    }, {
      totalSales: 0,
      totalPaid: 0,
      totalPending: 0,
      totalInvoices: 0
    });

    res.status(200).json({
      success: true,
      data: {
        invoices,
        totals
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get invoice statistics
const getInvoiceStats = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    const whereClause = {};
    if (startDate && endDate) {
      whereClause.invoiceDate = {
        [sequelize.Op.between]: [startDate, endDate]
      };
    }

    const stats = await Invoice.findAll({
      where: whereClause,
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
      data: { stats }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createInvoice,
  getAllInvoices,
  getInvoiceById,
  updatePayment,
  cancelInvoice,
  getSalesReport,
  getInvoiceStats
}; 