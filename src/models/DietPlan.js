const mongoose = require('mongoose');

const dietPlanSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    trainerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    totalCalories: {
        type: Number,
        required: true
    },
    totalProtein: {
        type: Number
    },
    waterIntake: {
        type: String // e.g., '3 Liters'
    },
    meals: [{
        type: {
            type: String,
            enum: ['Breakfast', 'Lunch', 'Dinner', 'Snacks'],
            required: true
        },
        items: [String],
        calories: Number
    }],
    active: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('DietPlan', dietPlanSchema);

