const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { validateProduct, validateProductUpdate } = require('../controllers/productController');

// ============================================
// Product Routes
// ============================================

// POST /api/products - Create a new product
// This is the FIXED version of the buggy API from Part 1
router.post('/', productController.create);

// GET /api/products - Get all products with pagination
router.get('/', productController.getAll);

// GET /api/products/:id - Get product by ID
router.get('/:id', productController.getById);

// PUT /api/products/:id - Update a product
router.put('/:id', validateProductUpdate, productController.update);

// DELETE /api/products/:id - Delete (deactivate) a product
router.delete('/:id', productController.delete);

// GET /api/products/:id/inventory - Get product inventory
router.get('/:id/inventory', productController.getInventory);

module.exports = router;