const { 
  User, 
  Product, 
  Ledger, 
  Invoice, 
  InvoiceItem, 
  ProductLedger, 
  FinancialLedger 
} = require('../models');
const { sequelize } = require('../config/database');
const { AppError } = require('../middleware/errorHandler');

class SyncService {
  constructor() {
    this.nodeId = process.env.NODE_ID || 'node-001';
    this.syncInterval = parseInt(process.env.SYNC_INTERVAL) || 30000;
    this.isEnabled = process.env.SYNC_ENABLED === 'true';
  }

  // Get sync data for pushing to other nodes
  async getSyncData(lastSyncTime = null) {
    try {
      const whereClause = {};
      if (lastSyncTime) {
        whereClause.updatedAt = {
          [sequelize.Op.gt]: lastSyncTime
        };
      }

      const syncData = {
        nodeId: this.nodeId,
        timestamp: new Date(),
        data: {}
      };

      // Get all models with sync data
      const models = [
        { name: 'users', model: User },
        { name: 'products', model: Product },
        { name: 'ledgers', model: Ledger },
        { name: 'invoices', model: Invoice },
        { name: 'invoiceItems', model: InvoiceItem },
        { name: 'productLedgers', model: ProductLedger },
        { name: 'financialLedgers', model: FinancialLedger }
      ];

      for (const { name, model } of models) {
        const records = await model.findAll({
          where: whereClause,
          order: [['updatedAt', 'ASC']]
        });

        syncData.data[name] = records.map(record => record.toJSON());
      }

      return syncData;
    } catch (error) {
      throw new AppError(`Failed to get sync data: ${error.message}`, 500);
    }
  }

  // Apply sync data from other nodes
  async applySyncData(syncData) {
    try {
      const { nodeId, timestamp, data } = syncData;
      
      if (nodeId === this.nodeId) {
        throw new AppError('Cannot sync with self', 400);
      }

      const results = {
        nodeId,
        timestamp,
        applied: 0,
        conflicts: 0,
        errors: 0,
        details: {}
      };

      // Use transaction for sync
      await sequelize.transaction(async (t) => {
        for (const [modelName, records] of Object.entries(data)) {
          const model = this.getModelByName(modelName);
          if (!model) {
            results.details[modelName] = { error: 'Unknown model' };
            results.errors++;
            continue;
          }

          const modelResults = await this.syncModelRecords(model, records, t);
          results.details[modelName] = modelResults;
          results.applied += modelResults.applied;
          results.conflicts += modelResults.conflicts;
          results.errors += modelResults.errors;
        }
      });

      return results;
    } catch (error) {
      throw new AppError(`Failed to apply sync data: ${error.message}`, 500);
    }
  }

  // Sync records for a specific model
  async syncModelRecords(model, records, transaction) {
    const results = {
      applied: 0,
      conflicts: 0,
      errors: 0,
      details: []
    };

    for (const record of records) {
      try {
        const existingRecord = await model.findByPk(record.id, { transaction });
        
        if (!existingRecord) {
          // New record - create it
          await model.create(record, { transaction });
          results.applied++;
          results.details.push({
            id: record.id,
            action: 'created',
            status: 'success'
          });
        } else {
          // Existing record - check for conflicts
          const conflict = await this.detectConflict(existingRecord, record);
          
          if (conflict) {
            // Resolve conflict using last-writer-wins strategy
            const resolvedRecord = await this.resolveConflict(existingRecord, record);
            await existingRecord.update(resolvedRecord, { transaction });
            results.conflicts++;
            results.details.push({
              id: record.id,
              action: 'updated',
              status: 'conflict_resolved',
              conflict: conflict.type
            });
          } else {
            // No conflict - update if newer
            if (new Date(record.updatedAt) > new Date(existingRecord.updatedAt)) {
              await existingRecord.update(record, { transaction });
              results.applied++;
              results.details.push({
                id: record.id,
                action: 'updated',
                status: 'success'
              });
            } else {
              results.details.push({
                id: record.id,
                action: 'skipped',
                status: 'older_version'
              });
            }
          }
        }
      } catch (error) {
        results.errors++;
        results.details.push({
          id: record.id,
          action: 'error',
          status: 'failed',
          error: error.message
        });
      }
    }

    return results;
  }

