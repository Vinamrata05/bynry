const productService = require('../services/productService');
const { validate, productSchema, productUpdateSchema } = require('../utils/validation');

/**
 * Product Controller
 * Handles HTTP requests for product operations
 * 
 * PART 1: Code Review & Fixed API
 * 
 * Original buggy API issues identified:
 * 1. No input validation - accepts any data
 * 2. No transactions - partial failures possible
 * 3. No SKU uniqueness enforcement
 * 4. No decimal-safe price handling
 * 5. No proper error handling
 * 6. No rollback on failure
 * 7. Wrong HTTP status codes
 * 8. No inventory history logging
 * 9. No company context
 * 10. No warehouse validation
 */
class ProductController {
    /**
     * FIXED: Create a new product with initial inventory
     * 
     * Original buggy code:
     * ```javascript
     * app.post('/api/products', async (req, res) => {
     *     const data = req.body;
     *     const product = await Product.create({...});
     *     const inventory = await Inventory.create({...});
     *     res.json({ message: "Product created", product_id: product.id });
     * });
     * ```
     * 
     * Issues in original:
     * 1. No input validation - accepts malformed data
     * 2. No transaction - if inventory creation fails, product remains orphaned
     * 3. No SKU uniqueness check within company
     * 4. No decimal-safe price handling (floating point issues)
     * 5. No error handling - crashes on errors
     * 6. No rollback - partial data on failure
     * 7. Returns 200 OK even on errors
     * 8. No inventory history for audit
     * 9. No company context (multi-tenant)
     * 10. No warehouse validation
     */
    async create(req, res, next) {
        try {
            // ============================================
            // FIX 1: Input validation using Joi
            // ============================================
            // Validates: name, sku, price, warehouse_id, initial_quantity
            // Returns 400 if validation fails
            const { error, value } = productSchema.validate(req.body, {
                abortEarly: false,
                stripUnknown: true
            });

            if (error) {
                const details = error.details.map(detail => ({
                    field: detail.path.join('.'),
                    message: detail.message
                }));

                return res.status(400).json({
                    error: 'Validation failed',
                    details
                });
            }

            // Get company_id from authenticated user (would come from auth middleware)
            // For now, we accept it in the body or use a default
            const company_id = req.body.company_id || req.company?.id;

            if (!company_id) {
                return res.status(400).json({
                    error: 'Company ID is required'
                });
            }

            // ============================================
            // FIX 2-10: Service handles all business logic
            // ============================================
            // - Transactions ensure atomicity
            // - SKU uniqueness checked within company
            // - Decimal price handled by Sequelize DECIMAL type
            // - Proper error handling with rollback
            // - Correct HTTP status codes
            // - Inventory history logged
            const result = await productService.createProduct({
                ...value,
                company_id
            });

            // ============================================
            // FIX: Return 201 Created (not 200 OK)
            // ============================================
            return res.status(201).json({
                message: 'Product created successfully',
                product_id: result.product.id,
                product: {
                    id: result.product.id,
                    name: result.product.name,
                    sku: result.product.sku,
                    price: result.product.price,
                    created_at: result.product.createdAt
                },
                inventory: {
                    id: result.inventory.id,
                    warehouse_id: result.inventory.warehouse_id,
                    quantity: result.inventory.quantity
                }
            });

        } catch (err) {
            // ============================================
            // FIX: Proper error handling
            // ============================================
            console.error('Product creation error:', err);

            const statusCode = err.statusCode || 500;
            const response = {
                error: err.message || 'Failed to create product'
            };

            // Add error code for client handling
            if (err.code) {
                response.code = err.code;
            }

            // Add details if available
            if (err.details) {
                response.details = err.details;
            }

            return res.status(statusCode).json(response);
        }
    }

    /**
     * Get product by ID
     */
    async getById(req, res, next) {
        try {
            const { id } = req.params;
            const company_id = req.company?.id || req.body.company_id;

            if (!company_id) {
                return res.status(400).json({
                    error: 'Company ID is required'
                });
            }

            const product = await productService.getProductById(id, company_id);

            return res.status(200).json(product);

        } catch (err) {
            console.error('Get product error:', err);
            const statusCode = err.statusCode || 500;
            return res.status(statusCode).json({
                error: err.message || 'Failed to get product'
            });
        }
    }

    /**
     * Get all products with pagination
     */
    async getAll(req, res, next) {
        try {
            const company_id = req.company?.id || req.body.company_id;

            if (!company_id) {
                return res.status(400).json({
                    error: 'Company ID is required'
                });
            }

            const options = {
                page: parseInt(req.query.page) || 1,
                limit: parseInt(req.query.limit) || 20,
                search: req.query.search,
                category_id: req.query.category_id,
                supplier_id: req.query.supplier_id,
                is_active: req.query.is_active === 'true' ? true :
                    req.query.is_active === 'false' ? false : undefined
            };

            const result = await productService.getProducts(company_id, options);

            return res.status(200).json(result);

        } catch (err) {
            console.error('Get products error:', err);
            const statusCode = err.statusCode || 500;
            return res.status(statusCode).json({
                error: err.message || 'Failed to get products'
            });
        }
    }

    /**
     * Update a product
     */
    async update(req, res, next) {
        try {
            const { id } = req.params;
            const company_id = req.company?.id || req.body.company_id;

            if (!company_id) {
                return res.status(400).json({
                    error: 'Company ID is required'
                });
            }

            // Validate update data
            const { error, value } = productUpdateSchema.validate(req.body, {
                abortEarly: false,
                stripUnknown: true
            });

            if (error) {
                const details = error.details.map(detail => ({
                    field: detail.path.join('.'),
                    message: detail.message
                }));

                return res.status(400).json({
                    error: 'Validation failed',
                    details
                });
            }

            const product = await productService.updateProduct(id, company_id, value);

            return res.status(200).json({
                message: 'Product updated successfully',
                product
            });

        } catch (err) {
            console.error('Update product error:', err);
            const statusCode = err.statusCode || 500;
            return res.status(statusCode).json({
                error: err.message || 'Failed to update product'
            });
        }
    }

    /**
     * Delete (deactivate) a product
     */
    async delete(req, res, next) {
        try {
            const { id } = req.params;
            const company_id = req.company?.id || req.body.company_id;

            if (!company_id) {
                return res.status(400).json({
                    error: 'Company ID is required'
                });
            }

            const result = await productService.deleteProduct(id, company_id);

            return res.status(200).json(result);

        } catch (err) {
            console.error('Delete product error:', err);
            const statusCode = err.statusCode || 500;
            return res.status(statusCode).json({
                error: err.message || 'Failed to delete product'
            });
        }
    }

    /**
     * Get product inventory
     */
    async getInventory(req, res, next) {
        try {
            const { id } = req.params;
            const company_id = req.company?.id || req.body.company_id;
            const warehouse_id = req.query.warehouse_id;

            if (!company_id) {
                return res.status(400).json({
                    error: 'Company ID is required'
                });
            }

            const inventory = await productService.getProductInventory(id, company_id, warehouse_id);

            return res.status(200).json({ inventory });

        } catch (err) {
            console.error('Get inventory error:', err);
            const statusCode = err.statusCode || 500;
            return res.status(statusCode).json({
                error: err.message || 'Failed to get inventory'
            });
        }
    }
}

// Export validation middleware for route use
module.exports = new ProductController();
module.exports.validateProduct = validate(productSchema);
module.exports.validateProductUpdate = validate(productUpdateSchema);