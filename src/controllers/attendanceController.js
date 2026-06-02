const Attendance = require('../models/Attendance');

// @desc    Mark attendance (Check-in)
// @route   POST /api/v1/attendance
// @access  Private
exports.markAttendance = async (req, res) => {
    try {
        // Find if already checked in today
        const startOfDay = new Date();
        startOfDay.setHours(0,0,0,0);
        
        const endOfDay = new Date();
        endOfDay.setHours(23,59,59,999);

        const existing = await Attendance.findOne({
            tenantId: req.user.tenantId,
            userId: req.user.id,
            date: { $gte: startOfDay, $lte: endOfDay }
        });

        if (existing) {
            return res.status(400).json({ success: false, error: 'Already checked in today' });
        }

        const attendance = await Attendance.create({
            tenantId: req.user.tenantId,
            userId: req.user.id,
            type: req.body.type || 'Manual' // Can be 'QR'
        });

        res.status(201).json({ success: true, data: attendance });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};

// @desc    Get my attendance
// @route   GET /api/v1/attendance
// @access  Private
exports.getMyAttendance = async (req, res) => {
    try {
        const attendance = await Attendance.find({
            tenantId: req.user.tenantId,
            userId: req.user.id
        }).sort('-date');
        
        res.status(200).json({ success: true, count: attendance.length, data: attendance });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
};
