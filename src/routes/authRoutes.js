const express = require('express');
const rateLimit = require('express-rate-limit');
const {
    sendOtp,
    verifyOtp,
    createPin,
    loginPin,
    adminPinVerify,
    checkMobile,
    forgotPin,
    resetPin,
    getMe,
    updateMe,
    changeMobileRequest,
    changeMobileVerify,
    getGymTrainers
} = require('../controllers/authController');
const { setupPinWithPassword, verifyInitialPassword, forgotPassword, resetPassword } = require('../controllers/authController');

const router = express.Router();
const { protect, tenantIsolation } = require('../middlewares/authMiddleware');

const otpLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 5, // Limit each IP to 5 OTP requests per windowMs
    message: { success: false, error: 'Too many OTP requests from this IP, please try again after 10 minutes' }
});

const passwordSetupLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    max: 20,
    message: { success: false, error: 'Too many password verification attempts. Please try again after 10 minutes.' }
});

// Public Mobile/PIN Auth Routes
router.post('/check-mobile', checkMobile);
router.post('/setup-pin-with-password', passwordSetupLimiter, setupPinWithPassword);
router.post('/verify-initial-password', passwordSetupLimiter, verifyInitialPassword);
router.post('/send-otp', otpLimiter, sendOtp);
router.post('/forgot-password', otpLimiter, forgotPassword);
router.post('/reset-password', passwordSetupLimiter, resetPassword);
router.post('/verify-otp', verifyOtp);
router.post('/create-pin', createPin);
router.post('/login-pin', loginPin);
router.post('/admin-pin-verify', adminPinVerify);
router.post('/forgot-pin', otpLimiter, forgotPin);
router.post('/reset-pin', resetPin);
// Protected Routes
router.get('/me', protect, tenantIsolation, getMe);
router.put('/me', protect, tenantIsolation, updateMe);
router.post('/change-mobile-request', protect, tenantIsolation, otpLimiter, changeMobileRequest);
router.post('/change-mobile-verify', protect, tenantIsolation, changeMobileVerify);
router.get('/trainers', protect, tenantIsolation, getGymTrainers);

module.exports = router;
