const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');

// Alert routes
// GET /api/companies/:companyId/alerts/low-stock - Get low stock alerts
router.get('/:companyId/alerts/low-stock', alertController.getLowStockAlerts);

// GET /api/companies/:companyId/alerts/critical - Get critical (zero stock) alerts
router.get('/:companyId/alerts/critical', alertController.getCriticalAlerts);

module.exports = router;