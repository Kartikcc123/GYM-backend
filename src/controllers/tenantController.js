const Tenant = require('../models/Tenant');
const User = require('../models/User');

// @desc    Register a new Gym and create its Admin account
// @route   POST /api/v1/tenant/register
// @access  Public
exports.registerGym = async (req, res) => {
    let createdTenant = null;
    try {
        const { gymName, ownerName, email, address, password } = req.body;
        const mobileNumber = req.body.mobileNumber?.toString().trim();

        if (!gymName || !ownerName || !mobileNumber || !email || !password) {
            return res.status(400).json({ success: false, error: 'Please provide all required fields including a password.' });
        }

        if (password.length < 6) {
            return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
        }

        const existingUser = await User.findOne({ mobileNumber }).select('+passwordHash +pinHash');
        if (existingUser) {
            const isDeletedMemberOrTrainer =
                existingUser.isActive === false &&
                ['User', 'Trainer'].includes(existingUser.role);

            if (!isDeletedMemberOrTrainer) {
                return res.status(409).json({
                    success: false,
                    error: existingUser.isActive === false
                        ? 'This mobile number belongs to a disabled account. Please contact platform support.'
                        : 'This mobile number is already registered. Please login or use a different number.'
                });
            }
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
        createdTenant = tenant;

        // A previously deleted member/trainer still occupies the globally
        // unique mobile index. Reuse that inactive record as the new gym admin
        // instead of exposing a duplicate-key error or blocking the number.
        let adminUser;
        if (existingUser) {
            existingUser.name = ownerName;
            existingUser.role = 'GymAdmin';
            existingUser.tenantId = subdomain;
            existingUser.passwordHash = password;
            existingUser.isActive = true;
            existingUser.hasAccess = true;
            existingUser.isPinSet = false;
            existingUser.pinHash = undefined;
            existingUser.failedPinAttempts = 0;
            existingUser.lockUntil = undefined;
            existingUser.otpCode = undefined;
            existingUser.otpExpiry = undefined;
            existingUser.assignedTrainer = undefined;
            existingUser.subscriptionStatus = 'none';
            adminUser = await existingUser.save();
        } else {
            adminUser = await User.create({
                name: ownerName,
                mobileNumber,
                role: 'GymAdmin',
                tenantId: subdomain,
                passwordHash: password
            });
        }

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
        // Do not leave an orphan gym if admin-account creation fails.
        if (createdTenant) {
            await Tenant.deleteOne({ _id: createdTenant._id }).catch(() => {});
        }
        if (error?.code === 11000 && error?.keyPattern?.mobileNumber) {
            return res.status(409).json({
                success: false,
                error: 'This mobile number is already registered. Please login or use a different number.'
            });
        }
        res.status(400).json({ success: false, error: error.message });
    }
};
