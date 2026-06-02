const Tenant = require('../../models/Tenant');

// @desc    Get all gyms
// @route   GET /api/v1/superadmin/gyms
// @access  Private
exports.getGyms = async (req, res) => {
    try {
        const gyms = await Tenant.find().populate('subscriptionPlan').sort('-createdAt');
        res.status(200).json({ success: true, count: gyms.length, data: gyms });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Get single gym
// @route   GET /api/v1/superadmin/gyms/:id
// @access  Private
exports.getGymById = async (req, res) => {
    try {
        const gym = await Tenant.findById(req.params.id).populate('subscriptionPlan');
        if (!gym) {
            return res.status(404).json({ success: false, error: 'Gym not found' });
        }
        res.status(200).json({ success: true, data: gym });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Update gym details
// @route   PUT /api/v1/superadmin/gyms/:id
// @access  Private
exports.updateGym = async (req, res) => {
    try {
        const gym = await Tenant.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });
        if (!gym) {
            return res.status(404).json({ success: false, error: 'Gym not found' });
        }
        res.status(200).json({ success: true, data: gym });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Update gym status
// @route   PUT /api/v1/superadmin/gyms/:id/status
// @access  Private
exports.updateGymStatus = async (req, res) => {
    try {
        const { status } = req.body;
        if (!status) {
            return res.status(400).json({ success: false, error: 'Status is required' });
        }
        const gym = await Tenant.findByIdAndUpdate(
            req.params.id,
            { subscriptionStatus: status },
            { new: true, runValidators: true }
        );
        if (!gym) {
            return res.status(404).json({ success: false, error: 'Gym not found' });
        }
        res.status(200).json({ success: true, data: gym });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
