const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ProductCategory = sequelize.define('ProductCategory', {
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
    description: {
        type: DataTypes.TEXT
    },
    // Parent category for hierarchical categories
    parent_id: {
        type: DataTypes.UUID,
        references: {
            model: 'product_categories',
            key: 'id'
        }
    },
    // Category code
    code: {
        type: DataTypes.STRING(50)
    },
    // Display order
    display_order: {
        type: DataTypes.INTEGER,
        defaultValue: 0
    },
    // Image URL
    image_url: {
        type: DataTypes.STRING(500)
    },
    // Status
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'product_categories',
    timestamps: true,
    indexes: [
        { fields: ['company_id'] },
        { fields: ['parent_id'] },
        { fields: ['is_active'] }
    ]
});

module.exports = ProductCategory;