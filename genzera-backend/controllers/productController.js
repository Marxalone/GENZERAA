// controllers/productController.js
const Product = require('../models/Product');

const Notification = require('../models/Notification');

// @desc    Get all products
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;

        // Build query
        let query = { status: 'active' };

        // Filter by price range
        if (req.query.minPrice || req.query.maxPrice) {
            query.price = {};
            if (req.query.minPrice) query.price.$gte = parseFloat(req.query.minPrice);
            if (req.query.maxPrice) query.price.$lte = parseFloat(req.query.maxPrice);
        }

        // Filter by rating
        if (req.query.minRating) {
            query.rating = { $gte: parseFloat(req.query.minRating) };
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
            case 'newest':
                sort = { createdAt: -1 };
                break;
            default:
                sort = { createdAt: -1 };
        }

        const products = await Product.find(query)
            .populate('seller', 'firstName lastName avatar')
            .populate('category', 'name')
            .sort(sort)
            .limit(limit)
            .skip(skip);

        const total = await Product.countDocuments(query);

        res.status(200).json({
            success: true,
            count: products.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            products
        });
    } catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
const getProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id)
            .populate('seller', 'firstName lastName avatar rating')
            .populate('category', 'name')
            .populate('reviews');

        if (!product || product.status !== 'active') {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Increment view count
        product.views += 1;
        await product.save();

        res.status(200).json({
            success: true,
            product
        });
    } catch (error) {
        console.error('Get product error:', error);
        if (error.name === 'CastError') {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Create new product
// @route   POST /api/products
// @access  Private (Seller, Admin)
const createProduct = async (req, res) => {
    try {
        const {
            name,
            description,
            price,
            category,
            stock,
            tags,
            specifications
        } = req.body;

        // Handle uploaded images
        const images = req.files ? req.files.map(file => ({
            url: file.path,
            public_id: file.filename
        })) : [];

        const product = await Product.create({
            name,
            description,
            price,
            category,
            stock,
            tags: tags ? JSON.parse(tags) : [],
            specifications: specifications ? JSON.parse(specifications) : {},
            images,
            seller: req.user.id
        });

        await product.populate('seller', 'firstName lastName');
        await product.populate('category', 'name');

        res.status(201).json({
            success: true,
            product
        });
    } catch (error) {
        console.error('Create product error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Seller, Admin)
const updateProduct = async (req, res) => {
    try {
        let product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check ownership (unless admin)
        if (product.seller.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this product'
            });
        }

        // Handle image updates if new images are uploaded
        if (req.files && req.files.length > 0) {
            const newImages = req.files.map(file => ({
                url: file.path,
                public_id: file.filename
            }));
            req.body.images = [...product.images, ...newImages];
        }

        product = await Product.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        ).populate('seller', 'firstName lastName').populate('category', 'name');

        res.status(200).json({
            success: true,
            product
        });
    } catch (error) {
        console.error('Update product error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Seller, Admin)
const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check ownership (unless admin)
        if (product.seller.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this product'
            });
        }

        await Product.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Product deleted successfully'
        });
    } catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get products by category
// @route   GET /api/products/category/:category
// @access  Public
const getProductsByCategory = async (req, res) => {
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
            status: 'active'
        };

        const products = await Product.find(query)
            .populate('seller', 'firstName lastName avatar')
            .populate('category', 'name')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Product.countDocuments(query);

        res.status(200).json({
            success: true,
            category: category.name,
            count: products.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            products
        });
    } catch (error) {
        console.error('Get products by category error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Search products
// @route   GET /api/products/search
// @access  Public
const searchProducts = async (req, res) => {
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
                { status: 'active' },
                {
                    $or: [
                        { name: { $regex: q, $options: 'i' } },
                        { description: { $regex: q, $options: 'i' } },
                        { tags: { $in: [new RegExp(q, 'i')] } }
                    ]
                }
            ]
        };

        const products = await Product.find(query)
            .populate('seller', 'firstName lastName avatar')
            .populate('category', 'name')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Product.countDocuments(query);

        res.status(200).json({
            success: true,
            query: q,
            count: products.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            products
        });
    } catch (error) {
        console.error('Search products error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Get seller products
// @route   GET /api/products/seller/my-products
// @access  Private (Seller, Admin)
const getSellerProducts = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;
        const { status } = req.query;

        let query = { seller: req.user.id };
        if (status) {
            query.status = status;
        }

        const products = await Product.find(query)
            .populate('category', 'name')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Product.countDocuments(query);

        res.status(200).json({
            success: true,
            count: products.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            products
        });
    } catch (error) {
        console.error('Get seller products error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Add product review
// @route   POST /api/products/:id/reviews
// @access  Private
const addProductReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const productId = req.params.id;

        // Check if product exists and is active
        const product = await Product.findById(productId);
        if (!product || product.status !== 'active') {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check if user already reviewed this product
        const existingReview = await Review.findOne({
            product: productId,
            user: req.user.id
        });

        if (existingReview) {
            return res.status(400).json({
                success: false,
                message: 'You have already reviewed this product'
            });
        }

        // Create review
        const review = await Review.create({
            product: productId,
            user: req.user.id,
            rating,
            comment
        });

        await review.populate('user', 'firstName lastName avatar');

        // Update product rating
        const reviews = await Review.find({ product: productId });
        const averageRating = reviews.reduce((acc, rev) => acc + rev.rating, 0) / reviews.length;

        product.rating = averageRating;
        product.reviewCount = reviews.length;
        await product.save();

        res.status(201).json({
            success: true,
            review
        });
    } catch (error) {
        console.error('Add product review error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get product reviews
// @route   GET /api/products/:id/reviews
// @access  Public
const getProductReviews = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const reviews = await Review.find({ product: req.params.id })
            .populate('user', 'firstName lastName avatar')
            .sort({ createdAt: -1 })
            .limit(limit)
            .skip(skip);

        const total = await Review.countDocuments({ product: req.params.id });

        res.status(200).json({
            success: true,
            count: reviews.length,
            total,
            totalPages: Math.ceil(total / limit),
            currentPage: page,
            reviews
        });
    } catch (error) {
        console.error('Get product reviews error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

// @desc    Update product stock
// @route   PUT /api/products/:id/stock
// @access  Private (Seller, Admin)
const updateProductStock = async (req, res) => {
    try {
        const { stock } = req.body;

        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check ownership (unless admin)
        if (product.seller.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this product'
            });
        }

        product.stock = stock;
        await product.save();

        res.status(200).json({
            success: true,
            message: 'Stock updated successfully',
            product
        });
    } catch (error) {
        console.error('Update product stock error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Toggle product status
// @route   PUT /api/products/:id/status
// @access  Private (Seller, Admin)
const toggleProductStatus = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check ownership (unless admin)
        if (product.seller.toString() !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to update this product'
            });
        }

        product.status = product.status === 'active' ? 'inactive' : 'active';
        await product.save();

        res.status(200).json({
            success: true,
            message: `Product ${product.status === 'active' ? 'activated' : 'deactivated'}`,
            product
        });
    } catch (error) {
        console.error('Toggle product status error:', error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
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
};