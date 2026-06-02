const Payment = require('../../models/Payment');

// @desc    Get total revenue
// @route   GET /api/v1/superadmin/revenue
// @access  Private
exports.getTotalRevenue = async (req, res) => {
    try {
        const payments = await Payment.find({ status: 'completed' });
        const totalRevenue = payments.reduce((acc, curr) => acc + curr.amount, 0);
        res.status(200).json({ success: true, totalRevenue });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Get monthly revenue
// @route   GET /api/v1/superadmin/revenue/monthly
// @access  Private
exports.getMonthlyRevenue = async (req, res) => {
    try {
        const payments = await Payment.aggregate([
            { $match: { status: 'completed' } },
            { 
                $group: { 
                    _id: { month: { $month: "$createdAt" }, year: { $year: "$createdAt" } }, 
                    revenue: { $sum: "$amount" } 
                } 
            },
            { $sort: { "_id.year": -1, "_id.month": -1 } }
        ]);
        res.status(200).json({ success: true, data: payments });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Get yearly revenue
// @route   GET /api/v1/superadmin/revenue/yearly
// @access  Private
exports.getYearlyRevenue = async (req, res) => {
    try {
        const payments = await Payment.aggregate([
            { $match: { status: 'completed' } },
            { 
                $group: { 
                    _id: { year: { $year: "$createdAt" } }, 
                    revenue: { $sum: "$amount" } 
                } 
            },
            { $sort: { "_id.year": -1 } }
        ]);
        res.status(200).json({ success: true, data: payments });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
