const { Product } = require('../models');
const { AppError } = require('../middleware/errorHandler');

class BarcodeService {
  constructor() {
    this.prefix = process.env.BARCODE_PREFIX || '890';
  }

  // Generate a unique barcode
  async generateBarcode() {
    try {
      let barcode;
      let attempts = 0;
      const maxAttempts = 100;

      do {
        barcode = this.generateRandomBarcode();
        attempts++;
        
        if (attempts > maxAttempts) {
          throw new AppError('Unable to generate unique barcode after maximum attempts', 500);
        }
      } while (await this.barcodeExists(barcode));

      return barcode;
    } catch (error) {
      throw new AppError(`Failed to generate barcode: ${error.message}`, 500);
    }
  }

  // Generate random barcode with prefix
  generateRandomBarcode() {
    const prefix = this.prefix;
    const length = 13; // Standard EAN-13 length
    const remainingLength = length - prefix.length;
    
    let barcode = prefix;
    
    // Generate random digits
    for (let i = 0; i < remainingLength - 1; i++) {
      barcode += Math.floor(Math.random() * 10);
    }
    
    // Add check digit
    barcode += this.calculateCheckDigit(barcode);
    
    return barcode;
  }

  // Calculate EAN-13 check digit
  calculateCheckDigit(barcode) {
    if (barcode.length !== 12) {
      throw new AppError('Barcode must be 12 digits for check digit calculation', 400);
    }

    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(barcode[i]);
      sum += digit * (i % 2 === 0 ? 1 : 3);
    }

    const checkDigit = (10 - (sum % 10)) % 10;
    return checkDigit.toString();
  }

  // Validate barcode format
  validateBarcode(barcode) {
    if (!barcode || typeof barcode !== 'string') {
      return { isValid: false, error: 'Barcode must be a non-empty string' };
    }

    // Remove any non-digit characters
    const cleanBarcode = barcode.replace(/\D/g, '');
    
    if (cleanBarcode.length < 8 || cleanBarcode.length > 13) {
      return { isValid: false, error: 'Barcode must be 8-13 digits' };
    }

    // Validate check digit for EAN-13
    if (cleanBarcode.length === 13) {
      const checkDigit = this.calculateCheckDigit(cleanBarcode.substring(0, 12));
      if (checkDigit !== cleanBarcode[12]) {
        return { isValid: false, error: 'Invalid check digit' };
      }
    }

    return { isValid: true, barcode: cleanBarcode };
  }

  // Check if barcode already exists
  async barcodeExists(barcode) {
    try {
      const product = await Product.findByBarcode(barcode);
      return !!product;
    } catch (error) {
      return false;
    }
  }

  // Get product by barcode
  async getProductByBarcode(barcode) {
    try {
      const validation = this.validateBarcode(barcode);
      if (!validation.isValid) {
        throw new AppError(validation.error, 400);
      }

      const product = await Product.findByBarcode(validation.barcode);
      if (!product) {
        throw new AppError('Product not found', 404);
      }

      return product;
    } catch (error) {
      throw new AppError(`Failed to get product by barcode: ${error.message}`, error.statusCode || 500);
    }
  }

  // Bulk import barcodes
  async bulkImportBarcodes(barcodeData) {
    try {
      const results = {
        imported: 0,
        errors: 0,
        details: []
      };

      for (const item of barcodeData) {
        try {
          const { productId, barcode } = item;

          // Validate barcode
          const validation = this.validateBarcode(barcode);
          if (!validation.isValid) {
            results.errors++;
            results.details.push({
              productId,
              barcode,
              error: validation.error
            });
            continue;
          }

          // Check if product exists
          const product = await Product.findByPk(productId);
          if (!product) {
            results.errors++;
            results.details.push({
              productId,
              barcode,
              error: 'Product not found'
            });
            continue;
          }

          // Check if barcode already exists
          if (await this.barcodeExists(validation.barcode)) {
            results.errors++;
            results.details.push({
              productId,
              barcode,
              error: 'Barcode already exists'
            });
            continue;
          }

          // Update product with barcode
          await product.update({ barcodeNo: validation.barcode });
          results.imported++;
          results.details.push({
            productId,
            barcode,
            status: 'success'
          });

        } catch (error) {
          results.errors++;
          results.details.push({
            productId: item.productId,
            barcode: item.barcode,
            error: error.message
          });
        }
      }

      return results;
    } catch (error) {
      throw new AppError(`Failed to bulk import barcodes: ${error.message}`, 500);
    }
  }

  // Generate barcodes for products without barcodes
  async generateMissingBarcodes() {
    try {
      const products = await Product.findAll({
        where: {
          barcodeNo: null,
          isActive: true
        }
      });

      const results = {
        generated: 0,
        errors: 0,
        details: []
      };

      for (const product of products) {
        try {
          const barcode = await this.generateBarcode();
          await product.update({ barcodeNo: barcode });
          
          results.generated++;
          results.details.push({
            productId: product.id,
            productName: product.productName,
            barcode,
            status: 'success'
          });
        } catch (error) {
          results.errors++;
          results.details.push({
            productId: product.id,
            productName: product.productName,
            error: error.message
          });
        }
      }

      return results;
    } catch (error) {
      throw new AppError(`Failed to generate missing barcodes: ${error.message}`, 500);
    }
  }

  // Get barcode statistics
  async getBarcodeStats() {
    try {
      const totalProducts = await Product.count({ where: { isActive: true } });
      const productsWithBarcode = await Product.count({ 
        where: { 
          barcodeNo: { [require('sequelize').Op.ne]: null },
          isActive: true 
        } 
      });
      const productsWithoutBarcode = totalProducts - productsWithBarcode;

      return {
        totalProducts,
        productsWithBarcode,
        productsWithoutBarcode,
        coveragePercentage: totalProducts > 0 ? (productsWithBarcode / totalProducts * 100).toFixed(2) : 0
      };
    } catch (error) {
      throw new AppError(`Failed to get barcode stats: ${error.message}`, 500);
    }
  }

  // Search products by barcode pattern
  async searchByBarcodePattern(pattern) {
    try {
      if (!pattern || pattern.length < 3) {
        throw new AppError('Search pattern must be at least 3 characters', 400);
      }

      const products = await Product.findAll({
        where: {
          barcodeNo: { [require('sequelize').Op.like]: `%${pattern}%` },
          isActive: true
        },
        order: [['productName', 'ASC']]
      });

      return products;
    } catch (error) {
      throw new AppError(`Failed to search by barcode pattern: ${error.message}`, 500);
    }
  }

  // Export barcode data
  async exportBarcodeData() {
    try {
      const products = await Product.findAll({
        where: { 
          barcodeNo: { [require('sequelize').Op.ne]: null },
          isActive: true 
        },
        attributes: ['id', 'productName', 'barcodeNo', 'category', 'sRate', 'MRP'],
        order: [['productName', 'ASC']]
      });

      return products.map(product => ({
        productId: product.id,
        productName: product.productName,
        barcode: product.barcodeNo,
        category: product.category,
        sellingPrice: product.sRate,
        mrp: product.MRP
      }));
    } catch (error) {
      throw new AppError(`Failed to export barcode data: ${error.message}`, 500);
    }
  }
}

module.exports = new BarcodeService(); 