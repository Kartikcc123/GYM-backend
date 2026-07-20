const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide the gym name'],
        trim: true
    },
    subdomain: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    email: {
        type: String,
        required: true,
        match: [
            /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
            'Please add a valid email'
        ]
    },
    phone: {
        type: String,
        required: true,
        match: [/^\d{10}$/, 'Invalid mobile number. Enter exactly 10 digits.']
    },
    subscriptionStatus: {
        type: String,
        enum: ['pending', 'approved', 'active', 'suspended', 'rejected', 'expired', 'pending_payment', 'trial'],
        default: 'pending'
    },
    subscriptionPlan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Plan'
    },
    subscriptionExpiry: {
        type: Date
    },
    trialStartDate: {
        type: Date
    },
    trialEndDate: {
        type: Date
    },
    address: {
        type: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Tenant', tenantSchema);
