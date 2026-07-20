const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes
exports.protect = async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return res.status(401).json({ success: false, error: 'Not authorized to access this route' });
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = await User.findById(decoded.id);

        if (!req.user) {
            return res.status(401).json({ success: false, error: 'User not found' });
        }

        const userTenantId = req.user.tenantId?.toString();
        const tokenTenantId = decoded.tenantId?.toString();
        const headerTenantId = req.tenantId?.toString();

        // Never trust a stale token or client-selected tenant for protected
        // routes. The authenticated user's tenant in the database is canonical.
        if (req.user.role !== 'SuperAdmin') {
            if (!userTenantId || tokenTenantId !== userTenantId) {
                return res.status(401).json({
                    success: false,
                    error: 'Your gym session is stale. Please log in again.'
                });
            }

            if (headerTenantId && headerTenantId !== userTenantId) {
                return res.status(403).json({
                    success: false,
                    error: 'Tenant mismatch. You are not authorized to access this gym data.'
                });
            }

            // Downstream code receives only the verified tenant identity.
            req.tenantId = userTenantId;
        }

        next();
    } catch (err) {
        return res.status(401).json({ success: false, error: 'Not authorized to access this route' });
    }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: `User role ${req.user.role} is not authorized to access this route`
            });
        }
        next();
    };
};

// Ensure user operates within their tenant bounds
exports.tenantIsolation = (req, res, next) => {
    if (req.user.role === 'SuperAdmin') {
        return next(); // SuperAdmin ignores tenant isolation
    }

    // Ensure the tenant header matches the user's tenant
    if (req.tenantId && req.tenantId !== req.user.tenantId.toString()) {
        return res.status(403).json({
            success: false,
            error: 'Tenant mismatch. You are not authorized to access this gym data.'
        });
    }

    next();
};
