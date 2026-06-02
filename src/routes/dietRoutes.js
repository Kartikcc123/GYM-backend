const express = require('express');
const { getDietPlans, createDietPlan } = require('../controllers/dietController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect); // All diet routes require login

router.route('/')
    .get(getDietPlans)
    .post(authorize('Trainer', 'GymAdmin', 'SuperAdmin'), createDietPlan);

module.exports = router;
