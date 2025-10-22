// home.js
document.addEventListener('DOMContentLoaded', function() {
    initHome();
});

function initHome() {
    // Check if user is logged in
    const token = localStorage.getItem('genzera_token');
    const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
    
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    // Display user info
    document.getElementById('userName').textContent = user.firstName || 'User';
    
    // Set up logout functionality
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Set up upgrade to seller functionality
    document.getElementById('upgradeBtn').addEventListener('click', handleUpgrade);
    
    // Load user data
    loadUserData();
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

function handleUpgrade() {
    const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
    
    // Simulate API call to upgrade to seller
    simulateUpgradeToSeller()
        .then(response => {
            // Update user in local storage
            user.role = 'seller';
            localStorage.setItem('genzera_user', JSON.stringify(user));
            
            // Update UI
            document.getElementById('userStatus').innerHTML = `
                <span class="status-badge seller">Seller Account</span>
                <button class="btn-dashboard" onclick="window.location.href='dashboard.html'">Seller Dashboard</button>
            `;
            
            showNotification('Account upgraded to seller successfully!', 'success');
        })
        .catch(error => {
            showNotification('Failed to upgrade account. Please try again.', 'error');
        });
}

function simulateUpgradeToSeller() {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({ success: true });
        }, 1000);
    });
}

function loadUserData() {
    // Simulate loading user data from API
    simulateLoadUserData()
        .then(data => {
            // Update stats with real data
            document.querySelectorAll('.stat-info h3')[0].textContent = data.orders;
            document.querySelectorAll('.stat-info h3')[1].textContent = data.courses;
            document.querySelectorAll('.stat-info h3')[2].textContent = data.wishlist;
            document.querySelectorAll('.stat-info h3')[3].textContent = data.pending;
        })
        .catch(error => {
            console.error('Failed to load user data:', error);
        });
}

function simulateLoadUserData() {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({
                orders: Math.floor(Math.random() * 20) + 1,
                courses: Math.floor(Math.random() * 10) + 1,
                wishlist: Math.floor(Math.random() * 15) + 1,
                pending: Math.floor(Math.random() * 5) + 1
            });
        }, 500);
    });
}