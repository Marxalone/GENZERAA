// profile.js
document.addEventListener('DOMContentLoaded', function() {
    initProfile();
});

function initProfile() {
    // Check if user is logged in
    const token = localStorage.getItem('genzera_token');
    const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
    
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    // Set up logout functionality
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Load user data
    loadUserData(user);
    
    // Set up tabs
    initTabs();
    
    // Set up forms
    initForms();
    
    // Set up avatar modal
    initAvatarModal();
    
    // Load additional data
    loadUserStats();
    loadOrders();
    loadWishlist();
    loadSessions();
}

function loadUserData(user) {
    // Populate user data
    document.getElementById('userFullName').textContent = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'User Name';
    document.getElementById('userEmail').textContent = user.email || 'user@example.com';
    document.getElementById('userRole').textContent = user.role ? `${user.role.charAt(0).toUpperCase() + user.role.slice(1)} Account` : 'Buyer Account';
    document.getElementById('memberSince').textContent = user.joinDate || '2025';
    
    // Populate form fields
    document.getElementById('firstName').value = user.firstName || '';
    document.getElementById('lastName').value = user.lastName || '';
    document.getElementById('email').value = user.email || '';
    document.getElementById('phone').value = user.phone || '';
    document.getElementById('bio').value = user.bio || '';
    
    // Set avatar if available
    if (user.avatar) {
        document.getElementById('userAvatar').src = user.avatar;
    }
}

function initTabs() {
    const tabBtns = document.querySelectorAll('.profile-tab');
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
            if (tabId === 'orders') {
                loadOrders();
            } else if (tabId === 'wishlist') {
                loadWishlist();
            } else if (tabId === 'security') {
                loadSessions();
            }
        });
    });
}

function initForms() {
    // Personal info form
    document.getElementById('personalForm').addEventListener('submit', handlePersonalInfoUpdate);
    
    // Password form
    document.getElementById('passwordForm').addEventListener('submit', handlePasswordChange);
    
    // Password strength indicator
    document.getElementById('newPassword').addEventListener('input', checkPasswordStrength);
    
    // Two-factor toggle
    document.getElementById('twoFactorToggle').addEventListener('change', handleTwoFactorToggle);
    
    // Notification toggles
    document.getElementById('emailNotifications').addEventListener('change', handleNotificationToggle);
    document.getElementById('courseNotifications').addEventListener('change', handleNotificationToggle);
    document.getElementById('promoNotifications').addEventListener('change', handleNotificationToggle);
    
    // Privacy toggles
    document.getElementById('publicProfile').addEventListener('change', handlePrivacyToggle);
    document.getElementById('dataSharing').addEventListener('change', handlePrivacyToggle);
    
    // Danger zone buttons
    document.getElementById('deleteAccountBtn').addEventListener('click', handleDeleteAccount);
    document.getElementById('exportDataBtn').addEventListener('click', handleExportData);
    
    // Orders filter
    document.getElementById('ordersFilter').addEventListener('change', filterOrders);
    document.getElementById('ordersSearch').addEventListener('input', searchOrders);
    
    // Wishlist filter
    document.getElementById('wishlistFilter').addEventListener('change', filterWishlist);
    document.getElementById('wishlistSearch').addEventListener('input', searchWishlist);
}

function initAvatarModal() {
    const avatarModal = document.getElementById('avatarModal');
    const editAvatarBtn = document.getElementById('editAvatarBtn');
    const closeAvatarModal = document.getElementById('closeAvatarModal');
    const chooseAvatarBtn = document.getElementById('chooseAvatarBtn');
    const avatarFile = document.getElementById('avatarFile');
    const uploadAvatarBtn = document.getElementById('uploadAvatarBtn');
    const avatarPreview = document.getElementById('avatarPreview').querySelector('img');
    
    editAvatarBtn.addEventListener('click', () => {
        avatarModal.style.display = 'block';
    });
    
    closeAvatarModal.addEventListener('click', () => {
        avatarModal.style.display = 'none';
    });
    
    chooseAvatarBtn.addEventListener('click', () => {
        avatarFile.click();
    });
    
    avatarFile.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (e) => {
                avatarPreview.src = e.target.result;
                uploadAvatarBtn.disabled = false;
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    });
    
    uploadAvatarBtn.addEventListener('click', handleAvatarUpload);
    
    window.addEventListener('click', (e) => {
        if (e.target === avatarModal) {
            avatarModal.style.display = 'none';
        }
    });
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

