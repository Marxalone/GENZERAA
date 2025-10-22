// ecommerce.js
document.addEventListener('DOMContentLoaded', function() {
    initEcommerce();
});

function initEcommerce() {
    // Check if user is logged in
    const token = localStorage.getItem('genzera_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    // Set up logout functionality
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Set up tabs
    initTabs();
    
    // Load products
    loadProducts();
    
    // Load cart
    loadCart();
    
    // Load orders
    loadOrders();
    
    // Set up checkout process
    initCheckout();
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

function initTabs() {
    const tabBtns = document.querySelectorAll('.ecommerce-tab');
    const tabPanes = document.querySelectorAll('.tab-pane');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabId = btn.getAttribute('data-tab');
            
            // Update active tab button
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Show corresponding tab pane
            tabPanes.forEach(pane => pane.classList.remove('active'));
            document.getElementById(`${tabId}Tab`).classList.add('active');
            
            // Load data for the tab if needed
            if (tabId === 'cart') {
                loadCart();
            } else if (tabId === 'orders') {
                loadOrders();
            }
        });
    });
}

function loadProducts() {
    // Simulate API call to load products
    simulateLoadProducts()
        .then(products => {
            renderProducts(products);
        })
        .catch(error => {
            console.error('Failed to load products:', error);
            showNotification('Failed to load products', 'error');
        });
}

function renderProducts(products) {
    const productsGrid = document.getElementById('productsGrid');
    productsGrid.innerHTML = '';
    
    if (products.length === 0) {
        productsGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-box-open"></i>
                <h3>No products found</h3>
                <p>Try adjusting your filters</p>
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
                <i class="fas fa-shopping-cart"></i> Add to Cart
            </button>
        </div>
    `;
    
    // Add event listeners
    div.querySelector('.btn-add-cart').addEventListener('click', () => {
        addToCart(product);
    });
    
    return div;
}

function loadCart() {
    // Simulate API call to load cart
    simulateLoadCart()
        .then(cart => {
            renderCart(cart);
            updateCartCount(cart.items.length);
        })
        .catch(error => {
            console.error('Failed to load cart:', error);
            showNotification('Failed to load cart', 'error');
        });
}

function renderCart(cart) {
    const cartItems = document.getElementById('cartItems');
    cartItems.innerHTML = '';
    
    if (cart.items.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-shopping-cart"></i>
                <h3>Your cart is empty</h3>
                <p>Add some items to get started</p>
            </div>
        `;
        updateCartSummary({ subtotal: 0, shipping: 0, tax: 0, total: 0 });
        return;
    }
    
    cart.items.forEach(item => {
        const cartItemElement = createCartItemElement(item);
        cartItems.appendChild(cartItemElement);
    });
    
    updateCartSummary(cart.summary);
}

function createCartItemElement(item) {
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML = `
        <div class="cart-item-image">
            <div class="image-placeholder"></div>
        </div>
        <div class="cart-item-info">
            <h4>${item.name}</h4>
            <p class="cart-item-brand">${item.brand}</p>
            <div class="cart-item-price">$${item.price} each</div>
        </div>
        <div class="cart-item-quantity">
            <button class="quantity-btn decrease" data-item-id="${item.id}">-</button>
            <span class="quantity">${item.quantity}</span>
            <button class="quantity-btn increase" data-item-id="${item.id}">+</button>
        </div>
        <div class="cart-item-total">$${(item.price * item.quantity).toFixed(2)}</div>
        <button class="cart-item-remove" data-item-id="${item.id}">
            <i class="fas fa-trash"></i>
        </button>
    `;
    
    // Add event listeners
    div.querySelector('.decrease').addEventListener('click', () => {
        updateCartItemQuantity(item.id, item.quantity - 1);
    });
    
    div.querySelector('.increase').addEventListener('click', () => {
        updateCartItemQuantity(item.id, item.quantity + 1);
    });
    
    div.querySelector('.cart-item-remove').addEventListener('click', () => {
        removeFromCart(item.id);
    });
    
    return div;
}

function updateCartSummary(summary) {
    document.getElementById('cartSubtotal').textContent = `$${summary.subtotal.toFixed(2)}`;
    document.getElementById('cartShipping').textContent = `$${summary.shipping.toFixed(2)}`;
    document.getElementById('cartTax').textContent = `$${summary.tax.toFixed(2)}`;
    document.getElementById('cartTotal').textContent = `$${summary.total.toFixed(2)}`;
}

function updateCartCount(count) {
    document.getElementById('cartCount').textContent = count;
}

