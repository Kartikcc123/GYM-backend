const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    date: {
        type: Date,
        required: true,
        default: Date.now
    },
    status: {
        type: String,
        enum: ['Present', 'Absent'],
        default: 'Present'
    },
    checkInTime: {
        type: Date,
        default: Date.now
    },
    type: {
        type: String,
        enum: ['QR', 'Manual'],
        default: 'Manual'
    }
});

// A user can only have one attendance record per day per gym
attendanceSchema.index({ tenantId: 1, userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', attendanceSchema);

