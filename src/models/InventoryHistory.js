const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const InventoryHistory = sequelize.define('InventoryHistory', {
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
    // Type of transaction
    transaction_type: {
        type: DataTypes.ENUM(
            'purchase',        // Stock received from supplier
            'sale',             // Stock sold and shipped
            'adjustment',       // Manual inventory adjustment
            'transfer_in',      // Transfer from another warehouse
            'transfer_out',     // Transfer to another warehouse
            'return',           // Customer return
            'damage',           // Damaged goods
            'theft',            // Missing/stolen goods
            'expiry',           // Expired goods
            'initial'           // Initial stock setup
        ),
        allowNull: false
    },
    // Quantity change (positive for increase, negative for decrease)
    quantity_change: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    // Quantity before this transaction
    quantity_before: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    // Quantity after this transaction
    quantity_after: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    // Reference to related entity (order_id, transfer_id, adjustment_id, etc.)
    reference_id: {
        type: DataTypes.UUID
    },
    reference_type: {
        type: DataTypes.STRING(50)
    },
    // Notes for this transaction
    notes: {
        type: DataTypes.TEXT
    },
    // User who made the change
    performed_by: {
        type: DataTypes.UUID,
        references: {
            model: 'users',
            key: 'id'
        }
    }
}, {
    tableName: 'inventory_history',
    timestamps: true,
    indexes: [
        { fields: ['product_id'] },
        { fields: ['warehouse_id'] },
        { fields: ['transaction_type'] },
        { fields: ['created_at'] },
        { fields: ['product_id', 'warehouse_id', 'created_at'] }
    ]
});

module.exports = InventoryHistory;