// auth.js
document.addEventListener('DOMContentLoaded', function() {
    initAuth();
});

function initAuth() {
    // Tab switching
    const authTabs = document.querySelectorAll('.auth-tab');
    const authForms = document.querySelectorAll('.auth-form');
    
    authTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.getAttribute('data-tab');
            
            // Update active tab
            authTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            // Show corresponding form
            authForms.forEach(form => {
                form.classList.remove('active');
                if (form.id === `${tabName}Form`) {
                    form.classList.add('active');
                }
            });
        });
    });
    
    // Form validation and submission
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    
    loginForm.addEventListener('submit', handleLogin);
    registerForm.addEventListener('submit', handleRegister);
    
    // Google authentication
    const googleLogin = document.getElementById('googleLogin');
    const googleRegister = document.getElementById('googleRegister');
    
    googleLogin.addEventListener('click', handleGoogleAuth);
    googleRegister.addEventListener('click', handleGoogleAuth);
}

function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    if (!validateEmail(email)) {
        showNotification('Please enter a valid email address', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters', 'error');
        return;
    }
    
    // Simulate API call
    simulateLogin({ email, password })
        .then(response => {
            showNotification('Login successful! Redirecting...', 'success');
            // Store token and redirect
            localStorage.setItem('genzera_token', response.token);
            localStorage.setItem('genzera_user', JSON.stringify(response.user));
            setTimeout(() => {
                window.location.href = 'home.html';
            }, 1500);
        })
        .catch(error => {
            showNotification(error.message, 'error');
        });
}

function handleRegister(e) {
    e.preventDefault();
    
    const firstName = document.getElementById('registerFirstName').value;
    const lastName = document.getElementById('registerLastName').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    
    if (!firstName || !lastName) {
        showNotification('Please enter your name', 'error');
        return;
    }
    
    if (!validateEmail(email)) {
        showNotification('Please enter a valid email address', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showNotification('Passwords do not match', 'error');
        return;
    }
    
    // Simulate API call
    simulateRegister({ firstName, lastName, email, password })
        .then(response => {
            showNotification('Account created successfully! Redirecting...', 'success');
            // Store token and redirect
            localStorage.setItem('genzera_token', response.token);
            localStorage.setItem('genzera_user', JSON.stringify(response.user));
            setTimeout(() => {
                window.location.href = 'home.html';
            }, 1500);
        })
        .catch(error => {
            showNotification(error.message, 'error');
        });
}

function handleGoogleAuth() {
    // In a real implementation, this would redirect to Google OAuth
    showNotification('Google authentication would redirect to Google OAuth', 'info');
    
    // Simulate successful Google auth after a delay
    setTimeout(() => {
        const mockUser = {
            id: 'google_123',
            firstName: 'Google',
            lastName: 'User',
            email: 'googleuser@example.com',
            avatar: 'https://via.placeholder.com/150',
            role: 'buyer'
        };
        
        localStorage.setItem('genzera_token', 'google_jwt_token_123');
        localStorage.setItem('genzera_user', JSON.stringify(mockUser));
        showNotification('Google authentication successful!', 'success');
        
        setTimeout(() => {
            window.location.href = 'home.html';
        }, 1000);
    }, 1000);
}

function simulateLogin(credentials) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            // Simulate API call
            if (credentials.email === 'demo@genzera.com' && credentials.password === 'password') {
                resolve({
                    token: 'jwt_token_123',
                    user: {
                        id: 'user_123',
                        firstName: 'Demo',
                        lastName: 'User',
                        email: credentials.email,
                        avatar: 'https://via.placeholder.com/150',
                        role: 'buyer'
                    }
                });
            } else {
                reject(new Error('Invalid email or password'));
            }
        }, 1000);
    });
}

function simulateRegister(userData) {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            // Simulate API call
            if (userData.email.includes('@')) {
                resolve({
                    token: 'jwt_token_456',
                    user: {
                        id: 'user_' + Math.random().toString(36).substr(2, 9),
                        firstName: userData.firstName,
                        lastName: userData.lastName,
                        email: userData.email,
                        avatar: 'https://via.placeholder.com/150',
                        role: 'buyer'
                    }
                });
            } else {
                reject(new Error('Registration failed. Please try again.'));
            }
        }, 1000);
    });
}