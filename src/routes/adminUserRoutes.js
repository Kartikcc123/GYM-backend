const express = require('express');
const { 
    addMember, getMembers, updateMember, deleteMember,
    addTrainer, getTrainers, updateTrainer, deleteTrainer,
    toggleAccess, getDashboardStats, resetUserPassword
} = require('../controllers/userController');
const { protect, authorize } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);
router.use(authorize('GymAdmin'));

// Stats Route
router.get('/stats', getDashboardStats);

// Member Routes
router.route('/members')
    .post(addMember)
    .get(getMembers);

router.route('/members/:id')
    .put(updateMember)
    .delete(deleteMember);

// Trainer Routes
router.route('/trainers')
    .post(addTrainer)
    .get(getTrainers);

router.route('/trainers/:id')
    .put(updateTrainer)
    .delete(deleteTrainer);

// Access Control
router.patch('/users/:id/access', toggleAccess);
router.patch('/users/:id/password', resetUserPassword);

module.exports = router;
