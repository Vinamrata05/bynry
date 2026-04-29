const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Supplier = sequelize.define('Supplier', {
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
            notEmpty: true
        }
    },
    code: {
        type: DataTypes.STRING(50),
        allowNull: false
    },
    contact_person: {
        type: DataTypes.STRING(255)
    },
    email: {
        type: DataTypes.STRING(255),
        validate: {
            isEmail: true
        }
    },
    phone: {
        type: DataTypes.STRING(50)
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
    // Payment terms: 'net_30', 'net_60', 'net_90', 'cod', 'prepaid'
    payment_terms: {
        type: DataTypes.STRING(50)
    },
    // Minimum order value
    minimum_order_value: {
        type: DataTypes.DECIMAL(10, 2)
    },
    // Lead time in days
    lead_time_days: {
        type: DataTypes.INTEGER
    },
    // Rating (1-5)
    rating: {
        type: DataTypes.DECIMAL(2, 1),
        validate: {
            min: 1,
            max: 5
        }
    },
    // Status
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    // Notes
    notes: {
        type: DataTypes.TEXT
    },
    // Tax ID
    tax_id: {
        type: DataTypes.STRING(50)
    }
}, {
    tableName: 'suppliers',
    timestamps: true,
    indexes: [
        { fields: ['company_id'] },
        { fields: ['code'] },
        { fields: ['is_active'] }
    ]
});

module.exports = Supplier;