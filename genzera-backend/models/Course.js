const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Course title is required'],
        trim: true,
        maxlength: [100, 'Title cannot exceed 100 characters']
    },
    subtitle: {
        type: String,
        maxlength: [200, 'Subtitle cannot exceed 200 characters']
    },
    description: {
        type: String,
        required: [true, 'Course description is required'],
        maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    fullDescription: {
        type: String,
        maxlength: [5000, 'Full description cannot exceed 5000 characters']
    },
    instructor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: ['programming', 'design', 'ai', 'business', 'marketing', 'lifestyle', 'other']
    },
    level: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'all-levels'],
        default: 'all-levels'
    },
    price: {
        type: Number,
        required: true,
        min: [0, 'Price cannot be negative'],
        default: 0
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
    thumbnail: {
        url: String,
        public_id: String
    },
    previewVideo: {
        url: String,
        public_id: String
    },
    content: [{
        sectionTitle: {
            type: String,
            required: true
        },
        lectures: [{
            title: {
                type: String,
                required: true
            },
            description: String,
            videoUrl: String,
            videoPublicId: String,
            duration: Number, // in minutes
            resources: [{
                name: String,
                url: String,
                type: String
            }],
            isPreview: {
                type: Boolean,
                default: false
            }
        }]
    }],
    requirements: [String],
    learningOutcomes: [String],
    targetAudience: [String],
    language: {
        type: String,
        default: 'English'
    },
    duration: {
        total: {
            type: Number,
            default: 0
        }, // in minutes
        weeks: Number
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
    students: {
        enrolled: {
            type: Number,
            default: 0
        },
        completed: {
            type: Number,
            default: 0
        }
    },
    isPublished: {
        type: Boolean,
        default: false
    },
    isApproved: {
        type: Boolean,
        default: false
    },
    isFeatured: {
        type: Boolean,
        default: false
    },
    isLive: {
        type: Boolean,
        default: false
    },
    liveSessions: [{
        title: String,
        description: String,
        schedule: Date,
        duration: Number,
        maxParticipants: Number,
        discordLink: String,
        recordingUrl: String,
        status: {
            type: String,
            enum: ['scheduled', 'live', 'completed', 'cancelled'],
            default: 'scheduled'
        }
    }],
    telegramLink: String,
    tags: [String],
    certificate: {
        included: {
            type: Boolean,
            default: false
        },
        requirements: {
            completion: {
                type: Boolean,
                default: true
            },
            minScore: Number
        }
    },
    sales: {
        type: Number,
        default: 0
    },
    revenue: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true
});

// Indexes
courseSchema.index({ title: 'text', description: 'text' });
courseSchema.index({ category: 1 });
courseSchema.index({ price: 1 });
courseSchema.index({ 'rating.average': -1 });
courseSchema.index({ instructor: 1 });
courseSchema.index({ isPublished: 1 });
courseSchema.index({ createdAt: -1 });

// Virtual for discounted price
courseSchema.virtual('discountedPrice').get(function() {
    if (this.discount && this.discount > 0) {
        return this.price * (1 - this.discount / 100);
    }
    return this.price;
});

// Virtual for total lectures
courseSchema.virtual('totalLectures').get(function() {
    return this.content.reduce((total, section) => total + section.lectures.length, 0);
});

// Update average rating method
courseSchema.methods.updateRating = function() {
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
courseSchema.pre('save', function(next) {
    if (this.isModified('rating.reviews')) {
        this.updateRating();
    }
    
    // Calculate total duration
    if (this.isModified('content')) {
        this.duration.total = this.content.reduce((total, section) => {
            return total + section.lectures.reduce((sectionTotal, lecture) => {
                return sectionTotal + (lecture.duration || 0);
            }, 0);
        }, 0);
    }
    
    next();
});

module.exports = mongoose.model('Course', courseSchema);