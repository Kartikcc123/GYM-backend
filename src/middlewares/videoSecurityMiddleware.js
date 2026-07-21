const rateLimit = require('express-rate-limit');

const requireActiveGymAccount = (req, res, next) => {
    if (!req.user?.tenantId) {
        return res.status(403).json({ success: false, error: 'A gym-scoped account is required' });
    }
    if (!req.user.isActive || !req.user.hasAccess) {
        return res.status(403).json({ success: false, error: 'This account cannot access gym videos' });
    }
    next();
};

const preventSignedUrlCaching = (_req, res, next) => {
    res.set({
        'Cache-Control': 'no-store, max-age=0',
        Pragma: 'no-cache',
        'Referrer-Policy': 'no-referrer'
    });
    next();
};

const allowBodyFields = (...allowedFields) => {
    const allowed = new Set(allowedFields);
    return (req, res, next) => {
        if (!req.is('application/json')) {
            return res.status(415).json({ success: false, error: 'Content-Type must be application/json' });
        }
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({ success: false, error: 'Request body must be a JSON object' });
        }
        const unexpected = Object.keys(req.body).filter((field) => !allowed.has(field));
        if (unexpected.length > 0) {
            return res.status(400).json({ success: false, error: `Unexpected field: ${unexpected[0]}` });
        }
        next();
    };
};

const videoMutationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => `${req.user.tenantId}:${req.user.id}`,
    message: { success: false, error: 'Too many video operations. Please try again later.' }
});

const videoPlaybackLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => `${req.user.tenantId}:${req.user.id}`,
    message: { success: false, error: 'Too many playback requests. Please try again shortly.' }
});

module.exports = {
    requireActiveGymAccount,
    preventSignedUrlCaching,
    allowBodyFields,
    videoMutationLimiter,
    videoPlaybackLimiter
};
