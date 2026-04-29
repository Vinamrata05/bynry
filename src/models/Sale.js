const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Sale = sequelize.define('Sale', {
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
    order_number: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true
    },
    customer_id: {
        type: DataTypes.UUID,
        references: {
            model: 'customers',
            key: 'id'
        }
    },
    warehouse_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'warehouses',
            key: 'id'
        }
    },
    // Order status
    status: {
        type: DataTypes.ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'),
        defaultValue: 'pending'
    },
    // Order totals
    subtotal: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    tax_amount: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0
    },
    shipping_amount: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0
    },
    discount_amount: {
        type: DataTypes.DECIMAL(10, 2),
        defaultValue: 0
    },
    total_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    // Shipping info
    shipping_address: {
        type: DataTypes.TEXT
    },
    shipping_city: {
        type: DataTypes.STRING(100)
    },
    shipping_state: {
        type: DataTypes.STRING(100)
    },
    shipping_country: {
        type: DataTypes.STRING(100)
    },
    shipping_postal_code: {
        type: DataTypes.STRING(20)
    },
    // Notes
    notes: {
        type: DataTypes.TEXT
    },
    // Order date
    ordered_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    // Shipped/Delivered dates
    shipped_at: {
        type: DataTypes.DATE
    },
    delivered_at: {
        type: DataTypes.DATE
    }
}, {
    tableName: 'sales',
    timestamps: true,
    indexes: [
        { fields: ['company_id'] },
        { fields: ['order_number'] },
        { fields: ['status'] },
        { fields: ['warehouse_id'] },
        { fields: ['customer_id'] },
        { fields: ['ordered_at'] }
    ]
});

// Sale Item - individual items in a sale
const SaleItem = sequelize.define('SaleItem', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    sale_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'sales',
            key: 'id'
        }
    },
    product_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'products',
            key: 'id'
        }
    },
    // Quantity ordered
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
            min: 1
        }
    },
    // Unit price at time of sale
    unit_price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    // Line total
    total_price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    // Quantity shipped
    quantity_shipped: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    }
}, {
    tableName: 'sale_items',
    timestamps: true,
    indexes: [
        { fields: ['sale_id'] },
        { fields: ['product_id'] }
    ]
});

module.exports = { Sale, SaleItem };