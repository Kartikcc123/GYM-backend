const { randomUUID } = require('crypto');
const path = require('path');
const Video = require('../models/Video');
const VideoReplacement = require('../models/VideoReplacement');
const VideoUpload = require('../models/VideoUpload');
const { createStorageService } = require('../infrastructure/storage/createStorageService');

let storageInstance;
const getStorage = () => {
    if (!storageInstance) storageInstance = createStorageService();
    return storageInstance;
};
const ALLOWED_VIDEO_TYPES = Object.freeze({
    'video/mp4': '.mp4',
    'video/quicktime': '.mov',
    'video/x-matroska': '.mkv'
});
const MAX_VIDEO_SIZE_BYTES = 500 * 1024 * 1024;
const WORKOUT_CATEGORIES = Object.freeze(['Cardio', 'Strength', 'Flexibility', 'HIIT', 'Other']);
const gymIdFor = (req) => req.user.tenantId?.toString();
const trainerPrefix = (req) => `gyms/${gymIdFor(req)}/trainers/${req.user.id}/videos/`;
const replacementPrefix = (req) => `${trainerPrefix(req)}replacements/`;

const serializeVideo = (video) => {
    const data = typeof video.toObject === 'function' ? video.toObject() : { ...video };
    delete data.videoKey;
    return data;
};

const cleanFileName = (value) => path.basename(String(value || '')).replace(/[\r\n]/g, '').slice(0, 255);

const validateContentType = (contentType) => {
    const normalized = String(contentType || '').trim().toLowerCase();
    if (!ALLOWED_VIDEO_TYPES[normalized]) {
        const error = new Error('Unsupported video type. Allowed types: MP4, MOV, MKV');
        error.statusCode = 400;
        throw error;
    }
    return normalized;
};

const validateOwnedVideoKey = (req, videoKey) => {
    const key = String(videoKey || '').trim();
    const prefix = trainerPrefix(req);
    const uuidFile = key.startsWith(prefix) ? key.slice(prefix.length) : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(mp4|mov|mkv)$/i.test(uuidFile)) {
        const error = new Error('Invalid video object key');
        error.statusCode = 403;
        throw error;
    }
    return key;
};

const videoFields = (body, partial = false) => {
    const fields = {};
    if (!partial || body.title !== undefined) {
        const title = String(body.title || '').trim();
        if (!title) throw Object.assign(new Error('Video title is required'), { statusCode: 400 });
        fields.title = title;
    }
    if (body.description !== undefined) {
        const description = String(body.description || '').trim();
        if (description.length > 2000) throw Object.assign(new Error('Description is too long'), { statusCode: 400 });
        fields.description = description;
    }
    if (!partial || body.category !== undefined) {
        const category = String(body.category || '').trim();
        if (!WORKOUT_CATEGORIES.includes(category)) {
            throw Object.assign(new Error('Invalid workout category'), { statusCode: 400 });
        }
        fields.category = category;
    }
    if (!partial || body.duration !== undefined) {
        const duration = Number(body.duration);
        if (!Number.isInteger(duration) || duration < 1) {
            throw Object.assign(new Error('Duration must be a positive integer'), { statusCode: 400 });
        }
        fields.duration = duration;
    }
    if (body.thumbnail !== undefined) {
        const thumbnail = String(body.thumbnail || '').trim();
        if (/^https?:\/\//i.test(thumbnail)) {
            throw Object.assign(new Error('Public thumbnail URLs are not allowed'), { statusCode: 400 });
        }
        fields.thumbnail = thumbnail;
    }
    return fields;
};

const sendError = (res, error) => {
    if (error?.name === 'CastError') return res.status(400).json({ success: false, error: 'Invalid video id' });
    if (error?.code === 11000) return res.status(409).json({ success: false, error: 'Video object is already registered' });
    if (error?.name === 'ValidationError') return res.status(400).json({ success: false, error: 'Invalid video metadata' });
    if (error.statusCode && (error.statusCode < 500 || error.expose)) {
        return res.status(error.statusCode).json({ success: false, error: error.message });
    }
    console.error('Video module error:', error);
    return res.status(error.statusCode || 500).json({ success: false, error: 'Video operation failed' });
};

