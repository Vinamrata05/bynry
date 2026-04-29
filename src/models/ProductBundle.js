const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ProductBundle = sequelize.define('ProductBundle', {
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
    sku: {
        type: DataTypes.STRING(100),
        allowNull: false,
        validate: {
            notEmpty: true
        }
    },
    description: {
        type: DataTypes.TEXT
    },
    // Bundle price (can be different from sum of components)
    price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        validate: {
            min: 0
        }
    },
    // Is active
    is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    },
    // Minimum quantity required to purchase
    min_quantity: {
        type: DataTypes.INTEGER,
        defaultValue: 1
    }
}, {
    tableName: 'product_bundles',
    timestamps: true,
    indexes: [
        { fields: ['company_id'] },
        { fields: ['sku'] },
        { fields: ['is_active'] }
    ]
});

// Bundle Item - items included in a bundle
const BundleItem = sequelize.define('BundleItem', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    bundle_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: {
            model: 'product_bundles',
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
    // Quantity of this product in the bundle
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
        validate: {
            min: 1
        }
    }
}, {
    tableName: 'bundle_items',
    timestamps: true,
    indexes: [
        { fields: ['bundle_id'] },
        { fields: ['product_id'] }
    ]
});

module.exports = { ProductBundle, BundleItem };