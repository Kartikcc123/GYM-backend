const express = require('express');
const { markAttendance, getMyAttendance } = require('../controllers/attendanceController');
const { protect } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/')
    .get(getMyAttendance)
    .post(markAttendance);

module.exports = router;
