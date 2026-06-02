const Plan = require('../../models/Plan');

// @desc    Get all plans
// @route   GET /api/v1/superadmin/plans
// @access  Private
exports.getPlans = async (req, res) => {
    try {
        const plans = await Plan.find();
        res.status(200).json({ success: true, count: plans.length, data: plans });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Create plan
// @route   POST /api/v1/superadmin/plans
// @access  Private
exports.createPlan = async (req, res) => {
    try {
        const plan = await Plan.create(req.body);
        res.status(201).json({ success: true, data: plan });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Update plan
// @route   PUT /api/v1/superadmin/plans/:id
// @access  Private
exports.updatePlan = async (req, res) => {
    try {
        const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, {
            new: true, runValidators: true
        });
        if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });
        res.status(200).json({ success: true, data: plan });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Delete plan
// @route   DELETE /api/v1/superadmin/plans/:id
// @access  Private
exports.deletePlan = async (req, res) => {
    try {
        const plan = await Plan.findByIdAndDelete(req.params.id);
        if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
