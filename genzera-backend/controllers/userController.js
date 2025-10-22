// controllers/userController.js
const User = require('../models/User');
const Notification = require('../models/Notification');
const { uploadAvatar, deleteFromCloudinary, handleUploadError } = require('../middleware/upload');
const { validateUserUpdate, validatePasswordChange, handleValidationErrors } = require('../middleware/validation');

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .populate('wishlist')
            .populate('cart.product')
            .populate('enrolledCourses.course')
            .select('-password -twoFactorSecret -verificationToken -resetPasswordToken -resetPasswordExpire');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        console.error('Get user profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = [
    validateUserUpdate,
    async (req, res) => {
        try {
            const { firstName, lastName, email, phone, bio, address } = req.body;

            const user = await User.findByIdAndUpdate(
                req.user.id,
                {
                    firstName,
                    lastName,
                    email,
                    phone,
                    bio,
                    ...(address && { address })
                },
                {
                    new: true,
                    runValidators: true
                }
            ).select('-password -twoFactorSecret -verificationToken -resetPasswordToken -resetPasswordExpire');

            res.status(200).json({
                success: true,
                user
            });
        } catch (error) {
            console.error('Update profile error:', error);
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
];

// @desc    Upload user avatar
// @route   POST /api/users/avatar
// @access  Private
const uploadUserAvatar = [
    uploadAvatar.single('avatar'),
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: 'Please upload an image file'
                });
            }

            const user = await User.findById(req.user.id);

            // Delete old avatar from Cloudinary if exists
            if (user.avatar && user.avatar.public_id) {
                await deleteFromCloudinary(user.avatar.public_id);
            }

            // Update user with new avatar
            user.avatar = {
                url: req.file.path,
                public_id: req.file.filename
            };

            await user.save();

            res.status(200).json({
                success: true,
                avatar: user.avatar
            });
        } catch (error) {
            console.error('Upload avatar error:', error);
            res.status(500).json({
                success: false,
                message: 'Server error'
            });
        }
    }
];

