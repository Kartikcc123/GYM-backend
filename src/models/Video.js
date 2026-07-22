const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
    videoKey: {
        type: String,
        required: true,
        unique: true
    },
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 150
    },
    description: {
        type: String,
        trim: true,
        maxlength: 2000,
        default: ''
    },
    category: {
        type: String,
        enum: ['Cardio', 'Strength', 'Flexibility', 'HIIT', 'Other'],
        required: true,
        default: 'Other',
        index: true
    },
    duration: {
        type: Number,
        required: true,
        min: 1
    },
    thumbnail: {
        type: String,
        trim: true,
        default: ''
    },
    mimeType: {
        type: String,
        required: true,
        trim: true
    },
    fileSize: {
        type: Number,
        required: true,
        min: 1
    },
    trainerId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    gymId: {
        type: String,
        required: true,
        index: true
    },
    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, {
    timestamps: true,
    versionKey: false
});

videoSchema.index({ gymId: 1, createdAt: -1 });

module.exports = mongoose.model('Video', videoSchema);
