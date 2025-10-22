const mongoose = require('mongoose');

const newsletterSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
        validate: {
            validator: function(email) {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
            },
            message: 'Please provide a valid email'
        }
    },
    isActive: {
        type: Boolean,
        default: true
    },
    subscribedAt: {
        type: Date,
        default: Date.now
    },
    unsubscribedAt: Date,
    unsubscribeReason: String,
    preferences: {
        productUpdates: {
            type: Boolean,
            default: true
        },
        courseUpdates: {
            type: Boolean,
            default: true
        },
        promotions: {
            type: Boolean,
            default: false
        },
        newsletter: {
            type: Boolean,
            default: true
        }
    },
    source: {
        type: String,
        enum: ['website', 'registration', 'api', 'import'],
        default: 'website'
    },
    confirmation: {
        isConfirmed: {
            type: Boolean,
            default: false
        },
        confirmedAt: Date,
        token: String,
        tokenExpires: Date
    },
    metadata: {
        ipAddress: String,
        userAgent: String,
        location: String
    }
}, {
    timestamps: true
});

// Indexes
newsletterSchema.index({ email: 1 });
newsletterSchema.index({ isActive: 1 });
newsletterSchema.index({ subscribedAt: -1 });
newsletterSchema.index({ 'confirmation.token': 1 });
newsletterSchema.index({ 'confirmation.tokenExpires': 1 });

// Pre-save middleware to handle unsubscription
newsletterSchema.pre('save', function(next) {
    if (this.isModified('isActive') && !this.isActive && this.isNew) {
        this.unsubscribedAt = new Date();
    }
    next();
});

// Method to generate confirmation token
newsletterSchema.methods.generateConfirmationToken = function() {
    const crypto = require('crypto');
    this.confirmation.token = crypto.randomBytes(20).toString('hex');
    this.confirmation.tokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
    return this.confirmation.token;
};

// Static method to get subscription stats
newsletterSchema.statics.getStats = function() {
    return this.aggregate([
        {
            $group: {
                _id: null,
                totalSubscribers: { $sum: 1 },
                activeSubscribers: {
                    $sum: { $cond: [{ $eq: ['$isActive', true] }, 1, 0] }
                },
                confirmedSubscribers: {
                    $sum: { $cond: [{ $eq: ['$confirmation.isConfirmed', true] }, 1, 0] }
                }
            }
        }
    ]);
};

module.exports = mongoose.model('Newsletter', newsletterSchema);