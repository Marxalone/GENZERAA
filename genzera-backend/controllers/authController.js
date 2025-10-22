const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Newsletter = require('../models/Newsletter');
const { sendEmail } = require('../utils/emailService');
const { OAuth2Client } = require('google-auth-library');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Generate JWT Token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRE
    });
};

// Send Token Response
const sendTokenResponse = (user, statusCode, res) => {
    const token = generateToken(user._id);

    const options = {
        expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000),
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
    };

    res.status(statusCode)
        .cookie('token', token, options)
        .json({
            success: true,
            token,
            user: {
                id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                role: user.role,
                avatar: user.avatar
            }
        });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
    try {
        const { firstName, lastName, email, password, subscribeNewsletter } = req.body;

        // Create user
        const user = await User.create({
            firstName,
            lastName,
            email,
            password
        });

        // Handle newsletter subscription
        if (subscribeNewsletter) {
            try {
                await Newsletter.findOneAndUpdate(
                    { email },
                    {
                        email,
                        isActive: true,
                        source: 'registration',
                        metadata: {
                            ipAddress: req.ip,
                            userAgent: req.get('User-Agent')
                        }
                    },
                    { upsert: true, new: true }
                );
            } catch (newsletterError) {
                console.error('Newsletter subscription error:', newsletterError);
                // Continue with user registration even if newsletter fails
            }
        }

        // Generate verification token
        const verificationToken = crypto.randomBytes(20).toString('hex');
        user.verificationToken = verificationToken;
        await user.save();

        // Send verification email
        try {
            const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
            
            await sendEmail({
                to: user.email,
                subject: 'Verify Your Email - GenZera',
                html: `
                    <h2>Welcome to GenZera!</h2>
                    <p>Please verify your email address to complete your registration.</p>
                    <a href="${verificationUrl}" style="display: inline-block; padding: 12px 24px; background: #00a2ff; color: white; text-decoration: none; border-radius: 4px;">
                        Verify Email
                    </a>
                    <p>Or copy this link: ${verificationUrl}</p>
                `
            });
        } catch (emailError) {
            console.error('Verification email error:', emailError);
            // Continue even if email fails
        }

        sendTokenResponse(user, 201, res);
    } catch (error) {
        console.error('Register error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate email & password
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide an email and password'
            });
        }

        // Check for user
        const user = await User.findOne({ email }).select('+password +loginHistory');

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if password matches
        const isMatch = await user.comparePassword(password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if email is verified
        if (!user.isVerified) {
            return res.status(401).json({
                success: false,
                message: 'Please verify your email before logging in'
            });
        }

        // Record login history
        user.loginHistory.push({
            ip: req.ip,
            browser: req.get('User-Agent'),
            os: req.useragent?.os || 'Unknown',
            device: req.useragent?.device || 'Unknown',
            location: req.geoip?.country || 'Unknown'
        });

        // Keep only last 10 login records
        if (user.loginHistory.length > 10) {
            user.loginHistory = user.loginHistory.slice(-10);
        }

        user.lastLogin = new Date();
        await user.save();

        sendTokenResponse(user, 200, res);
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
const logout = (req, res) => {
    res.cookie('token', 'none', {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true
    });

    res.status(200).json({
        success: true,
        message: 'Logged out successfully'
    });
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id)
            .populate('wishlist')
            .populate('cart.product')
            .populate('enrolledCourses.course');

        res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        console.error('Get me error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update user details
// @route   PUT /api/auth/updatedetails
// @access  Private
const updateDetails = async (req, res) => {
    try {
        const fieldsToUpdate = {
            firstName: req.body.firstName,
            lastName: req.body.lastName,
            email: req.body.email,
            phone: req.body.phone,
            bio: req.body.bio
        };

        const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
            new: true,
            runValidators: true
        });

        res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        console.error('Update details error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Update password
// @route   PUT /api/auth/updatepassword
// @access  Private
const updatePassword = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('+password');

        // Check current password
        const isMatch = await user.comparePassword(req.body.currentPassword);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        user.password = req.body.newPassword;
        await user.save();

        sendTokenResponse(user, 200, res);
    } catch (error) {
        console.error('Update password error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Forgot password
// @route   POST /api/auth/forgotpassword
// @access  Public
const forgotPassword = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.body.email });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No user found with this email'
            });
        }

        // Get reset token
        const resetToken = crypto.randomBytes(20).toString('hex');

        // Hash token and set to resetPasswordToken field
        user.resetPasswordToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        // Set expire
        user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes

        await user.save();

        // Create reset url
        const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;

        try {
            await sendEmail({
                to: user.email,
                subject: 'Password Reset Request - GenZera',
                html: `
                    <h2>Password Reset Request</h2>
                    <p>You are receiving this email because you requested a password reset.</p>
                    <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #00a2ff; color: white; text-decoration: none; border-radius: 4px;">
                        Reset Password
                    </a>
                    <p>Or copy this link: ${resetUrl}</p>
                    <p>This link will expire in 10 minutes.</p>
                `
            });

            res.status(200).json({
                success: true,
                message: 'Email sent'
            });
        } catch (error) {
            console.error('Email send error:', error);
            
            user.resetPasswordToken = undefined;
            user.resetPasswordExpire = undefined;
            await user.save();

            res.status(500).json({
                success: false,
                message: 'Email could not be sent'
            });
        }
    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Reset password
