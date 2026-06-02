/**
 * Middleware to identify the tenant (Gym) from the request.
 * Tenants can be identified via headers (x-tenant-id) or subdomains.
 */
const identifyTenant = (req, res, next) => {
    // For superadmin routes, tenantId might not be required
    if (req.path.startsWith('/api/v1/superadmin')) {
        return next();
    }

    const tenantId = req.headers['x-tenant-id'];
    
    if (!tenantId) {
        // We'll allow requests without tenant ID to pass through for now, 
        // but mark tenant as null. Protected routes will block this later if required.
        req.tenantId = null;
    } else {
        req.tenantId = tenantId;
    }
    
    next();
};

module.exports = {
    identifyTenant
};
