// controllers/notificationController.js
const Notification = require('../models/Notification');
const User = require('../models/User');

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;
        const { type, unreadOnly } = req.query;

        let query = { user: req.user.id };

        if (unreadOnly === 'true') {
            query.isRead = false;
        }

        if (type) {
            query.type = type;
        }

        const notifications = await Notification.find(query)
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Notification.countDocuments(query);

        res.status(200).json({
            success: true,
            notifications,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            total
        });
    } catch (error) {
        console.error('Get notifications error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get single notification
// @route   GET /api/notifications/:id
// @access  Private
const getNotification = async (req, res) => {
    try {
        const notification = await Notification.findOne({
            _id: req.params.id,
            user: req.user.id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        // Mark as read when retrieved
        if (!notification.isRead) {
            notification.isRead = true;
            await notification.save();
        }

        res.status(200).json({
            success: true,
            notification
        });
    } catch (error) {
        console.error('Get notification error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id
// @access  Private
const markAsRead = async (req, res) => {
    try {
        const notification = await Notification.findOne({
            _id: req.params.id,
            user: req.user.id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        notification.isRead = true;
        await notification.save();

        res.status(200).json({
            success: true,
            message: 'Notification marked as read'
        });
    } catch (error) {
        console.error('Mark as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
const markAllAsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            { user: req.user.id, isRead: false },
            { isRead: true }
        );

        res.status(200).json({
            success: true,
            message: 'All notifications marked as read'
        });
    } catch (error) {
        console.error('Mark all as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Delete notification
// @route   DELETE /api/notifications/:id
// @access  Private
const deleteNotification = async (req, res) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            user: req.user.id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Notification deleted'
        });
    } catch (error) {
        console.error('Delete notification error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get unread notifications count
// @route   GET /api/notifications/unread-count
// @access  Private
const getUnreadCount = async (req, res) => {
    try {
        const count = await Notification.countDocuments({
            user: req.user.id,
            isRead: false
        });

        res.status(200).json({
            success: true,
            unreadCount: count
        });
    } catch (error) {
        console.error('Get unread count error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Create notification
// @route   POST /api/notifications
// @access  Private
const createNotification = async (req, res) => {
    try {
        const { title, message, type = 'system', priority = 'medium', metadata } = req.body;

        const notification = await Notification.create({
            user: req.user.id,
            title,
            message,
            type,
            priority,
            metadata
        });

        res.status(201).json({
            success: true,
            notification
        });
    } catch (error) {
        console.error('Create notification error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Send bulk notifications
// @route   POST /api/notifications/admin/bulk
// @access  Private (Admin)
const sendBulkNotifications = async (req, res) => {
    try {
        const { title, message, type = 'system', priority = 'medium', userGroups, metadata } = req.body;

        let usersQuery = {};
        if (userGroups && userGroups.length > 0) {
            usersQuery.role = { $in: userGroups };
        }

        const users = await User.find(usersQuery).select('_id');

        const notifications = users.map(user => ({
            user: user._id,
            title,
            message,
            type,
            priority,
            metadata,
            isBulk: true
        }));

        await Notification.insertMany(notifications);

        res.status(200).json({
            success: true,
            message: `Notification sent to ${users.length} users`,
            sentCount: users.length
        });
    } catch (error) {
        console.error('Send bulk notifications error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get notification preferences
// @route   GET /api/notifications/preferences
// @access  Private
const getNotificationPreferences = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('notificationPreferences');

        res.status(200).json({
            success: true,
            preferences: user.notificationPreferences || {
                email: true,
                push: true,
                sms: false,
                newsletter: true,
                courseUpdates: true,
                liveSessions: true,
                promotions: false
            }
        });
    } catch (error) {
        console.error('Get notification preferences error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update notification preferences
// @route   PUT /api/notifications/preferences
// @access  Private
const updateNotificationPreferences = async (req, res) => {
    try {
        const { preferences } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { notificationPreferences: preferences },
            { new: true }
        ).select('notificationPreferences');

        res.status(200).json({
            success: true,
            preferences: user.notificationPreferences
        });
    } catch (error) {
        console.error('Update notification preferences error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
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
};