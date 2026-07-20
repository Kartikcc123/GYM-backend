const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: function () { return this.role !== 'SuperAdmin'; } // SuperAdmin doesn't belong to a tenant
    },
    isActive: {
        type: Boolean,
        default: true
    },
    hasAccess: {
        type: Boolean,
        default: true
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
        required: [true, 'Please add a mobile number'],
        match: [/^\d{10}$/, 'Invalid mobile number. Enter exactly 10 digits.']
    },
    role: {
        type: String,
        enum: ['User', 'Trainer', 'GymAdmin', 'SuperAdmin'],
        default: 'User'
    },
    passwordHash: {
        type: String,
        select: false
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
    weightKg: {
        type: Number,
        min: [1, 'Weight must be greater than 0'],
        max: [500, 'Weight must be 500 kg or less']
    },
    heightCm: {
        type: Number,
        min: [30, 'Height must be at least 30 cm'],
        max: [300, 'Height must be 300 cm or less']
    },
    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other', 'Prefer not to say'],
        default: 'Prefer not to say'
    },
    experience: {
        type: String // e.g. '5 years' (primarily for trainers)
    },
    specialization: {
        type: String // e.g. 'Yoga, Crossfit' (primarily for trainers)
    },
    membershipPlan: {
        type: String // e.g. 'Gold', 'Annual' (primarily for members)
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

// Ensure mobile is globally unique
userSchema.index({ mobileNumber: 1 }, { unique: true });

// Encrypt PIN using bcrypt
userSchema.pre('save', async function () {
    if (this.isModified('passwordHash') && this.passwordHash) {
        const salt = await bcrypt.genSalt(10);
        this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    }
    if (!this.isModified('pinHash') || !this.pinHash) {
        return;
    }
    const salt = await bcrypt.genSalt(10);
    this.pinHash = await bcrypt.hash(this.pinHash, salt);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
    return Boolean(this.passwordHash) && bcrypt.compare(enteredPassword, this.passwordHash);
};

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
