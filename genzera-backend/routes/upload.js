// routes/uploads.js
const express = require('express');
const router = express.Router();
const {
    uploadFile,
    uploadMultipleFiles,
    deleteFile,
    getFileInfo,
    getUserFiles,
    generateUploadUrl,
    resizeImage,
    convertFileFormat,
    optimizeFile
} = require('../controllers/uploadController');
const { protect, authorize } = require('../middleware/auth');
const {
    uploadAvatar,
    uploadProductImage,
    uploadCourseThumbnail,
    uploadCourseVideo,
    uploadDocument,
    handleUploadError
} = require('../middleware/upload');

// All upload routes are protected
router.use(protect);

// Single file upload routes
router.route('/avatar')
    .post(uploadAvatar.single('file'), uploadFile, handleUploadError);

router.route('/product-image')
    .post(uploadProductImage.single('file'), uploadFile, handleUploadError);

router.route('/course-thumbnail')
    .post(uploadCourseThumbnail.single('file'), uploadFile, handleUploadError);

router.route('/course-video')
    .post(uploadCourseVideo.single('file'), uploadFile, handleUploadError);

router.route('/document')
    .post(uploadDocument.single('file'), uploadFile, handleUploadError);

// Multiple files upload
router.route('/multiple')
    .post(uploadProductImage.array('files', 10), uploadMultipleFiles, handleUploadError);

// File management
router.route('/files')
    .get(getUserFiles);

router.route('/:publicId')
    .get(getFileInfo)
    .delete(deleteFile);

// File processing
router.route('/resize/:publicId')
    .post(resizeImage);

router.route('/convert/:publicId')
    .post(convertFileFormat);

router.route('/optimize/:publicId')
    .post(optimizeFile);

// Generate upload URL for direct client-side uploads
router.route('/generate-upload-url')
    .post(generateUploadUrl);

module.exports = router;