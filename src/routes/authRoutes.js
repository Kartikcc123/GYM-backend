const express = require('express');
const {
    sendOtp,
    verifyOtp,
    createPin,
    loginPin,
    adminPinVerify,
    getMe
} = require('../controllers/authController');

const router = express.Router();
const { protect, tenantIsolation } = require('../middlewares/authMiddleware');

// Public Mobile/PIN Auth Routes
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);
router.post('/create-pin', createPin);
router.post('/login-pin', loginPin);
router.post('/admin-pin-verify', adminPinVerify);

// Protected Routes
router.get('/me', protect, tenantIsolation, getMe);

module.exports = router;