const cleanupExpiredReplacements = async (req) => {
    const expired = await VideoReplacement.find({
        gymId: gymIdFor(req),
        expiresAt: { $lte: new Date() }
    }).limit(20);

    for (const replacement of expired) {
        try {
            const isActive = await Video.exists({ videoKey: replacement.newVideoKey });
            if (!isActive) await getStorage().deleteObject({ key: replacement.newVideoKey });
            await replacement.deleteOne();
        } catch (error) {
            console.error('Expired video replacement cleanup failed:', replacement._id, error.message);
        }
    }
};

exports.createUploadUrl = async (req, res) => {
    try {
        const mimeType = validateContentType(req.body.mimeType);
        const fileSize = Number(req.body.fileSize);
        if (!Number.isInteger(fileSize) || fileSize < 1 || fileSize > MAX_VIDEO_SIZE_BYTES) {
            return res.status(400).json({ success: false, error: 'Video size must be between 1 byte and 500MB' });
        }
        const originalFileName = cleanFileName(req.body.fileName);
        if (!originalFileName) return res.status(400).json({ success: false, error: 'File name is required' });

        const videoKey = `${trainerPrefix(req)}${randomUUID()}${ALLOWED_VIDEO_TYPES[mimeType]}`;
        const upload = await VideoUpload.create({
            gymId: gymIdFor(req),
            trainerId: req.user.id,
            videoKey,
            mimeType,
            fileSize,
            expiresAt: new Date(Date.now() + 30 * 60 * 1000)
        });
        let signed;
        try {
            signed = await getStorage().createPresignedUploadUrl({
                key: videoKey,
                contentType: mimeType,
                contentLength: fileSize,
                metadata: {
                    gymId: gymIdFor(req),
                    trainerId: req.user.id.toString(),
                    uploadId: upload._id.toString()
                }
            });
        } catch (error) {
            await upload.deleteOne().catch(() => {});
            throw error;
        }
        const { key: _signedKey, ...uploadDetails } = signed;

        res.status(200).json({
            success: true,
            data: { ...uploadDetails, uploadId: upload._id, videoKey, originalFileName, mimeType }
        });
    } catch (error) {
        sendError(res, error);
    }
};

exports.createVideo = async (req, res) => {
    try {
        const videoKey = validateOwnedVideoKey(req, req.body.videoKey);
        const mimeType = validateContentType(req.body.mimeType);
        if (!videoKey.endsWith(ALLOWED_VIDEO_TYPES[mimeType])) {
            return res.status(400).json({ success: false, error: 'Video object extension does not match its content type' });
        }
        const existing = await Video.findOne({ videoKey, gymId: gymIdFor(req), trainerId: req.user.id });
        if (existing) {
            await VideoUpload.deleteOne({ videoKey, gymId: gymIdFor(req) }).catch(() => {});
            return res.status(200).json({ success: true, data: serializeVideo(existing), idempotent: true });
        }

        const upload = await VideoUpload.findOne({
            _id: req.body.uploadId,
            videoKey,
            mimeType,
            gymId: gymIdFor(req),
            trainerId: req.user.id,
            expiresAt: { $gt: new Date() }
        });
        if (!upload) return res.status(400).json({ success: false, error: 'Upload session expired or is invalid' });

        const object = await getStorage().getObjectMetadata({ key: videoKey });
        if (object.contentType !== mimeType) {
            return res.status(400).json({ success: false, error: 'Uploaded object content type does not match' });
        }
        if (!object.contentLength || object.contentLength < 1) {
            return res.status(400).json({ success: false, error: 'Uploaded video is empty' });
        }
        if (object.contentLength > MAX_VIDEO_SIZE_BYTES) {
            return res.status(400).json({ success: false, error: 'Video exceeds the 500MB limit' });
        }
        if (object.contentLength !== upload.fileSize ||
            object.metadata?.gymid !== gymIdFor(req) ||
            object.metadata?.trainerid !== req.user.id.toString() ||
            object.metadata?.uploadid !== upload._id.toString()) {
            return res.status(400).json({ success: false, error: 'Uploaded object ownership or size does not match' });
        }

        const video = await Video.create({
            gymId: gymIdFor(req),
            trainerId: req.user.id,
            uploadedBy: req.user.id,
            ...videoFields(req.body),
            videoKey,
            mimeType,
            fileSize: object.contentLength
        });
        await upload.deleteOne().catch((error) => console.error('Completed upload intent cleanup failed:', upload._id, error.message));
        res.status(201).json({ success: true, data: serializeVideo(video) });
    } catch (error) {
        if (error?.name === 'NotFound' || error?.$metadata?.httpStatusCode === 404) {
            return res.status(400).json({ success: false, error: 'Upload the video before creating its record' });
        }
        sendError(res, error);
    }
};

