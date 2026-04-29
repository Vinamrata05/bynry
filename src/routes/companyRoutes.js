const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');

// Company routes
router.get('/:id', companyController.getById);
router.get('/:companyId/warehouses', companyController.getWarehouses);
router.post('/:companyId/warehouses', companyController.createWarehouse);

module.exports = router;