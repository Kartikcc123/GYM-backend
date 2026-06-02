const Product = require('../models/Product');

// @desc    Get all products
// @route   GET /api/v1/products
// @access  Private
exports.getProducts = async (req, res) => {
    try {
        const products = await Product.find({ tenantId: req.user.tenantId });
        res.status(200).json({ success: true, count: products.length, data: products });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Create product
// @route   POST /api/v1/products
// @access  Private (Admin)
exports.createProduct = async (req, res) => {
    try {
        const payload = req.body;
        payload.tenantId = req.user.tenantId;

        const product = await Product.create(payload);
        res.status(201).json({ success: true, data: product });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
