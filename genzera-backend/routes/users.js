// routes/users.js
const express = require('express');
const userController = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { uploadAvatar: uploadAvatarMiddleware } = require('../middleware/upload');
const { validateUserUpdate, validatePasswordChange } = require('../middleware/validation');

const router = express.Router();

// All routes are protected
router.use(protect);

router.route('/me')
    .get(userController.getUserProfile);

router.route('/profile')
    .put(validateUserUpdate, userController.updateUserProfile);

router.route('/avatar')
    .post(uploadAvatarMiddleware.single('avatar'), userController.uploadUserAvatar);

router.route('/password')
    .put(validatePasswordChange, userController.changePassword);

router.route('/notifications/preferences')
    .put(userController.updateNotificationPreferences);

router.route('/privacy')
    .put(userController.updatePrivacySettings);

router.route('/orders')
    .get(userController.getUserOrders);

router.route('/notifications')
    .get(userController.getNotifications);

router.route('/notifications/read-all')
    .put(userController.markAllNotificationsAsRead);

router.route('/notifications/:id/read')
    .put(userController.markNotificationAsRead);

router.route('/upgrade-seller')
    .post(userController.upgradeToSeller);

router.route('/account')
    .delete(userController.deleteAccount);

router.route('/export-data')
    .get(userController.exportUserData);

module.exports = router;