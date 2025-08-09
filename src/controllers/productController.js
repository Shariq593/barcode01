const { Product, ProductLedger } = require('../models');
const { AppError } = require('../middleware/errorHandler');
const { sequelize } = require('../config/database');

// Get all products with pagination and filters
const getAllProducts = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      category, 
      search, 
      lowStock,
      sortBy = 'productName',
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
        { productName: { [sequelize.Op.like]: `%${search}%` } },
        { barcodeNo: { [sequelize.Op.like]: `%${search}%` } },
        { articleNo: { [sequelize.Op.like]: `%${search}%` } }
      ];
    }

    // Low stock filter
    if (lowStock === 'true') {
      whereClause.stockPcs = {
        [sequelize.Op.lte]: sequelize.col('lowStockThreshold')
      };
    }

    const { count, rows: products } = await Product.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sortBy, sortOrder.toUpperCase()]]
    });

    res.status(200).json({
      success: true,
      data: {
        products,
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

// Get product by ID
const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    res.status(200).json({
      success: true,
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

// Create new product
const createProduct = async (req, res, next) => {
  try {
    const productData = req.body;

    // Check if barcode already exists
    if (productData.barcodeNo) {
      const existingProduct = await Product.findByBarcode(productData.barcodeNo);
      if (existingProduct) {
        throw new AppError('Barcode already exists', 409);
      }
    }

    const product = await Product.create(productData);

    // Create opening stock entry if stock is provided
    if (productData.stockPcs > 0) {
      await ProductLedger.createStockMovement({
        productId: product.id,
        type: 'opening',
        quantity: productData.stockPcs,
        unitPrice: productData.pRate,
        notes: 'Opening stock',
        createdBy: req.user.id
      });
    }

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

// Update product
const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const product = await Product.findByPk(id);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    // Check if barcode is being changed and if it already exists
    if (updateData.barcodeNo && updateData.barcodeNo !== product.barcodeNo) {
      const existingProduct = await Product.findByBarcode(updateData.barcodeNo);
      if (existingProduct) {
        throw new AppError('Barcode already exists', 409);
      }
    }

    await product.update(updateData);

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

// Delete product (soft delete)
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findByPk(id);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    // Check if product has stock
    if (product.stockPcs > 0) {
      throw new AppError('Cannot delete product with existing stock', 400);
    }

    await product.update({ isActive: false });

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Get product by barcode
const getProductByBarcode = async (req, res, next) => {
  try {
    const { code } = req.params;

    const product = await Product.findByBarcode(code);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    res.status(200).json({
      success: true,
      data: { product }
    });
  } catch (error) {
    next(error);
  }
};

// Update product stock
const updateStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity, type, notes } = req.body;

    const product = await Product.findByPk(id);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    // Update stock
    const stockUpdate = await product.updateStock(quantity, type);

    // Create stock movement entry
    await ProductLedger.createStockMovement({
      productId: product.id,
      type,
      quantity,
      unitPrice: product.pRate,
      notes: notes || `${type} stock adjustment`,
      createdBy: req.user.id
    });

    res.status(200).json({
      success: true,
      message: 'Stock updated successfully',
      data: {
        product,
        stockUpdate
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get low stock products
const getLowStockProducts = async (req, res, next) => {
  try {
    const products = await Product.getLowStockProducts();

    res.status(200).json({
      success: true,
      data: { products }
    });
  } catch (error) {
    next(error);
  }
};

// Get product categories
const getCategories = async (req, res, next) => {
  try {
    const categories = await Product.findAll({
      attributes: [[sequelize.fn('DISTINCT', sequelize.col('category')), 'category']],
      where: { isActive: true },
      order: [['category', 'ASC']]
    });

    res.status(200).json({
      success: true,
      data: {
        categories: categories.map(cat => cat.getDataValue('category'))
      }
    });
  } catch (error) {
    next(error);
  }
};

// Bulk import products
const bulkImportProducts = async (req, res, next) => {
  try {
    const { products } = req.body;

    if (!Array.isArray(products) || products.length === 0) {
      throw new AppError('Products array is required', 400);
    }

    const results = [];
    const errors = [];

    // Use transaction for bulk import
    await sequelize.transaction(async (t) => {
      for (const productData of products) {
        try {
          // Check if barcode already exists
          if (productData.barcodeNo) {
            const existingProduct = await Product.findByBarcode(productData.barcodeNo);
            if (existingProduct) {
              errors.push({
                barcode: productData.barcodeNo,
                error: 'Barcode already exists'
              });
              continue;
            }
          }

          const product = await Product.create(productData, { transaction: t });

          // Create opening stock entry if stock is provided
          if (productData.stockPcs > 0) {
            await ProductLedger.createStockMovement({
              productId: product.id,
              type: 'opening',
              quantity: productData.stockPcs,
              unitPrice: productData.pRate,
              notes: 'Bulk import opening stock',
              createdBy: req.user.id
            }, { transaction: t });
          }

          results.push(product);
        } catch (error) {
          errors.push({
            barcode: productData.barcodeNo,
            error: error.message
          });
        }
      }
    });

    res.status(200).json({
      success: true,
      message: 'Bulk import completed',
      data: {
        imported: results.length,
        errors: errors.length,
        errorDetails: errors
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get product stock history
const getStockHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { startDate, endDate } = req.query;

    const product = await Product.findByPk(id);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    const history = await ProductLedger.getProductHistory(
      id,
      startDate || new Date(new Date().setMonth(new Date().getMonth() - 1)),
      endDate || new Date()
    );

    res.status(200).json({
      success: true,
      data: {
        product,
        history
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductByBarcode,
  updateStock,
  getLowStockProducts,
  getCategories,
  bulkImportProducts,
  getStockHistory
}; 