const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Product = sequelize.define('Product', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    company_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'companies',
            key: 'id'
        }
    },
    name: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            notEmpty: true,
            len: [1, 255]
        }
    },
    sku: {
        type: DataTypes.STRING(100),
        allowNull: false,
        // SKU is unique within a company
        validate: {
            notEmpty: true
        }
    },
    description: {
        type: DataTypes.TEXT
    },
    // Using DECIMAL(10,2) for precise price handling - avoids floating point issues
    price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: {
            min: 0
        }
    },
    cost: {
        type: DataTypes.DECIMAL(10, 2),
        validate: {
            min: 0
        }
    },
    // Weight in kg
    weight: {
        type: DataTypes.DECIMAL(10, 3)
    },
    // Dimensions
    length: {
        type: DataTypes.DECIMAL(10, 2)
    },
    width: {
        type: DataTypes.DECIMAL(10, 2)
    },
    height: {
        type: DataTypes.DECIMAL(10, 2)
    },
    // Unit of measure
    unit: {
        type: DataTypes.STRING(50),
        defaultValue: 'unit'
    },
    // Category
    category_id: {
        type: DataTypes.UUID,
        references: {
            model: 'product_categories',
            key: 'id'
        }
    },
    // Supplier
    supplier_id: {
        type: DataTypes.UUID,
        references: {
            model: 'suppliers',
            key: 'id'
        }
    },
    // Barcode (UPC/EAN)
    barcode: {
        type: DataTypes.STRING(100)
    },
    // Status
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    // Low stock threshold (default, can be overridden per warehouse)
    low_stock_threshold: {
        type: DataTypes.INTEGER,
        defaultValue: 10
    },
    // Reorder point
    reorder_point: {
        type: DataTypes.INTEGER,
        defaultValue: 20
    },
    // Lead time in days
    lead_time_days: {
        type: DataTypes.INTEGER,
        defaultValue: 7
    },
    // Image URL
    image_url: {
        type: DataTypes.STRING(500)
    },
    // Metadata
    metadata: {
        type: DataTypes.JSONB,
        defaultValue: {}
    }
}, {
    tableName: 'products',
    timestamps: true,
    indexes: [
        { fields: ['company_id'] },
        { fields: ['sku'] },
        { fields: ['category_id'] },
        { fields: ['supplier_id'] },
        { fields: ['is_active'] },
        { fields: ['barcode'] }
    ]
});

module.exports = Product;