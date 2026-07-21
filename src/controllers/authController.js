const User = require('../models/User');
const { sendPasswordResetOtp } = require('../utils/emailService');

const Tenant = require('../models/Tenant');
const Order = require('../models/Order');


// Helper to get token from model and send response
const sendTokenResponse = async (user, statusCode, res) => {
    const token = user.getSignedJwtToken();

    let subStatus = null;
    if (user.role === 'GymAdmin' && user.tenantId) {
        const tenant = await Tenant.findOne({ subdomain: user.tenantId });
        if (tenant) {
            subStatus = tenant.subscriptionStatus;
        }
    } else if (user.role === 'User') {
        subStatus = user.subscriptionStatus;
    }

    res.status(statusCode).json({
        success: true,
        token,
        user: {
            id: user._id,
            name: user.name,
            mobileNumber: user.mobileNumber,
            role: user.role,
            tenantId: user.tenantId,
            isPinSet: user.isPinSet,
            subscriptionStatus: subStatus
        }
    });
};

// @desc    Verify the initial password and create a daily-login PIN
// @route   POST /api/v1/auth/setup-pin-with-password
// @access  Public
exports.setupPinWithPassword = async (req, res) => {
    try {
        let { mobileNumber, password, pin } = req.body;
        if (!mobileNumber || !password || pin === undefined || pin.toString().length !== 4) {
            return res.status(400).json({ success: false, error: 'Please provide mobile number, password, and a valid 4-digit PIN' });
        }

        const user = await User.findOne({ mobileNumber }).select('+passwordHash');
        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({ success: false, error: 'Invalid mobile number or password' });
        }
        if (user.isActive === false || user.hasAccess === false) {
            return res.status(403).json({ success: false, error: 'Account disabled. Contact your gym administrator.' });
        }

        pin = pin.toString();
        user.pinHash = pin;
        user.isPinSet = true;
        user.failedPinAttempts = 0;
        user.lockUntil = undefined;
        await user.save();

        await sendTokenResponse(user, 200, res);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// Validate the one-time initial password before showing the PIN setup screen.
exports.verifyInitialPassword = async (req, res) => {
    try {
        const { mobileNumber, password } = req.body;
        if (!mobileNumber || !password) {
            return res.status(400).json({ success: false, error: 'Please provide mobile number and password' });
        }

        const user = await User.findOne({ mobileNumber }).select('+passwordHash');
        if (!user || !(await user.matchPassword(password))) {
            return res.status(401).json({ success: false, error: 'Invalid mobile number or password' });
        }
        if (user.isActive === false || user.hasAccess === false) {
            return res.status(403).json({ success: false, error: 'Account disabled. Contact your gym administrator.' });
        }

        res.status(200).json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Check if mobile number exists (Login Discovery)
// @route   POST /api/v1/auth/check-mobile
// @access  Public
exports.checkMobile = async (req, res) => {
    try {
        const { mobileNumber } = req.body;
        if (!mobileNumber) {
            return res.status(400).json({ success: false, error: 'Please provide a mobile number' });
        }

        const user = await User.findOne({ mobileNumber });
        if (!user) {
            return res.status(200).json({ exists: false });
        }

        // Deleted members/trainers are intentionally invisible to login
        // discovery, so their number can start a fresh gym registration.
        if (user.isActive === false && ['User', 'Trainer'].includes(user.role)) {
            return res.status(200).json({ exists: false });
        }

        if (user.isActive === false) {
            return res.status(403).json({ success: false, error: 'Account disabled. Contact your gym administrator.' });
        }
        
        if (user.hasAccess === false) {
            return res.status(403).json({ success: false, error: 'Account access is disabled. Please contact your gym administrator.' });
        }

        res.status(200).json({
            exists: true,
            role: user.role,
            tenantId: user.tenantId,
            isPinSet: user.isPinSet,
            isActive: user.isActive
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Send OTP for First Login, Forgot PIN, or Admin Login
// @route   POST /api/v1/auth/send-otp
// @access  Public
exports.sendOtp = async (req, res) => {
    try {
        const { mobileNumber } = req.body;

        if (!mobileNumber) {
            return res.status(400).json({ success: false, error: 'Please provide a mobile number' });
        }

        const user = await User.findOne({ mobileNumber });
        if (!user) {
            return res.status(404).json({ success: false, error: 'Account not found. Please contact your gym admin.' });
        }

        // Generate 4 digit OTP
        const otpCode = Math.floor(1000 + Math.random() * 9000).toString();
        const otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

        user.otpCode = otpCode;
        user.otpExpiry = otpExpiry;
        await user.save({ validateBeforeSave: false });

        // MOCK SMS SENDING
        console.log(`\n================================`);
        console.log(`📱 MOCK SMS TO ${mobileNumber}`);
        console.log(`🔑 OTP CODE: ${otpCode}`);
        console.log(`================================\n`);

        res.status(200).json({ success: true, message: 'OTP sent successfully' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Send password recovery OTP to the registered email
// @route   POST /api/v1/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
    try {
        const { mobileNumber } = req.body;
        const user = await User.findOne({ mobileNumber });
        if (!user || user.isActive === false || user.hasAccess === false) {
            return res.status(404).json({ success: false, error: 'Active account not found' });
        }
        if (!user.email) {
            return res.status(400).json({ success: false, error: 'No email is registered with this account. Contact your gym admin.' });
        }

        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        user.otpCode = otpCode;
        user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
        await user.save({ validateBeforeSave: false });

        try {
            await sendPasswordResetOtp({ email: user.email, name: user.name, otp: otpCode });
        } catch (mailError) {
            user.otpCode = undefined;
            user.otpExpiry = undefined;
            await user.save({ validateBeforeSave: false });
            throw mailError;
        }

        const [local, domain] = user.email.split('@');
        const maskedEmail = `${local.slice(0, 2)}***@${domain}`;
        res.status(200).json({ success: true, message: `OTP sent to ${maskedEmail}`, maskedEmail });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Reset account password after forgot-password OTP verification
// @route   POST /api/v1/auth/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
    try {
        const { mobileNumber, otp, newPassword } = req.body;
        if (!mobileNumber || !otp || !newPassword || newPassword.length < 6) {
            return res.status(400).json({ success: false, error: 'Mobile, OTP, and a password of at least 6 characters are required' });
        }

        const user = await User.findOne({ mobileNumber }).select('+otpCode +otpExpiry +pinHash');
        if (!user || user.otpCode !== otp || !user.otpExpiry || user.otpExpiry < new Date()) {
            return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
        }

        user.passwordHash = newPassword;
        user.otpCode = undefined;
        user.otpExpiry = undefined;
        user.pinHash = undefined;
        user.isPinSet = false;
        user.failedPinAttempts = 0;
        user.lockUntil = undefined;
        await user.save();

        res.status(200).json({ success: true, message: 'Password updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Verify OTP
// @route   POST /api/v1/auth/verify-otp
// @access  Public
exports.verifyOtp = async (req, res) => {
    try {
        const { mobileNumber, otp } = req.body;

        if (!mobileNumber || !otp) {
            return res.status(400).json({ success: false, error: 'Please provide mobile number and OTP' });
        }

        const user = await User.findOne({ mobileNumber }).select('+otpCode +otpExpiry');
        if (!user) {
            return res.status(404).json({ success: false, error: 'Account not found' });
        }

        if (user.otpCode !== otp || user.otpExpiry < new Date()) {
            return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
        }

        // OTP Valid. We do NOT clear it here so it can be used for createPin/resetPin.

        res.status(200).json({
            success: true,
            message: 'OTP verified successfully',
            isPinSet: user.isPinSet,
            role: user.role
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Create PIN for the first time or forgot PIN
// @route   POST /api/v1/auth/create-pin
// @access  Public
exports.createPin = async (req, res) => {
    try {
        let { mobileNumber, otp, pin } = req.body;

        if (!mobileNumber || !otp || pin === undefined || pin.toString().length !== 4) {
            return res.status(400).json({ success: false, error: 'Please provide mobile number, OTP, and a valid 4-digit PIN' });
        }
        
        pin = pin.toString();

        const user = await User.findOne({ mobileNumber }).select('+otpCode +otpExpiry');
        if (!user) {
            return res.status(404).json({ success: false, error: 'Account not found' });
        }

        // Verify OTP again before allowing PIN change
        if (user.otpCode !== otp || user.otpExpiry < new Date()) {
            return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
        }

        user.otpCode = undefined;
        user.otpExpiry = undefined;

        user.pinHash = pin; // Pre-save hook will hash this
        user.isPinSet = true;
        user.failedPinAttempts = 0;
        user.lockUntil = undefined;
        await user.save();

        await sendTokenResponse(user, 200, res);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Login via PIN (Daily login for User/Trainer)
// @route   POST /api/v1/auth/login-pin
// @access  Public
exports.loginPin = async (req, res) => {
    try {
        let { mobileNumber, pin } = req.body;

        if (!mobileNumber || pin === undefined) {
            return res.status(400).json({ success: false, error: 'Please provide mobile number and PIN' });
        }
        
        pin = pin.toString();

        const user = await User.findOne({ mobileNumber }).select('+pinHash');
        if (!user) {
            return res.status(404).json({ success: false, error: 'Account not found' });
        }
        
        if (user.hasAccess === false) {
            return res.status(403).json({ success: false, error: 'Please contact with gym administrator' });
        }

        if (!user.isPinSet) {
            return res.status(400).json({ success: false, error: 'PIN not set. Please use forgot PIN flow.' });
        }

        // Check lock status
        if (user.lockUntil && user.lockUntil > new Date()) {
            return res.status(403).json({ success: false, error: 'Account locked due to too many failed attempts. Try again later or reset PIN.' });
        }

        const isMatch = await user.matchPin(pin);

        if (!isMatch) {
            user.failedPinAttempts += 1;
            if (user.failedPinAttempts >= 5) {
                user.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // Lock for 15 mins
            }
            await user.save({ validateBeforeSave: false });
            return res.status(401).json({ success: false, error: 'Invalid PIN' });
        }

        // Success - reset attempts
        user.failedPinAttempts = 0;
        user.lockUntil = undefined;
        await user.save({ validateBeforeSave: false });

        await sendTokenResponse(user, 200, res);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Admin Login verification (Requires OTP check directly before PIN verify)
// @route   POST /api/v1/auth/admin-pin-verify
// @access  Public
exports.adminPinVerify = async (req, res) => {
    try {
        // We require OTP to be verified FIRST. The client flow:
        // 1. send-otp
        // 2. Client inputs OTP + PIN together for Admin.
        let { mobileNumber, otp, pin } = req.body;

        if (!mobileNumber || !otp || pin === undefined) {
            return res.status(400).json({ success: false, error: 'Mobile, OTP, and PIN are required for Admin login' });
        }
        
        pin = pin.toString();

        const user = await User.findOne({ mobileNumber }).select('+pinHash +otpCode +otpExpiry');
        
        if (!user || (user.role !== 'GymAdmin' && user.role !== 'SuperAdmin')) {
            return res.status(403).json({ success: false, error: 'Not authorized for Admin portal' });
        }

        // Verify OTP
        if (user.otpCode !== otp || user.otpExpiry < new Date()) {
            return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
        }

        // Verify PIN
        const isMatch = await user.matchPin(pin);
        if (!isMatch) {
            user.failedPinAttempts += 1;
            if (user.failedPinAttempts >= 5) {
                user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
            }
            await user.save({ validateBeforeSave: false });
            return res.status(401).json({ success: false, error: 'Invalid PIN' });
        }

        // Success!
        user.otpCode = undefined;
        user.otpExpiry = undefined;
        user.failedPinAttempts = 0;
        user.lockUntil = undefined;
        await user.save({ validateBeforeSave: false });

        await sendTokenResponse(user, 200, res);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};
// @desc    Forgot PIN (Alias for sending OTP for reset)
// @route   POST /api/v1/auth/forgot-pin
// @access  Public
exports.forgotPin = exports.sendOtp; // Same logic as sendOtp

// @desc    Reset PIN using OTP
// @route   POST /api/v1/auth/reset-pin
// @access  Public
exports.resetPin = async (req, res) => {
    try {
        let { mobileNumber, otp, pin } = req.body;

        if (!mobileNumber || !otp || pin === undefined || pin.toString().length !== 4) {
            return res.status(400).json({ success: false, error: 'Please provide mobile number, OTP, and a valid 4-digit PIN' });
        }
        
        pin = pin.toString();

        const user = await User.findOne({ mobileNumber }).select('+otpCode +otpExpiry');
        if (!user) {
            return res.status(404).json({ success: false, error: 'Account not found' });
        }

        if (user.isActive === false) {
            return res.status(403).json({ success: false, message: 'Account disabled. Contact your gym administrator.' });
        }

        // Verify OTP
        if (user.otpCode !== otp || user.otpExpiry < new Date()) {
            return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
        }

        user.otpCode = undefined;
        user.otpExpiry = undefined;

        user.pinHash = pin;
        user.isPinSet = true;
        user.failedPinAttempts = 0;
        user.lockUntil = undefined;
        await user.save();

        await sendTokenResponse(user, 200, res);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};


// @desc    Get current logged in user
// @route   GET /api/v1/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        let subscription = null;
        if (user && user.role === 'GymAdmin' && user.tenantId) {
            const tenant = await Tenant.findOne({ subdomain: user.tenantId }).populate('subscriptionPlan');
            if (tenant) {
                const now = new Date();
                const effectiveStatus = tenant.subscriptionExpiry && tenant.subscriptionExpiry <= now
                    ? 'expired'
                    : tenant.subscriptionStatus;
                if (effectiveStatus !== tenant.subscriptionStatus) {
                    tenant.subscriptionStatus = effectiveStatus;
                    await tenant.save();
                }
                const latestPayment = await Order.findOne({
                    tenantId: user.tenantId,
                    orderType: 'Subscription'
                }).sort({ createdAt: -1 });

                subscription = {
                    status: effectiveStatus,
                    expiry: tenant.subscriptionExpiry,
                    plan: tenant.subscriptionPlan ? {
                        id: tenant.subscriptionPlan._id,
                        name: tenant.subscriptionPlan.name,
                        priceMonthly: tenant.subscriptionPlan.priceMonthly,
                        priceYearly: tenant.subscriptionPlan.priceYearly
                    } : null,
                    latestPayment: latestPayment ? {
                        status: latestPayment.paymentStatus,
                        amount: latestPayment.totalAmount,
                        paymentId: latestPayment.paymentId,
                        paidAt: latestPayment.completedAt || latestPayment.createdAt
                    } : null
                };
            }
        }
        res.status(200).json({
            success: true,
            data: {
                ...user.toObject(),
                subscription
            }
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Update user profile (excluding mobileNumber)
// @route   PUT /api/v1/auth/me
// @access  Private
exports.updateMe = async (req, res) => {
    try {
        const updates = { ...req.body };
        // Prevent updating sensitive fields
        delete updates.mobileNumber;
        delete updates.pinHash;
        delete updates.passwordHash;
        delete updates.role;
        delete updates.tenantId;
        delete updates.isActive;

        if (req.user.role === 'User' && updates.assignedTrainer) {
            const trainer = await User.findOne({
                _id: updates.assignedTrainer,
                tenantId: req.user.tenantId,
                role: 'Trainer',
                isActive: true,
                hasAccess: true
            });
            if (!trainer) {
                return res.status(400).json({ success: false, error: 'Selected trainer is not available in your gym' });
            }
        } else if (req.user.role !== 'User') {
            delete updates.assignedTrainer;
        }

        const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
        res.status(200).json({ success: true, data: user });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Request Mobile Number Change (Sends OTP)
// @route   POST /api/v1/auth/change-mobile-request
// @access  Private
exports.changeMobileRequest = async (req, res) => {
    try {
        const { newMobileNumber } = req.body;
        if (!newMobileNumber) {
            return res.status(400).json({ success: false, error: 'Please provide a new mobile number' });
        }

        const existingUser = await User.findOne({ mobileNumber: newMobileNumber });
        if (existingUser) {
            return res.status(400).json({ success: false, error: 'Mobile number is already registered' });
        }

        const user = await User.findById(req.user.id);
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        user.otpCode = otp;
        user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        await user.save({ validateBeforeSave: false });

        console.log(`[DEV OTP] Change Mobile OTP for ${newMobileNumber} is ${otp}`);

        res.status(200).json({ success: true, data: 'OTP sent to new mobile number' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Verify OTP and Update Mobile Number
// @route   POST /api/v1/auth/change-mobile-verify
// @access  Private
exports.changeMobileVerify = async (req, res) => {
    try {
        const { newMobileNumber, otp } = req.body;
        if (!newMobileNumber || !otp) {
            return res.status(400).json({ success: false, error: 'Please provide new mobile number and OTP' });
        }

        const user = await User.findById(req.user.id).select('+otpCode +otpExpiry');
        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found' });
        }

        if (user.otpCode !== otp || user.otpExpiry < new Date()) {
            return res.status(400).json({ success: false, error: 'Invalid or expired OTP' });
        }

        user.mobileNumber = newMobileNumber;
        user.otpCode = undefined;
        user.otpExpiry = undefined;
        await user.save();

        res.status(200).json({ success: true, data: user });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

// @desc    Get active trainers for the user's gym
// @route   GET /api/v1/auth/trainers
// @access  Private (User/Trainer/Admin)
exports.getGymTrainers = async (req, res) => {
    try {
        const trainers = await User.find({ tenantId: req.user.tenantId, role: 'Trainer', isActive: true })
                                   .select('name gender specialization experience');
        res.status(200).json({ success: true, count: trainers.length, data: trainers });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
