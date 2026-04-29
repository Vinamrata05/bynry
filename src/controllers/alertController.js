const {
    Inventory,
    Product,
    Warehouse,
    Company,
    Supplier,
    SaleItem,
    Sale,
    sequelize
} = require('../models');
const { Op } = require('sequelize');

/**
 * Alert Controller
 * Handles low stock alerts and notifications
 * 
 * PART 3: Low Stock Alerts API
 * 
 * Requirements:
 * - Threshold varies per product
 * - Only include products with recent sales
 * - Handle multiple warehouses
 * - Include supplier info
 * - Calculate days_until_stockout
 */
class AlertController {
    /**
     * Get low stock alerts for a company
     * 
     * GET /api/companies/:companyId/alerts/low-stock
     * 
     * Assumptions:
     * 1. "Recent sales" means sales in the last X days (configurable, default 30)
     * 2. Days until stockout = current quantity / average daily sales
     * 3. Products with zero stock are always included (critical)
     * 4. Threshold can be product-level or warehouse-level
     * 5. Only active products are considered
     */
    async getLowStockAlerts(req, res, next) {
        try {
            const { companyId } = req.params;
            const { warehouse_id, days = 30, include_zero_stock = true } = req.query;

            // ============================================
            // Validate company exists
            // ============================================
            const company = await Company.findByPk(companyId);
            if (!company) {
                return res.status(404).json({ error: 'Company not found' });
            }

            // ============================================
            // Build base inventory query
            // ============================================
            // Get all inventory with product and warehouse info
            // Using efficient joins to minimize queries
            const inventoryWhere = {
                '$product.company_id$': companyId,
                '$product.is_active$': true
            };

            if (warehouse_id) {
                inventoryWhere.warehouse_id = warehouse_id;
            }

            // ============================================
            // Get inventory with product details
            // ============================================
            const inventoryItems = await Inventory.findAll({
                where: inventoryWhere,
                include: [
                    {
                        model: Product,
                        as: 'product',
                        attributes: ['id', 'name', 'sku', 'price', 'low_stock_threshold', 'reorder_point', 'lead_time_days'],
                        include: [
                            {
                                model: Supplier,
                                as: 'supplier',
                                attributes: ['id', 'name', 'email', 'phone', 'lead_time_days']
                            }
                        ]
                    },
                    {
                        model: Warehouse,
                        as: 'warehouse',
                        attributes: ['id', 'name', 'code']
                    }
                ]
            });

            // ============================================
            // Calculate sales velocity for each product
            // ============================================
            const daysNum = parseInt(days);
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - daysNum);

            // Get sales data for the period
            const salesData = await SaleItem.findAll({
                where: {
                    '$sale.company_id$': companyId,
                    '$sale.ordered_at$': {
                        [Op.gte]: startDate
                    }
                },
                include: [
                    {
                        model: Sale,
                        as: 'sale',
                        attributes: [],
                        where: { company_id: companyId }
                    },
                    {
                        model: Product,
                        as: 'product',
                        attributes: []
                    }
                ],
                attributes: [
                    'product_id',
                    [sequelize.fn('SUM', sequelize.col('quantity')), 'total_sold'],
                    [sequelize.fn('COUNT', sequelize.col('SaleItem.id')), 'order_count']
                ],
                group: ['product_id'],
                raw: true
            });

            // Create sales velocity map
            const salesVelocity = {};
            salesData.forEach(item => {
                salesVelocity[item.product_id] = {
                    total_sold: parseInt(item.total_sold) || 0,
                    order_count: parseInt(item.order_count) || 0,
                    avg_daily_sales: (parseInt(item.total_sold) || 0) / daysNum
                };
            });

            // ============================================
            // Process inventory and generate alerts
            // ============================================
            const alerts = [];

            for (const inv of inventoryItems) {
                const product = inv.product;
                if (!product) continue;

                const currentQuantity = inv.quantity;
                const threshold = inv.reorder_threshold || product.low_stock_threshold || 10;

                // Get sales velocity for this product
                const velocity = salesVelocity[product.id] || { avg_daily_sales: 0, total_sold: 0 };

                // ============================================
                // Determine if alert should be included
                // ============================================
                // Include if:
                // 1. Stock is at or below threshold
                // 2. OR stock is zero (critical)
                // 3. OR include_zero_stock is true and there's recent sales history
                const isBelowThreshold = currentQuantity <= threshold;
                const isZeroStock = currentQuantity === 0;
                const hasRecentSales = velocity.total_sold > 0;

                // Only include products with recent sales (unless critical)
                const shouldInclude = isBelowThreshold || (isZeroStock && include_zero_stock === 'true');

                if (!shouldInclude) continue;

                // Skip products without recent sales unless critical
                if (!hasRecentSales && !isZeroStock && !isBelowThreshold) {
                    continue;
                }

                // ============================================
                // Calculate days until stockout
                // ============================================
                let daysUntilStockout = null;
                if (velocity.avg_daily_sales > 0) {
                    daysUntilStockout = Math.floor(currentQuantity / velocity.avg_daily_sales);
                } else if (currentQuantity === 0) {
                    daysUntilStockout = 0; // Already out of stock
                }

                // ============================================
                // Calculate urgency level
                // ============================================
                let urgency = 'normal';
                if (currentQuantity === 0) {
                    urgency = 'critical';
                } else if (daysUntilStockout !== null && daysUntilStockout <= 7) {
                    urgency = 'high';
                } else if (daysUntilStockout !== null && daysUntilStockout <= 14) {
                    urgency = 'medium';
                }

                // ============================================
                // Build alert object
                // ============================================
                const alert = {
                    product_id: product.id,
                    product_name: product.name,
                    product_sku: product.sku,
                    warehouse: {
                        id: inv.warehouse.id,
                        name: inv.warehouse.name,
                        code: inv.warehouse.code
                    },
                    current_quantity: currentQuantity,
                    threshold: threshold,
                    reorder_point: product.reorder_point || 20,
                    days_until_stockout: daysUntilStockout,
                    urgency: urgency,
                    sales_velocity: {
                        total_sold_last_30_days: velocity.total_sold,
                        avg_daily_sales: parseFloat(velocity.avg_daily_sales.toFixed(2))
                    },
                    lead_time_days: product.lead_time_days || 7,
                    supplier: product.supplier ? {
                        id: product.supplier.id,
                        name: product.supplier.name,
                        email: product.supplier.email,
                        phone: product.supplier.phone,
                        lead_time_days: product.supplier.lead_time_days
                    } : null
                };

                alerts.push(alert);
            }

            // ============================================
            // Sort alerts by urgency
            // ============================================
            const urgencyOrder = { critical: 0, high: 1, medium: 2, normal: 3 };
            alerts.sort((a, b) => {
                return urgencyOrder[a.urgency] - urgencyOrder[b.urgency];
            });

            // ============================================
            // Calculate summary statistics
            // ============================================
            const summary = {
                total_alerts: alerts.length,
                critical: alerts.filter(a => a.urgency === 'critical').length,
                high: alerts.filter(a => a.urgency === 'high').length,
                medium: alerts.filter(a => a.urgency === 'medium').length,
                normal: alerts.filter(a => a.urgency === 'normal').length
            };

            return res.status(200).json({
                company_id: companyId,
                period_days: daysNum,
                summary,
                alerts
            });

        } catch (err) {
            console.error('Low stock alerts error:', err);
            return res.status(500).json({
                error: err.message || 'Failed to get low stock alerts'
            });
        }
    }

    /**
     * Get critical alerts (zero stock)
     */
    async getCriticalAlerts(req, res, next) {
        try {
            const { companyId } = req.params;
            const { warehouse_id } = req.query;

            // Get inventory with zero quantity
            const where = {
                quantity: 0,
                '$product.company_id$': companyId,
                '$product.is_active$': true
            };

            if (warehouse_id) {
                where.warehouse_id = warehouse_id;
            }

            const inventoryItems = await Inventory.findAll({
                where,
                include: [
                    {
                        model: Product,
                        as: 'product',
                        attributes: ['id', 'name', 'sku', 'low_stock_threshold', 'reorder_point'],
                        include: [{
                            model: Supplier,
                            as: 'supplier',
                            attributes: ['id', 'name', 'email', 'phone']
                        }]
                    },
                    {
                        model: Warehouse,
                        as: 'warehouse',
                        attributes: ['id', 'name', 'code']
                    }
                ]
            });

            const alerts = inventoryItems.map(inv => ({
                product_id: inv.product.id,
                product_name: inv.product.name,
                product_sku: inv.product.sku,
                warehouse: {
                    id: inv.warehouse.id,
                    name: inv.warehouse.name,
                    code: inv.warehouse.code
                },
                current_quantity: 0,
                threshold: inv.reorder_threshold || inv.product.low_stock_threshold,
                supplier: inv.product.supplier ? {
                    id: inv.product.supplier.id,
                    name: inv.product.supplier.name,
                    email: inv.product.supplier.email,
                    phone: inv.product.supplier.phone
                } : null
            }));

            return res.status(200).json({
                company_id: companyId,
                total_critical: alerts.length,
                alerts
            });

        } catch (err) {
            console.error('Critical alerts error:', err);
            return res.status(500).json({
                error: err.message || 'Failed to get critical alerts'
            });
        }
    }
}

module.exports = new AlertController();