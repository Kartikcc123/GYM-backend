const jwt = require('jsonwebtoken');
const SuperAdmin = require('../models/SuperAdmin');

exports.protectSuperAdmin = async (req, res, next) => {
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
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        if (decoded.role !== 'SuperAdmin') {
            return res.status(403).json({ success: false, error: 'Not authorized as SuperAdmin' });
        }

        const superAdmin = await SuperAdmin.findById(decoded.id);
        if (!superAdmin) {
            return res.status(401).json({ success: false, error: 'SuperAdmin account no longer exists' });
        }

        req.superAdmin = superAdmin;
        next();
    } catch (error) {
        return res.status(401).json({ success: false, error: 'Not authorized to access this route' });
    }
};
