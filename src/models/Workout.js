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
    contentType: {
        type: String,
        enum: ['Video', 'Exercise'],
        default: 'Video'
    },
    category: {
        type: String,
        enum: ['Cardio', 'Strength', 'Flexibility', 'HIIT', 'Other']
    },
    videoUrl: {
        type: String
    },
    durationSeconds: {
        type: Number,
        min: 0,
        default: 0
    },
    thumbnailUrl: {
        type: String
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

