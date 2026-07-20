const express = require('express');
const User = require('../models/User');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorize('Trainer'));

// Members who selected the currently authenticated trainer.
router.get('/users', async (req, res) => {
    try {
        const users = await User.find({
            tenantId: req.user.tenantId,
            role: 'User',
            assignedTrainer: req.user.id,
            isActive: true,
            hasAccess: true
        }).select('name mobileNumber gender weightKg heightCm fitnessGoal dietPreference membershipPlan subscriptionStatus');

        res.status(200).json({ success: true, count: users.length, data: users });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

module.exports = router;
