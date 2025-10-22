// marketplace.js
document.addEventListener('DOMContentLoaded', function() {
    initMarketplace();
});

function initMarketplace() {
    // Check if user is logged in
    const token = localStorage.getItem('genzera_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    // Set up logout functionality
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Load products
    loadProducts();
    loadAnalytics();
    
    // Set up filters
    initFilters();
    
    // Set up product modal
    initProductModal();
    
    // Set up cart count
    updateCartCount();
}

function handleLogout() {
    // Clear local storage
    localStorage.removeItem('genzera_token');
    localStorage.removeItem('genzera_user');
    
    // Redirect to login
    showNotification('Logged out successfully', 'success');
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 1000);
}

function loadProducts() {
    // Simulate API call to load products
    simulateLoadProducts()
        .then(products => {
            window.allProducts = products; // Store for filtering
            renderProducts(products);
        })
        .catch(error => {
            console.error('Failed to load products:', error);
            showNotification('Failed to load products', 'error');
        });
}

function loadAnalytics() {
    // Simulate API call to load analytics
    simulateLoadAnalytics()
        .then(analytics => {
            renderTrendingProducts(analytics.trending);
            renderTopSellers(analytics.topSellers);
            renderRecentlyViewed(analytics.recentlyViewed);
        })
        .catch(error => {
            console.error('Failed to load analytics:', error);
        });
}

function initFilters() {
    // Price range slider
    const priceRange = document.getElementById('priceRange');
    const maxPrice = document.getElementById('maxPrice');
    
    priceRange.addEventListener('input', () => {
        maxPrice.textContent = `$${priceRange.value}`;
    });
    
    // Apply filters button
    document.querySelector('.apply-filters').addEventListener('click', applyFilters);
    
    // Reset filters button
    document.querySelector('.reset-filters').addEventListener('click', resetFilters);
    
    // Sort options
    document.getElementById('sortProducts').addEventListener('change', sortProducts);
    
    // Filter toggles
    document.querySelectorAll('.filter-toggle').forEach(toggle => {
        toggle.addEventListener('click', () => {
            document.querySelectorAll('.filter-toggle').forEach(t => t.classList.remove('active'));
            toggle.classList.add('active');
            filterByType(toggle.getAttribute('data-filter'));
        });
    });
    
    // Search functionality
    document.querySelector('.search-btn').addEventListener('click', searchProducts);
    document.getElementById('marketSearch').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            searchProducts();
        }
    });
}

