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
    videoUrl: {
        type: String, // AWS S3 URL
        required: true
    },
    durationSeconds: {
        type: Number,
        required: true,
        min: 1
    },
    thumbnailUrl: {
        type: String
    },
    assignedUsers: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Workout', workoutSchema);