// @route   PUT /api/auth/resetpassword/:resettoken
// @access  Public
const resetPassword = async (req, res) => {
    try {
        // Get hashed token
        const resetPasswordToken = crypto
            .createHash('sha256')
            .update(req.params.resettoken)
            .digest('hex');

        const user = await User.findOne({
            resetPasswordToken,
            resetPasswordExpire: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired token'
            });
        }

        // Set new password
        user.password = req.body.password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save();

        sendTokenResponse(user, 200, res);
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Verify email
// @route   GET /api/auth/verifyemail/:token
// @access  Public
const verifyEmail = async (req, res) => {
    try {
        const user = await User.findOne({
            verificationToken: req.params.token
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: 'Invalid verification token'
            });
        }

        user.isVerified = true;
        user.verificationToken = undefined;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Email verified successfully'
        });
    } catch (error) {
        console.error('Verify email error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Resend verification email
// @route   POST /api/auth/resendverification
// @access  Public
const resendVerification = async (req, res) => {
    try {
        const user = await User.findOne({ email: req.body.email });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'No user found with this email'
            });
        }

        if (user.isVerified) {
            return res.status(400).json({
                success: false,
                message: 'Email is already verified'
            });
        }

        // Generate new verification token
        const verificationToken = crypto.randomBytes(20).toString('hex');
        user.verificationToken = verificationToken;
        await user.save();

        // Send verification email
        const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
        
        await sendEmail({
            to: user.email,
            subject: 'Verify Your Email - GenZera',
            html: `
                <h2>Verify Your Email</h2>
                <p>Please verify your email address to complete your registration.</p>
                <a href="${verificationUrl}" style="display: inline-block; padding: 12px 24px; background: #00a2ff; color: white; text-decoration: none; border-radius: 4px;">
                    Verify Email
                </a>
                <p>Or copy this link: ${verificationUrl}</p>
            `
        });

        res.status(200).json({
            success: true,
            message: 'Verification email sent'
        });
    } catch (error) {
        console.error('Resend verification error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Google OAuth login
// @route   POST /api/auth/google
// @access  Public
const googleLogin = async (req, res) => {
    try {
        const { token } = req.body;

        const ticket = await googleClient.verifyIdToken({
            idToken: token,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();
        const { email, given_name, family_name, picture } = payload;

        let user = await User.findOne({ email });

        if (user) {
            // User exists, check if they have Google ID
            if (!user.googleId) {
                user.googleId = payload.sub;
                user.avatar = { url: picture };
                await user.save();
            }
        } else {
            // Create new user
            user = await User.create({
                firstName: given_name,
                lastName: family_name,
                email,
                googleId: payload.sub,
                avatar: { url: picture },
                isVerified: true
            });

            // Subscribe to newsletter
            try {
                await Newsletter.findOneAndUpdate(
                    { email },
                    {
                        email,
                        isActive: true,
                        source: 'google',
                        confirmation: { isConfirmed: true },
                        metadata: {
                            ipAddress: req.ip,
                            userAgent: req.get('User-Agent')
                        }
                    },
                    { upsert: true, new: true }
                );
            } catch (newsletterError) {
                console.error('Newsletter subscription error:', newsletterError);
            }
        }

        // Record login history
        user.loginHistory.push({
            ip: req.ip,
            browser: req.get('User-Agent'),
            os: req.useragent?.os || 'Unknown',
            device: req.useragent?.device || 'Unknown',
            location: req.geoip?.country || 'Unknown'
        });

        if (user.loginHistory.length > 10) {
            user.loginHistory = user.loginHistory.slice(-10);
        }

        user.lastLogin = new Date();
        await user.save();

        sendTokenResponse(user, 200, res);
    } catch (error) {
        console.error('Google login error:', error);
        res.status(401).json({
            success: false,
            message: 'Invalid Google token'
        });
    }
};

module.exports = {
    register,
    login,
    logout,
    getMe,
    updateDetails,
    updatePassword,
    forgotPassword,
    resetPassword,
    verifyEmail,
    resendVerification,
    googleLogin
};