exports.getVideos = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
        const videos = await Video.find({ gymId: gymIdFor(req) })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .select('-videoKey');
        res.status(200).json({ success: true, count: videos.length, page, limit, data: videos });
    } catch (error) {
        sendError(res, error);
    }
};

exports.getPlayUrl = async (req, res) => {
    try {
        const video = await Video.findOne({ _id: req.params.id, gymId: gymIdFor(req) });
        if (!video) return res.status(404).json({ success: false, error: 'Video not found' });

        const signed = await getStorage().createPresignedDownloadUrl({ key: video.videoKey });
        const { key: _videoKey, ...playback } = signed;
        res.status(200).json({ success: true, data: playback });
    } catch (error) {
        sendError(res, error);
    }
};

exports.deleteVideo = async (req, res) => {
    try {
        const deleteFilter = { _id: req.params.id, gymId: gymIdFor(req) };
        if (req.user.role === 'Trainer') deleteFilter.trainerId = req.user.id;

        const video = await Video.findOneAndDelete(deleteFilter);
        if (!video) return res.status(404).json({ success: false, error: 'Video not found' });

        try {
            const pending = await VideoReplacement.find({ videoId: video._id, gymId: gymIdFor(req) });
            for (const replacement of pending) {
                await getStorage().deleteObject({ key: replacement.newVideoKey });
            }
            await VideoReplacement.deleteMany({ videoId: video._id, gymId: gymIdFor(req) });
            await getStorage().deleteObject({ key: video.videoKey });
        } catch (storageError) {
            try {
                await Video.create(video.toObject());
            } catch (rollbackError) {
                console.error('Video delete rollback failed:', video._id, rollbackError.message);
            }
            throw Object.assign(new Error('Video deletion failed; metadata was restored'), {
                statusCode: 502,
                cause: storageError
            });
        }
        res.status(200).json({ success: true, data: {} });
    } catch (error) {
        sendError(res, error);
    }
};

