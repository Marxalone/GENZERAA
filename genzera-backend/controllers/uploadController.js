// controllers/uploadController.js
const { cloudinary, deleteFromCloudinary, uploadBufferToCloudinary } = require('../middleware/upload');
const User = require('../models/User');
const Product = require('../models/Product');
const Course = require('../models/Course');

// @desc    Upload single file
// @route   POST /api/uploads/:type
// @access  Private
const uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const { originalname, mimetype, size, path, filename } = req.file;
        const { type } = req.query; // avatar, product, course-thumbnail, course-video, document

        // Create file record in database based on type
        let fileData = {
            url: path,
            public_id: filename,
            original_name: originalname,
            mime_type: mimetype,
            size: size,
            uploaded_by: req.user.id,
            upload_type: type
        };

        // Additional processing based on file type
        switch (type) {
            case 'avatar':
                // Update user avatar
                const user = await User.findById(req.user.id);
                if (user.avatar && user.avatar.public_id) {
                    await deleteFromCloudinary(user.avatar.public_id);
                }
                user.avatar = { url: path, public_id: filename };
                await user.save();
                break;

            case 'product':
                // If product ID is provided, update product images
                const { productId } = req.body;
                if (productId) {
                    const product = await Product.findById(productId);
                    if (product && product.seller.toString() === req.user.id) {
                        product.images.push({ url: path, public_id: filename, alt: originalname });
                        await product.save();
                    }
                }
                break;

            case 'course-thumbnail':
                // If course ID is provided, update course thumbnail
                const { courseId } = req.body;
                if (courseId) {
                    const course = await Course.findById(courseId);
                    if (course && course.instructor.toString() === req.user.id) {
                        if (course.thumbnail && course.thumbnail.public_id) {
                            await deleteFromCloudinary(course.thumbnail.public_id);
                        }
                        course.thumbnail = { url: path, public_id: filename };
                        await course.save();
                    }
                }
                break;
        }

        res.status(200).json({
            success: true,
            message: 'File uploaded successfully',
            data: fileData
        });
    } catch (error) {
        console.error('Upload file error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during file upload'
        });
    }
};

// @desc    Upload multiple files
// @route   POST /api/uploads/multiple
// @access  Private
const uploadMultipleFiles = async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No files uploaded'
            });
        }

        const filesData = req.files.map(file => ({
            url: file.path,
            public_id: file.filename,
            original_name: file.originalname,
            mime_type: file.mimetype,
            size: file.size
        }));

        // If product ID is provided, add images to product
        const { productId } = req.body;
        if (productId) {
            const product = await Product.findById(productId);
            if (product && product.seller.toString() === req.user.id) {
                filesData.forEach(file => {
                    product.images.push({
                        url: file.url,
                        public_id: file.public_id,
                        alt: file.original_name
                    });
                });
                await product.save();
            }
        }

        res.status(200).json({
            success: true,
            message: 'Files uploaded successfully',
            data: filesData,
            count: filesData.length
        });
    } catch (error) {
        console.error('Upload multiple files error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during files upload'
        });
    }
};

// @desc    Delete file
// @route   DELETE /api/uploads/:publicId
// @access  Private
const deleteFile = async (req, res) => {
    try {
        const { publicId } = req.params;

        // Check if file is referenced in any database records
        const [user, product, course] = await Promise.all([
            User.findOne({ 'avatar.public_id': publicId }),
            Product.findOne({ 'images.public_id': publicId }),
            Course.findOne({ 'thumbnail.public_id': publicId })
        ]);

        if (user) {
            if (user._id.toString() !== req.user.id && req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to delete this file'
                });
            }
            user.avatar = undefined;
            await user.save();
        }

        if (product) {
            if (product.seller.toString() !== req.user.id && req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to delete this file'
                });
            }
            product.images = product.images.filter(img => img.public_id !== publicId);
            await product.save();
        }

        if (course) {
            if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to delete this file'
                });
            }
            course.thumbnail = undefined;
            await course.save();
        }

        // Delete from Cloudinary
        const result = await deleteFromCloudinary(publicId);

        res.status(200).json({
            success: true,
            message: 'File deleted successfully',
            data: result
        });
    } catch (error) {
        console.error('Delete file error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during file deletion'
        });
    }
};

