const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');

// Inventory routes
router.get('/', inventoryController.getAll);
router.post('/adjust', inventoryController.adjust);
router.post('/transfer', inventoryController.transfer);

module.exports = router;