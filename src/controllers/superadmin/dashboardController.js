const Tenant = require('../../models/Tenant');
const GymRequest = require('../../models/GymRequest');
const Payment = require('../../models/Payment');
const Subscription = require('../../models/Subscription');

// @desc    Get dashboard statistics
// @route   GET /api/v1/superadmin/dashboard
// @access  Private
exports.getDashboardStats = async (req, res) => {
    try {
        // Tenants counts
        const totalGyms = await Tenant.countDocuments();
        const activeGyms = await Tenant.countDocuments({ subscriptionStatus: 'active' });
        const suspendedGyms = await Tenant.countDocuments({ subscriptionStatus: 'suspended' });
        const expiredGyms = await Tenant.countDocuments({ subscriptionStatus: 'expired' });
        
        // Requests
        const pendingGyms = await GymRequest.countDocuments({ status: 'Pending' });

        // Revenue calculations
        const payments = await Payment.find({ status: 'completed' });
        const totalRevenue = payments.reduce((acc, curr) => acc + curr.amount, 0);

        // MRR Calculation (Sum of all 'active' monthly subscriptions roughly)
        const activeSubscriptions = await Subscription.find({ status: 'active' }).populate('planId');
        let mrr = 0;
        let arr = 0;

        activeSubscriptions.forEach(sub => {
            if (sub.planId) {
                // Approximate MRR/ARR based on plan pricing
                mrr += sub.planId.priceMonthly;
                arr += sub.planId.priceYearly;
            }
        });

        res.status(200).json({
            success: true,
            data: {
                gyms: {
                    total: totalGyms,
                    active: activeGyms,
                    suspended: suspendedGyms,
                    expired: expiredGyms,
                    pendingRequests: pendingGyms
                },
                revenue: {
                    total: totalRevenue,
                    mrr: mrr,
                    arr: arr
                }
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