function handlePersonalInfoUpdate(e) {
    e.preventDefault();
    
    const formData = {
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        bio: document.getElementById('bio').value
    };
    
    // Simulate API call to update personal info
    simulateUpdatePersonalInfo(formData)
        .then(() => {
            // Update local user data
            const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
            Object.assign(user, formData);
            localStorage.setItem('genzera_user', JSON.stringify(user));
            
            // Update displayed user info
            document.getElementById('userFullName').textContent = `${user.firstName} ${user.lastName}`;
            
            showNotification('Personal information updated successfully', 'success');
        })
        .catch(error => {
            showNotification('Failed to update personal information', 'error');
        });
}

function handlePasswordChange(e) {
    e.preventDefault();
    
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (newPassword !== confirmPassword) {
        showNotification('New passwords do not match', 'error');
        return;
    }
    
    if (newPassword.length < 6) {
        showNotification('Password must be at least 6 characters', 'error');
        return;
    }
    
    // Simulate API call to change password
    simulateChangePassword(currentPassword, newPassword)
        .then(() => {
            // Clear form
            document.getElementById('passwordForm').reset();
            document.getElementById('passwordStrength').querySelector('.strength-bar').style.width = '0%';
            document.getElementById('passwordStrength').querySelector('.strength-text').textContent = 'Password strength';
            
            showNotification('Password updated successfully', 'success');
        })
        .catch(error => {
            showNotification('Failed to update password', 'error');
        });
}

function checkPasswordStrength() {
    const password = document.getElementById('newPassword').value;
    const strengthBar = document.getElementById('passwordStrength').querySelector('.strength-bar');
    const strengthText = document.getElementById('passwordStrength').querySelector('.strength-text');
    
    // Simple password strength calculation
    let strength = 0;
    if (password.length > 6) strength += 25;
    if (password.length > 10) strength += 25;
    if (/[A-Z]/.test(password)) strength += 25;
    if (/[0-9]/.test(password)) strength += 25;
    
    strengthBar.style.width = `${strength}%`;
    
    if (strength < 25) {
        strengthBar.style.backgroundColor = '#ff3860';
        strengthText.textContent = 'Weak';
    } else if (strength < 50) {
        strengthBar.style.backgroundColor = '#ffcc00';
        strengthText.textContent = 'Fair';
    } else if (strength < 75) {
        strengthBar.style.backgroundColor = '#00a2ff';
        strengthText.textContent = 'Good';
    } else {
        strengthBar.style.backgroundColor = '#00ff9d';
        strengthText.textContent = 'Strong';
    }
}

function handleTwoFactorToggle(e) {
    const enabled = e.target.checked;
    
    // Simulate API call to toggle two-factor authentication
    simulateToggleTwoFactor(enabled)
        .then(() => {
            showNotification(`Two-factor authentication ${enabled ? 'enabled' : 'disabled'}`, 'success');
        })
        .catch(error => {
            showNotification('Failed to update two-factor authentication', 'error');
            e.target.checked = !enabled; // Revert toggle
        });
}

function handleNotificationToggle(e) {
    const type = e.target.id;
    const enabled = e.target.checked;
    
    // Simulate API call to update notification preferences
    simulateUpdateNotificationPreference(type, enabled)
        .then(() => {
            showNotification('Notification preference updated', 'success');
        })
        .catch(error => {
            showNotification('Failed to update notification preference', 'error');
            e.target.checked = !enabled; // Revert toggle
        });
}

function handlePrivacyToggle(e) {
    const type = e.target.id;
    const enabled = e.target.checked;
    
    // Simulate API call to update privacy settings
    simulateUpdatePrivacySetting(type, enabled)
        .then(() => {
            showNotification('Privacy setting updated', 'success');
        })
        .catch(error => {
            showNotification('Failed to update privacy setting', 'error');
            e.target.checked = !enabled; // Revert toggle
        });
}

