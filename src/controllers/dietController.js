const DietPlan = require('../models/DietPlan');

// @desc    Create new diet plan
// @route   POST /api/v1/diet
// @access  Private (Trainer/Admin)
exports.createDietPlan = async (req, res) => {
    try {
        const payload = req.body;
        payload.tenantId = req.user.tenantId;
        payload.trainerId = req.user.id;

        const dietPlan = await DietPlan.create(payload);
        res.status(201).json({ success: true, data: dietPlan });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Get diet plans for user
// @route   GET /api/v1/diet
// @access  Private
exports.getDietPlans = async (req, res) => {
    try {
        let query = { tenantId: req.user.tenantId };
        
        if (req.user.role === 'User') {
            query.userId = req.user.id;
        }

        const dietPlans = await DietPlan.find(query);
        res.status(200).json({ success: true, count: dietPlans.length, data: dietPlans });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