// @desc    Delete user avatar
// @route   DELETE /api/users/avatar
// @access  Private
const deleteUserAvatar = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user.avatar || !user.avatar.public_id) {
            return res.status(400).json({
                success: false,
                message: 'No avatar to delete'
            });
        }

        // Delete from Cloudinary
        await deleteFromCloudinary(user.avatar.public_id);

        // Remove avatar reference from user
        user.avatar = undefined;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Avatar deleted successfully'
        });
    } catch (error) {
        console.error('Delete avatar error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Change password
// @route   PUT /api/users/password
// @access  Private
const changePassword = [
    validatePasswordChange,
    async (req, res) => {
        try {
            const { currentPassword, newPassword } = req.body;

            const user = await User.findById(req.user.id).select('+password');

            // Check current password
            const isMatch = await user.comparePassword(currentPassword);

            if (!isMatch) {
                return res.status(401).json({
                    success: false,
                    message: 'Current password is incorrect'
                });
            }

            // Update password
            user.password = newPassword;
            await user.save();

            // Create notification
            await Notification.create({
                user: user._id,
                type: 'system',
                title: 'Password Changed',
                message: 'Your password has been changed successfully.',
                priority: 'high'
            });

            res.status(200).json({
                success: true,
                message: 'Password updated successfully'
            });
        } catch (error) {
            console.error('Change password error:', error);
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
];

// @desc    Get user wishlist
// @route   GET /api/users/wishlist
// @access  Private
const getWishlist = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .populate('wishlist')
            .select('wishlist');

        res.status(200).json({
            success: true,
            wishlist: user.wishlist
        });
    } catch (error) {
        console.error('Get wishlist error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Add to wishlist
// @route   POST /api/users/wishlist/:productId
// @access  Private
const addToWishlist = async (req, res) => {
    try {
        const { productId } = req.params;

        const user = await User.findById(req.user.id);

        // Check if already in wishlist
        if (user.wishlist.includes(productId)) {
            return res.status(400).json({
                success: false,
                message: 'Product already in wishlist'
            });
        }

        user.wishlist.push(productId);
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Added to wishlist'
        });
    } catch (error) {
        console.error('Add to wishlist error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Remove from wishlist
// @route   DELETE /api/users/wishlist/:productId
// @access  Private
const removeFromWishlist = async (req, res) => {
    try {
        const { productId } = req.params;

        const user = await User.findById(req.user.id);

        user.wishlist = user.wishlist.filter(id => id.toString() !== productId);
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Removed from wishlist'
        });
    } catch (error) {
        console.error('Remove from wishlist error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get user cart
// @route   GET /api/users/cart
// @access  Private
const getCart = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .populate('cart.product')
            .select('cart');

        res.status(200).json({
            success: true,
            cart: user.cart
        });
    } catch (error) {
        console.error('Get cart error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Add to cart
// @route   POST /api/users/cart/:productId
// @access  Private
const addToCart = async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity = 1 } = req.body;

        const user = await User.findById(req.user.id);

        // Check if product already in cart
        const existingItem = user.cart.find(item => item.product.toString() === productId);

        if (existingItem) {
            existingItem.quantity += parseInt(quantity);
        } else {
            user.cart.push({
                product: productId,
                quantity: parseInt(quantity)
            });
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Added to cart',
            cart: user.cart
        });
    } catch (error) {
        console.error('Add to cart error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update cart item quantity
// @route   PUT /api/users/cart/:productId
// @access  Private
const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body;

        const user = await User.findById(req.user.id);

        const cartItem = user.cart.find(item => item.product.toString() === productId);

        if (!cartItem) {
            return res.status(404).json({
                success: false,
                message: 'Item not found in cart'
            });
        }

        if (quantity <= 0) {
            user.cart = user.cart.filter(item => item.product.toString() !== productId);
        } else {
            cartItem.quantity = parseInt(quantity);
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Cart updated',
            cart: user.cart
        });
    } catch (error) {
        console.error('Update cart error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Remove from cart
// @route   DELETE /api/users/cart/:productId
// @access  Private
const removeFromCart = async (req, res) => {
    try {
        const { productId } = req.params;

        const user = await User.findById(req.user.id);

        user.cart = user.cart.filter(item => item.product.toString() !== productId);
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Removed from cart',
            cart: user.cart
        });
    } catch (error) {
        console.error('Remove from cart error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};
// Add these functions to your userController.js file

// @desc    Update notification preferences
// @route   PUT /api/users/notifications/preferences
// @access  Private
const updateNotificationPreferences = async (req, res) => {
    try {
        const { emailNotifications, pushNotifications, smsNotifications, marketingEmails } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                notificationPreferences: {
                    email: emailNotifications !== undefined ? emailNotifications : user.notificationPreferences?.email,
                    push: pushNotifications !== undefined ? pushNotifications : user.notificationPreferences?.push,
                    sms: smsNotifications !== undefined ? smsNotifications : user.notificationPreferences?.sms,
                    marketing: marketingEmails !== undefined ? marketingEmails : user.notificationPreferences?.marketing
                }
            },
            { new: true, runValidators: true }
        ).select('-password');

        res.status(200).json({
            success: true,
            message: 'Notification preferences updated successfully',
            notificationPreferences: user.notificationPreferences
        });
    } catch (error) {
        console.error('Update notification preferences error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update privacy settings
// @route   PUT /api/users/privacy
// @access  Private
const updatePrivacySettings = async (req, res) => {
    try {
        const { profileVisibility, showEmail, showPhone, dataSharing, searchVisibility } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user.id,
            {
                privacySettings: {
                    profile: profileVisibility !== undefined ? profileVisibility : user.privacySettings?.profile,
                    email: showEmail !== undefined ? showEmail : user.privacySettings?.email,
                    phone: showPhone !== undefined ? showPhone : user.privacySettings?.phone,
                    dataSharing: dataSharing !== undefined ? dataSharing : user.privacySettings?.dataSharing,
                    search: searchVisibility !== undefined ? searchVisibility : user.privacySettings?.search
                }
            },
            { new: true, runValidators: true }
        ).select('-password');

        res.status(200).json({
            success: true,
            message: 'Privacy settings updated successfully',
            privacySettings: user.privacySettings
        });
    } catch (error) {
        console.error('Update privacy settings error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get user orders
// @route   GET /api/users/orders
// @access  Private
const getUserOrders = async (req, res) => {
    try {
        // Assuming you have an Order model
        const Order = require('../models/Order');
        
        const { page = 1, limit = 10, status } = req.query;
        
        const query = { user: req.user.id };
        if (status) {
            query.status = status;
        }

        const orders = await Order.find(query)
            .populate('items.product')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Order.countDocuments(query);

        res.status(200).json({
            success: true,
            orders,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            total
        });
    } catch (error) {
        console.error('Get user orders error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Delete user account
// @route   DELETE /api/users/account
// @access  Private
const deleteAccount = async (req, res) => {
    try {
        const { password, reason } = req.body;

        // Verify password first
        const user = await User.findById(req.user.id).select('+password');
        const isMatch = await user.comparePassword(password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Password is incorrect'
            });
        }

        // Optional: Log deletion reason
        if (reason) {
            console.log(`Account deletion reason for user ${user.email}: ${reason}`);
        }

        // Delete user data (you might want to soft delete instead)
        await User.findByIdAndDelete(req.user.id);

        // Delete related data (notifications, etc.)
        await Notification.deleteMany({ user: req.user.id });

        res.status(200).json({
            success: true,
            message: 'Account deleted successfully'
        });
    } catch (error) {
        console.error('Delete account error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Export user data
// @route   GET /api/users/export-data
// @access  Private
const exportUserData = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .populate('wishlist')
            .populate('cart.product')
            .populate('enrolledCourses.course')
            .select('-password -twoFactorSecret -verificationToken -resetPasswordToken -resetPasswordExpire');

        const Order = require('../models/Order');
        const orders = await Order.find({ user: req.user.id }).populate('items.product');

        const notifications = await Notification.find({ user: req.user.id });

        const userData = {
            profile: user.toObject(),
            orders: orders.map(order => order.toObject()),
            notifications: notifications.map(notification => notification.toObject()),
            exportedAt: new Date().toISOString()
        };

        // Set headers for file download
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="user-data-${user._id}-${Date.now()}.json"`);

        res.status(200).send(JSON.stringify(userData, null, 2));
    } catch (error) {
        console.error('Export user data error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};
// @desc    Clear cart
// @route   DELETE /api/users/cart
// @access  Private
const clearCart = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        user.cart = [];
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Cart cleared'
        });
    } catch (error) {
        console.error('Clear cart error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get user enrolled courses
// @route   GET /api/users/courses
// @access  Private
const getEnrolledCourses = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .populate('enrolledCourses.course')
            .select('enrolledCourses');

        res.status(200).json({
            success: true,
            courses: user.enrolledCourses
        });
    } catch (error) {
        console.error('Get enrolled courses error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update course progress
// @route   PUT /api/users/courses/:courseId/progress
// @access  Private
const updateCourseProgress = async (req, res) => {
    try {
        const { courseId } = req.params;
        const { progress, completed } = req.body;

        const user = await User.findById(req.user.id);

        const course = user.enrolledCourses.find(c => c.course.toString() === courseId);

        if (!course) {
            return res.status(404).json({
                success: false,
                message: 'Course not found in enrolled courses'
            });
        }

        if (progress !== undefined) {
            course.progress = Math.min(Math.max(progress, 0), 100);
        }

        if (completed !== undefined) {
            course.completed = completed;
            if (completed) {
                course.progress = 100;
            }
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Course progress updated',
            course
        });
    } catch (error) {
        console.error('Update course progress error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get user notifications
// @route   GET /api/users/notifications
// @access  Private
const getNotifications = async (req, res) => {
    try {
        const { page = 1, limit = 20, unreadOnly = false } = req.query;

        const query = { user: req.user.id };
        if (unreadOnly) {
            query.isRead = false;
        }

        const notifications = await Notification.find(query)
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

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

// @desc    Mark notification as read
// @route   PUT /api/users/notifications/:notificationId/read
// @access  Private
const markNotificationAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;

        const notification = await Notification.findOne({
            _id: notificationId,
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
        console.error('Mark notification as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Mark all notifications as read
// @route   PUT /api/users/notifications/read-all
// @access  Private
const markAllNotificationsAsRead = async (req, res) => {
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
        console.error('Mark all notifications as read error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Delete notification
// @route   DELETE /api/users/notifications/:notificationId
// @access  Private
const deleteNotification = async (req, res) => {
    try {
        const { notificationId } = req.params;

        const notification = await Notification.findOneAndDelete({
            _id: notificationId,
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

// @desc    Get user login history
// @route   GET /api/users/login-history
// @access  Private
const getLoginHistory = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('loginHistory');

        res.status(200).json({
            success: true,
            loginHistory: user.loginHistory
        });
    } catch (error) {
        console.error('Get login history error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Upgrade to seller account
// @route   POST /api/users/upgrade-seller
// @access  Private
const upgradeToSeller = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (user.role === 'seller') {
            return res.status(400).json({
                success: false,
                message: 'Account is already a seller account'
            });
        }

        user.role = 'seller';
        await user.save();

        // Create notification
        await Notification.create({
            user: user._id,
            type: 'system',
            title: 'Account Upgraded',
            message: 'Your account has been upgraded to seller status.',
            priority: 'high'
        });

        res.status(200).json({
            success: true,
            message: 'Account upgraded to seller successfully',
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Upgrade to seller error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

module.exports = {
    getUserProfile,
    updateUserProfile,
    uploadUserAvatar,
    deleteUserAvatar,
    changePassword,
    getWishlist,
    addToWishlist,
    removeFromWishlist,
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    getEnrolledCourses,
    updateCourseProgress,
    getNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    deleteNotification,
    getLoginHistory,
    updateNotificationPreferences,
    updatePrivacySettings,
    getUserOrders,
    deleteAccount,
    exportUserData,
    upgradeToSeller
};