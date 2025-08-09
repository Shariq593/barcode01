const express = require('express');
const router = express.Router();
const syncService = require('../services/syncService');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// Get sync status
router.get('/status', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const status = await syncService.getSyncStatus();
    res.status(200).json({
      success: true,
      data: status
    });
  } catch (error) {
    next(error);
  }
});

// Push sync data to other nodes
router.post('/push', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { lastSyncTime } = req.body;
    const syncData = await syncService.getSyncData(lastSyncTime);
    
    res.status(200).json({
      success: true,
      message: 'Sync data prepared successfully',
      data: syncData
    });
  } catch (error) {
    next(error);
  }
});

// Pull sync data from other nodes
router.post('/pull', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { syncData } = req.body;
    
    // Validate sync data
    syncService.validateSyncData(syncData);
    
    // Apply sync data
    const results = await syncService.applySyncData(syncData);
    
    res.status(200).json({
      success: true,
      message: 'Sync data applied successfully',
      data: results
    });
  } catch (error) {
    next(error);
  }
});

// Force sync with specific node
router.post('/force/:nodeId', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { nodeId } = req.params;
    const { lastSyncTime } = req.body;
    
    const result = await syncService.forceSync(nodeId, lastSyncTime);
    
    res.status(200).json({
      success: true,
      message: 'Force sync initiated',
      data: result
    });
  } catch (error) {
    next(error);
  }
});

// Cleanup old sync data
router.post('/cleanup', authenticateToken, requireAdmin, async (req, res, next) => {
  try {
    const { daysToKeep = 30 } = req.body;
    const result = await syncService.cleanupOldSyncData(daysToKeep);
    
    res.status(200).json({
      success: true,
      message: 'Cleanup completed',
      data: result
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router; 