function addToCart(product) {
    // Simulate adding to cart
    simulateAddToCart(product.id)
        .then(() => {
            showNotification('Added to cart successfully', 'success');
            loadCart(); // Refresh cart
        })
        .catch(error => {
            showNotification('Failed to add to cart', 'error');
        });
}

function updateCartItemQuantity(itemId, quantity) {
    if (quantity < 1) {
        removeFromCart(itemId);
        return;
    }
    
    // Simulate updating cart item quantity
    simulateUpdateCartItem(itemId, quantity)
        .then(() => {
            loadCart(); // Refresh cart
        })
        .catch(error => {
            showNotification('Failed to update quantity', 'error');
        });
}

function removeFromCart(itemId) {
    // Simulate removing from cart
    simulateRemoveFromCart(itemId)
        .then(() => {
            showNotification('Removed from cart', 'success');
            loadCart(); // Refresh cart
        })
        .catch(error => {
            showNotification('Failed to remove from cart', 'error');
        });
}

function loadOrders() {
    // Simulate API call to load orders
    simulateLoadOrders()
        .then(orders => {
            renderOrders(orders);
        })
        .catch(error => {
            console.error('Failed to load orders:', error);
            showNotification('Failed to load orders', 'error');
        });
}

function renderOrders(orders) {
    const ordersList = document.getElementById('ordersList');
    ordersList.innerHTML = '';
    
    if (orders.length === 0) {
        ordersList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-receipt"></i>
                <h3>No orders yet</h3>
                <p>Your orders will appear here</p>
            </div>
        `;
        return;
    }
    
    orders.forEach(order => {
        const orderElement = createOrderElement(order);
        ordersList.appendChild(orderElement);
    });
}

function createOrderElement(order) {
    const div = document.createElement('div');
    div.className = 'order-item';
    div.innerHTML = `
        <div class="order-header">
            <span class="order-id">Order #${order.id}</span>
            <span class="order-date">${order.date}</span>
            <span class="order-status ${order.status}">${order.status}</span>
        </div>
        <div class="order-content">
            <div class="order-products">
                ${order.items.map(item => `
                    <div class="order-product">
                        <div class="product-image">
                            <div class="image-placeholder"></div>
                        </div>
                        <div class="product-info">
                            <h5>${item.name}</h5>
                            <p>Quantity: ${item.quantity}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
            <div class="order-total">$${order.total.toFixed(2)}</div>
        </div>
        <div class="order-actions">
            <button class="btn-action view-order" data-order-id="${order.id}">
                <i class="fas fa-eye"></i> View Details
            </button>
            ${order.status === 'pending' ? `
                <button class="btn-action cancel-order" data-order-id="${order.id}">
                    <i class="fas fa-times"></i> Cancel Order
                </button>
            ` : ''}
            ${order.status === 'shipped' ? `
                <button class="btn-action track-order" data-order-id="${order.id}">
                    <i class="fas fa-map-marker-alt"></i> Track Package
                </button>
            ` : ''}
        </div>
    `;
    
    // Add event listeners
    div.querySelector('.view-order').addEventListener('click', () => {
        viewOrderDetails(order.id);
    });
    
    if (order.status === 'pending') {
        div.querySelector('.cancel-order').addEventListener('click', () => {
            cancelOrder(order.id);
        });
    }
    
    if (order.status === 'shipped') {
        div.querySelector('.track-order').addEventListener('click', () => {
            trackOrder(order.id);
        });
    }
    
    return div;
}

function initCheckout() {
    // Proceed to checkout button
    document.getElementById('proceedCheckout').addEventListener('click', () => {
        // Switch to checkout tab
        document.querySelectorAll('.ecommerce-tab').forEach(tab => tab.classList.remove('active'));
        document.querySelector('.ecommerce-tab[data-tab="checkout"]').classList.add('active');
        
        document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
        document.getElementById('checkoutTab').classList.add('active');
    });
    
    // Checkout steps navigation
    document.getElementById('nextToPayment').addEventListener('click', () => {
        if (validateShippingForm()) {
            goToStep(2);
        }
    });
    
    document.getElementById('backToShipping').addEventListener('click', () => {
        goToStep(1);
    });
    
    document.getElementById('nextToReview').addEventListener('click', () => {
        if (validatePaymentForm()) {
            updateReviewSection();
            goToStep(3);
        }
    });
    
    document.getElementById('backToPayment').addEventListener('click', () => {
        goToStep(2);
    });
    
    document.getElementById('placeOrder').addEventListener('click', () => {
        placeOrder();
    });
    
    // Payment method selection
    document.querySelectorAll('.payment-method').forEach(method => {
        method.addEventListener('click', () => {
            document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('active'));
            method.classList.add('active');
        });
    });
}

function validateShippingForm() {
    const form = document.getElementById('shippingForm');
    const inputs = form.querySelectorAll('input[required], select[required]');
    let isValid = true;
    
    inputs.forEach(input => {
        if (!input.value.trim()) {
            input.style.borderColor = '#ff3860';
            isValid = false;
        } else {
            input.style.borderColor = '';
        }
    });
    
    if (!isValid) {
        showNotification('Please fill in all required fields', 'error');
    }
    
    return isValid;
}

function validatePaymentForm() {
    const form = document.getElementById('paymentForm');
    const inputs = form.querySelectorAll('input[required]');
    let isValid = true;
    
    inputs.forEach(input => {
        if (!input.value.trim()) {
            input.style.borderColor = '#ff3860';
            isValid = false;
        } else {
            input.style.borderColor = '';
        }
    });
    
    // Basic card validation
    const cardNumber = document.getElementById('cardNumber').value;
    const cardExpiry = document.getElementById('cardExpiry').value;
    const cardCVC = document.getElementById('cardCVC').value;
    
    if (cardNumber.replace(/\s/g, '').length !== 16) {
        document.getElementById('cardNumber').style.borderColor = '#ff3860';
        isValid = false;
    }
    
    if (!cardExpiry.match(/^(0[1-9]|1[0-2])\/([0-9]{2})$/)) {
        document.getElementById('cardExpiry').style.borderColor = '#ff3860';
        isValid = false;
    }
    
    if (cardCVC.length !== 3) {
        document.getElementById('cardCVC').style.borderColor = '#ff3860';
        isValid = false;
    }
    
    if (!isValid) {
        showNotification('Please check your payment information', 'error');
    }
    
    return isValid;
}

function goToStep(step) {
    // Update steps
    document.querySelectorAll('.step').forEach(stepEl => {
        stepEl.classList.remove('active');
        if (parseInt(stepEl.getAttribute('data-step')) <= step) {
            stepEl.classList.add('active');
        }
    });
    
    // Show current step content
    document.querySelectorAll('.checkout-step').forEach(stepContent => {
        stepContent.classList.remove('active');
    });
    
    if (step === 1) {
        document.getElementById('shippingStep').classList.add('active');
    } else if (step === 2) {
        document.getElementById('paymentStep').classList.add('active');
    } else if (step === 3) {
        document.getElementById('reviewStep').classList.add('active');
    }
}

function updateReviewSection() {
    // Update shipping info
    const shippingInfo = `
        <p>${document.getElementById('shippingFirstName').value} ${document.getElementById('shippingLastName').value}</p>
        <p>${document.getElementById('shippingAddress').value}</p>
        <p>${document.getElementById('shippingCity').value}, ${document.getElementById('shippingState').value} ${document.getElementById('shippingZip').value}</p>
        <p>${document.getElementById('shippingCountry').value}</p>
        <p>${document.getElementById('shippingEmail').value}</p>
        <p>${document.getElementById('shippingPhone').value}</p>
    `;
    document.getElementById('reviewShipping').innerHTML = shippingInfo;
    
    // Update payment info
    const paymentMethod = document.querySelector('.payment-method.active').getAttribute('data-method');
    const paymentInfo = `
        <p>${paymentMethod.charAt(0).toUpperCase() + paymentMethod.slice(1)}</p>
        <p>Card ending in ${document.getElementById('cardNumber').value.slice(-4)}</p>
        <p>Expires: ${document.getElementById('cardExpiry').value}</p>
    `;
    document.getElementById('reviewPayment').innerHTML = paymentInfo;
    
    // Update order items and total (would come from cart)
    document.getElementById('reviewTotal').textContent = '$129.99'; // Example total
}

function placeOrder() {
    // Simulate placing order
    simulatePlaceOrder()
        .then(order => {
            showNotification('Order placed successfully!', 'success');
            
            // Clear cart
            simulateClearCart();
            
            // Redirect to orders tab
            setTimeout(() => {
                document.querySelectorAll('.ecommerce-tab').forEach(tab => tab.classList.remove('active'));
                document.querySelector('.ecommerce-tab[data-tab="orders"]').classList.add('active');
                
                document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
                document.getElementById('ordersTab').classList.add('active');
                
                loadOrders(); // Refresh orders
                loadCart(); // Refresh cart (should be empty)
            }, 1500);
        })
        .catch(error => {
            showNotification('Failed to place order', 'error');
        });
}

function viewOrderDetails(orderId) {
    // Simulate viewing order details
    showNotification(`Viewing order details for #${orderId}`, 'info');
    // In a real application, this would open a modal or redirect to order details page
}

function cancelOrder(orderId) {
    if (confirm('Are you sure you want to cancel this order?')) {
        // Simulate canceling order
        simulateCancelOrder(orderId)
            .then(() => {
                showNotification('Order cancelled successfully', 'success');
                loadOrders(); // Refresh orders
            })
            .catch(error => {
                showNotification('Failed to cancel order', 'error');
            });
    }
}

function trackOrder(orderId) {
    // Simulate tracking order
    showNotification(`Tracking order #${orderId}`, 'info');
    // In a real application, this would open a tracking modal or redirect to tracking page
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
                    price: 249.99,
                    originalPrice: 299.99,
                    discount: 16,
                    rating: 4.8,
                    reviews: 1245,
                    isNew: false
                },
                {
                    id: 'P1002',
                    name: 'Mechanical Keyboard RGB',
                    brand: 'Razer',
                    price: 129.99,
                    rating: 4.6,
                    reviews: 876,
                    isNew: true
                },
                {
                    id: 'P1003',
                    name: 'Smart Watch Series 5',
                    brand: 'Samsung',
                    price: 349.99,
                    originalPrice: 399.99,
                    discount: 12,
                    rating: 4.7,
                    reviews: 956,
                    isNew: false
                }
            ];
            resolve(products);
        }, 600);
    });
}

