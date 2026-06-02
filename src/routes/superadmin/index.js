const express = require('express');
const router = express.Router();

const { protectSuperAdmin } = require('../../middleware/superAdminAuth');

// Controllers
const { loginSuperAdmin, getProfile } = require('../../controllers/superadmin/authController');
const { getDashboardStats } = require('../../controllers/superadmin/dashboardController');
const { getRequests, approveRequest, rejectRequest } = require('../../controllers/superadmin/gymRequestController');
const { getGyms, getGymById, updateGym, updateGymStatus } = require('../../controllers/superadmin/tenantController');
const { getSubscriptions, createSubscription, updateSubscription } = require('../../controllers/superadmin/subscriptionController');
const { getTotalRevenue, getMonthlyRevenue, getYearlyRevenue } = require('../../controllers/superadmin/revenueController');
const { getPlans, createPlan, updatePlan, deletePlan } = require('../../controllers/superadmin/planController');

// Auth Routes
router.post('/login', loginSuperAdmin);
router.get('/profile', protectSuperAdmin, getProfile);

// Dashboard
router.get('/dashboard', protectSuperAdmin, getDashboardStats);

// Gym Requests
router.route('/gym-requests')
    .get(protectSuperAdmin, getRequests);
router.put('/gym-requests/:id/approve', protectSuperAdmin, approveRequest);
router.put('/gym-requests/:id/reject', protectSuperAdmin, rejectRequest);

// Gyms / Tenants
router.route('/gyms')
    .get(protectSuperAdmin, getGyms);
router.route('/gyms/:id')
    .get(protectSuperAdmin, getGymById)
    .put(protectSuperAdmin, updateGym);
router.put('/gyms/:id/status', protectSuperAdmin, updateGymStatus);

// Subscriptions
router.route('/subscriptions')
    .get(protectSuperAdmin, getSubscriptions)
    .post(protectSuperAdmin, createSubscription);
router.route('/subscriptions/:id')
    .put(protectSuperAdmin, updateSubscription);

// Plans
router.route('/plans')
    .get(protectSuperAdmin, getPlans)
    .post(protectSuperAdmin, createPlan);
router.route('/plans/:id')
    .put(protectSuperAdmin, updatePlan)
    .delete(protectSuperAdmin, deletePlan);

// Revenue
router.get('/revenue', protectSuperAdmin, getTotalRevenue);
router.get('/revenue/monthly', protectSuperAdmin, getMonthlyRevenue);
router.get('/revenue/yearly', protectSuperAdmin, getYearlyRevenue);

module.exports = router;