exports.updateVideo = async (req, res) => {
    try {
        await cleanupExpiredReplacements(req);
        const video = await Video.findOne({
            _id: req.params.id,
            gymId: gymIdFor(req),
            trainerId: req.user.id
        });
        if (!video) return res.status(404).json({ success: false, error: 'Video not found' });

        if (req.body.replacementMimeType !== undefined && req.body.replacementId === undefined) {
            const mimeType = validateContentType(req.body.replacementMimeType);
            const fileSize = Number(req.body.replacementFileSize);
            if (!Number.isInteger(fileSize) || fileSize < 1 || fileSize > MAX_VIDEO_SIZE_BYTES) {
                return res.status(400).json({ success: false, error: 'Replacement size must be between 1 byte and 500MB' });
            }

            const newVideoKey = `${replacementPrefix(req)}${randomUUID()}${ALLOWED_VIDEO_TYPES[mimeType]}`;
            const replacement = await VideoReplacement.create({
                gymId: gymIdFor(req),
                trainerId: req.user.id,
                videoId: video._id,
                oldVideoKey: video.videoKey,
                newVideoKey,
                mimeType,
                fileSize,
                expiresAt: new Date(Date.now() + 30 * 60 * 1000)
            });
            const replacementUpload = await getStorage().createPresignedUploadUrl({
                key: newVideoKey,
                contentType: mimeType,
                contentLength: fileSize,
                metadata: {
                    gymId: gymIdFor(req),
                    trainerId: req.user.id.toString(),
                    replacementId: replacement._id.toString()
                }
            });
            const { key: _replacementKey, ...replacementDetails } = replacementUpload;

            return res.status(200).json({
                success: true,
                data: serializeVideo(video),
                replacement: {
                    id: replacement._id,
                    ...replacementDetails,
                    mimeType
                }
            });
        }

        if (req.body.replacementId !== undefined) {
            const replacement = await VideoReplacement.findOne({
                _id: req.body.replacementId,
                gymId: gymIdFor(req),
                trainerId: req.user.id,
                videoId: video._id,
                expiresAt: { $gt: new Date() }
            });
            if (!replacement) return res.status(404).json({ success: false, error: 'Replacement upload expired or was not found' });
            if (replacement.newVideoKey === video.videoKey) {
                await replacement.deleteOne().catch(() => {});
                return res.status(200).json({ success: true, data: serializeVideo(video), idempotent: true });
            }
            if (replacement.oldVideoKey !== video.videoKey) {
                await getStorage().deleteObject({ key: replacement.newVideoKey }).catch(() => {});
                await replacement.deleteOne().catch(() => {});
                return res.status(409).json({ success: false, error: 'Video changed after this replacement was prepared' });
            }

            let uploaded;
            try {
                uploaded = await getStorage().getObjectMetadata({ key: replacement.newVideoKey });
            } catch (error) {
                if (error?.name === 'NotFound' || error?.$metadata?.httpStatusCode === 404) {
                    await replacement.deleteOne().catch(() => {});
                    return res.status(409).json({ success: false, error: 'Replacement upload is missing. Please retry with a new upload.' });
                }
                throw error;
            }
            if (uploaded.contentType !== replacement.mimeType || uploaded.contentLength !== replacement.fileSize ||
                uploaded.metadata?.gymid !== gymIdFor(req) ||
                uploaded.metadata?.trainerid !== req.user.id.toString() ||
                uploaded.metadata?.replacementid !== replacement._id.toString()) {
                await getStorage().deleteObject({ key: replacement.newVideoKey });
                await replacement.deleteOne();
                return res.status(400).json({ success: false, error: 'Replacement object does not match the signed upload' });
            }

            const oldState = {
                videoKey: video.videoKey,
                mimeType: video.mimeType,
                fileSize: video.fileSize
            };
            try {
                const result = await Video.updateOne(
                    { _id: video._id, gymId: gymIdFor(req), videoKey: oldState.videoKey },
                    { $set: {
                        ...videoFields(req.body, true),
                        videoKey: replacement.newVideoKey,
                        mimeType: replacement.mimeType,
                        fileSize: replacement.fileSize
                    }}
                );
                if (result.matchedCount !== 1) {
                    throw new Error('Video changed while replacement was being committed');
                }
                await getStorage().deleteObject({ key: oldState.videoKey });
            } catch (commitError) {
                const rollback = await Video.updateOne(
                    { _id: video._id, gymId: gymIdFor(req) },
                    { $set: oldState }
                ).catch((rollbackError) => {
                    console.error('Video metadata rollback failed:', video._id, rollbackError.message);
                    return null;
                });
                if (rollback?.matchedCount === 1) {
                    await getStorage().deleteObject({ key: replacement.newVideoKey })
                        .catch((cleanupError) => console.error('Replacement object rollback failed:', replacement._id, cleanupError.message));
                }
                throw Object.assign(new Error('Video replacement failed and was rolled back'), {
                    statusCode: 502,
                    expose: true,
                    cause: commitError
                });
            }

            replacement.expiresAt = new Date(Date.now() + 5 * 60 * 1000);
            await replacement.save()
                .catch((cleanupError) => console.error('Committed replacement intent update failed:', replacement._id, cleanupError.message));

            const updated = await Video.findById(video._id);
            return res.status(200).json({ success: true, data: serializeVideo(updated) });
        }

        Object.assign(video, videoFields(req.body, true));
        await video.save();
        res.status(200).json({ success: true, data: serializeVideo(video) });
    } catch (error) {
        sendError(res, error);
    }
};
