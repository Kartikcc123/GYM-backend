const Tenant = require('../models/Tenant');
const User = require('../models/User');

// @desc    Register a new Gym and create its Admin account
// @route   POST /api/v1/tenant/register
// @access  Public
exports.registerGym = async (req, res) => {
    try {
        const { gymName, ownerName, mobileNumber, email, address, pin } = req.body;

        if (!gymName || !ownerName || !mobileNumber || !email || !pin) {
            return res.status(400).json({ success: false, error: 'Please provide all required fields including a 4-digit PIN.' });
        }

        if (pin.length !== 4) {
            return res.status(400).json({ success: false, error: 'Admin PIN must be exactly 4 digits.' });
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
            subscriptionStatus: 'pending_payment', // Set to pending until Razorpay payment
            subscriptionPlan: 'basic'
        });

        // Create Gym Admin
        const adminUser = await User.create({
            name: ownerName,
            mobileNumber: mobileNumber,
            role: 'GymAdmin',
            tenantId: subdomain,
            pinHash: pin, // Pre-save hook will hash this
            isPinSet: true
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
