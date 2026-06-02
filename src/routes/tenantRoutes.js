const express = require('express');
const { registerGym } = require('../controllers/tenantController');

const router = express.Router();

// Public: Gym Registration
router.post('/register', registerGym);

module.exports = router;
