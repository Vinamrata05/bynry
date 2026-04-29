const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Company = sequelize.define('Company', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    name: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: {
            notEmpty: true,
            len: [2, 255]
        }
    },
    email: {
        type: DataTypes.STRING(255),
        allowNull: false,
        unique: true,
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
    // Subscription tiers: 'free', 'starter', 'professional', 'enterprise'
    subscription_tier: {
        type: DataTypes.ENUM('free', 'starter', 'professional', 'enterprise'),
        defaultValue: 'free'
    },
    // Subscription status
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    // Billing info
    billing_email: {
        type: DataTypes.STRING(255)
    },
    // Metadata
    settings: {
        type: DataTypes.JSONB,
        defaultValue: {}
    }
}, {
    tableName: 'companies',
    timestamps: true,
    indexes: [
        { fields: ['email'] },
        { fields: ['subscription_tier'] },
        { fields: ['is_active'] }
    ]
});

module.exports = Company;