function initProductModal() {
    const modal = document.getElementById('productModal');
    const closeBtn = document.getElementById('closeProductModal');
    
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    // Quantity controls
    document.getElementById('increaseQty').addEventListener('click', () => {
        const qtyInput = document.getElementById('productQty');
        if (parseInt(qtyInput.value) < 10) {
            qtyInput.value = parseInt(qtyInput.value) + 1;
        }
    });
    
    document.getElementById('decreaseQty').addEventListener('click', () => {
        const qtyInput = document.getElementById('productQty');
        if (parseInt(qtyInput.value) > 1) {
            qtyInput.value = parseInt(qtyInput.value) - 1;
        }
    });
    
    // Modal buttons
    document.getElementById('addToWishlist').addEventListener('click', addToWishlistFromModal);
    document.getElementById('addToCart').addEventListener('click', addToCartFromModal);
    document.getElementById('buyNow').addEventListener('click', buyNowFromModal);
    
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

function renderProducts(products) {
    const productsGrid = document.getElementById('productsGrid');
    productsGrid.innerHTML = '';
    
    if (products.length === 0) {
        productsGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-search"></i>
                <h3>No products found</h3>
                <p>Try adjusting your filters or search terms</p>
            </div>
        `;
        return;
    }
    
    products.forEach(product => {
        const productElement = createProductElement(product);
        productsGrid.appendChild(productElement);
    });
}

function createProductElement(product) {
    const div = document.createElement('div');
    div.className = 'product-card';
    div.innerHTML = `
        <div class="product-image">
            <div class="image-placeholder"></div>
            ${product.discount ? `<span class="product-discount">-${product.discount}%</span>` : ''}
            ${product.isNew ? `<span class="product-new">New</span>` : ''}
            <button class="wishlist-btn" data-product-id="${product.id}">
                <i class="fas fa-heart"></i>
            </button>
        </div>
        <div class="product-content">
            <h3>${product.name}</h3>
            <p class="product-brand">${product.brand}</p>
            <div class="product-meta">
                <span class="product-rating">
                    <i class="fas fa-star"></i> ${product.rating}
                </span>
                <span class="product-reviews">${product.reviews} reviews</span>
            </div>
            <div class="product-price">
                ${product.discount ? `
                    <span class="original-price">$${product.originalPrice}</span>
                    <span class="current-price">$${product.price}</span>
                ` : `<span class="current-price">$${product.price}</span>`}
            </div>
        </div>
        <div class="product-actions">
            <button class="btn-view-product" data-product-id="${product.id}">
                View Details
            </button>
            <button class="btn-add-cart" data-product-id="${product.id}">
                <i class="fas fa-shopping-cart"></i>
            </button>
        </div>
    `;
    
    // Add event listeners
    div.querySelector('.btn-view-product').addEventListener('click', () => {
        openProductModal(product);
    });
    
    div.querySelector('.btn-add-cart').addEventListener('click', () => {
        addToCart(product);
    });
    
    div.querySelector('.wishlist-btn').addEventListener('click', () => {
        addToWishlist(product);
    });
    
    return div;
}

function openProductModal(product) {
    // Populate modal with product data
    document.getElementById('modalProductName').textContent = product.name;
    document.getElementById('modalBrand').textContent = product.brand;
    document.getElementById('modalCategory').textContent = product.category;
    document.getElementById('modalRating').textContent = `${product.rating} rating`;
    document.getElementById('modalReviews').textContent = `${product.reviews} reviews`;
    document.getElementById('modalDescription').textContent = product.description;
    
    // Set price
    const currentPrice = document.getElementById('modalCurrentPrice');
    const originalPrice = document.getElementById('modalOriginalPrice');
    const discount = document.getElementById('modalDiscount');
    
    if (product.discount) {
        currentPrice.textContent = `$${product.price}`;
        originalPrice.textContent = `$${product.originalPrice}`;
        discount.textContent = `${product.discount}% OFF`;
    } else {
        currentPrice.textContent = `$${product.price}`;
        originalPrice.textContent = '';
        discount.textContent = '';
    }
    
    // Load specifications
    loadProductSpecs(product.id);
    
    // Load color options
    loadColorOptions(product.id);
    
    // Set stock status
    const stockStatus = document.getElementById('stockStatus');
    const deliveryTime = document.getElementById('deliveryTime');
    
    if (product.stock > 10) {
        stockStatus.textContent = 'In Stock';
        stockStatus.className = 'stock-status in-stock';
        deliveryTime.textContent = 'Delivery in 2-3 days';
    } else if (product.stock > 0) {
        stockStatus.textContent = `Only ${product.stock} left!`;
        stockStatus.className = 'stock-status low-stock';
        deliveryTime.textContent = 'Delivery in 3-5 days';
    } else {
        stockStatus.textContent = 'Out of Stock';
        stockStatus.className = 'stock-status out-of-stock';
        deliveryTime.textContent = 'Backorder available';
    }
    
    // Reset quantity
    document.getElementById('productQty').value = 1;
    
    // Show modal
    document.getElementById('productModal').style.display = 'block';
    
    // Store current product for modal actions
    window.currentProduct = product;
}

function loadProductSpecs(productId) {
    // Simulate API call to load product specifications
    simulateLoadProductSpecs(productId)
        .then(specs => {
            const specsList = document.getElementById('modalSpecs');
            specsList.innerHTML = '';
            
            specs.forEach(spec => {
                const specElement = document.createElement('div');
                specElement.className = 'spec-item';
                specElement.innerHTML = `
                    <span class="spec-name">${spec.name}:</span>
                    <span class="spec-value">${spec.value}</span>
                `;
                specsList.appendChild(specElement);
            });
        })
        .catch(error => {
            console.error('Failed to load specifications:', error);
        });
}

function loadColorOptions(productId) {
    // Simulate API call to load color options
    simulateLoadColorOptions(productId)
        .then(colors => {
            const colorOptions = document.getElementById('colorOptions');
            colorOptions.innerHTML = '';
            
            colors.forEach(color => {
                const colorElement = document.createElement('div');
                colorElement.className = `color-option ${color.available ? '' : 'out-of-stock'}`;
                colorElement.style.backgroundColor = color.value;
                colorElement.setAttribute('data-color', color.name);
                colorElement.setAttribute('title', color.name);
                
                if (!color.available) {
                    colorElement.innerHTML = '<i class="fas fa-times"></i>';
                }
                
                colorOptions.appendChild(colorElement);
            });
        })
        .catch(error => {
            console.error('Failed to load color options:', error);
        });
}

function applyFilters() {
    const selectedCategories = Array.from(document.querySelectorAll('input[name="category"]:checked')).map(cb => cb.value);
    const selectedBrands = Array.from(document.querySelectorAll('input[name="brand"]:checked')).map(cb => cb.value);
    const maxPrice = parseInt(document.getElementById('priceRange').value);
    const minRating = parseInt(document.querySelector('input[name="rating"]:checked').value);
    
    let filteredProducts = window.allProducts || [];
    
    // Filter by category
    if (selectedCategories.length > 0) {
        filteredProducts = filteredProducts.filter(product => 
            selectedCategories.includes(product.category)
        );
    }
    
    // Filter by brand
    if (selectedBrands.length > 0) {
        filteredProducts = filteredProducts.filter(product => 
            selectedBrands.includes(product.brand.toLowerCase())
        );
    }
    
    // Filter by price
    filteredProducts = filteredProducts.filter(product => product.price <= maxPrice);
    
    // Filter by rating
    filteredProducts = filteredProducts.filter(product => product.rating >= minRating);
    
    renderProducts(filteredProducts);
}

function resetFilters() {
    // Reset all checkboxes
    document.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.checked = true;
    });
    
    // Reset radio buttons
    document.querySelector('input[name="rating"][value="4"]').checked = true;
    
    // Reset price range
    document.getElementById('priceRange').value = 1000;
    document.getElementById('maxPrice').textContent = '$1000';
    
    // Reset filter toggles
    document.querySelectorAll('.filter-toggle').forEach(toggle => toggle.classList.remove('active'));
    document.querySelector('.filter-toggle[data-filter="all"]').classList.add('active');
    
    // Show all products
    renderProducts(window.allProducts);
}

function filterByType(type) {
    let filteredProducts = window.allProducts || [];
    
    switch (type) {
        case 'trending':
            filteredProducts = filteredProducts.filter(product => product.isTrending);
            break;
        case 'new':
            filteredProducts = filteredProducts.filter(product => product.isNew);
            break;
        case 'sale':
            filteredProducts = filteredProducts.filter(product => product.discount > 0);
            break;
        // 'all' shows all products
    }
    
    renderProducts(filteredProducts);
}

function sortProducts() {
    const sortBy = document.getElementById('sortProducts').value;
    let sortedProducts = [...(window.filteredProducts || window.allProducts || [])];
    
    switch (sortBy) {
        case 'popular':
            sortedProducts.sort((a, b) => b.popularity - a.popularity);
            break;
        case 'newest':
            sortedProducts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
        case 'price-low':
            sortedProducts.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            sortedProducts.sort((a, b) => b.price - a.price);
            break;
        case 'rating':
            sortedProducts.sort((a, b) => b.rating - a.rating);
            break;
    }
    
    renderProducts(sortedProducts);
}

function searchProducts() {
    const searchTerm = document.getElementById('marketSearch').value.toLowerCase();
    
    if (!searchTerm) {
        renderProducts(window.allProducts);
        return;
    }
    
    const filteredProducts = window.allProducts.filter(product =>
        product.name.toLowerCase().includes(searchTerm) ||
        product.description.toLowerCase().includes(searchTerm) ||
        product.brand.toLowerCase().includes(searchTerm) ||
        product.category.toLowerCase().includes(searchTerm)
    );
    
    window.filteredProducts = filteredProducts;
    renderProducts(filteredProducts);
}

function addToCart(product) {
    // Simulate adding to cart
    simulateAddToCart(product.id)
        .then(() => {
            showNotification('Added to cart successfully', 'success');
            updateCartCount();
        })
        .catch(error => {
            showNotification('Failed to add to cart', 'error');
        });
}

function addToWishlist(product) {
    // Simulate adding to wishlist
    simulateAddToWishlist(product.id)
        .then(() => {
            showNotification('Added to wishlist', 'success');
        })
        .catch(error => {
            showNotification('Failed to add to wishlist', 'error');
        });
}

function addToWishlistFromModal() {
    if (window.currentProduct) {
        addToWishlist(window.currentProduct);
    }
}

function addToCartFromModal() {
    if (window.currentProduct) {
        const quantity = parseInt(document.getElementById('productQty').value);
        simulateAddToCart(window.currentProduct.id, quantity)
            .then(() => {
                showNotification(`Added ${quantity} item(s) to cart`, 'success');
                updateCartCount();
            })
            .catch(error => {
                showNotification('Failed to add to cart', 'error');
            });
    }
}

function buyNowFromModal() {
    if (window.currentProduct) {
        const quantity = parseInt(document.getElementById('productQty').value);
        simulateAddToCart(window.currentProduct.id, quantity)
            .then(() => {
                // Redirect to checkout page
                window.location.href = 'checkout.html';
            })
            .catch(error => {
                showNotification('Failed to proceed to checkout', 'error');
            });
    }
}

function updateCartCount() {
    // Simulate getting cart count
    simulateGetCartCount()
        .then(count => {
            document.getElementById('cartCount').textContent = count;
        })
        .catch(error => {
            console.error('Failed to get cart count:', error);
        });
}

function renderTrendingProducts(products) {
    const trendingList = document.querySelector('.trending-list');
    trendingList.innerHTML = '';
    
    products.forEach(product => {
        const productElement = document.createElement('div');
        productElement.className = 'trending-item';
        productElement.innerHTML = `
            <div class="trending-image">
                <div class="image-placeholder"></div>
            </div>
            <div class="trending-info">
                <h4>${product.name}</h4>
                <div class="trending-price">$${product.price}</div>
                <div class="trending-rating">
                    <i class="fas fa-star"></i> ${product.rating}
                </div>
            </div>
        `;
        trendingList.appendChild(productElement);
    });
}

function renderTopSellers(sellers) {
    const sellersList = document.querySelector('.sellers-list');
    sellersList.innerHTML = '';
    
    sellers.forEach(seller => {
        const sellerElement = document.createElement('div');
        sellerElement.className = 'seller-item';
        sellerElement.innerHTML = `
            <div class="seller-avatar">
                <img src="https://via.placeholder.com/40" alt="${seller.name}">
            </div>
            <div class="seller-info">
                <h4>${seller.name}</h4>
                <p>${seller.sales} sales • ${seller.rating} rating</p>
            </div>
            <div class="seller-badge">
                <i class="fas fa-medal"></i>
            </div>
        `;
        sellersList.appendChild(sellerElement);
    });
}

function renderRecentlyViewed(products) {
    const recentlyViewed = document.querySelector('.recently-viewed');
    recentlyViewed.innerHTML = '';
    
    products.forEach(product => {
        const productElement = document.createElement('div');
        productElement.className = 'recent-item';
        productElement.innerHTML = `
            <div class="recent-image">
                <div class="image-placeholder"></div>
            </div>
            <div class="recent-info">
                <h4>${product.name}</h4>
                <div class="recent-price">$${product.price}</div>
            </div>
        `;
        recentlyViewed.appendChild(productElement);
    });
}

// Simulation functions
function simulateLoadProducts() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const products = [
                {
                    id: 'P1001',
                    name: 'Wireless Earbuds Pro',
                    brand: 'Apple',
                    category: 'electronics',
                    price: 249.99,
                    originalPrice: 299.99,
                    discount: 16,
                    rating: 4.8,
                    reviews: 1245,
                    description: 'Premium wireless earbuds with active noise cancellation and spatial audio.',
                    stock: 25,
                    isNew: false,
                    isTrending: true,
                    popularity: 95,
                    createdAt: '2025-01-10'
                },
                {
                    id: 'P1002',
                    name: 'Mechanical Keyboard RGB',
                    brand: 'Razer',
                    category: 'accessories',
                    price: 129.99,
                    rating: 4.6,
                    reviews: 876,
                    description: 'Mechanical gaming keyboard with customizable RGB lighting and Cherry MX switches.',
                    stock: 15,
                    isNew: true,
                    isTrending: true,
                    popularity: 88,
                    createdAt: '2025-01-15'
                },
                {
                    id: 'P1003',
                    name: 'Smart Watch Series 5',
                    brand: 'Samsung',
                    category: 'electronics',
                    price: 349.99,
                    originalPrice: 399.99,
                    discount: 12,
                    rating: 4.7,
                    reviews: 956,
                    description: 'Advanced smartwatch with health monitoring, GPS, and LTE connectivity.',
                    stock: 8,
                    isNew: false,
                    isTrending: false,
                    popularity: 82,
                    createdAt: '2025-01-05'
                },
                {
                    id: 'P1004',
                    name: 'Gaming Mouse Wireless',
                    brand: 'Logitech',
                    category: 'accessories',
                    price: 79.99,
                    rating: 4.5,
                    reviews: 654,
                    description: 'Wireless gaming mouse with high-precision sensor and customizable buttons.',
                    stock: 30,
                    isNew: false,
                    isTrending: true,
                    popularity: 79,
                    createdAt: '2025-01-08'
                },
                {
                    id: 'P1005',
                    name: '4K Monitor 27"',
                    brand: 'Sony',
                    category: 'electronics',
                    price: 499.99,
                    rating: 4.9,
                    reviews: 432,
                    description: '27-inch 4K UHD monitor with HDR support and 144Hz refresh rate.',
                    stock: 12,
                    isNew: true,
                    isTrending: false,
                    popularity: 76,
                    createdAt: '2025-01-12'
                },
                {
                    id: 'P1006',
                    name: 'Noise Cancelling Headphones',
                    brand: 'Sony',
                    category: 'electronics',
                    price: 299.99,
                    originalPrice: 349.99,
                    discount: 14,
                    rating: 4.8,
                    reviews: 1123,
                    description: 'Premium over-ear headphones with industry-leading noise cancellation.',
                    stock: 18,
                    isNew: false,
                    isTrending: true,
                    popularity: 91,
                    createdAt: '2025-01-03'
                }
            ];
            resolve(products);
        }, 600);
    });
}

function simulateLoadAnalytics() {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({
                trending: [
                    {
                        id: 'P1001',
                        name: 'Wireless Earbuds Pro',
                        price: 249.99,
                        rating: 4.8
                    },
                    {
                        id: 'P1002',
                        name: 'Mechanical Keyboard RGB',
                        price: 129.99,
                        rating: 4.6
                    },
                    {
                        id: 'P1006',
                        name: 'Noise Cancelling Headphones',
                        price: 299.99,
                        rating: 4.8
                    }
                ],
                topSellers: [
                    {
                        name: 'TechGadgets Inc',
                        sales: 1245,
                        rating: 4.9
                    },
                    {
                        name: 'AudioExperts',
                        sales: 987,
                        rating: 4.8
                    },
                    {
                        name: 'GamingGear Co',
                        sales: 876,
                        rating: 4.7
                    }
                ],
                recentlyViewed: [
                    {
                        id: 'P1003',
                        name: 'Smart Watch Series 5',
                        price: 349.99
                    },
                    {
                        id: 'P1004',
                        name: 'Gaming Mouse Wireless',
                        price: 79.99
                    }
                ]
            });
        }, 500);
    });
}

function simulateLoadProductSpecs(productId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const specs = {
                'P1001': [
                    { name: 'Battery Life', value: '24 hours' },
                    { name: 'Connectivity', value: 'Bluetooth 5.2' },
                    { name: 'Noise Cancellation', value: 'Active' },
                    { name: 'Water Resistance', value: 'IPX4' }
                ],
                'P1002': [
                    { name: 'Switch Type', value: 'Cherry MX Brown' },
                    { name: 'Backlight', value: 'RGB' },
                    { name: 'Connectivity', value: 'USB-C' },
                    { name: 'Keycaps', value: 'Double-shot PBT' }
                ],
                'P1003': [
                    { name: 'Display', value: '1.4" AMOLED' },
                    { name: 'Battery Life', value: '2 days' },
                    { name: 'GPS', value: 'Built-in' },
                    { name: 'Water Resistance', value: '5 ATM' }
                ]
            };
            
            resolve(specs[productId] || []);
        }, 300);
    });
}

function simulateLoadColorOptions(productId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const colors = {
                'P1001': [
                    { name: 'White', value: '#ffffff', available: true },
                    { name: 'Black', value: '#000000', available: true },
                    { name: 'Space Gray', value: '#43464B', available: false }
                ],
                'P1002': [
                    { name: 'Black', value: '#000000', available: true },
                    { name: 'White', value: '#ffffff', available: true },
                    { name: 'Pink', value: '#ffcbdb', available: true }
                ],
                'P1003': [
                    { name: 'Black', value: '#000000', available: true },
                    { name: 'Silver', value: '#c0c0c0', available: true },
                    { name: 'Gold', value: '#ffd700', available: false }
                ]
            };
            
            resolve(colors[productId] || []);
        }, 300);
    });
}

function simulateAddToCart(productId, quantity = 1) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Added to cart:', productId, 'Quantity:', quantity);
            resolve({ success: true });
        }, 500);
    });
}

function simulateAddToWishlist(productId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Added to wishlist:', productId);
            resolve({ success: true });
        }, 500);
    });
}

function simulateGetCartCount() {
    return new Promise((resolve) => {
        setTimeout(() => {
            // Simulate random cart count
            resolve(Math.floor(Math.random() * 5) + 1);
        }, 200);
    });
}