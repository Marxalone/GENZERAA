const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Product name is required'],
        trim: true,
        maxlength: [100, 'Product name cannot exceed 100 characters']
    },
    description: {
        type: String,
        required: [true, 'Product description is required'],
        maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    brand: {
        type: String,
        required: [true, 'Brand is required'],
        trim: true
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: ['electronics', 'accessories', 'software', 'courses', 'gaming', 'smart-home', 'other']
    },
    price: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative']
    },
    originalPrice: {
        type: Number,
        min: [0, 'Original price cannot be negative']
    },
    discount: {
        type: Number,
        min: [0, 'Discount cannot be negative'],
        max: [100, 'Discount cannot exceed 100%']
    },
    images: [{
        url: String,
        public_id: String,
        alt: String
    }],
    specifications: [{
        name: String,
        value: String
    }],
    colors: [{
        name: String,
        value: String,
        available: {
            type: Boolean,
            default: true
        }
    }],
    stock: {
        type: Number,
        required: true,
        min: [0, 'Stock cannot be negative'],
        default: 0
    },
    sku: {
        type: String,
        unique: true,
        sparse: true
    },
    seller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    rating: {
        average: {
            type: Number,
            default: 0,
            min: 0,
            max: 5
        },
        count: {
            type: Number,
            default: 0
        },
        reviews: [{
            user: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'User'
            },
            rating: {
                type: Number,
                required: true,
                min: 1,
                max: 5
            },
            comment: {
                type: String,
                maxlength: [500, 'Review cannot exceed 500 characters']
            },
            createdAt: {
                type: Date,
                default: Date.now
            }
        }]
    },
    tags: [String],
    isActive: {
        type: Boolean,
        default: true
    },
    isFeatured: {
        type: Boolean,
        default: false
    },
    isNew: {
        type: Boolean,
        default: true
    },
    sales: {
        type: Number,
        default: 0
    },
    views: {
        type: Number,
        default: 0
    },
    shipping: {
        weight: Number,
        dimensions: {
            length: Number,
            width: Number,
            height: Number
        },
        freeShipping: {
            type: Boolean,
            default: false
        }
    },
    warranty: {
        type: String,
        enum: ['none', '30-days', '60-days', '90-days', '1-year', 'lifetime']
    },
    digitalProduct: {
        isDigital: {
            type: Boolean,
            default: false
        },
        downloadLink: String,
        fileSize: String
    }
}, {
    timestamps: true
});

// Indexes
productSchema.index({ name: 'text', description: 'text', brand: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ price: 1 });
productSchema.index({ 'rating.average': -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ seller: 1 });

// Virtual for discounted price
productSchema.virtual('discountedPrice').get(function() {
    if (this.discount && this.discount > 0) {
        return this.price * (1 - this.discount / 100);
    }
    return this.price;
});

// Update average rating method
productSchema.methods.updateRating = function() {
    if (this.rating.reviews.length === 0) {
        this.rating.average = 0;
        this.rating.count = 0;
        return;
    }

    const total = this.rating.reviews.reduce((sum, review) => sum + review.rating, 0);
    this.rating.average = total / this.rating.reviews.length;
    this.rating.count = this.rating.reviews.length;
};

// Update average rating before saving
productSchema.pre('save', function(next) {
    if (this.isModified('rating.reviews')) {
        this.updateRating();
    }
    next();
});

module.exports = mongoose.model('Product', productSchema);