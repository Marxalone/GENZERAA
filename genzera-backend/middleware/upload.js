
const multer = require('multer');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// Create storage engines
const createCloudinaryStorage = (folder) => {
    return new CloudinaryStorage({
        cloudinary: cloudinary,
        params: {
            folder: `genzera/${folder}`,
            allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
            transformation: [
                { width: 1000, height: 1000, crop: 'limit' },
                { quality: 'auto' },
                { format: 'auto' }
            ]
        }
    });
};

// Configure multer for memory storage (for processing before Cloudinary)
const memoryStorage = multer.memoryStorage();

// File filter
const fileFilter = (req, file, cb) => {
    // Check file type
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|mov|avi|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only images, videos, and documents are allowed.'), false);
    }
};

// Create upload instances
const uploadAvatar = multer({
    storage: createCloudinaryStorage('avatars'),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter
});

const uploadProductImage = multer({
    storage: createCloudinaryStorage('products'),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
    fileFilter
});

const uploadCourseThumbnail = multer({
    storage: createCloudinaryStorage('courses/thumbnails'),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter
});

const uploadCourseVideo = multer({
    storage: createCloudinaryStorage('courses/videos'),
    limits: { fileSize: 500 * 1024 * 1024 }, // 500MB limit
    fileFilter: (req, file, cb) => {
        const videoTypes = /mp4|mov|avi|webm/;
        const extname = videoTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = videoTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only videos are allowed.'), false);
        }
    }
});

const uploadDocument = multer({
    storage: createCloudinaryStorage('documents'),
    limits: { fileSize: 20 * 1024 * 1024 }, // 20MB limit
    fileFilter: (req, file, cb) => {
        const docTypes = /pdf|doc|docx|txt/;
        const extname = docTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = docTypes.test(file.mimetype);

        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only documents are allowed.'), false);
        }
    }
});

// Middleware to handle upload errors
const handleUploadError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: 'File too large. Please upload a smaller file.'
            });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
                success: false,
                message: 'Too many files. Please upload fewer files.'
            });
        }
        if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({
                success: false,
                message: 'Unexpected field name for file upload.'
            });
        }
    }

    if (err.message) {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    next(err);
};

// Utility function to delete file from Cloudinary
const deleteFromCloudinary = async (publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId);
        return result;
    } catch (error) {
        console.error('Error deleting from Cloudinary:', error);
        throw error;
    }
};

// Utility function to upload buffer to Cloudinary
const uploadBufferToCloudinary = (buffer, folder, options = {}) => {
    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: `genzera/${folder}`,
                ...options
            },
            (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }
        );

        uploadStream.end(buffer);
    });
};

module.exports = {
    uploadAvatar,
    uploadProductImage,
    uploadCourseThumbnail,
    uploadCourseVideo,
    uploadDocument,
    handleUploadError,
    deleteFromCloudinary,
    uploadBufferToCloudinary,
    cloudinary
};