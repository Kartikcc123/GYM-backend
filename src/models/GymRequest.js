const mongoose = require('mongoose');

const gymRequestSchema = new mongoose.Schema({
    gymName: {
        type: String,
        required: [true, 'Please provide gym name']
    },
    ownerName: {
        type: String,
        required: [true, 'Please provide owner name']
    },
    mobileNumber: {
        type: String,
        required: [true, 'Please provide mobile number'],
        match: [/^\d{10}$/, 'Invalid mobile number. Enter exactly 10 digits.']
    },
    email: {
        type: String,
        required: [true, 'Please provide email']
    },
    address: {
        type: String
    },
    status: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected'],
        default: 'Pending'
    },
    pinHash: {
        type: String,
        required: true,
        select: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('GymRequest', gymRequestSchema);