function handleDeleteAccount() {
    if (confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
        // Simulate API call to delete account
        simulateDeleteAccount()
            .then(() => {
                showNotification('Account deleted successfully', 'success');
                
                // Clear local storage and redirect
                localStorage.removeItem('genzera_token');
                localStorage.removeItem('genzera_user');
                
                setTimeout(() => {
                    window.location.href = 'index.html';
                }, 1500);
            })
            .catch(error => {
                showNotification('Failed to delete account', 'error');
            });
    }
}

function handleExportData() {
    // Simulate API call to export data
    simulateExportData()
        .then(() => {
            showNotification('Data export started. You will receive an email when it\'s ready.', 'success');
        })
        .catch(error => {
            showNotification('Failed to start data export', 'error');
        });
}

function handleAvatarUpload() {
    const avatarFile = document.getElementById('avatarFile').files[0];
    if (!avatarFile) return;
    
    // Simulate API call to upload avatar
    simulateUploadAvatar(avatarFile)
        .then(avatarUrl => {
            // Update user avatar in local storage
            const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
            user.avatar = avatarUrl;
            localStorage.setItem('genzera_user', JSON.stringify(user));
            
            // Update displayed avatar
            document.getElementById('userAvatar').src = avatarUrl;
            
            // Close modal
            document.getElementById('avatarModal').style.display = 'none';
            
            showNotification('Avatar updated successfully', 'success');
        })
        .catch(error => {
            showNotification('Failed to upload avatar', 'error');
        });
}

function loadUserStats() {
    // Simulate API call to load user stats
    simulateLoadUserStats()
        .then(stats => {
            document.getElementById('ordersCount').textContent = stats.orders;
            document.getElementById('coursesCount').textContent = stats.courses;
            document.getElementById('wishlistCount').textContent = stats.wishlist;
        })
        .catch(error => {
            console.error('Failed to load user stats:', error);
        });
}

function loadOrders() {
    // Simulate API call to load orders
    simulateLoadOrders()
        .then(orders => {
            window.allOrders = orders; // Store for filtering
            renderOrders(orders);
        })
        .catch(error => {
            console.error('Failed to load orders:', error);
            showNotification('Failed to load orders', 'error');
        });
}

function loadWishlist() {
    // Simulate API call to load wishlist
    simulateLoadWishlist()
        .then(items => {
            window.allWishlistItems = items; // Store for filtering
            renderWishlist(items);
        })
        .catch(error => {
            console.error('Failed to load wishlist:', error);
            showNotification('Failed to load wishlist', 'error');
        });
}

function loadSessions() {
    // Simulate API call to load active sessions
    simulateLoadSessions()
        .then(sessions => {
            const sessionsList = document.getElementById('sessionsList');
            sessionsList.innerHTML = '';
            
            sessions.forEach(session => {
                const sessionElement = createSessionElement(session);
                sessionsList.appendChild(sessionElement);
            });
        })
        .catch(error => {
            console.error('Failed to load sessions:', error);
        });
}

