// routes/notifications.js
const express = require('express');
const router = express.Router();
const {
    getNotifications,
    getNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getUnreadCount,
    createNotification,
    sendBulkNotifications,
    getNotificationPreferences,
    updateNotificationPreferences
} = require('../controllers/notificationController');
const { protect, authorize } = require('../middleware/auth');

// User notification routes
router.route('/')
    .get(protect, getNotifications)
    .post(protect, createNotification);

router.route('/unread-count')
    .get(protect, getUnreadCount);

router.route('/preferences')
    .get(protect, getNotificationPreferences)
    .put(protect, updateNotificationPreferences);

router.route('/read-all')
    .put(protect, markAllAsRead);

router.route('/:id')
    .get(protect, getNotification)
    .put(protect, markAsRead)
    .delete(protect, deleteNotification);

// Admin routes for bulk notifications
router.route('/admin/bulk')
    .post(protect, authorize('admin'), sendBulkNotifications);

module.exports = router;