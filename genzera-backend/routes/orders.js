// routes/orders.js
const express = require('express');
const router = express.Router();
const {
    createOrder,
    verifyOrderPayment,
    getUserOrders,
    getOrder,
    updateOrderStatus,
    cancelOrder,
    requestRefund
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

// Public route for payment verification (Paystack webhook will call this)
router.route('/verify-payment/:reference')
    .get(verifyOrderPayment);

// Protected routes
router.route('/')
    .get(protect, getUserOrders)
    .post(protect, createOrder);

router.route('/:id')
    .get(protect, getOrder);

router.route('/:id/status')
    .put(protect, updateOrderStatus); // Admin/seller only

router.route('/:id/cancel')
    .put(protect, cancelOrder);

router.route('/:id/refund')
    .post(protect, requestRefund);

module.exports = router;