// routes/courses.js
const express = require('express');
const router = express.Router();
const {
    getCourses,
    getCourse,
    createCourse,
    updateCourse,
    deleteCourse,
    getCoursesByCategory,
    getInstructorCourses,
    searchCourses,
    addCourseContent,
    updateCourseContent,
    deleteCourseContent,
    addCourseReview,
    getCourseReviews,
    toggleCoursePublish,
    toggleCourseApproval,
    addLiveSession,
    updateLiveSession,
    deleteLiveSession,
    getLiveSessions,
    enrollInCourse,
    getCourseProgress,
    updateCourseProgress
} = require('../controllers/courseController');
const { protect, authorize } = require('../middleware/auth');
const { uploadCourseThumbnail, uploadCourseVideo, handleUploadError } = require('../middleware/upload');

// Public routes
router.route('/')
    .get(getCourses);

router.route('/search')
    .get(searchCourses);

router.route('/category/:category')
    .get(getCoursesByCategory);

router.route('/:id')
    .get(getCourse);

router.route('/:id/reviews')
    .get(getCourseReviews);

router.route('/:id/live-sessions')
    .get(getLiveSessions);

// Protected routes
router.route('/')
    .post(protect, authorize('seller', 'admin'), uploadCourseThumbnail.single('thumbnail'), createCourse, handleUploadError);

router.route('/instructor/my-courses')
    .get(protect, authorize('seller', 'admin'), getInstructorCourses);

router.route('/:id')
    .put(protect, authorize('seller', 'admin'), updateCourse)
    .delete(protect, authorize('seller', 'admin'), deleteCourse);

router.route('/:id/content')
    .post(protect, authorize('seller', 'admin'), uploadCourseVideo.single('video'), addCourseContent, handleUploadError)
    .put(protect, authorize('seller', 'admin'), updateCourseContent);

router.route('/:id/content/:contentId')
    .delete(protect, authorize('seller', 'admin'), deleteCourseContent);

router.route('/:id/reviews')
    .post(protect, addCourseReview);

router.route('/:id/publish')
    .put(protect, authorize('seller', 'admin'), toggleCoursePublish);

router.route('/:id/approval')
    .put(protect, authorize('admin'), toggleCourseApproval);

router.route('/:id/live-sessions')
    .post(protect, authorize('seller', 'admin'), addLiveSession);

router.route('/:id/live-sessions/:sessionId')
    .put(protect, authorize('seller', 'admin'), updateLiveSession)
    .delete(protect, authorize('seller', 'admin'), deleteLiveSession);

router.route('/:id/enroll')
    .post(protect, enrollInCourse);

router.route('/:id/progress')
    .get(protect, getCourseProgress)
    .put(protect, updateCourseProgress);

module.exports = router;