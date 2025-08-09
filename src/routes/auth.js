const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticateToken, requireAdmin, requireCashier } = require('../middleware/auth');
const { validateLogin, validateUser, validateUUID } = require('../middleware/validation');

// Public routes
router.post('/login', validateLogin, authController.login);
router.post('/register', authenticateToken, requireAdmin, validateUser, authController.register);

// Protected routes
router.get('/profile', authenticateToken, authController.getProfile);
router.put('/profile', authenticateToken, validateUser, authController.updateProfile);
router.post('/refresh', authenticateToken, authController.refreshToken);
router.post('/change-password', authenticateToken, authController.changePassword);

// Admin only routes
router.get('/users', authenticateToken, requireAdmin, authController.getAllUsers);
router.get('/users/:id', authenticateToken, requireAdmin, validateUUID, authController.getProfile);
router.put('/users/:id', authenticateToken, requireAdmin, validateUUID, validateUser, authController.updateUser);
router.delete('/users/:id', authenticateToken, requireAdmin, validateUUID, authController.deleteUser);

module.exports = router; 