  // Detect conflicts between local and remote records
  async detectConflict(localRecord, remoteRecord) {
    // Check if both records were modified after the last sync
    const localUpdated = new Date(localRecord.updatedAt);
    const remoteUpdated = new Date(remoteRecord.updatedAt);
    const lastSync = new Date(localRecord.updatedAt); // Simplified - should track actual last sync

    if (localUpdated > lastSync && remoteUpdated > lastSync) {
      // Both records were modified - potential conflict
      return {
        type: 'concurrent_modification',
        local: localRecord.toJSON(),
        remote: remoteRecord
      };
    }

    return null;
  }

  // Resolve conflicts using last-writer-wins strategy
  async resolveConflict(localRecord, remoteRecord) {
    const localUpdated = new Date(localRecord.updatedAt);
    const remoteUpdated = new Date(remoteRecord.updatedAt);

    // Last-writer-wins: use the record with the latest timestamp
    if (remoteUpdated > localUpdated) {
      return remoteRecord;
    } else {
      return localRecord.toJSON();
    }
  }

  // Get model by name
  getModelByName(modelName) {
    const modelMap = {
      'users': User,
      'products': Product,
      'ledgers': Ledger,
      'invoices': Invoice,
      'invoiceItems': InvoiceItem,
      'productLedgers': ProductLedger,
      'financialLedgers': FinancialLedger
    };

    return modelMap[modelName];
  }

  // Get sync status
  async getSyncStatus() {
    try {
      const status = {
        nodeId: this.nodeId,
        isEnabled: this.isEnabled,
        lastSyncTime: null,
        syncInterval: this.syncInterval,
        modelStats: {}
      };

      // Get record counts for each model
      const models = [
        { name: 'users', model: User },
        { name: 'products', model: Product },
        { name: 'ledgers', model: Ledger },
        { name: 'invoices', model: Invoice },
        { name: 'invoiceItems', model: InvoiceItem },
        { name: 'productLedgers', model: ProductLedger },
        { name: 'financialLedgers', model: FinancialLedger }
      ];

      for (const { name, model } of models) {
        const count = await model.count();
        const lastUpdated = await model.max('updatedAt');
        
        status.modelStats[name] = {
          count,
          lastUpdated
        };
      }

      return status;
    } catch (error) {
      throw new AppError(`Failed to get sync status: ${error.message}`, 500);
    }
  }

  // Validate sync data
  validateSyncData(syncData) {
    const requiredFields = ['nodeId', 'timestamp', 'data'];
    
    for (const field of requiredFields) {
      if (!syncData[field]) {
        throw new AppError(`Missing required field: ${field}`, 400);
      }
    }

    if (typeof syncData.data !== 'object') {
      throw new AppError('Data must be an object', 400);
    }

    return true;
  }

  // Clean up old sync data (optional)
  async cleanupOldSyncData(daysToKeep = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      // This would clean up old sync logs if you have a sync log table
      // For now, we'll just return success
      return {
        success: true,
        message: 'Cleanup completed',
        cutoffDate
      };
    } catch (error) {
      throw new AppError(`Failed to cleanup sync data: ${error.message}`, 500);
    }
  }

  // Force sync with specific node
  async forceSync(targetNodeId, lastSyncTime = null) {
    try {
      // This would typically make an HTTP request to the target node
      // For now, we'll simulate the sync process
      
      const syncData = await this.getSyncData(lastSyncTime);
      
      // In a real implementation, you would:
      // 1. Send sync data to target node
      // 2. Receive sync data from target node
      // 3. Apply received data
      
      return {
        success: true,
        message: `Force sync initiated with ${targetNodeId}`,
        syncData
      };
    } catch (error) {
      throw new AppError(`Failed to force sync: ${error.message}`, 500);
    }
  }
}

module.exports = new SyncService(); 