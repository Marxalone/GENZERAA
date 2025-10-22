// controllers/courseController.js
const Course = require('../models/Course');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { deleteFromCloudinary } = require('../middleware/upload');

// @desc    Get all courses
// @route   GET /api/courses
// @access  Public
const getCourses = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;
        const { status = 'published' } = req.query;

        // Build query
        let query = { status: 'published', isApproved: true };
        if (req.user?.role === 'admin' || req.user?.role === 'seller') {
            if (status === 'all') {
                query = {};
            } else if (status) {
                query.status = status;
            }
        }

        // Filter by price
        if (req.query.price === 'free') {
            query.price = 0;
        } else if (req.query.price === 'paid') {
            query.price = { $gt: 0 };
        }

        // Filter by level
        if (req.query.level) {
            query.level = req.query.level;
        }

        // Sort options
        let sort = {};
        switch (req.query.sort) {
            case 'price_asc':
                sort = { price: 1 };
                break;
            case 'price_desc':
                sort = { price: -1 };
                break;
            case 'rating':
                sort = { rating: -1 };
                break;
            case 'students':
                sort = { enrolledStudents: -1 };
                break;
            case 'newest':
                sort = { createdAt: -1 };
                break;
            default:
                sort = { createdAt: -1 };
        }

        const courses = await Course.find(query)
            .populate('instructor', 'firstName lastName avatar rating')
            .populate('category', 'name')
            .sort(sort)
            .limit(limit)
            .skip(skip);

        const total = await Course.countDocuments(query);

        res.status(200).json({
            success: true,
            count: courses.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            courses
        });
    } catch (error) {
        console.error('Get courses error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get single course
// @route   GET /api/courses/:id
// @access  Public
const getCourse = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id)
            .populate('instructor', 'firstName lastName avatar rating bio')
            .populate('category', 'name')
            .populate('reviews')
            .populate('content.video');

        if (!course || (course.status !== 'published' && (!req.user || (req.user.role !== 'admin' && req.user.id !== course.instructor._id.toString())))) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Increment view count
        course.views += 1;
        await course.save();

        res.status(200).json({
            success: true,
            course
        });
    } catch (error) {
        console.error('Get course error:', error);
        if (error.name === 'CastError') {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Create new course
// @route   POST /api/courses
// @access  Private (Seller, Admin)
const createCourse = async (req, res) => {
    try {
        const {
            title,
            description,
            price,
            category,
            level,
            duration,
            tags,
            requirements,
            whatYouWillLearn
        } = req.body;

        // Handle uploaded thumbnail
        const thumbnail = req.file ? {
            url: req.file.path,
            public_id: req.file.filename
        } : null;

        const course = await Course.create({
            title,
            description,
            price,
            category,
            level,
            duration,
            tags: tags ? JSON.parse(tags) : [],
            requirements: requirements ? JSON.parse(requirements) : [],
            whatYouWillLearn: whatYouWillLearn ? JSON.parse(whatYouWillLearn) : [],
            thumbnail,
            instructor: req.user.id
        });

        await course.populate('instructor', 'firstName lastName');
        await course.populate('category', 'name');

        res.status(201).json({
            success: true,
            course
        });
    } catch (error) {
        console.error('Create course error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Update course
// @route   PUT /api/courses/:id
// @access  Private (Seller, Admin)
const updateCourse = async (req, res) => {
    try {
        let course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check ownership (unless admin)
        if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this course'
            });
        }

        // Handle thumbnail update if new thumbnail is uploaded
        if (req.file) {
            // Delete old thumbnail from Cloudinary if exists
            if (course.thumbnail && course.thumbnail.public_id) {
                await deleteFromCloudinary(course.thumbnail.public_id);
            }
            req.body.thumbnail = {
                url: req.file.path,
                public_id: req.file.filename
            };
        }

        course = await Course.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        ).populate('instructor', 'firstName lastName').populate('category', 'name');

        res.status(200).json({
            success: true,
            course
        });
    } catch (error) {
        console.error('Update course error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Delete course
// @route   DELETE /api/courses/:id
// @access  Private (Seller, Admin)
const deleteCourse = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check ownership (unless admin)
        if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this course'
            });
        }

        // Delete thumbnail from Cloudinary if exists
        if (course.thumbnail && course.thumbnail.public_id) {
            await deleteFromCloudinary(course.thumbnail.public_id);
        }

        await Course.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Course deleted successfully'
        });
    } catch (error) {
        console.error('Delete course error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get courses by category
// @route   GET /api/courses/category/:category
// @access  Public
const getCoursesByCategory = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;

        const category = await Category.findOne({
            $or: [
                { name: new RegExp(req.params.category, 'i') },
                { slug: new RegExp(req.params.category, 'i') }
            ]
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        const query = {
            category: category._id,
            status: 'published',
            isApproved: true
        };

        const courses = await Course.find(query)
            .populate('instructor', 'firstName lastName avatar')
            .populate('category', 'name')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Course.countDocuments(query);

        res.status(200).json({
            success: true,
            category: category.name,
            count: courses.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            courses
        });
    } catch (error) {
        console.error('Get courses by category error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get instructor courses
// @route   GET /api/courses/instructor/my-courses
// @access  Private (Seller, Admin)
const getInstructorCourses = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;
        const { status } = req.query;

        let query = { instructor: req.user.id };
        if (status && status !== 'all') {
            query.status = status;
        }

        const courses = await Course.find(query)
            .populate('category', 'name')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Course.countDocuments(query);

        res.status(200).json({
            success: true,
            count: courses.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            courses
        });
    } catch (error) {
        console.error('Get instructor courses error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Search courses
// @route   GET /api/courses/search
// @access  Public
const searchCourses = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;
        const { q } = req.query;

        if (!q) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required'
            });
        }

        const query = {
            $and: [
                { status: 'published', isApproved: true },
                {
                    $or: [
                        { title: { $regex: q, $options: 'i' } },
                        { description: { $regex: q, $options: 'i' } },
                        { tags: { $in: [new RegExp(q, 'i')] } }
                    ]
                }
            ]
        };

        const courses = await Course.find(query)
            .populate('instructor', 'firstName lastName avatar')
            .populate('category', 'name')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Course.countDocuments(query);

        res.status(200).json({
            success: true,
            query: q,
            count: courses.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            courses
        });
    } catch (error) {
        console.error('Search courses error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Add course content
// @route   POST /api/courses/:id/content
// @access  Private (Seller, Admin)
const addCourseContent = async (req, res) => {
    try {
        const { title, description, duration, isFree = false } = req.body;
        const courseId = req.params.id;

        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check ownership (unless admin)
        if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to add content to this course'
            });
        }

        // Handle uploaded video
        const video = req.file ? {
            url: req.file.path,
            public_id: req.file.filename,
            duration: parseInt(duration) || 0
        } : null;

        const content = {
            title,
            description,
            video,
            isFree: Boolean(isFree),
            order: course.content.length + 1
        };

        course.content.push(content);
        await course.save();

        res.status(201).json({
            success: true,
            content: course.content[course.content.length - 1]
        });
    } catch (error) {
        console.error('Add course content error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Update course content
// @route   PUT /api/courses/:id/content
// @access  Private (Seller, Admin)
const updateCourseContent = async (req, res) => {
    try {
        const { contentId, title, description, isFree } = req.body;
        const courseId = req.params.id;

        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check ownership (unless admin)
        if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update content of this course'
            });
        }

        const content = course.content.id(contentId);
        if (!content) {
            return res.status(404).json({
                success: false,
                message: 'Content not found'
            });
        }

        if (title) content.title = title;
        if (description) content.description = description;
        if (isFree !== undefined) content.isFree = isFree;

        await course.save();

        res.status(200).json({
            success: true,
            content
        });
    } catch (error) {
        console.error('Update course content error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Delete course content
// @route   DELETE /api/courses/:id/content/:contentId
// @access  Private (Seller, Admin)
const deleteCourseContent = async (req, res) => {
    try {
        const { contentId } = req.params;
        const courseId = req.params.id;

        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check ownership (unless admin)
        if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete content from this course'
            });
        }

        const content = course.content.id(contentId);
        if (!content) {
            return res.status(404).json({
                success: false,
                message: 'Content not found'
            });
        }

        // Delete video from Cloudinary if exists
        if (content.video && content.video.public_id) {
            await deleteFromCloudinary(content.video.public_id);
        }

        course.content.pull(contentId);
        await course.save();

        res.status(200).json({
            success: true,
            message: 'Content deleted successfully'
        });
    } catch (error) {
        console.error('Delete course content error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Add course review
// @route   POST /api/courses/:id/reviews
// @access  Private
const addCourseReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const courseId = req.params.id;

        // Check if course exists and is published
        const course = await Course.findById(courseId);
        if (!course || course.status !== 'published') {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check if user is enrolled in the course
        const user = await User.findById(req.user.id);
        const isEnrolled = user.enrolledCourses.some(enrolledCourse => 
            enrolledCourse.course.toString() === courseId
        );

        if (!isEnrolled) {
            return res.status(403).json({
                success: false,
                message: 'You must be enrolled in the course to review it'
            });
        }

        // Check if user already reviewed this course
        const existingReview = await Review.findOne({
            course: courseId,
            user: req.user.id
        });

        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: 'You have already reviewed this course'
            });
        }

        // Create review
        const review = await Review.create({
            course: courseId,
            user: req.user.id,
            rating,
            comment
        });

        await review.populate('user', 'firstName lastName avatar');

        // Update course rating
        const reviews = await Review.find({ course: courseId });
        const averageRating = reviews.reduce((acc, rev) => acc + rev.rating, 0) / reviews.length;

        course.rating = averageRating;
        course.reviewCount = reviews.length;
        await course.save();

        res.status(201).json({
            success: true,
            review
        });
    } catch (error) {
        console.error('Add course review error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get course reviews
// @route   GET /api/courses/:id/reviews
// @access  Public
const getCourseReviews = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const reviews = await Review.find({ course: req.params.id })
            .populate('user', 'firstName lastName avatar')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Review.countDocuments({ course: req.params.id });

        res.status(200).json({
            success: true,
            count: reviews.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            reviews
        });
    } catch (error) {
        console.error('Get course reviews error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Toggle course publish status
// @route   PUT /api/courses/:id/publish
// @access  Private (Seller, Admin)
const toggleCoursePublish = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check ownership (unless admin)
        if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this course'
            });
        }

        course.status = course.status === 'published' ? 'draft' : 'published';
        await course.save();

        res.status(200).json({
            success: true,
            message: `Course ${course.status === 'published' ? 'published' : 'unpublished'}`,
            course
        });
    } catch (error) {
        console.error('Toggle course publish error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Toggle course approval
// @route   PUT /api/courses/:id/approval
// @access  Private (Admin)
const toggleCourseApproval = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        course.isApproved = !course.isApproved;
        await course.save();

        // Send notification to instructor
        await Notification.create({
            user: course.instructor,
            type: 'system',
            title: 'Course Approval Status',
            message: `Your course "${course.title}" has been ${course.isApproved ? 'approved' : 'rejected'} by the admin.`,
            priority: 'high'
        });

        res.status(200).json({
            success: true,
            message: `Course ${course.isApproved ? 'approved' : 'rejected'}`,
            course
        });
    } catch (error) {
        console.error('Toggle course approval error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Add live session
// @route   POST /api/courses/:id/live-sessions
// @access  Private (Seller, Admin)
const addLiveSession = async (req, res) => {
    try {
        const { title, description, startTime, duration, meetingUrl } = req.body;
        const courseId = req.params.id;

        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check ownership (unless admin)
        if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to add live sessions to this course'
            });
        }

        const liveSession = {
            title,
            description,
            startTime: new Date(startTime),
            duration: parseInt(duration),
            meetingUrl,
            instructor: req.user.id
        };

        course.liveSessions.push(liveSession);
        await course.save();

        // Notify enrolled students
        const enrolledStudents = await User.find({
            'enrolledCourses.course': courseId
        });

        for (const student of enrolledStudents) {
            await Notification.create({
                user: student._id,
                type: 'live_session',
                title: 'New Live Session Scheduled',
                message: `A new live session "${title}" has been scheduled for course "${course.title}".`,
                priority: 'medium',
                metadata: {
                    courseId: course._id,
                    sessionId: course.liveSessions[course.liveSessions.length - 1]._id
                }
            });
        }

        res.status(201).json({
            success: true,
            liveSession: course.liveSessions[course.liveSessions.length - 1]
        });
    } catch (error) {
        console.error('Add live session error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Update live session
// @route   PUT /api/courses/:id/live-sessions/:sessionId
// @access  Private (Seller, Admin)
const updateLiveSession = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const courseId = req.params.id;
        const updates = req.body;

        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check ownership (unless admin)
        if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update live sessions of this course'
            });
        }

        const session = course.liveSessions.id(sessionId);
        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Live session not found'
            });
        }

        Object.assign(session, updates);
        await course.save();

        res.status(200).json({
            success: true,
            liveSession: session
        });
    } catch (error) {
        console.error('Update live session error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Delete live session
// @route   DELETE /api/courses/:id/live-sessions/:sessionId
// @access  Private (Seller, Admin)
const deleteLiveSession = async (req, res) => {
    try {
        const { sessionId } = req.params;
        const courseId = req.params.id;

        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Check ownership (unless admin)
        if (course.instructor.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete live sessions from this course'
            });
        }

        const session = course.liveSessions.id(sessionId);
        if (!session) {
            return res.status(404).json({
                success: false,
                message: 'Live session not found'
            });
        }

        course.liveSessions.pull(sessionId);
        await course.save();

        res.status(200).json({
            success: true,
            message: 'Live session deleted successfully'
        });
    } catch (error) {
        console.error('Delete live session error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get live sessions
// @route   GET /api/courses/:id/live-sessions
// @access  Public
const getLiveSessions = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id)
            .select('liveSessions')
            .populate('liveSessions.instructor', 'firstName lastName avatar');

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found'
            });
        }

        // Filter out past sessions if not requested
        const { includePast = 'false' } = req.query;
        let liveSessions = course.liveSessions;

        if (includePast === 'false') {
            liveSessions = liveSessions.filter(session => 
                new Date(session.startTime) > new Date()
            );
        }

        res.status(200).json({
            success: true,
            liveSessions
        });
    } catch (error) {
        console.error('Get live sessions error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Enroll in course
// @route   POST /api/courses/:id/enroll
// @access  Private
const enrollInCourse = async (req, res) => {
    try {
        const courseId = req.params.id;

        const course = await Course.findById(courseId);
        if (!course || course.status !== 'published' || !course.isApproved) {
            return res.status(404).json({
                success: false,
                message: 'Course not available for enrollment'
            });
        }

        const user = await User.findById(req.user.id);

        // Check if already enrolled
        if (user.enrolledCourses.some(enrolledCourse => 
            enrolledCourse.course.toString() === courseId
        )) {
            return res.status(400).json({
                success: false,
                message: 'Already enrolled in this course'
            });
        }

        // Handle payment for paid courses (simplified)
        if (course.price > 0) {
            // In a real application, you would integrate with a payment gateway here
            // For now, we'll just simulate successful payment
            // You should implement proper payment processing
        }

        // Add to enrolled courses
        user.enrolledCourses.push({
            course: courseId,
            enrolledAt: new Date()
        });

        await user.save();

        // Update course enrollment count
        course.enrolledStudents += 1;
        await course.save();

        // Create notification
        await Notification.create({
            user: req.user.id,
            type: 'enrollment',
            title: 'Course Enrollment',
            message: `You have successfully enrolled in "${course.title}".`,
            priority: 'high',
            metadata: {
                courseId: course._id
            }
        });

        res.status(200).json({
            success: true,
            message: 'Successfully enrolled in the course'
        });
    } catch (error) {
        console.error('Enroll in course error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get course progress
// @route   GET /api/courses/:id/progress
// @access  Private
const getCourseProgress = async (req, res) => {
    try {
        const courseId = req.params.id;

        const user = await User.findById(req.user.id);
        const enrolledCourse = user.enrolledCourses.find(
            ec => ec.course.toString() === courseId
        );

        if (!enrolledCourse) {
            return res.status(404).json({
                success: false,
                message: 'Not enrolled in this course'
            });
        }

        res.status(200).json({
            success: true,
            progress: enrolledCourse.progress || 0,
            completed: enrolledCourse.completed || false,
            lastAccessed: enrolledCourse.lastAccessed
        });
    } catch (error) {
        console.error('Get course progress error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update course progress
// @route   PUT /api/courses/:id/progress
// @access  Private
const updateCourseProgress = async (req, res) => {
    try {
        const courseId = req.params.id;
        const { progress, completed, contentId } = req.body;

        const user = await User.findById(req.user.id);
        const enrolledCourse = user.enrolledCourses.find(
            ec => ec.course.toString() === courseId
        );

        if (!enrolledCourse) {
            return res.status(404).json({
                success: false,
                message: 'Not enrolled in this course'
            });
        }

        if (progress !== undefined) {
            enrolledCourse.progress = Math.min(Math.max(progress, 0), 100);
        }

        if (completed !== undefined) {
            enrolledCourse.completed = completed;
            if (completed) {
                enrolledCourse.progress = 100;
                enrolledCourse.completedAt = new Date();
            }
        }

        if (contentId) {
            enrolledCourse.lastAccessedContent = contentId;
        }

        enrolledCourse.lastAccessed = new Date();
        await user.save();

        res.status(200).json({
            success: true,
            progress: enrolledCourse.progress,
            completed: enrolledCourse.completed,
            lastAccessed: enrolledCourse.lastAccessed
        });
    } catch (error) {
        console.error('Update course progress error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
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
};