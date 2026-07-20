const express = require('express');
const { getWorkouts, createWorkout, deleteWorkout } = require('../controllers/workoutController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect); // All workout routes require login

router.route('/')
    .get(getWorkouts)
    .post(authorize('Trainer', 'GymAdmin', 'SuperAdmin'), createWorkout);

router.delete('/:id', authorize('Trainer', 'GymAdmin', 'SuperAdmin'), deleteWorkout);

module.exports = router;
