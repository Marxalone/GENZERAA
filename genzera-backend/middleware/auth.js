const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes - JWT authentication
const protect = async (req, res, next) => {
    try {
        let token;

        // Check for token in headers
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }
        // Check for token in cookies
        else if (req.cookies && req.cookies.token) {
            token = req.cookies.token;
        }

        // Make sure token exists
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized to access this route'
            });
        }

        try {
            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Get user from database
            const user = await User.findById(decoded.id).select('+loginHistory');

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Not authorized, user not found'
                });
            }

            // Check if user was deleted after token was issued
            if (user.deletedAt) {
                return res.status(401).json({
                    success: false,
                    message: 'Not authorized, user account is disabled'
                });
            }

            // Add user to request
            req.user = user;

            // Update last login if not updated in the last hour
            const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
            if (!user.lastLogin || user.lastLogin < oneHourAgo) {
                user.lastLogin = new Date();
                await user.save();
            }

            next();
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized, token failed'
            });
        }
    } catch (error) {
        console.error('Auth middleware error:', error);
        return res.status(500).json({
            success: false,
            message: 'Server error in authentication'
        });
    }
};

// Grant access to specific roles
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `User role ${req.user.role} is not authorized to access this route`
            });
        }
        next();
    };
};

// Optional authentication (for public routes that can have enhanced features for logged-in users)
const optionalAuth = async (req, res, next) => {
    try {
        let token;

        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        } else if (req.cookies && req.cookies.token) {
            token = req.cookies.token;
        }

        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                const user = await User.findById(decoded.id);
                
                if (user && !user.deletedAt) {
                    req.user = user;
                }
            } catch (error) {
                // Token is invalid, but we continue without user
                console.log('Optional auth token invalid:', error.message);
            }
        }

        next();
    } catch (error) {
        console.error('Optional auth middleware error:', error);
        next();
    }
};

// Check if user is the owner of the resource or admin
const checkOwnership = (model, paramName = 'id') => {
    return async (req, res, next) => {
        try {
            const resourceId = req.params[paramName];
            const resource = await model.findById(resourceId);

            if (!resource) {
                return res.status(404).json({
                    success: false,
                    message: 'Resource not found'
                });
            }

            // Check if user is admin or owner of the resource
            if (req.user.role !== 'admin') {
                let isOwner = false;
                
                // Check different ownership patterns
                if (resource.user && resource.user.toString() === req.user.id) {
                    isOwner = true;
                } else if (resource.customer && resource.customer.toString() === req.user.id) {
                    isOwner = true;
                } else if (resource.instructor && resource.instructor.toString() === req.user.id) {
                    isOwner = true;
                } else if (resource.seller && resource.seller.toString() === req.user.id) {
                    isOwner = true;
                }

                if (!isOwner) {
                    return res.status(403).json({
                        success: false,
                        message: 'Not authorized to access this resource'
                    });
                }
            }

            req.resource = resource;
            next();
        } catch (error) {
            console.error('Ownership check error:', error);
            return res.status(500).json({
                success: false,
                message: 'Server error in ownership check'
            });
        }
    };
};

module.exports = {
    protect,
    authorize,
    optionalAuth,
    checkOwnership
};