const { body, validationResult, param } = require('express-validator');
const User = require('../models/User');

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

// User validation rules
const validateUserRegistration = [
    body('firstName')
        .trim()
        .isLength({ min: 1, max: 50 })
        .withMessage('First name must be between 1 and 50 characters')
        .isAlpha('en-US', { ignore: ' -' })
        .withMessage('First name must contain only letters, spaces, or hyphens'),
    
    body('lastName')
        .trim()
        .isLength({ min: 1, max: 50 })
        .withMessage('Last name must be between 1 and 50 characters')
        .isAlpha('en-US', { ignore: ' -' })
        .withMessage('Last name must contain only letters, spaces, or hyphens'),
    
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail()
        .custom(async (email) => {
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                throw new Error('Email is already registered');
            }
        }),
    
    body('password')
        .isLength({ min: 6 })
        .withMessage('Password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('Password must contain at least one lowercase letter, one uppercase letter, and one number'),
    
    body('confirmPassword')
        .custom((value, { req }) => {
            if (value !== req.body.password) {
                throw new Error('Passwords do not match');
            }
            return true;
        }),
    
    handleValidationErrors
];

const validateUserLogin = [
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
    
    body('password')
        .notEmpty()
        .withMessage('Password is required'),
    
    handleValidationErrors
];

const validateUserUpdate = [
    body('firstName')
        .optional()
        .trim()
        .isLength({ min: 1, max: 50 })
        .withMessage('First name must be between 1 and 50 characters')
        .isAlpha('en-US', { ignore: ' -' })
        .withMessage('First name must contain only letters, spaces, or hyphens'),
    
    body('lastName')
        .optional()
        .trim()
        .isLength({ min: 1, max: 50 })
        .withMessage('Last name must be between 1 and 50 characters')
        .isAlpha('en-US', { ignore: ' -' })
        .withMessage('Last name must contain only letters, spaces, or hyphens'),
    
    body('email')
        .optional()
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail()
        .custom(async (email, { req }) => {
            const existingUser = await User.findOne({ email, _id: { $ne: req.user.id } });
            if (existingUser) {
                throw new Error('Email is already registered');
            }
        }),
    
    body('phone')
        .optional()
        .matches(/^\+?[\d\s\-\(\)]{10,}$/)
        .withMessage('Please provide a valid phone number'),
    
    body('bio')
        .optional()
        .trim()
        .isLength({ max: 500 })
        .withMessage('Bio cannot exceed 500 characters'),
    
    handleValidationErrors
];

const validatePasswordChange = [
    body('currentPassword')
        .notEmpty()
        .withMessage('Current password is required'),
    
    body('newPassword')
        .isLength({ min: 6 })
        .withMessage('New password must be at least 6 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage('New password must contain at least one lowercase letter, one uppercase letter, and one number'),
    
    body('confirmPassword')
        .custom((value, { req }) => {
            if (value !== req.body.newPassword) {
                throw new Error('Passwords do not match');
            }
            return true;
        }),
    
    handleValidationErrors
];

// Product validation rules
const validateProductCreate = [
    body('name')
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Product name must be between 1 and 100 characters'),
    
    body('description')
        .trim()
        .isLength({ min: 1, max: 1000 })
        .withMessage('Description must be between 1 and 1000 characters'),
    
    body('brand')
        .trim()
        .notEmpty()
        .withMessage('Brand is required'),
    
    body('category')
        .isIn(['electronics', 'accessories', 'software', 'courses', 'gaming', 'smart-home', 'other'])
        .withMessage('Invalid category'),
    
    body('price')
        .isFloat({ min: 0 })
        .withMessage('Price must be a positive number'),
    
    body('originalPrice')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Original price must be a positive number'),
    
    body('discount')
        .optional()
        .isFloat({ min: 0, max: 100 })
        .withMessage('Discount must be between 0 and 100'),
    
    body('stock')
        .isInt({ min: 0 })
        .withMessage('Stock must be a non-negative integer'),
    
    handleValidationErrors
];

const validateProductUpdate = [
    body('name')
        .optional()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Product name must be between 1 and 100 characters'),
    
    body('description')
        .optional()
        .trim()
        .isLength({ min: 1, max: 1000 })
        .withMessage('Description must be between 1 and 1000 characters'),
    
    body('price')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Price must be a positive number'),
    
    body('stock')
        .optional()
        .isInt({ min: 0 })
        .withMessage('Stock must be a non-negative integer'),
    
    handleValidationErrors
];

// Course validation rules
const validateCourseCreate = [
    body('title')
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Course title must be between 1 and 100 characters'),
    
    body('description')
        .trim()
        .isLength({ min: 1, max: 1000 })
        .withMessage('Description must be between 1 and 1000 characters'),
    
    body('category')
        .isIn(['programming', 'design', 'ai', 'business', 'marketing', 'lifestyle', 'other'])
        .withMessage('Invalid category'),
    
    body('level')
        .optional()
        .isIn(['beginner', 'intermediate', 'advanced', 'all-levels'])
        .withMessage('Invalid level'),
    
    body('price')
        .isFloat({ min: 0 })
        .withMessage('Price must be a positive number'),
    
    body('language')
        .optional()
        .isLength({ min: 1, max: 50 })
        .withMessage('Language must be between 1 and 50 characters'),
    
    handleValidationErrors
];

// Order validation rules
const validateOrderCreate = [
    body('items')
        .isArray({ min: 1 })
        .withMessage('Order must contain at least one item'),
    
    body('items.*.product')
        .optional()
        .isMongoId()
        .withMessage('Invalid product ID'),
    
    body('items.*.course')
        .optional()
        .isMongoId()
        .withMessage('Invalid course ID'),
    
    body('items.*.quantity')
        .isInt({ min: 1 })
        .withMessage('Quantity must be at least 1'),
    
    body('shippingAddress.firstName')
        .trim()
        .isLength({ min: 1, max: 50 })
        .withMessage('First name is required'),
    
    body('shippingAddress.lastName')
        .trim()
        .isLength({ min: 1, max: 50 })
        .withMessage('Last name is required'),
    
    body('shippingAddress.email')
        .isEmail()
        .withMessage('Please provide a valid email'),
    
    body('shippingAddress.phone')
        .matches(/^\+?[\d\s\-\(\)]{10,}$/)
        .withMessage('Please provide a valid phone number'),
    
    body('shippingAddress.street')
        .trim()
        .isLength({ min: 1, max: 200 })
        .withMessage('Street address is required'),
    
    body('shippingAddress.city')
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('City is required'),
    
    body('shippingAddress.country')
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage('Country is required'),
    
    handleValidationErrors
];

// Newsletter validation
const validateNewsletterSubscribe = [
    body('email')
        .isEmail()
        .withMessage('Please provide a valid email')
        .normalizeEmail(),
    
    handleValidationErrors
];

// MongoDB ID validation
const validateMongoId = [
    param('id')
        .isMongoId()
        .withMessage('Invalid ID format'),
    
    handleValidationErrors
];

module.exports = {
    validateUserRegistration,
    validateUserLogin,
    validateUserUpdate,
    validatePasswordChange,
    validateProductCreate,
    validateProductUpdate,
    validateCourseCreate,
    validateOrderCreate,
    validateNewsletterSubscribe,
    validateMongoId,
    handleValidationErrors
};