function renderOrders(orders) {
    const ordersList = document.getElementById('ordersList');
    ordersList.innerHTML = '';
    
    if (orders.length === 0) {
        ordersList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-shopping-bag"></i>
                <h3>No orders found</h3>
                <p>You haven't placed any orders yet</p>
            </div>
        `;
        return;
    }
    
    orders.forEach(order => {
        const orderElement = createOrderElement(order);
        ordersList.appendChild(orderElement);
    });
}

function renderWishlist(items) {
    const wishlistGrid = document.getElementById('wishlistGrid');
    wishlistGrid.innerHTML = '';
    
    if (items.length === 0) {
        wishlistGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-heart"></i>
                <h3>Your wishlist is empty</h3>
                <p>Start adding items you love!</p>
            </div>
        `;
        return;
    }
    
    items.forEach(item => {
        const itemElement = createWishlistItemElement(item);
        wishlistGrid.appendChild(itemElement);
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
            <div class="order-product">
                <div class="product-image">
                    <div class="image-placeholder"></div>
                </div>
                <div class="product-info">
                    <h4>${order.productName}</h4>
                    <p>Quantity: ${order.quantity}</p>
                </div>
            </div>
            <div class="order-total">$${order.total}</div>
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
        </div>
    `;
    
    // Add event listeners
    div.querySelector('.view-order').addEventListener('click', () => {
        viewOrderDetails(order);
    });
    
    if (order.status === 'pending') {
        div.querySelector('.cancel-order').addEventListener('click', () => {
            cancelOrder(order.id);
        });
    }
    
    return div;
}

function createWishlistItemElement(item) {
    const div = document.createElement('div');
    div.className = 'wishlist-item';
    div.innerHTML = `
        <div class="wishlist-image">
            <div class="image-placeholder"></div>
        </div>
        <div class="wishlist-info">
            <h4>${item.name}</h4>
            <p class="wishlist-type">${item.type}</p>
            <div class="wishlist-price">$${item.price}</div>
        </div>
        <div class="wishlist-actions">
            <button class="btn-action add-to-cart" data-item-id="${item.id}">
                <i class="fas fa-shopping-cart"></i>
            </button>
            <button class="btn-action remove-wishlist" data-item-id="${item.id}">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    // Add event listeners
    div.querySelector('.add-to-cart').addEventListener('click', () => {
        addToCartFromWishlist(item);
    });
    
    div.querySelector('.remove-wishlist').addEventListener('click', () => {
        removeFromWishlist(item.id);
    });
    
    return div;
}

function createSessionElement(session) {
    const div = document.createElement('div');
    div.className = 'session-item';
    div.innerHTML = `
        <div class="session-info">
            <i class="fas ${session.device === 'mobile' ? 'fa-mobile-alt' : 'fa-desktop'}"></i>
            <div>
                <h4>${session.browser} on ${session.os}</h4>
                <p>${session.location} • ${session.ip}</p>
                <span class="session-time">Last active: ${session.lastActive}</span>
            </div>
        </div>
        <div class="session-actions">
            ${session.current ? `
                <span class="session-current">Current Session</span>
            ` : `
                <button class="btn-action logout-session" data-session-id="${session.id}">
                    <i class="fas fa-sign-out-alt"></i> Logout
                </button>
            `}
        </div>
    `;
    
    if (!session.current) {
        div.querySelector('.logout-session').addEventListener('click', () => {
            logoutSession(session.id);
        });
    }
    
    return div;
}

function filterOrders() {
    const status = document.getElementById('ordersFilter').value;
    const searchTerm = document.getElementById('ordersSearch').value.toLowerCase();
    
    let filteredOrders = window.allOrders || [];
    
    // Filter by status
    if (status !== 'all') {
        filteredOrders = filteredOrders.filter(order => order.status === status);
    }
    
    // Filter by search term
    if (searchTerm) {
        filteredOrders = filteredOrders.filter(order =>
            order.productName.toLowerCase().includes(searchTerm) ||
            order.id.toLowerCase().includes(searchTerm)
        );
    }
    
    renderOrders(filteredOrders);
}

function searchOrders() {
    filterOrders(); // Reapply filters with new search term
}

function filterWishlist() {
    const type = document.getElementById('wishlistFilter').value;
    const searchTerm = document.getElementById('wishlistSearch').value.toLowerCase();
    
    let filteredItems = window.allWishlistItems || [];
    
    // Filter by type
    if (type !== 'all') {
        filteredItems = filteredItems.filter(item => item.type === type);
    }
    
    // Filter by search term
    if (searchTerm) {
        filteredItems = filteredItems.filter(item =>
            item.name.toLowerCase().includes(searchTerm)
        );
    }
    
    renderWishlist(filteredItems);
}

function searchWishlist() {
    filterWishlist(); // Reapply filters with new search term
}

function viewOrderDetails(order) {
    // Simulate viewing order details
    showNotification(`Viewing order details for #${order.id}`, 'info');
    // In a real application, this would open a modal or redirect to order details page
}

function cancelOrder(orderId) {
    if (confirm('Are you sure you want to cancel this order?')) {
        // Simulate API call to cancel order
        simulateCancelOrder(orderId)
            .then(() => {
                showNotification('Order cancelled successfully', 'success');
                loadOrders(); // Refresh orders list
            })
            .catch(error => {
                showNotification('Failed to cancel order', 'error');
            });
    }
}

function addToCartFromWishlist(item) {
    // Simulate adding to cart
    simulateAddToCart(item.id)
        .then(() => {
            showNotification('Added to cart successfully', 'success');
        })
        .catch(error => {
            showNotification('Failed to add to cart', 'error');
        });
}

function removeFromWishlist(itemId) {
    // Simulate removing from wishlist
    simulateRemoveFromWishlist(itemId)
        .then(() => {
            showNotification('Removed from wishlist', 'success');
            loadWishlist(); // Refresh wishlist
        })
        .catch(error => {
            showNotification('Failed to remove from wishlist', 'error');
        });
}

function logoutSession(sessionId) {
    // Simulate logging out from session
    simulateLogoutSession(sessionId)
        .then(() => {
            showNotification('Session logged out successfully', 'success');
            loadSessions(); // Refresh sessions list
        })
        .catch(error => {
            showNotification('Failed to logout session', 'error');
        });
}

// Simulation functions
function simulateLoadUserStats() {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({
                orders: Math.floor(Math.random() * 20) + 1,
                courses: Math.floor(Math.random() * 10) + 1,
                wishlist: Math.floor(Math.random() * 15) + 1
            });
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
                    status: 'completed',
                    productName: 'Web Development Masterclass',
                    quantity: 1,
                    total: 89.99
                },
                {
                    id: 'ORD12346',
                    date: '2025-01-14',
                    status: 'pending',
                    productName: 'Mechanical Keyboard RGB',
                    quantity: 1,
                    total: 89.99
                },
                {
                    id: 'ORD12347',
                    date: '2025-01-10',
                    status: 'completed',
                    productName: 'AI & Machine Learning Fundamentals',
                    quantity: 1,
                    total: 79.99
                }
            ];
            resolve(orders);
        }, 600);
    });
}

