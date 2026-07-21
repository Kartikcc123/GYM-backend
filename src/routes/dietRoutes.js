const express = require('express');
const { getDietPlans, createDietPlan, updateDietPlan, deleteDietPlan } = require('../controllers/dietController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect); // All diet routes require login

router.route('/')
    .get(getDietPlans)
    .post(authorize('Trainer', 'GymAdmin', 'SuperAdmin'), createDietPlan);

router.route('/:id')
    .put(authorize('Trainer', 'GymAdmin', 'SuperAdmin'), updateDietPlan)
    .delete(authorize('Trainer', 'GymAdmin', 'SuperAdmin'), deleteDietPlan);

module.exports = router;
