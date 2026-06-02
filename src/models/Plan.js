const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide plan name (e.g. Basic, Premium, Enterprise)'],
        unique: true
    },
    priceMonthly: {
        type: Number,
        required: true
    },
    priceYearly: {
        type: Number,
        required: true
    },
    features: {
        type: [String],
        default: []
    },
    trialDays: {
        type: Number,
        default: 0
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Plan', planSchema);