function simulateLoadWishlist() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const items = [
                {
                    id: 'WISH1001',
                    name: 'Wireless Earbuds Pro',
                    type: 'products',
                    price: 129.99
                },
                {
                    id: 'WISH1002',
                    name: 'UI/UX Design Professional Course',
                    type: 'courses',
                    price: 79.99
                },
                {
                    id: 'WISH1003',
                    name: 'Smart Watch Series 5',
                    type: 'products',
                    price: 199.99
                }
            ];
            resolve(items);
        }, 500);
    });
}

function simulateLoadSessions() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const sessions = [
                {
                    id: 'SESS001',
                    device: 'desktop',
                    browser: 'Chrome',
                    os: 'Windows 11',
                    location: 'New York, USA',
                    ip: '192.168.1.100',
                    lastActive: '2 hours ago',
                    current: true
                },
                {
                    id: 'SESS002',
                    device: 'mobile',
                    browser: 'Safari',
                    os: 'iOS 18',
                    location: 'London, UK',
                    ip: '192.168.1.101',
                    lastActive: '1 day ago',
                    current: false
                }
            ];
            resolve(sessions);
        }, 400);
    });
}

function simulateUpdatePersonalInfo(formData) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Personal info updated:', formData);
            resolve({ success: true });
        }, 800);
    });
}

function simulateChangePassword(currentPassword, newPassword) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Password changed');
            resolve({ success: true });
        }, 800);
    });
}

function simulateToggleTwoFactor(enabled) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Two-factor authentication:', enabled ? 'enabled' : 'disabled');
            resolve({ success: true });
        }, 500);
    });
}

function simulateUpdateNotificationPreference(type, enabled) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Notification preference updated:', type, enabled);
            resolve({ success: true });
        }, 300);
    });
}

function simulateUpdatePrivacySetting(type, enabled) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Privacy setting updated:', type, enabled);
            resolve({ success: true });
        }, 300);
    });
}

function simulateDeleteAccount() {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Account deleted');
            resolve({ success: true });
        }, 1500);
    });
}

function simulateExportData() {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Data export started');
            resolve({ success: true });
        }, 500);
    });
}

function simulateUploadAvatar(file) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Avatar uploaded:', file.name);
            // Return a mock avatar URL
            resolve('https://via.placeholder.com/150');
        }, 1000);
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

function simulateAddToCart(itemId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Added to cart:', itemId);
            resolve({ success: true });
        }, 500);
    });
}

function simulateRemoveFromWishlist(itemId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Removed from wishlist:', itemId);
            resolve({ success: true });
        }, 500);
    });
}

function simulateLogoutSession(sessionId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Session logged out:', sessionId);
            resolve({ success: true });
        }, 500);
    });
}