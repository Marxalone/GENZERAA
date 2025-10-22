const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: [
            'order_confirm',
            'order_shipped',
            'order_delivered',
            'course_enrolled',
            'course_completed',
            'live_session',
            'new_message',
            'promotion',
            'system',
            'achievement',
            'review_request'
        ]
    },
    title: {
        type: String,
        required: true,
        maxlength: [100, 'Title cannot exceed 100 characters']
    },
    message: {
        type: String,
        required: true,
        maxlength: [500, 'Message cannot exceed 500 characters']
    },
    data: {
        orderId: mongoose.Schema.Types.ObjectId,
        courseId: mongoose.Schema.Types.ObjectId,
        productId: mongoose.Schema.Types.ObjectId,
        sessionId: mongoose.Schema.Types.ObjectId,
        achievementId: String,
        url: String
    },
    isRead: {
        type: Boolean,
        default: false
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high', 'urgent'],
        default: 'medium'
    },
    expiresAt: Date,
    sentVia: [{
        channel: {
            type: String,
            enum: ['in_app', 'email', 'push', 'sms', 'telegram']
        },
        sentAt: Date,
        status: {
            type: String,
            enum: ['pending', 'sent', 'failed', 'delivered'],
            default: 'pending'
        },
        error: String
    }]
}, {
    timestamps: true
});

// Indexes
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ isRead: 1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
notificationSchema.index({ 'sentVia.channel': 1, 'sentVia.status': 1 });

// Pre-save middleware to set expiration
notificationSchema.pre('save', function(next) {
    if (!this.expiresAt) {
        // Default expiration: 30 days for most notifications
        const defaultExpiration = new Date();
        defaultExpiration.setDate(defaultExpiration.getDate() + 30);
        this.expiresAt = defaultExpiration;
    }
    next();
});

// Method to mark as read
notificationSchema.methods.markAsRead = function() {
    this.isRead = true;
    return this.save();
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = function(userId) {
    return this.countDocuments({ user: userId, isRead: false });
};

// Static method to create bulk notifications
notificationSchema.statics.createBulk = async function(notifications) {
    return this.insertMany(notifications);
};

module.exports = mongoose.model('Notification', notificationSchema);