function simulateLoadCart() {
    return new Promise((resolve) => {
        setTimeout(() => {
            // Simulate empty cart sometimes
            if (Math.random() > 0.5) {
                resolve({
                    items: [],
                    summary: {
                        subtotal: 0,
                        shipping: 0,
                        tax: 0,
                        total: 0
                    }
                });
            } else {
                resolve({
                    items: [
                        {
                            id: 'P1001',
                            name: 'Wireless Earbuds Pro',
                            brand: 'Apple',
                            price: 249.99,
                            quantity: 1
                        },
                        {
                            id: 'P1002',
                            name: 'Mechanical Keyboard RGB',
                            brand: 'Razer',
                            price: 129.99,
                            quantity: 2
                        }
                    ],
                    summary: {
                        subtotal: 249.99 + (129.99 * 2),
                        shipping: 9.99,
                        tax: (249.99 + (129.99 * 2)) * 0.08,
                        total: 249.99 + (129.99 * 2) + 9.99 + ((249.99 + (129.99 * 2)) * 0.08)
                    }
                });
            }
        }, 500);
    });
}

function simulateAddToCart(productId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Added to cart:', productId);
            resolve({ success: true });
        }, 500);
    });
}

function simulateUpdateCartItem(itemId, quantity) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Updated cart item:', itemId, 'Quantity:', quantity);
            resolve({ success: true });
        }, 500);
    });
}

