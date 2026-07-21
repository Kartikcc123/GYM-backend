const mongoose = require('mongoose');

const videoUploadSchema = new mongoose.Schema({
    gymId: { type: String, required: true, index: true },
    trainerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    videoKey: { type: String, required: true, unique: true },
    mimeType: { type: String, required: true },
    fileSize: { type: Number, required: true, min: 1 },
    expiresAt: { type: Date, required: true, index: true }
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model('VideoUpload', videoUploadSchema);
