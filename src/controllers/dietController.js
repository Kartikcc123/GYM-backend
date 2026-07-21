const DietPlan = require('../models/DietPlan');
const User = require('../models/User');

// @desc    Create new diet plan
// @route   POST /api/v1/diet
// @access  Private (Trainer/Admin)
exports.createDietPlan = async (req, res) => {
    try {
        const payload = req.body;
        const member = await User.findOne({
            _id: payload.userId,
            tenantId: req.user.tenantId,
            role: 'User',
            assignedTrainer: req.user.id,
            isActive: true
        });
        if (!member) {
            return res.status(400).json({ success: false, error: 'Selected member is not assigned to you' });
        }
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
        } else if (req.user.role === 'Trainer') {
            query.trainerId = req.user.id;
        }

        const dietPlans = await DietPlan.find(query)
            .populate('userId', 'name mobileNumber')
            .sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: dietPlans.length, data: dietPlans });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

exports.updateDietPlan = async (req, res) => {
    try {
        const query = { _id: req.params.id, tenantId: req.user.tenantId };
        if (req.user.role === 'Trainer') query.trainerId = req.user.id;
        const allowed = ['title', 'totalCalories', 'totalProtein', 'waterIntake', 'meals', 'active'];
        const updates = {};
        for (const key of allowed) {
            if (req.body[key] !== undefined) updates[key] = req.body[key];
        }
        const diet = await DietPlan.findOneAndUpdate(query, updates, { new: true, runValidators: true });
        if (!diet) return res.status(404).json({ success: false, error: 'Diet plan not found' });
        res.status(200).json({ success: true, data: diet });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

exports.deleteDietPlan = async (req, res) => {
    try {
        const query = { _id: req.params.id, tenantId: req.user.tenantId };
        if (req.user.role === 'Trainer') query.trainerId = req.user.id;
        const diet = await DietPlan.findOneAndDelete(query);
        if (!diet) return res.status(404).json({ success: false, error: 'Diet plan not found' });
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
