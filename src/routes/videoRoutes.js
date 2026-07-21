const express = require('express');
const {
    createUploadUrl,
    createVideo,
    getVideos,
    getPlayUrl,
    deleteVideo,
    updateVideo
} = require('../controllers/videoController');
const { protect, authorize, tenantIsolation } = require('../middlewares/authMiddleware');
const {
    requireActiveGymAccount,
    preventSignedUrlCaching,
    allowBodyFields,
    videoMutationLimiter,
    videoPlaybackLimiter
} = require('../middlewares/videoSecurityMiddleware');

const router = express.Router();

router.use(protect, tenantIsolation, requireActiveGymAccount, preventSignedUrlCaching);

router.post('/upload-url', authorize('Trainer'), videoMutationLimiter,
    allowBodyFields('fileName', 'mimeType', 'fileSize'), createUploadUrl);
router.route('/')
    .post(authorize('Trainer'), videoMutationLimiter,
        allowBodyFields('uploadId', 'videoKey', 'title', 'description', 'duration', 'thumbnail', 'mimeType'), createVideo)
    .get(authorize('User', 'Trainer', 'GymAdmin'), getVideos);
router.get('/:id/play', authorize('User', 'Trainer', 'GymAdmin'), videoPlaybackLimiter, getPlayUrl);
router.delete('/:id', authorize('GymAdmin'), videoMutationLimiter, deleteVideo);
router.put('/:id', authorize('Trainer'), videoMutationLimiter,
    allowBodyFields('title', 'description', 'duration', 'thumbnail', 'replacementMimeType', 'replacementFileSize', 'replacementId'),
    updateVideo);

module.exports = router;
