const Joi = require('joi');

/**
 * Product creation validation schema
 * Addresses issues from the buggy API:
 * - Missing input validation
 * - No decimal-safe price handling
 * - No SKU uniqueness enforcement at application level
 */
const productSchema = Joi.object({
    name: Joi.string()
        .min(1)
        .max(255)
        .required()
        .messages({
            'string.empty': 'Product name is required',
            'string.max': 'Product name must not exceed 255 characters',
            'any.required': 'Product name is required'
        }),

    sku: Joi.string()
        .min(1)
        .max(100)
        .required()
        .messages({
            'string.empty': 'SKU is required',
            'any.required': 'SKU is required'
        }),

    price: Joi.number()
        .precision(2)  // Limit to 2 decimal places for currency
        .min(0)
        .required()
        .messages({
            'number.min': 'Price must be a positive value',
            'any.required': 'Price is required'
        }),

    cost: Joi.number()
        .precision(2)
        .min(0)
        .optional(),

    warehouse_id: Joi.string()
        .uuid()
        .required()
        .messages({
            'string.guid': 'Warehouse ID must be a valid UUID',
            'any.required': 'Warehouse ID is required'
        }),

    initial_quantity: Joi.number()
        .integer()
        .min(0)
        .default(0)
        .messages({
            'number.integer': 'Initial quantity must be an integer',
            'number.min': 'Initial quantity cannot be negative'
        }),

    description: Joi.string()
        .max(1000)
        .optional(),

    category_id: Joi.string()
        .uuid()
        .optional(),

    supplier_id: Joi.string()
        .uuid()
        .optional(),

    barcode: Joi.string()
        .max(100)
        .optional(),

    low_stock_threshold: Joi.number()
        .integer()
        .min(0)
        .default(10),

    reorder_point: Joi.number()
        .integer()
        .min(0)
        .default(20),

    lead_time_days: Joi.number()
        .integer()
        .min(0)
        .default(7),

    weight: Joi.number()
        .precision(3)
        .min(0)
        .optional(),

    length: Joi.number()
        .precision(2)
        .min(0)
        .optional(),

    width: Joi.number()
        .precision(2)
        .min(0)
        .optional(),

    height: Joi.number()
        .precision(2)
        .min(0)
        .optional(),

    unit: Joi.string()
        .max(50)
        .default('unit'),

    image_url: Joi.string()
        .uri()
        .max(500)
        .optional()
});

/**
 * Product update validation schema
 */
const productUpdateSchema = Joi.object({
    name: Joi.string()
        .min(1)
        .max(255),

    sku: Joi.string()
        .min(1)
        .max(100),

    price: Joi.number()
        .precision(2)
        .min(0),

    cost: Joi.number()
        .precision(2)
        .min(0),

    description: Joi.string()
        .max(1000),

    category_id: Joi.string()
        .uuid(),

    supplier_id: Joi.string()
        .uuid(),

    barcode: Joi.string()
        .max(100),

    low_stock_threshold: Joi.number()
        .integer()
        .min(0),

    reorder_point: Joi.number()
        .integer()
        .min(0),

    lead_time_days: Joi.number()
        .integer()
        .min(0),

    weight: Joi.number()
        .precision(3)
        .min(0),

    length: Joi.number()
        .precision(2)
        .min(0),

    width: Joi.number()
        .precision(2)
        .min(0),

    height: Joi.number()
        .precision(2)
        .min(0),

    unit: Joi.string()
        .max(50),

    image_url: Joi.string()
        .uri()
        .max(500),

    is_active: Joi.boolean()
}).min(1);

/**
 * Inventory adjustment validation schema
 */
const inventoryAdjustmentSchema = Joi.object({
    product_id: Joi.string()
        .uuid()
        .required(),

    warehouse_id: Joi.string()
        .uuid()
        .required(),

    quantity_change: Joi.number()
        .integer()
        .required()
        .messages({
            'number.integer': 'Quantity change must be an integer',
            'any.required': 'Quantity change is required'
        }),

    transaction_type: Joi.string()
        .valid('adjustment', 'damage', 'theft', 'expiry', 'return')
        .required(),

    notes: Joi.string()
        .max(500)
        .optional(),

    reference_id: Joi.string()
        .uuid()
        .optional(),

    reference_type: Joi.string()
        .max(50)
        .optional()
});

/**
 * Transfer validation schema
 */
const transferSchema = Joi.object({
    product_id: Joi.string()
        .uuid()
        .required(),

    from_warehouse_id: Joi.string()
        .uuid()
        .required(),

    to_warehouse_id: Joi.string()
        .uuid()
        .required(),

    quantity: Joi.number()
        .integer()
        .min(1)
        .required(),

    notes: Joi.string()
        .max(500)
        .optional()
});

/**
 * Low stock alert query validation
 */
const lowStockAlertQuerySchema = Joi.object({
    warehouse_id: Joi.string()
        .uuid()
        .optional(),

    days: Joi.number()
        .integer()
        .min(1)
        .max(90)
        .default(30)
});

/**
 * Validation middleware factory
 */
const validate = (schema, property = 'body') => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[property], {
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

        // Replace request data with validated and sanitized data
        req[property] = value;
        next();
    };
};

module.exports = {
    productSchema,
    productUpdateSchema,
    inventoryAdjustmentSchema,
    transferSchema,
    lowStockAlertQuerySchema,
    validate
};