function simulateRemoveFromCart(itemId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Removed from cart:', itemId);
            resolve({ success: true });
        }, 500);
    });
}

function simulateClearCart() {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Cart cleared');
            resolve({ success: true });
        }, 500);
    });
}

function simulateLoadOrders() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const orders = [
                {
                    id: 'ORD12345',
                    date: '2025-01-15',
                    status: 'delivered',
                    items: [
                        { name: 'Wireless Earbuds Pro', quantity: 1 },
                        { name: 'Mechanical Keyboard RGB', quantity: 1 }
                    ],
                    total: 379.98
                },
                {
                    id: 'ORD12346',
                    date: '2025-01-14',
                    status: 'shipped',
                    items: [
                        { name: 'Smart Watch Series 5', quantity: 1 }
                    ],
                    total: 349.99
                },
                {
                    id: 'ORD12347',
                    date: '2025-01-10',
                    status: 'processing',
                    items: [
                        { name: 'Web Development Course', quantity: 1 }
                    ],
                    total: 89.99
                }
            ];
            resolve(orders);
        }, 600);
    });
}

function simulatePlaceOrder() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const order = {
                id: 'ORD' + Math.floor(Math.random() * 10000),
                date: new Date().toISOString().split('T')[0],
                status: 'pending',
                total: 129.99
            };
            console.log('Order placed:', order);
            resolve(order);
        }, 1500);
    });
}

function simulateCancelOrder(orderId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Order cancelled:', orderId);
            resolve({ success: true });
        }, 800);
    });
}