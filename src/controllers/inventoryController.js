const { Inventory, Product, Warehouse, InventoryHistory, sequelize } = require('../models');
const { Op } = require('sequelize');

/**
 * Inventory Controller
 * Handles inventory operations
 */
class InventoryController {
    /**
     * Get all inventory with filters
     */
    async getAll(req, res, next) {
        try {
            const { company_id } = req.query;
            const { warehouse_id, product_id, low_stock } = req.query;

            if (!company_id) {
                return res.status(400).json({ error: 'Company ID is required' });
            }

            const where = {};
            if (warehouse_id) where.warehouse_id = warehouse_id;
            if (product_id) where.product_id = product_id;

            const inventory = await Inventory.findAll({
                where,
                include: [
                    {
                        model: Product,
                        as: 'product',
                        where: { company_id },
                        attributes: ['id', 'name', 'sku', 'price', 'low_stock_threshold']
                    },
                    {
                        model: Warehouse,
                        as: 'warehouse',
                        attributes: ['id', 'name', 'code']
                    }
                ]
            });

            // Filter for low stock if requested
            let result = inventory;
            if (low_stock === 'true') {
                result = inventory.filter(inv =>
                    inv.quantity <= (inv.product?.low_stock_threshold || 10)
                );
            }

            return res.status(200).json({ inventory: result });

        } catch (err) {
            console.error('Get inventory error:', err);
            return res.status(500).json({ error: err.message });
        }
    }

    /**
     * Adjust inventory quantity
     */
    async adjust(req, res, next) {
        try {
            const { product_id, warehouse_id, quantity_change, transaction_type, notes } = req.body;
            const company_id = req.body.company_id;

            if (!company_id) {
                return res.status(400).json({ error: 'Company ID is required' });
            }

            // Validate product belongs to company
            const product = await Product.findOne({
                where: { id: product_id, company_id }
            });

            if (!product) {
                return res.status(404).json({ error: 'Product not found' });
            }

            // Validate warehouse belongs to company
            const warehouse = await Warehouse.findOne({
                where: { id: warehouse_id, company_id }
            });

            if (!warehouse) {
                return res.status(404).json({ error: 'Warehouse not found' });
            }

            // Use transaction for atomic operation
            const result = await sequelize.transaction(async (t) => {
                // Get or create inventory record
                let inventory = await Inventory.findOne({
                    where: { product_id, warehouse_id },
                    transaction: t
                });

                const quantity_before = inventory ? inventory.quantity : 0;
                const new_quantity = quantity_before + quantity_change;

                if (new_quantity < 0) {
                    throw new Error('Insufficient inventory quantity');
                }

                if (inventory) {
                    await inventory.update({
                        quantity: new_quantity,
                        available_quantity: new_quantity - inventory.reserved_quantity
                    }, { transaction: t });
                } else {
                    inventory = await Inventory.create({
                        product_id,
                        warehouse_id,
                        quantity: new_quantity,
                        available_quantity: new_quantity,
                        reserved_quantity: 0
                    }, { transaction: t });
                }

                // Create history record
                await InventoryHistory.create({
                    product_id,
                    warehouse_id,
                    transaction_type: transaction_type || 'adjustment',
                    quantity_change,
                    quantity_before,
                    quantity_after: new_quantity,
                    notes
                }, { transaction: t });

                return { inventory, quantity_before, quantity_after: new_quantity };
            });

            return res.status(200).json({
                message: 'Inventory adjusted successfully',
                quantity_before: result.quantity_before,
                quantity_after: result.quantity_after
            });

        } catch (err) {
            console.error('Adjust inventory error:', err);
            const statusCode = err.statusCode || 500;
            return res.status(statusCode).json({ error: err.message });
        }
    }

    /**
     * Transfer inventory between warehouses
     */
    async transfer(req, res, next) {
        try {
            const { product_id, from_warehouse_id, to_warehouse_id, quantity, notes } = req.body;
            const company_id = req.body.company_id;

            if (!company_id) {
                return res.status(400).json({ error: 'Company ID is required' });
            }

            // Use transaction for atomic operation
            const result = await sequelize.transaction(async (t) => {
                // Get source inventory
                const sourceInventory = await Inventory.findOne({
                    where: { product_id, warehouse_id: from_warehouse_id },
                    transaction: t
                });

                if (!sourceInventory || sourceInventory.available_quantity < quantity) {
                    throw new Error('Insufficient inventory in source warehouse');
                }

                // Decrease source
                const source_before = sourceInventory.quantity;
                await sourceInventory.update({
                    quantity: sourceInventory.quantity - quantity,
                    available_quantity: sourceInventory.available_quantity - quantity
                }, { transaction: t });

                // Create source history
                await InventoryHistory.create({
                    product_id,
                    warehouse_id: from_warehouse_id,
                    transaction_type: 'transfer_out',
                    quantity_change: -quantity,
                    quantity_before: source_before,
                    quantity_after: sourceInventory.quantity,
                    notes: `Transfer to ${to_warehouse_id}`
                }, { transaction: t });

                // Get or create destination inventory
                let destInventory = await Inventory.findOne({
                    where: { product_id, warehouse_id: to_warehouse_id },
                    transaction: t
                });

                const dest_before = destInventory ? destInventory.quantity : 0;

                if (destInventory) {
                    await destInventory.update({
                        quantity: destInventory.quantity + quantity,
                        available_quantity: destInventory.available_quantity + quantity
                    }, { transaction: t });
                } else {
                    destInventory = await Inventory.create({
                        product_id,
                        warehouse_id: to_warehouse_id,
                        quantity,
                        available_quantity: quantity,
                        reserved_quantity: 0
                    }, { transaction: t });
                }

                // Create destination history
                await InventoryHistory.create({
                    product_id,
                    warehouse_id: to_warehouse_id,
                    transaction_type: 'transfer_in',
                    quantity_change: quantity,
                    quantity_before: dest_before,
                    quantity_after: destInventory.quantity,
                    notes: `Transfer from ${from_warehouse_id}`
                }, { transaction: t });

                return {
                    from: { warehouse_id: from_warehouse_id, quantity_before: source_before, quantity_after: sourceInventory.quantity },
                    to: { warehouse_id: to_warehouse_id, quantity_before: dest_before, quantity_after: destInventory.quantity }
                };
            });

            return res.status(200).json({
                message: 'Inventory transferred successfully',
                transfer: result
            });

        } catch (err) {
            console.error('Transfer inventory error:', err);
            const statusCode = err.statusCode || 500;
            return res.status(statusCode).json({ error: err.message });
        }
    }
}

module.exports = new InventoryController();