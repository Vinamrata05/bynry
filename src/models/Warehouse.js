const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Warehouse = sequelize.define('Warehouse', {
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
            len: [2, 255]
        }
    },
    code: {
        type: DataTypes.STRING(50),
        allowNull: false,
        // Unique warehouse code within a company
        validate: {
            notEmpty: true
        }
    },
    address: {
        type: DataTypes.TEXT
    },
    city: {
        type: DataTypes.STRING(100)
    },
    state: {
        type: DataTypes.STRING(100)
    },
    country: {
        type: DataTypes.STRING(100)
    },
    postal_code: {
        type: DataTypes.STRING(20)
    },
    // Warehouse type: 'main', 'distribution', 'retail', 'cold_storage'
    warehouse_type: {
        type: DataTypes.ENUM('main', 'distribution', 'retail', 'cold_storage'),
        defaultValue: 'main'
    },
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    // Capacity in square feet
    capacity: {
        type: DataTypes.INTEGER
    },
    // Manager info
    manager_name: {
        type: DataTypes.STRING(255)
    },
    manager_phone: {
        type: DataTypes.STRING(50)
    },
    manager_email: {
        type: DataTypes.STRING(255)
    }
}, {
    tableName: 'warehouses',
    timestamps: true,
    indexes: [
        { fields: ['company_id'] },
        { fields: ['code'] },
        { fields: ['is_active'] }
    ]
});

module.exports = Warehouse;