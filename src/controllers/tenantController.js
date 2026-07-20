const Tenant = require('../models/Tenant');
const User = require('../models/User');

// @desc    Register a new Gym and create its Admin account
// @route   POST /api/v1/tenant/register
// @access  Public
exports.registerGym = async (req, res) => {
    try {
        const { gymName, ownerName, mobileNumber, email, address, password } = req.body;

        if (!gymName || !ownerName || !mobileNumber || !email || !password) {
            return res.status(400).json({ success: false, error: 'Please provide all required fields including a password.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
        }

        // Generate a unique tenant ID (subdomain equivalent) based on gym name and a random string
        const baseSubdomain = gymName.toLowerCase().replace(/[^a-z0-9]/g, '');
        const subdomain = `${baseSubdomain}_${Math.floor(1000 + Math.random() * 9000)}`;

        // Create Tenant
        const tenant = await Tenant.create({
            name: gymName,
            subdomain: subdomain,
            email: email,
            phone: mobileNumber,
            address: address || '',
            subscriptionStatus: 'pending_payment' // Set to pending until Razorpay payment
        });

        // Create Gym Admin
        const adminUser = await User.create({
            name: ownerName,
            mobileNumber: mobileNumber,
            role: 'GymAdmin',
            tenantId: subdomain,
            passwordHash: password
        });

        // Generate token for auto-login
        const token = adminUser.getSignedJwtToken();

        res.status(201).json({
            success: true,
            message: 'Gym and Admin Account successfully created!',
            token,
            data: {
                tenantId: subdomain,
                adminMobile: mobileNumber,
                adminId: adminUser._id
            }
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
