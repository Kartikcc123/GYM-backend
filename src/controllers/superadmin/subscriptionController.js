const Subscription = require('../../models/Subscription');
const Tenant = require('../../models/Tenant');

// @desc    Get all subscriptions
// @route   GET /api/v1/superadmin/subscriptions
// @access  Private
exports.getSubscriptions = async (req, res) => {
    try {
        const subscriptions = await Subscription.find().populate('tenantId').populate('planId').sort('-createdAt');
        res.status(200).json({ success: true, count: subscriptions.length, data: subscriptions });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Create manual subscription
// @route   POST /api/v1/superadmin/subscriptions
// @access  Private
exports.createSubscription = async (req, res) => {
    try {
        const { tenantId, planId, startDate, endDate, status, price } = req.body;
        
        const tenant = await Tenant.findById(tenantId);
        if (!tenant) return res.status(404).json({ success: false, error: 'Tenant not found' });

        const subscription = await Subscription.create({
            tenantId, planId, startDate, endDate, status, price
        });

        // Update tenant status if active
        if (status === 'active') {
            tenant.subscriptionStatus = 'active';
            tenant.subscriptionPlan = planId;
            tenant.subscriptionExpiry = endDate;
            await tenant.save();
        }

        res.status(201).json({ success: true, data: subscription });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Update subscription
// @route   PUT /api/v1/superadmin/subscriptions/:id
// @access  Private
exports.updateSubscription = async (req, res) => {
    try {
        const subscription = await Subscription.findByIdAndUpdate(req.params.id, req.body, {
            new: true, runValidators: true
        });
        if (!subscription) {
            return res.status(404).json({ success: false, error: 'Subscription not found' });
        }

        // Sync with tenant if needed
        if (req.body.status || req.body.endDate || req.body.planId) {
            const tenant = await Tenant.findById(subscription.tenantId);
            if (tenant) {
                if (req.body.status) tenant.subscriptionStatus = req.body.status;
                if (req.body.endDate) tenant.subscriptionExpiry = req.body.endDate;
                if (req.body.planId) tenant.subscriptionPlan = req.body.planId;
                await tenant.save();
            }
        }

        res.status(200).json({ success: true, data: subscription });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
