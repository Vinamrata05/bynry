const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Inventory = sequelize.define('Inventory', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    product_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'products',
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
    // Current quantity on hand
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: 0
        }
    },
    // Reserved quantity (pending orders)
    reserved_quantity: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        validate: {
            min: 0
        }
    },
    // Available quantity = quantity - reserved_quantity
    available_quantity: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        validate: {
            min: 0
        }
    },
    // Reorder threshold specific to this warehouse-product combination
    reorder_threshold: {
        type: DataTypes.INTEGER
    },
    // Last restock date
    last_restocked_at: {
        type: DataTypes.DATE
    },
    // Location in warehouse (aisle/shelf/bin)
    location: {
        type: DataTypes.STRING(100)
    }
}, {
    tableName: 'inventory',
    timestamps: true,
    indexes: [
        { fields: ['product_id'] },
        { fields: ['warehouse_id'] },
        { fields: ['product_id', 'warehouse_id'], unique: true }
    ]
});

module.exports = Inventory;