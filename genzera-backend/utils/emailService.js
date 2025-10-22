// utils/emailService.js
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');
const handlebars = require('handlebars');

class EmailService {
    constructor() {
        this.transporter = nodemailer.createTransporter({
            service: process.env.EMAIL_SERVICE,
            auth: {
                user: process.env.EMAIL_USERNAME,
                pass: process.env.EMAIL_PASSWORD
            }
        });

        // Register handlebars helpers
        this.registerHelpers();
    }

    registerHelpers() {
        handlebars.registerHelper('formatDate', (date) => {
            return new Date(date).toLocaleDateString();
        });

        handlebars.registerHelper('formatCurrency', (amount) => {
            return new Intl.NumberFormat('en-NG', {
                style: 'currency',
                currency: 'NGN'
            }).format(amount);
        });
    }

    async loadTemplate(templateName, data) {
        try {
            const templatePath = path.join(__dirname, '../templates/email', `${templateName}.hbs`);
            const templateSource = fs.readFileSync(templatePath, 'utf8');
            const template = handlebars.compile(templateSource);
            return template(data);
        } catch (error) {
            console.error('Error loading email template:', error);
            throw new Error('Email template not found');
        }
    }

    async sendEmail(options) {
        try {
            const mailOptions = {
                from: process.env.EMAIL_FROM,
                to: options.to,
                subject: options.subject,
                html: options.html,
                attachments: options.attachments || []
            };

            const result = await this.transporter.sendMail(mailOptions);
            console.log('Email sent successfully:', result.messageId);
            return { success: true, messageId: result.messageId };
        } catch (error) {
            console.error('Email sending error:', error);
            return { success: false, error: error.message };
        }
    }

    // Specific email methods
    async sendVerificationEmail(user, verificationToken) {
        const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${verificationToken}`;
        
        const html = await this.loadTemplate('verify-email', {
            name: user.firstName,
            verificationUrl,
            supportEmail: process.env.EMAIL_FROM
        });

        return this.sendEmail({
            to: user.email,
            subject: 'Verify Your Email - GenZera',
            html
        });
    }

    async sendPasswordResetEmail(user, resetToken) {
        const resetUrl = `${process.env.CLIENT_URL}/reset-password?token=${resetToken}`;
        
        const html = await this.loadTemplate('reset-password', {
            name: user.firstName,
            resetUrl,
            expiry: '10 minutes'
        });

        return this.sendEmail({
            to: user.email,
            subject: 'Password Reset Request - GenZera',
            html
        });
    }

    async sendOrderConfirmation(order, user) {
        const html = await this.loadTemplate('order-confirmation', {
            name: user.firstName,
            orderNumber: order.orderNumber,
            orderDate: order.createdAt,
            items: order.items,
            total: order.totalAmount,
            shippingAddress: order.shippingAddress
        });

        return this.sendEmail({
            to: user.email,
            subject: `Order Confirmation - #${order.orderNumber}`,
            html
        });
    }

    async sendCourseEnrollmentConfirmation(course, user, telegramLink = null) {
        const html = await this.loadTemplate('course-enrollment', {
            name: user.firstName,
            courseTitle: course.title,
            instructor: course.instructor,
            price: course.price,
            telegramLink,
            supportEmail: process.env.EMAIL_FROM
        });

        return this.sendEmail({
            to: user.email,
            subject: `Course Enrollment Confirmation - ${course.title}`,
            html
        });
    }

    async sendNewsletterConfirmation(email, confirmationToken) {
        const confirmationUrl = `${process.env.CLIENT_URL}/confirm-newsletter?token=${confirmationToken}`;
        
        const html = await this.loadTemplate('newsletter-confirmation', {
            confirmationUrl,
            supportEmail: process.env.EMAIL_FROM
        });

        return this.sendEmail({
            to: email,
            subject: 'Confirm Your Newsletter Subscription - GenZera',
            html
        });
    }
}

module.exports = new EmailService();