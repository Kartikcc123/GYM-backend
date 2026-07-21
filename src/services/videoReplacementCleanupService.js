const VideoReplacement = require('../models/VideoReplacement');
const VideoUpload = require('../models/VideoUpload');
const Video = require('../models/Video');
const { createStorageService } = require('../infrastructure/storage/createStorageService');

const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let timer;
let running = false;
let storage;

const cleanupExpiredVideoReplacements = async () => {
    if (running) return;
    running = true;
    try {
        storage ||= createStorageService();
        const expired = await VideoReplacement.find({ expiresAt: { $lte: new Date() } }).limit(100);
        for (const replacement of expired) {
            try {
                const isActive = await Video.exists({ videoKey: replacement.newVideoKey });
                if (!isActive) await storage.deleteObject({ key: replacement.newVideoKey });
                await VideoReplacement.deleteOne({ _id: replacement._id });
            } catch (error) {
                console.error('Video replacement cleanup failed:', replacement._id, error.message);
            }
        }
        const expiredUploads = await VideoUpload.find({ expiresAt: { $lte: new Date() } }).limit(100);
        for (const upload of expiredUploads) {
            try {
                const isActive = await Video.exists({ videoKey: upload.videoKey });
                if (!isActive) await storage.deleteObject({ key: upload.videoKey });
                await VideoUpload.deleteOne({ _id: upload._id });
            } catch (error) {
                console.error('Video upload cleanup failed:', upload._id, error.message);
            }
        }
    } catch (error) {
        console.error('Video replacement cleanup cycle failed:', error.message);
    } finally {
        running = false;
    }
};

const startVideoReplacementCleanup = () => {
    if (timer) return timer;
    timer = setInterval(cleanupExpiredVideoReplacements, CLEANUP_INTERVAL_MS);
    timer.unref();
    return timer;
};

module.exports = { cleanupExpiredVideoReplacements, startVideoReplacementCleanup };