// @desc    Get file information
// @route   GET /api/uploads/:publicId
// @access  Private
const getFileInfo = async (req, res) => {
    try {
        const { publicId } = req.params;

        // Get file info from Cloudinary
        const result = await cloudinary.api.resource(publicId);

        // Check if user has access to this file
        const [user, product, course] = await Promise.all([
            User.findOne({ 'avatar.public_id': publicId }),
            Product.findOne({ 'images.public_id': publicId }),
            Course.findOne({ 'thumbnail.public_id': publicId })
        ]);

        let hasAccess = false;
        if (user && (user._id.toString() === req.user.id || req.user.role === 'admin')) {
            hasAccess = true;
        }
        if (product && (product.seller.toString() === req.user.id || req.user.role === 'admin')) {
            hasAccess = true;
        }
        if (course && (course.instructor.toString() === req.user.id || req.user.role === 'admin')) {
            hasAccess = true;
        }

        if (!hasAccess) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this file'
            });
        }

        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('Get file info error:', error);
        if (error.http_code === 404) {
            return res.status(404).json({
                success: false,
                message: 'File not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get user's uploaded files
// @route   GET /api/uploads/files
// @access  Private
const getUserFiles = async (req, res) => {
    try {
        const { page = 1, limit = 20, type } = req.query;

        // Get files from user's products, courses, and avatar
        const [products, courses, user] = await Promise.all([
            Product.find({ seller: req.user.id }).select('images name'),
            Course.find({ instructor: req.user.id }).select('thumbnail title'),
            User.findById(req.user.id).select('avatar')
        ]);

        let files = [];

        // Add product images
        products.forEach(product => {
            product.images.forEach(image => {
                files.push({
                    public_id: image.public_id,
                    url: image.url,
                    original_name: image.alt || 'Product image',
                    type: 'product',
                    related_id: product._id,
                    related_name: product.name,
                    uploaded_at: product.createdAt
                });
            });
        });

        // Add course thumbnails
        courses.forEach(course => {
            if (course.thumbnail && course.thumbnail.public_id) {
                files.push({
                    public_id: course.thumbnail.public_id,
                    url: course.thumbnail.url,
                    original_name: 'Course thumbnail',
                    type: 'course-thumbnail',
                    related_id: course._id,
                    related_name: course.title,
                    uploaded_at: course.createdAt
                });
            }
        });

        // Add user avatar
        if (user.avatar && user.avatar.public_id) {
            files.push({
                public_id: user.avatar.public_id,
                url: user.avatar.url,
                original_name: 'User avatar',
                type: 'avatar',
                related_id: user._id,
                related_name: 'Avatar',
                uploaded_at: user.updatedAt
            });
        }

        // Filter by type if specified
        if (type && type !== 'all') {
            files = files.filter(file => file.type === type);
        }

        // Sort by upload date (newest first)
        files.sort((a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at));

        // Pagination
        const startIndex = (page - 1) * limit;
        const endIndex = page * limit;
        const total = files.length;

        const result = {
            files: files.slice(startIndex, endIndex),
            pagination: {
                current: parseInt(page),
                pages: Math.ceil(total / limit),
                total
            }
        };

        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('Get user files error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Generate upload URL for direct client-side uploads
// @route   POST /api/uploads/generate-upload-url
// @access  Private
const generateUploadUrl = async (req, res) => {
    try {
        const { folder, type } = req.body;

        // Generate upload preset based on type
        let uploadPreset = 'genzera_uploads';
        switch (type) {
            case 'avatar':
                uploadPreset = 'genzera_avatars';
                break;
            case 'product':
                uploadPreset = 'genzera_products';
                break;
            case 'course-thumbnail':
                uploadPreset = 'genzera_course_thumbnails';
                break;
            case 'course-video':
                uploadPreset = 'genzera_course_videos';
                break;
            case 'document':
                uploadPreset = 'genzera_documents';
                break;
        }

        // Generate signature for upload
        const timestamp = Math.round(new Date().getTime() / 1000);
        const signature = cloudinary.utils.api_sign_request(
            {
                timestamp: timestamp,
                folder: folder || `genzera/${type}`,
                upload_preset: uploadPreset
            },
            process.env.CLOUDINARY_API_SECRET
        );

        res.status(200).json({
            success: true,
            data: {
                signature,
                timestamp,
                api_key: process.env.CLOUDINARY_API_KEY,
                cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
                upload_preset: uploadPreset
            }
        });
    } catch (error) {
        console.error('Generate upload URL error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Resize image
// @route   POST /api/uploads/resize/:publicId
// @access  Private
const resizeImage = async (req, res) => {
    try {
        const { publicId } = req.params;
        const { width, height, crop = 'fill' } = req.body;

        // Check if user has access to this file
        const hasAccess = await checkFileAccess(publicId, req.user.id);
        if (!hasAccess) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to modify this file'
            });
        }

        // Generate new URL with transformation
        const transformedUrl = cloudinary.url(publicId, {
            width: parseInt(width),
            height: parseInt(height),
            crop: crop,
            quality: 'auto',
            fetch_format: 'auto'
        });

        res.status(200).json({
            success: true,
            data: {
                transformed_url: transformedUrl,
                original_public_id: publicId,
                transformation: { width, height, crop }
            }
        });
    } catch (error) {
        console.error('Resize image error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Convert file format
// @route   POST /api/uploads/convert/:publicId
// @access  Private
const convertFileFormat = async (req, res) => {
    try {
        const { publicId } = req.params;
        const { format } = req.body;

        if (!['jpg', 'png', 'webp', 'gif'].includes(format)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid format. Supported formats: jpg, png, webp, gif'
            });
        }

        // Check if user has access to this file
        const hasAccess = await checkFileAccess(publicId, req.user.id);
        if (!hasAccess) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to modify this file'
            });
        }

        // Generate new URL with format conversion
        const transformedUrl = cloudinary.url(publicId, {
            fetch_format: format,
            quality: 'auto'
        });

        res.status(200).json({
            success: true,
            data: {
                transformed_url: transformedUrl,
                original_public_id: publicId,
                format: format
            }
        });
    } catch (error) {
        console.error('Convert file format error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Optimize file
// @route   POST /api/uploads/optimize/:publicId
// @access  Private
const optimizeFile = async (req, res) => {
    try {
        const { publicId } = req.params;
        const { quality = 'auto' } = req.body;

        // Check if user has access to this file
        const hasAccess = await checkFileAccess(publicId, req.user.id);
        if (!hasAccess) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to modify this file'
            });
        }

        // Generate optimized URL
        const optimizedUrl = cloudinary.url(publicId, {
            quality: quality,
            fetch_format: 'auto'
        });

        res.status(200).json({
            success: true,
            data: {
                optimized_url: optimizedUrl,
                original_public_id: publicId,
                quality: quality
            }
        });
    } catch (error) {
        console.error('Optimize file error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// Helper function to check file access
const checkFileAccess = async (publicId, userId) => {
    const [user, product, course] = await Promise.all([
        User.findOne({ 'avatar.public_id': publicId }),
        Product.findOne({ 'images.public_id': publicId }),
        Course.findOne({ 'thumbnail.public_id': publicId })
    ]);

    if (user && user._id.toString() === userId) return true;
    if (product && product.seller.toString() === userId) return true;
    if (course && course.instructor.toString() === userId) return true;

    return false;
};

module.exports = {
    uploadFile,
    uploadMultipleFiles,
    deleteFile,
    getFileInfo,
    getUserFiles,
    generateUploadUrl,
    resizeImage,
    convertFileFormat,
    optimizeFile
};