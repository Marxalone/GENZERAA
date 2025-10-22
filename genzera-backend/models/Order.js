const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    orderNumber: {
        type: String,
        unique: true,
        required: true
    },
    customer: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    items: [{
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product'
        },
        course: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Course'
        },
        name: {
            type: String,
            required: true
        },
        price: {
            type: Number,
            required: true,
            min: 0
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
            default: 1
        },
        type: {
            type: String,
            enum: ['product', 'course'],
            required: true
        },
        digitalAccess: {
            type: Boolean,
            default: false
        }
    }],
    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },
    subtotal: {
        type: Number,
        required: true,
        min: 0
    },
    tax: {
        type: Number,
        default: 0,
        min: 0
    },
    shipping: {
        type: Number,
        default: 0,
        min: 0
    },
    discount: {
        type: Number,
        default: 0,
        min: 0
    },
    currency: {
        type: String,
        default: 'USD',
        uppercase: true
    },
    payment: {
        method: {
            type: String,
            enum: ['card', 'paypal', 'crypto', 'bank_transfer'],
            required: true
        },
        status: {
            type: String,
            enum: ['pending', 'processing', 'completed', 'failed', 'refunded'],
            default: 'pending'
        },
        transactionId: String,
        paymentDate: Date,
        paystackReference: String
    },
    shippingAddress: {
        firstName: String,
        lastName: String,
        email: String,
        phone: String,
        street: String,
        city: String,
        state: String,
        country: String,
        zipCode: String
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
        default: 'pending'
    },
    shippingInfo: {
        carrier: String,
        trackingNumber: String,
        estimatedDelivery: Date,
        shippedAt: Date,
        deliveredAt: Date
    },
    customerNotes: String,
    internalNotes: String,
    refund: {
        requested: {
            type: Boolean,
            default: false
        },
        reason: String,
        status: {
            type: String,
            enum: ['pending', 'approved', 'rejected', 'processed'],
            default: 'pending'
        },
        amount: Number,
        processedAt: Date
    },
    affiliate: {
        code: String,
        commission: Number
    },
    ipAddress: String,
    userAgent: String
}, {
    timestamps: true
});

// Indexes
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ customer: 1 });
orderSchema.index({ 'payment.status': 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'payment.paystackReference': 1 });

// Pre-save middleware to generate order number
orderSchema.pre('save', async function(next) {
    if (this.isNew && !this.orderNumber) {
        const count = await mongoose.model('Order').countDocuments();
        this.orderNumber = `ORD${Date.now()}${(count + 1).toString().padStart(6, '0')}`;
    }
    next();
});

// Virtual for order status timeline
orderSchema.virtual('timeline').get(function() {
    const timeline = [];
    
    if (this.createdAt) {
        timeline.push({
            event: 'Order Created',
            date: this.createdAt,
            status: 'pending'
        });
    }
    
    if (this.payment.paymentDate) {
        timeline.push({
            event: 'Payment Completed',
            date: this.payment.paymentDate,
            status: 'confirmed'
        });
    }
    
    if (this.shippingInfo.shippedAt) {
        timeline.push({
            event: 'Order Shipped',
            date: this.shippingInfo.shippedAt,
            status: 'shipped'
        });
    }
    
    if (this.shippingInfo.deliveredAt) {
        timeline.push({
            event: 'Order Delivered',
            date: this.shippingInfo.deliveredAt,
            status: 'delivered'
        });
    }
    
    if (this.refund.processedAt) {
        timeline.push({
            event: 'Refund Processed',
            date: this.refund.processedAt,
            status: 'refunded'
        });
    }
    
    return timeline.sort((a, b) => a.date - b.date);
});

// Method to calculate total items
orderSchema.methods.getTotalItems = function() {
    return this.items.reduce((total, item) => total + item.quantity, 0);
};

// Static method to get sales statistics
orderSchema.statics.getSalesStats = async function(startDate, endDate) {
    const matchStage = {};
    if (startDate || endDate) {
        matchStage.createdAt = {};
        if (startDate) matchStage.createdAt.$gte = new Date(startDate);
        if (endDate) matchStage.createdAt.$lte = new Date(endDate);
    }

    const stats = await this.aggregate([
        { $match: { ...matchStage, 'payment.status': 'completed' } },
        {
            $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                totalRevenue: { $sum: '$totalAmount' },
                averageOrderValue: { $avg: '$totalAmount' }
            }
        }
    ]);

    return stats[0] || { totalOrders: 0, totalRevenue: 0, averageOrderValue: 0 };
};

module.exports = mongoose.model('Order', orderSchema);