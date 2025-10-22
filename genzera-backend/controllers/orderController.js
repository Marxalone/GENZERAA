// controllers/orderController.js
const Order = require('../models/Order');
const Product = require('../models/Product');
const Course = require('../models/Course');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { initiatePayment, verifyPayment } = require('../utils/paymentService');
const { sendEmail } = require('../utils/emailService');

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
    try {
        const { items, shippingAddress, paymentMethod, affiliateCode } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Order must contain at least one item'
            });
        }

        // Calculate order totals and validate items
        let subtotal = 0;
        const orderItems = [];

        for (const item of items) {
            if (item.type === 'product') {
                const product = await Product.findById(item.product);
                if (!product) {
                    return res.status(404).json({
                        success: false,
                        message: `Product not found: ${item.product}`
                    });
                }

                if (product.stock < item.quantity) {
                    return res.status(400).json({
                        success: false,
                        message: `Insufficient stock for product: ${product.name}`
                    });
                }

                const itemPrice = product.discount > 0 ? 
                    product.price * (1 - product.discount / 100) : product.price;
                
                orderItems.push({
                    product: product._id,
                    course: null,
                    name: product.name,
                    price: itemPrice,
                    quantity: item.quantity,
                    type: 'product'
                });

                subtotal += itemPrice * item.quantity;

            } else if (item.type === 'course') {
                const course = await Course.findById(item.course);
                if (!course) {
                    return res.status(404).json({
                        success: false,
                        message: `Course not found: ${item.course}`
                    });
                }

                const coursePrice = course.discount > 0 ? 
                    course.price * (1 - course.discount / 100) : course.price;
                
                orderItems.push({
                    product: null,
                    course: course._id,
                    name: course.title,
                    price: coursePrice,
                    quantity: 1,
                    type: 'course',
                    digitalAccess: true
                });

                subtotal += coursePrice;
            }
        }

        // Calculate taxes and shipping (simplified)
        const tax = subtotal * 0.08; // 8% tax
        const shipping = subtotal > 50 ? 0 : 9.99; // Free shipping over $50
        const discount = 0; // Could be calculated from coupons
        const totalAmount = subtotal + tax + shipping - discount;

        // Create order
        const order = new Order({
            customer: req.user.id,
            items: orderItems,
            subtotal,
            tax,
            shipping,
            discount,
            totalAmount,
            payment: {
                method: paymentMethod || 'card'
            },
            shippingAddress,
            ...(affiliateCode && { affiliate: { code: affiliateCode } }),
            ipAddress: req.ip,
            userAgent: req.get('User-Agent')
        });

        await order.save();

        // Initialize payment
        const paymentData = await initiatePayment({
            email: req.user.email,
            amount: totalAmount * 100, // Convert to kobo
            reference: order.orderNumber,
            metadata: {
                orderId: order._id.toString(),
                customerId: req.user.id
            }
        });

        res.status(201).json({
            success: true,
            order,
            paymentData
        });
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Verify payment
// @route   GET /api/orders/verify-payment/:reference
// @access  Private
const verifyOrderPayment = async (req, res) => {
    try {
        const { reference } = req.params;

        // Verify payment with Paystack
        const paymentVerification = await verifyPayment(reference);

        if (!paymentVerification.status) {
            return res.status(400).json({
                success: false,
                message: 'Payment verification failed'
            });
        }

        // Find order by reference (orderNumber)
        const order = await Order.findOne({ orderNumber: reference });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Check if order belongs to user
        if (order.customer.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this order'
            });
        }

        // Update order payment status
        order.payment.status = 'completed';
        order.payment.transactionId = paymentVerification.data.id;
        order.payment.paymentDate = new Date();
        order.status = 'confirmed';

        await order.save();

        // Update product stocks and sales
        for (const item of order.items) {
            if (item.type === 'product') {
                await Product.findByIdAndUpdate(item.product, {
                    $inc: { stock: -item.quantity, sales: item.quantity }
                });
            } else if (item.type === 'course') {
                // Enroll user in course
                const user = await User.findById(req.user.id);
                const existingEnrollment = user.enrolledCourses.find(
                    ec => ec.course.toString() === item.course.toString()
                );

                if (!existingEnrollment) {
                    user.enrolledCourses.push({
                        course: item.course,
                        enrolledAt: new Date()
                    });
                    await user.save();
                }

                // Update course enrollment count
                await Course.findByIdAndUpdate(item.course, {
                    $inc: { 'students.enrolled': 1, sales: 1, revenue: item.price }
                });
            }
        }

        // Create notification
        await Notification.create({
            user: req.user.id,
            type: 'order_confirm',
            title: 'Order Confirmed',
            message: `Your order #${order.orderNumber} has been confirmed successfully.`,
            data: {
                orderId: order._id,
                url: `/orders/${order._id}`
            }
        });

        // Send confirmation email
        try {
            await sendOrderConfirmationEmail(order, req.user);
        } catch (emailError) {
            console.error('Order confirmation email error:', emailError);
        }

        res.status(200).json({
            success: true,
            order,
            paymentVerification
        });
    } catch (error) {
        console.error('Verify payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get user orders
// @route   GET /api/orders
// @access  Private
const getUserOrders = async (req, res) => {
    try {
        const { page = 1, limit = 10, status } = req.query;

        const query = { customer: req.user.id };
        if (status && status !== 'all') {
            query.status = status;
        }

        const orders = await Order.find(query)
            .populate('items.product')
            .populate('items.course')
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

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
const getOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate('items.product')
            .populate('items.course');

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Check if order belongs to user
        if (order.customer.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to access this order'
            });
        }

        res.status(200).json({
            success: true,
            order
        });
    } catch (error) {
        console.error('Get order error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update order status (for admin/seller)
// @route   PUT /api/orders/:id/status
// @access  Private
const updateOrderStatus = async (req, res) => {
    try {
        const { status, trackingNumber, carrier } = req.body;

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Check if user is admin or seller who owns the products
        if (req.user.role !== 'admin') {
            const productIds = order.items
                .filter(item => item.type === 'product')
                .map(item => item.product.toString());

            const products = await Product.find({ _id: { $in: productIds } });
            const isSeller = products.every(product => product.seller.toString() === req.user.id);

            if (!isSeller) {
                return res.status(403).json({
                    success: false,
                    message: 'Not authorized to update this order'
                });
            }
        }

        order.status = status;

        if (status === 'shipped' && trackingNumber && carrier) {
            order.shippingInfo = {
                carrier,
                trackingNumber,
                shippedAt: new Date(),
                estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
            };

            // Create notification
            await Notification.create({
                user: order.customer,
                type: 'order_shipped',
                title: 'Order Shipped',
                message: `Your order #${order.orderNumber} has been shipped. Tracking number: ${trackingNumber}`,
                data: {
                    orderId: order._id,
                    trackingNumber,
                    url: `/orders/${order._id}`
                }
            });
        } else if (status === 'delivered') {
            order.shippingInfo.deliveredAt = new Date();

            // Create notification
            await Notification.create({
                user: order.customer,
                type: 'order_delivered',
                title: 'Order Delivered',
                message: `Your order #${order.orderNumber} has been delivered successfully.`,
                data: {
                    orderId: order._id,
                    url: `/orders/${order._id}`
                }
            });
        }

        await order.save();

        res.status(200).json({
            success: true,
            order
        });
    } catch (error) {
        console.error('Update order status error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private
const cancelOrder = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Check if order belongs to user
        if (order.customer.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to cancel this order'
            });
        }

        // Check if order can be cancelled
        if (!['pending', 'confirmed'].includes(order.status)) {
            return res.status(400).json({
                success: false,
                message: 'Order cannot be cancelled at this stage'
            });
        }

        order.status = 'cancelled';
        order.payment.status = 'refunded';

        // Restore product stock
        for (const item of order.items) {
            if (item.type === 'product') {
                await Product.findByIdAndUpdate(item.product, {
                    $inc: { stock: item.quantity, sales: -item.quantity }
                });
            }
        }

        await order.save();

        // Create notification
        await Notification.create({
            user: req.user.id,
            type: 'system',
            title: 'Order Cancelled',
            message: `Your order #${order.orderNumber} has been cancelled successfully.`,
            data: {
                orderId: order._id,
                url: `/orders/${order._id}`
            }
        });

        res.status(200).json({
            success: true,
            message: 'Order cancelled successfully'
        });
    } catch (error) {
        console.error('Cancel order error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Request refund
// @route   POST /api/orders/:id/refund
// @access  Private
const requestRefund = async (req, res) => {
    try {
        const { reason } = req.body;
        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found'
            });
        }

        // Check if order belongs to user
        if (order.customer.toString() !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to request refund for this order'
            });
        }

        // Check if refund can be requested
        if (order.status !== 'delivered') {
            return res.status(400).json({
                success: false,
                message: 'Refund can only be requested for delivered orders'
            });
        }

        if (order.refund && order.refund.requested) {
            return res.status(400).json({
                success: false,
                message: 'Refund already requested for this order'
            });
        }

        order.refund = {
            requested: true,
            reason,
            status: 'pending',
            amount: order.totalAmount
        };

        await order.save();

        // Create notification for admin
        await Notification.create({
            user: req.user.id,
            type: 'review_request',
            title: 'Refund Requested',
            message: `Refund requested for order #${order.orderNumber}. Reason: ${reason}`,
            data: {
                orderId: order._id,
                url: `/admin/orders/${order._id}`
            }
        });

        res.status(200).json({
            success: true,
            message: 'Refund request submitted successfully'
        });
    } catch (error) {
        console.error('Request refund error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// Helper function to send order confirmation email
const sendOrderConfirmationEmail = async (order, user) => {
    const emailContent = `
        <h2>Order Confirmation - GenZera</h2>
        <p>Thank you for your order, ${user.firstName}!</p>
        <p><strong>Order Number:</strong> ${order.orderNumber}</p>
        <p><strong>Order Date:</strong> ${order.createdAt.toLocaleDateString()}</p>
        <p><strong>Total Amount:</strong> $${order.totalAmount.toFixed(2)}</p>
        
        <h3>Order Items:</h3>
        <ul>
            ${order.items.map(item => `
                <li>${item.name} - $${item.price.toFixed(2)} x ${item.quantity}</li>
            `).join('')}
        </ul>
        
        <h3>Shipping Address:</h3>
        <p>
            ${order.shippingAddress.firstName} ${order.shippingAddress.lastName}<br>
            ${order.shippingAddress.street}<br>
            ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.zipCode}<br>
            ${order.shippingAddress.country}
        </p>
        
        <p>You can view your order details and track its status in your account dashboard.</p>
        
        <p>Thank you for shopping with GenZera!</p>
    `;

    await sendEmail({
        to: user.email,
        subject: `Order Confirmation - #${order.orderNumber}`,
        html: emailContent
    });
};

module.exports = {
    createOrder,
    verifyOrderPayment,
    getUserOrders,
    getOrder,
    updateOrderStatus,
    cancelOrder,
    requestRefund
};