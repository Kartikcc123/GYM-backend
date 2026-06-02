const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: function () { return this.role !== 'SuperAdmin'; } // SuperAdmin doesn't belong to a tenant
    },
    name: {
        type: String,
        required: [true, 'Please add a name']
    },
    email: {
        type: String, // Email is now optional, Mobile is primary
        match: [
            /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
            'Please add a valid email'
        ]
    },
    mobileNumber: {
        type: String,
        required: [true, 'Please add a mobile number']
    },
    role: {
        type: String,
        enum: ['User', 'Trainer', 'GymAdmin', 'SuperAdmin'],
        default: 'User'
    },
    
    // --- New Auth Fields ---
    pinHash: {
        type: String,
        select: false // Do not return PIN by default
    },
    isPinSet: {
        type: Boolean,
        default: false
    },
    failedPinAttempts: {
        type: Number,
        default: 0
    },
    lockUntil: {
        type: Date
    },
    otpCode: {
        type: String,
        select: false
    },
    otpExpiry: {
        type: Date
    },
    // -----------------------
    // Onboarding info (For Users)
    fitnessGoal: {
        type: String,
        enum: ['Weight Loss', 'Weight Gain', 'Body Building', 'Muscle Gain', 'Strength Training', 'Fitness Maintenance', 'Cardio Improvement', 'Sports Performance', 'None'],
        default: 'None'
    },
    dietPreference: {
        type: String,
        enum: ['Vegetarian', 'Non Vegetarian', 'Vegan', 'Custom', 'None'],
        default: 'None'
    },
    assignedTrainer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    subscriptionStatus: {
        type: String,
        enum: ['active', 'expired', 'none'],
        default: 'none'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Ensure mobile is unique per tenant (A user can theoretically join two different gyms with the same mobile)
userSchema.index({ mobileNumber: 1, tenantId: 1 }, { unique: true });

// Encrypt PIN using bcrypt
userSchema.pre('save', async function () {
    if (!this.isModified('pinHash')) {
        return;
    }
    const salt = await bcrypt.genSalt(10);
    this.pinHash = await bcrypt.hash(this.pinHash, salt);
});

// Sign JWT and return
userSchema.methods.getSignedJwtToken = function () {
    return jwt.sign(
        { id: this._id, role: this.role, tenantId: this.tenantId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
    );
};

// Match user entered PIN to hashed PIN in database
userSchema.methods.matchPin = async function (enteredPin) {
    return await bcrypt.compare(enteredPin, this.pinHash);
};

module.exports = mongoose.model('User', userSchema);

