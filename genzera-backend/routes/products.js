// routes/products.js
const express = require('express');
const router = express.Router();
const {
    getProducts,
    getProduct,
    createProduct,
    updateProduct,
    deleteProduct,
    getProductsByCategory,
    searchProducts,
    getSellerProducts,
    addProductReview,
    getProductReviews,
    updateProductStock,
    toggleProductStatus
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const { uploadProductImage, handleUploadError } = require('../middleware/upload');

// Public routes
router.route('/')
    .get(getProducts);

router.route('/search')
    .get(searchProducts);

router.route('/category/:category')
    .get(getProductsByCategory);

router.route('/:id')
    .get(getProduct);

router.route('/:id/reviews')
    .get(getProductReviews);

// Protected routes
router.route('/')
    .post(protect, authorize('seller', 'admin'), uploadProductImage.array('images', 5), createProduct, handleUploadError);

router.route('/seller/my-products')
    .get(protect, authorize('seller', 'admin'), getSellerProducts);

router.route('/:id')
    .put(protect, authorize('seller', 'admin'), updateProduct)
    .delete(protect, authorize('seller', 'admin'), deleteProduct);

router.route('/:id/reviews')
    .post(protect, addProductReview);

router.route('/:id/stock')
    .put(protect, authorize('seller', 'admin'), updateProductStock);

router.route('/:id/status')
    .put(protect, authorize('seller', 'admin'), toggleProductStatus);

module.exports = router;