const { Product, Inventory, Warehouse, InventoryHistory, sequelize } = require('../models');
const { Op } = require('sequelize');

/**
 * Product Service
 * Handles all product-related business logic
 * Uses transactions for data integrity
 */
class ProductService {
    /**
     * Create a new product with initial inventory
     * 
     * FIXED VERSION of the buggy API with:
     * - Input validation (done in controller)
     * - Transactions for atomic operations
     * - SKU uniqueness enforcement
     * - Decimal-safe price handling
     * - Proper error handling + rollback
     * - Correct HTTP status codes
     * 
     * @param {Object} data - Product data
     * @param {string} data.company_id - Company ID
     * @param {string} data.name - Product name
     * @param {string} data.sku - Product SKU (unique within company)
     * @param {number} data.price - Product price (decimal-safe)
     * @param {string} data.warehouse_id - Initial warehouse ID
     * @param {number} data.initial_quantity - Initial stock quantity
     * @returns {Object} Created product with inventory
     */
    async createProduct(data) {
        const { company_id, name, sku, price, warehouse_id, initial_quantity = 0, ...productData } = data;

        // Use Sequelize transaction to ensure atomicity
        // If any operation fails, all changes are rolled back
        const result = await sequelize.transaction(async (transaction) => {

            // ============================================
            // FIX 1: Check for existing SKU within company
            // ============================================
            // The original code had no SKU uniqueness check
            // This ensures SKU is unique within the company
            const existingProduct = await Product.findOne({
                where: {
                    company_id,
                    sku
                },
                transaction
            });

            if (existingProduct) {
                const error = new Error('SKU already exists for this company');
                error.statusCode = 409;
                error.code = 'DUPLICATE_SKU';
                throw error;
            }

            // ============================================
            // FIX 2: Verify warehouse exists and belongs to company
            // ============================================
            const warehouse = await Warehouse.findOne({
                where: {
                    id: warehouse_id,
                    company_id,
                    is_active: true
                },
                transaction
            });

            if (!warehouse) {
                const error = new Error('Warehouse not found or inactive');
                error.statusCode = 400;
                error.code = 'INVALID_WAREHOUSE';
                throw error;
            }

            // ============================================
            // FIX 3: Create product with validated data
            // ============================================
            // Using DECIMAL(10,2) in model for precise price handling
            // This avoids floating-point precision issues
            const product = await Product.create({
                company_id,
                name,
                sku,
                // Ensure price is stored as string to maintain precision
                price: String(price),
                ...productData
            }, { transaction });

            // ============================================
            // FIX 4: Create initial inventory record
            // ============================================
            // Only create inventory if initial quantity > 0
            let inventory = null;
            if (initial_quantity > 0) {
                inventory = await Inventory.create({
                    product_id: product.id,
                    warehouse_id,
                    quantity: initial_quantity,
                    available_quantity: initial_quantity,
                    reserved_quantity: 0
                }, { transaction });

                // ============================================
                // FIX 5: Create inventory history log
                // ============================================
                // Track initial stock for audit trail
                await InventoryHistory.create({
                    product_id: product.id,
                    warehouse_id,
                    transaction_type: 'initial',
                    quantity_change: initial_quantity,
                    quantity_before: 0,
                    quantity_after: initial_quantity,
                    notes: 'Initial stock setup'
                }, { transaction });
            } else {
                // Create zero inventory record for tracking
                inventory = await Inventory.create({
                    product_id: product.id,
                    warehouse_id,
                    quantity: 0,
                    available_quantity: 0,
                    reserved_quantity: 0
                }, { transaction });
            }

            return { product, inventory };
        });

        return result;
    }

    /**
     * Get product by ID with inventory details
     * @param {string} id - Product ID
     * @param {string} companyId - Company ID
     */
    async getProductById(id, companyId) {
        const product = await Product.findOne({
            where: {
                id,
                company_id: companyId
            },
            include: [
                {
                    model: Inventory,
                    as: 'inventoryItems',
                    include: [{
                        model: Warehouse,
                        as: 'warehouse',
                        attributes: ['id', 'name', 'code']
                    }]
                }
            ]
        });

        if (!product) {
            const error = new Error('Product not found');
            error.statusCode = 404;
            throw error;
        }

        return product;
    }

    /**
     * Get all products for a company with pagination
     */
    async getProducts(companyId, options = {}) {
        const { page = 1, limit = 20, search, category_id, supplier_id, is_active } = options;
        const offset = (page - 1) * limit;

        const where = { company_id: companyId };

        if (search) {
            where[Op.or] = [
                { name: { [Op.iLike]: `%${search}%` } },
                { sku: { [Op.iLike]: `%${search}%` } },
                { barcode: { [Op.iLike]: `%${search}%` } }
            ];
        }

        if (category_id) {
            where.category_id = category_id;
        }

        if (supplier_id) {
            where.supplier_id = supplier_id;
        }

        if (is_active !== undefined) {
            where.is_active = is_active;
        }

        const { count, rows } = await Product.findAndCountAll({
            where,
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['createdAt', 'DESC']],
            include: [
                {
                    model: Inventory,
                    as: 'inventoryItems',
                    attributes: ['id', 'warehouse_id', 'quantity', 'available_quantity']
                }
            ]
        });

        return {
            products: rows,
            pagination: {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(count / limit)
            }
        };
    }

    /**
     * Update a product
     */
    async updateProduct(id, companyId, data) {
        const product = await Product.findOne({
            where: {
                id,
                company_id: companyId
            }
        });

        if (!product) {
            const error = new Error('Product not found');
            error.statusCode = 404;
            throw error;
        }

        // Check SKU uniqueness if changing SKU
        if (data.sku && data.sku !== product.sku) {
            const existing = await Product.findOne({
                where: {
                    company_id: companyId,
                    sku: data.sku,
                    id: { [Op.ne]: id }
                }
            });

            if (existing) {
                const error = new Error('SKU already exists for this company');
                error.statusCode = 409;
                throw error;
            }
        }

        await product.update(data);
        return product;
    }

    /**
     * Delete (deactivate) a product
     */
    async deleteProduct(id, companyId) {
        const product = await Product.findOne({
            where: {
                id,
                company_id: companyId
            }
        });

        if (!product) {
            const error = new Error('Product not found');
            error.statusCode = 404;
            throw error;
        }

        // Soft delete - just mark as inactive
        await product.update({ is_active: false });
        return { message: 'Product deactivated successfully' };
    }

    /**
     * Get product inventory by warehouse
     */
    async getProductInventory(productId, companyId, warehouseId = null) {
        const product = await Product.findOne({
            where: {
                id: productId,
                company_id: companyId
            }
        });

        if (!product) {
            const error = new Error('Product not found');
            error.statusCode = 404;
            throw error;
        }

        const where = { product_id: productId };
        if (warehouseId) {
            where.warehouse_id = warehouseId;
        }

        const inventory = await Inventory.findAll({
            where,
            include: [{
                model: Warehouse,
                as: 'warehouse',
                attributes: ['id', 'name', 'code']
            }]
        });

        return inventory;
    }
}

module.exports = new ProductService();