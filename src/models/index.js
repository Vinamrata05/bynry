const { sequelize } = require('../config/database');

// Import all models
const Company = require('./Company');
const Warehouse = require('./Warehouse');
const Product = require('./Product');
const Inventory = require('./Inventory');
const InventoryHistory = require('./InventoryHistory');
const Supplier = require('./Supplier');
const ProductCategory = require('./ProductCategory');
const { ProductBundle, BundleItem } = require('./ProductBundle');
const { Sale, SaleItem } = require('./Sale');

// ============================================
// ASSOCIATIONS
// ============================================

// Company - Warehouse (One to Many)
Company.hasMany(Warehouse, { foreignKey: 'company_id', as: 'warehouses' });
Warehouse.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

// Company - Product (One to Many)
Company.hasMany(Product, { foreignKey: 'company_id', as: 'products' });
Product.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

// Company - Supplier (One to Many)
Company.hasMany(Supplier, { foreignKey: 'company_id', as: 'suppliers' });
Supplier.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

// Company - ProductCategory (One to Many)
Company.hasMany(ProductCategory, { foreignKey: 'company_id', as: 'categories' });
ProductCategory.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

// Company - ProductBundle (One to Many)
Company.hasMany(ProductBundle, { foreignKey: 'company_id', as: 'bundles' });
ProductBundle.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

// Company - Sale (One to Many)
Company.hasMany(Sale, { foreignKey: 'company_id', as: 'sales' });
Sale.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });

// Product - ProductCategory
ProductCategory.hasMany(Product, { foreignKey: 'category_id', as: 'products' });
Product.belongsTo(ProductCategory, { foreignKey: 'category_id', as: 'category' });

// Product - Supplier
Supplier.hasMany(Product, { foreignKey: 'supplier_id', as: 'products' });
Product.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

// Product - Inventory (One to Many per warehouse)
Product.hasMany(Inventory, { foreignKey: 'product_id', as: 'inventoryItems' });
Inventory.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

// Warehouse - Inventory (One to Many per product)
Warehouse.hasMany(Inventory, { foreignKey: 'warehouse_id', as: 'inventoryItems' });
Inventory.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });

// Product - InventoryHistory (One to Many)
Product.hasMany(InventoryHistory, { foreignKey: 'product_id', as: 'history' });
InventoryHistory.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

// Warehouse - InventoryHistory (One to Many)
Warehouse.hasMany(InventoryHistory, { foreignKey: 'warehouse_id', as: 'history' });
InventoryHistory.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });

// ProductBundle - BundleItem (One to Many)
ProductBundle.hasMany(BundleItem, { foreignKey: 'bundle_id', as: 'items' });
BundleItem.belongsTo(ProductBundle, { foreignKey: 'bundle_id', as: 'bundle' });

// Product - BundleItem (One to Many)
Product.hasMany(BundleItem, { foreignKey: 'product_id', as: 'bundleItems' });
BundleItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

// Sale - SaleItem (One to Many)
Sale.hasMany(SaleItem, { foreignKey: 'sale_id', as: 'items' });
SaleItem.belongsTo(Sale, { foreignKey: 'sale_id', as: 'sale' });

// Product - SaleItem (One to Many)
Product.hasMany(SaleItem, { foreignKey: 'product_id', as: 'saleItems' });
SaleItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

// Warehouse - Sale (One to Many)
Warehouse.hasMany(Sale, { foreignKey: 'warehouse_id', as: 'sales' });
Sale.belongsTo(Warehouse, { foreignKey: 'warehouse_id', as: 'warehouse' });

// ProductCategory self-referential (parent-child)
ProductCategory.hasMany(ProductCategory, { foreignKey: 'parent_id', as: 'children' });
ProductCategory.belongsTo(ProductCategory, { foreignKey: 'parent_id', as: 'parent' });

// ============================================
// EXPORTS
// ============================================

module.exports = {
    sequelize,
    Company,
    Warehouse,
    Product,
    Inventory,
    InventoryHistory,
    Supplier,
    ProductCategory,
    ProductBundle,
    BundleItem,
    Sale,
    SaleItem
};