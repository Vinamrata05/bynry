const express = require('express');
const router = express.Router();
const { Company, Warehouse, Product, Inventory, InventoryHistory, Supplier, ProductCategory, sequelize } = require('../models');
const { Op } = require('sequelize');

/**
 * Company Controller
 * Handles company-related operations
 */
class CompanyController {
    /**
     * Get company by ID with warehouses
     */
    async getById(req, res, next) {
        try {
            const { id } = req.params;

            const company = await Company.findByPk(id, {
                include: [{
                    model: Warehouse,
                    as: 'warehouses',
                    where: { is_active: true },
                    required: false
                }]
            });

            if (!company) {
                return res.status(404).json({ error: 'Company not found' });
            }

            return res.status(200).json(company);

        } catch (err) {
            console.error('Get company error:', err);
            return res.status(500).json({ error: err.message });
        }
    }

    /**
     * Get company warehouses
     */
    async getWarehouses(req, res, next) {
        try {
            const { companyId } = req.params;

            const warehouses = await Warehouse.findAll({
                where: {
                    company_id: companyId,
                    is_active: true
                },
                order: [['name', 'ASC']]
            });

            return res.status(200).json({ warehouses });

        } catch (err) {
            console.error('Get warehouses error:', err);
            return res.status(500).json({ error: err.message });
        }
    }

    /**
     * Create warehouse for company
     */
    async createWarehouse(req, res, next) {
        try {
            const { companyId } = req.params;
            const { name, code, address, city, state, country, postal_code, warehouse_type, capacity, manager_name, manager_phone, manager_email } = req.body;

            // Check company exists
            const company = await Company.findByPk(companyId);
            if (!company) {
                return res.status(404).json({ error: 'Company not found' });
            }

            // Check warehouse code unique within company
            const existing = await Warehouse.findOne({
                where: {
                    company_id: companyId,
                    code
                }
            });

            if (existing) {
                return res.status(409).json({ error: 'Warehouse code already exists for this company' });
            }

            const warehouse = await Warehouse.create({
                company_id: companyId,
                name,
                code,
                address,
                city,
                state,
                country,
                postal_code,
                warehouse_type,
                capacity,
                manager_name,
                manager_phone,
                manager_email
            });

            return res.status(201).json({
                message: 'Warehouse created successfully',
                warehouse
            });

        } catch (err) {
            console.error('Create warehouse error:', err);
            return res.status(500).json({ error: err.message });
        }
    }
}

module.exports = new CompanyController();