const mongoose = require('mongoose');

const workoutSchema = new mongoose.Schema({
    tenantId: {
        type: String,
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
    description: {
        type: String
    },
    category: {
        type: String,
        enum: ['Cardio', 'Strength', 'Flexibility', 'HIIT', 'Other']
    },
    assignedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    steps: [{
        imageUrl: { type: String, required: true },
        caption: { type: String, default: '' },
        order: { type: Number, required: true, min: 0 }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Workout', workoutSchema);

