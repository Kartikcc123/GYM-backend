const SuperAdmin = require('../../models/SuperAdmin');

// Helper to get token from model and send response
const sendTokenResponse = (superAdmin, statusCode, res) => {
    const token = superAdmin.getSignedJwtToken();

    res.status(statusCode).json({
        success: true,
        token,
        superAdmin: {
            id: superAdmin._id,
            name: superAdmin.name,
            email: superAdmin.email,
        }
    });
};

// @desc    Login super admin
// @route   POST /api/v1/superadmin/login
// @access  Public
exports.loginSuperAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, error: 'Please provide email and password' });
        }

        const superAdmin = await SuperAdmin.findOne({ email }).select('+password');

        if (!superAdmin) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        const isMatch = await superAdmin.matchPassword(password);

        if (!isMatch) {
            return res.status(401).json({ success: false, error: 'Invalid credentials' });
        }

        sendTokenResponse(superAdmin, 200, res);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Get current super admin profile
// @route   GET /api/v1/superadmin/profile
// @access  Private
exports.getProfile = async (req, res) => {
    try {
        const superAdmin = await SuperAdmin.findById(req.superAdmin.id);
        res.status(200).json({
            success: true,
            data: superAdmin
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
