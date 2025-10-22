// cart.js - Real implementation with API calls
document.addEventListener('DOMContentLoaded', function() {
    initCart();
});

// API base URL
const API_BASE_URL = 'http://localhost:4000/api';

function initCart() {
    // Check if user is logged in
    const token = localStorage.getItem('genzera_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    // Set up logout functionality
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Load cart items
    loadCart();
    
    // Set up event listeners
    document.getElementById('clearCartBtn').addEventListener('click', clearCart);
    document.getElementById('applyPromoBtn').addEventListener('click', applyPromoCode);
    document.getElementById('checkoutBtn').addEventListener('click', proceedToCheckout);
    
    // Load suggestions
    loadSuggestions();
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

// API request helper
async function apiRequest(url, options = {}) {
    const token = localStorage.getItem('genzera_token');
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    };
    
    const mergedOptions = { ...defaultOptions, ...options };
    
    try {
        const response = await fetch(`${API_BASE_URL}${url}`, mergedOptions);
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API request error:', error);
        throw error;
    }
}

async function loadCart() {
    try {
        const cart = await apiRequest('/cart');
        renderCart(cart);
        updateCartSummary(cart);
        updateCartCount(cart.items.length);
    } catch (error) {
        console.error('Failed to load cart:', error);
        showNotification('Failed to load cart', 'error');
    }
}

function renderCart(cart) {
    const cartItems = document.getElementById('cartItems');
    const itemsCount = document.getElementById('itemsCount');
    
    itemsCount.textContent = cart.items.length;
    
    if (cart.items.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <h3>Your cart is empty</h3>
                <p>Add some items to get started</p>
                <a href="market.html" class="btn-primary">Continue Shopping</a>
            </div>
        `;
        return;
    }
    
    cartItems.innerHTML = '';
    
    cart.items.forEach(item => {
        const cartItemElement = createCartItemElement(item);
        cartItems.appendChild(cartItemElement);
    });
}

function createCartItemElement(item) {
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.innerHTML = `
        <div class="cart-item-image">
            ${item.product.images && item.product.images.length > 0 ? 
                `<img src="${item.product.images[0].url}" alt="${item.product.name}">` : 
                `<div class="image-placeholder"></div>`}
        </div>
        <div class="cart-item-info">
            <h3>${item.product.name}</h3>
            <p class="cart-item-brand">${item.product.brand}</p>
            <div class="cart-item-price">$${item.product.price} each</div>
        </div>
        <div class="cart-item-quantity">
            <button class="quantity-btn decrease" data-item-id="${item._id}">-</button>
            <span class="quantity">${item.quantity}</span>
            <button class="quantity-btn increase" data-item-id="${item._id}">+</button>
        </div>
        <div class="cart-item-total">$${(item.product.price * item.quantity).toFixed(2)}</div>
        <button class="cart-item-remove" data-item-id="${item._id}">
            <i class="fas fa-trash"></i>
        </button>
    `;
    
    // Add event listeners
    div.querySelector('.decrease').addEventListener('click', () => {
        updateCartItemQuantity(item._id, item.quantity - 1);
    });
    
    div.querySelector('.increase').addEventListener('click', () => {
        updateCartItemQuantity(item._id, item.quantity + 1);
    });
    
    div.querySelector('.cart-item-remove').addEventListener('click', () => {
        removeFromCart(item._id);
    });
    
    return div;
}

function calculateCartSummary(cart) {
    const subtotal = cart.items.reduce((total, item) => {
        return total + (item.product.price * item.quantity);
    }, 0);
    
    const shipping = subtotal > 50 ? 0 : 9.99;
    const tax = subtotal * 0.08; // 8% tax
    const discount = cart.discount || 0;
    const total = subtotal + shipping + tax - discount;
    
    return {
        subtotal: subtotal.toFixed(2),
        shipping: shipping.toFixed(2),
        tax: tax.toFixed(2),
        discount: discount.toFixed(2),
        total: total.toFixed(2)
    };
}

function updateCartSummary(cart) {
    const summary = calculateCartSummary(cart);
    
    document.getElementById('cartSubtotal').textContent = `$${summary.subtotal}`;
    document.getElementById('cartShipping').textContent = `$${summary.shipping}`;
    document.getElementById('cartTax').textContent = `$${summary.tax}`;
    document.getElementById('cartDiscount').textContent = `-$${summary.discount}`;
    document.getElementById('cartTotal').textContent = `$${summary.total}`;
}

function updateCartCount(count) {
    document.getElementById('cartCount').textContent = count;
}

async function updateCartItemQuantity(itemId, quantity) {
    try {
        await apiRequest(`/cart/update/${itemId}`, {
            method: 'PUT',
            body: JSON.stringify({ quantity })
        });
        
        loadCart(); // Refresh cart
    } catch (error) {
        console.error('Failed to update quantity:', error);
        showNotification('Failed to update quantity', 'error');
    }
}

async function removeFromCart(itemId) {
    try {
        await apiRequest(`/cart/remove/${itemId}`, {
            method: 'DELETE'
        });
        
        showNotification('Removed from cart', 'success');
        loadCart(); // Refresh cart
    } catch (error) {
        console.error('Failed to remove from cart:', error);
        showNotification('Failed to remove from cart', 'error');
    }
}

async function clearCart() {
    if (confirm('Are you sure you want to clear your cart?')) {
        try {
            await apiRequest('/cart/clear', {
                method: 'DELETE'
            });
            
            showNotification('Cart cleared', 'success');
            loadCart(); // Refresh cart
        } catch (error) {
            console.error('Failed to clear cart:', error);
            showNotification('Failed to clear cart', 'error');
        }
    }
}

async function applyPromoCode() {
    const promoCode = document.getElementById('promoCodeInput').value.trim();
    const promoMessage = document.getElementById('promoMessage');
    
    if (!promoCode) {
        promoMessage.textContent = 'Please enter a promo code';
        promoMessage.className = 'promo-message error';
        return;
    }
    
    try {
        const result = await apiRequest('/cart/apply-promo', {
            method: 'POST',
            body: JSON.stringify({ code: promoCode })
        });
        
        promoMessage.textContent = result.message;
        promoMessage.className = 'promo-message success';
        loadCart(); // Refresh cart to show updated discount
    } catch (error) {
        promoMessage.textContent = error.message;
        promoMessage.className = 'promo-message error';
    }
}

async function proceedToCheckout() {
    // Check if cart is empty
    const cartItems = document.getElementById('cartItems');
    if (cartItems.querySelector('.empty-cart')) {
        showNotification('Your cart is empty', 'error');
        return;
    }
    
    try {
        // Get user data
        const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
        
        // Get cart data
        const cart = await apiRequest('/cart');
        const summary = calculateCartSummary(cart);
        
        // Initialize Paystack
        const handler = PaystackPop.setup({
            key: 'pk_test_74cd582b35779c9fb10b89657ee02f7850440d7d', // Replace with your public key
            email: user.email,
            amount: Math.round(summary.total * 100), // Convert to kobo
            currency: 'NGN',
            ref: 'GENZERA_' + Math.floor((Math.random() * 1000000000) + 1), // Generate a unique reference
            metadata: {
                custom_fields: [
                    {
                        display_name: "Customer Name",
                        variable_name: "customer_name",
                        value: `${user.firstName} ${user.lastName}`
                    }
                ]
            },
            callback: function(response) {
                // Payment successful
                handlePaymentSuccess(response, cart, summary.total);
            },
            onClose: function() {
                // Payment closed
                showNotification('Payment cancelled', 'info');
            }
        });
        
        handler.openIframe();
    } catch (error) {
        console.error('Checkout error:', error);
        showNotification('Failed to process checkout', 'error');
    }
}

async function handlePaymentSuccess(response, cart, amount) {
    try {
        // Save order to database
        const orderData = {
            paymentReference: response.reference,
            amount: amount,
            items: cart.items,
            status: 'completed'
        };
        
        await apiRequest('/orders', {
            method: 'POST',
            body: JSON.stringify(orderData)
        });
        
        // Clear cart after successful payment
        await apiRequest('/cart/clear', {
            method: 'DELETE'
        });
        
        // Show success message
        showNotification('Payment successful! Order placed.', 'success');
        
        // Redirect to orders page
        setTimeout(() => {
            window.location.href = 'orders.html';
        }, 2000);
    } catch (error) {
        console.error('Error processing order:', error);
        showNotification('Payment successful but order processing failed. Please contact support.', 'error');
    }
}

async function loadSuggestions() {
    try {
        const response = await apiRequest('/products/suggestions');
        renderSuggestions(response);
    } catch (error) {
        console.error('Failed to load suggestions:', error);
    }
}

function renderSuggestions(suggestions) {
    const suggestionsGrid = document.getElementById('suggestionsGrid');
    suggestionsGrid.innerHTML = '';
    
    suggestions.forEach(product => {
        const suggestionElement = createSuggestionElement(product);
        suggestionsGrid.appendChild(suggestionElement);
    });
}

function createSuggestionElement(product) {
    const div = document.createElement('div');
    div.className = 'suggestion-item';
    div.innerHTML = `
        <div class="suggestion-image">
            ${product.images && product.images.length > 0 ? 
                `<img src="${product.images[0].url}" alt="${product.name}">` : 
                `<div class="image-placeholder"></div>`}
        </div>
        <div class="suggestion-info">
            <h4>${product.name}</h4>
            <div class="suggestion-price">$${product.price}</div>
            <button class="btn-add-suggestion" data-product-id="${product._id}">
                <i class="fas fa-plus"></i> Add to Cart
            </button>
        </div>
    `;
    
    // Add event listener
    div.querySelector('.btn-add-suggestion').addEventListener('click', () => {
        addToCart(product._id);
    });
    
    return div;
}

async function addToCart(productId) {
    try {
        await apiRequest('/cart/add', {
            method: 'POST',
            body: JSON.stringify({ productId, quantity: 1 })
        });
        
        showNotification('Added to cart successfully', 'success');
        loadCart(); // Refresh cart
    } catch (error) {
        console.error('Failed to add to cart:', error);
        showNotification('Failed to add to cart', 'error');
    }
}

function showNotification(message, type = 'info') {
    const notificationContainer = document.getElementById('notificationContainer');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    let icon = 'info-circle';
    switch (type) {
        case 'success':
            icon = 'check-circle';
            break;
        case 'error':
            icon = 'exclamation-circle';
            break;
        case 'warning':
            icon = 'exclamation-triangle';
            break;
    }
    
    notification.innerHTML = `
        <i class="fas fa-${icon} icon"></i>
        <div class="message">${message}</div>
        <button class="close"><i class="fas fa-times"></i></button>
    `;
    
    const closeBtn = notification.querySelector('.close');
    closeBtn.addEventListener('click', () => {
        notification.style.animation = 'slideIn 0.3s ease-out reverse';
        setTimeout(() => notification.remove(), 300);
    });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideIn 0.3s ease-out reverse';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
    
    notificationContainer.appendChild(notification);
}