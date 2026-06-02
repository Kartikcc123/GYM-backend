const GymRequest = require('../../models/GymRequest');
const Tenant = require('../../models/Tenant');
const User = require('../../models/User');

// @desc    Get all gym requests
// @route   GET /api/v1/superadmin/gym-requests
// @access  Private
exports.getRequests = async (req, res) => {
    try {
        const { status } = req.query;
        let query = {};
        if (status) query.status = status;

        const requests = await GymRequest.find(query).sort('-createdAt');

        res.status(200).json({
            success: true,
            count: requests.length,
            data: requests
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Approve gym request
// @route   PUT /api/v1/superadmin/gym-requests/:id/approve
// @access  Private
exports.approveRequest = async (req, res) => {
    try {
        const request = await GymRequest.findById(req.params.id).select('+pinHash');

        if (!request) {
            return res.status(404).json({ success: false, error: 'Request not found' });
        }
        if (request.status !== 'Pending') {
            return res.status(400).json({ success: false, error: `Request already ${request.status}` });
        }

        // Generate subdomain
        const baseSubdomain = request.gymName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const subdomain = `${baseSubdomain}_${Math.floor(1000 + Math.random() * 9000)}`;

        // Create Tenant (Wait for subscription purchase to become Active)
        const tenant = await Tenant.create({
            name: request.gymName,
            subdomain: subdomain,
            email: request.email,
            phone: request.mobileNumber,
            address: request.address || '',
            subscriptionStatus: 'pending_payment'
        });

        // Create Admin User
        await User.create({
            name: request.ownerName,
            mobileNumber: request.mobileNumber,
            role: 'GymAdmin',
            tenantId: subdomain,
            pinHash: request.pinHash, // Raw hash from request
            isPinSet: true
        });

        // Update Request
        request.status = 'Approved';
        await request.save();

        res.status(200).json({
            success: true,
            message: 'Gym approved. Status set to pending_payment until subscription purchase.',
            tenantData: tenant
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Reject gym request
// @route   PUT /api/v1/superadmin/gym-requests/:id/reject
// @access  Private
exports.rejectRequest = async (req, res) => {
    try {
        const request = await GymRequest.findById(req.params.id);

        if (!request) {
            return res.status(404).json({ success: false, error: 'Request not found' });
        }

        request.status = 'Rejected';
        await request.save();

        res.status(200).json({
            success: true,
            data: request
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
