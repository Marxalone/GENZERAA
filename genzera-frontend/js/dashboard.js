// dashboard.js
document.addEventListener('DOMContentLoaded', function() {
    initDashboard();
});

function initDashboard() {
    // Check if user is logged in and is a seller
    const token = localStorage.getItem('genzera_token');
    const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
    
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    if (user.role !== 'seller') {
        showNotification('You need to be a seller to access this page', 'error');
        setTimeout(() => {
            window.location.href = 'home.html';
        }, 2000);
        return;
    }
    
    // Set up logout functionality
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Set up tab functionality
    initTabs();
    
    // Set up modals
    initModals();
    
    // Load dashboard data
    loadDashboardData();
    
    // Load products and courses
    loadProducts();
    loadCourses();
    loadAchievements();
}

function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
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
            if (tabId === 'analytics') {
                loadAnalytics();
            }
        });
    });
}

function initModals() {
    const addProductBtn = document.getElementById('addProductBtn');
    const addProductModal = document.getElementById('addProductModal');
    const closeProductModal = document.getElementById('closeProductModal');
    const cancelProduct = document.getElementById('cancelProduct');
    const productForm = document.getElementById('productForm');
    
    addProductBtn.addEventListener('click', () => {
        addProductModal.style.display = 'block';
    });
    
    closeProductModal.addEventListener('click', () => {
        addProductModal.style.display = 'none';
    });
    
    cancelProduct.addEventListener('click', () => {
        addProductModal.style.display = 'none';
    });
    
    productForm.addEventListener('submit', handleAddProduct);
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === addProductModal) {
            addProductModal.style.display = 'none';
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

function loadDashboardData() {
    // Simulate API call to load dashboard data
    simulateLoadDashboardData()
        .then(data => {
            document.getElementById('totalSales').textContent = data.totalSales;
            document.getElementById('totalRevenue').textContent = `$${data.totalRevenue}`;
            document.getElementById('totalViews').textContent = data.totalViews;
            document.getElementById('avgRating').textContent = data.avgRating;
        })
        .catch(error => {
            console.error('Failed to load dashboard data:', error);
            showNotification('Failed to load dashboard data', 'error');
        });
}

function loadProducts() {
    // Simulate API call to load products
    simulateLoadProducts()
        .then(products => {
            const productsList = document.getElementById('productsList');
            productsList.innerHTML = '';
            
            if (products.length === 0) {
                productsList.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-box-open"></i>
                        <h3>No products yet</h3>
                        <p>Get started by adding your first product</p>
                        <button class="btn-primary" id="addFirstProduct">Add Product</button>
                    </div>
                `;
                
                document.getElementById('addFirstProduct').addEventListener('click', () => {
                    document.getElementById('addProductModal').style.display = 'block';
                });
                return;
            }
            
            products.forEach(product => {
                const productElement = createProductElement(product);
                productsList.appendChild(productElement);
            });
        })
        .catch(error => {
            console.error('Failed to load products:', error);
            showNotification('Failed to load products', 'error');
        });
}

function loadCourses() {
    // Simulate API call to load courses
    simulateLoadCourses()
        .then(courses => {
            const coursesList = document.getElementById('coursesList');
            coursesList.innerHTML = '';
            
            if (courses.length === 0) {
                coursesList.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-book"></i>
                        <h3>No courses yet</h3>
                        <p>Create your first course to start teaching</p>
                        <button class="btn-primary" id="addFirstCourse">Create Course</button>
                    </div>
                `;
                return;
            }
            
            courses.forEach(course => {
                const courseElement = createCourseElement(course);
                coursesList.appendChild(courseElement);
            });
        })
        .catch(error => {
            console.error('Failed to load courses:', error);
            showNotification('Failed to load courses', 'error');
        });
}

function loadAnalytics() {
    // Simulate API call to load analytics data
    simulateLoadAnalytics()
        .then(data => {
            renderSalesChart(data.salesData);
            renderProductsChart(data.topProducts);
        })
        .catch(error => {
            console.error('Failed to load analytics:', error);
            showNotification('Failed to load analytics', 'error');
        });
}

function loadAchievements() {
    // Simulate API call to load achievements
    simulateLoadAchievements()
        .then(data => {
            document.getElementById('sellerLevel').textContent = data.level;
            document.getElementById('currentXP').textContent = data.currentXP;
            document.getElementById('nextLevelXP').textContent = data.nextLevelXP;
            
            const progressPercent = (data.currentXP / data.nextLevelXP) * 100;
            document.getElementById('levelProgress').style.width = `${progressPercent}%`;
            
            const achievementsGrid = document.getElementById('achievementsGrid');
            achievementsGrid.innerHTML = '';
            
            data.achievements.forEach(achievement => {
                const achievementElement = createAchievementElement(achievement);
                achievementsGrid.appendChild(achievementElement);
            });
        })
        .catch(error => {
            console.error('Failed to load achievements:', error);
            showNotification('Failed to load achievements', 'error');
        });
}

function handleAddProduct(e) {
    e.preventDefault();
    
    const productData = {
        name: document.getElementById('productName').value,
        description: document.getElementById('productDescription').value,
        price: parseFloat(document.getElementById('productPrice').value),
        category: document.getElementById('productCategory').value
    };
    
    // Simulate API call to add product
    simulateAddProduct(productData)
        .then(() => {
            showNotification('Product added successfully', 'success');
            document.getElementById('addProductModal').style.display = 'none';
            document.getElementById('productForm').reset();
            loadProducts();
            loadDashboardData(); // Refresh stats
        })
        .catch(error => {
            showNotification('Failed to add product', 'error');
            console.error('Add product error:', error);
        });
}

function createProductElement(product) {
    const div = document.createElement('div');
    div.className = 'product-item';
    div.innerHTML = `
        <div class="product-image">
            <div class="image-placeholder"></div>
        </div>
        <div class="product-details">
            <h3>${product.name}</h3>
            <p>${product.description}</p>
            <div class="product-meta">
                <span class="product-price">$${product.price}</span>
                <span class="product-category">${product.category}</span>
                <span class="product-sales">${product.sales} sales</span>
            </div>
        </div>
        <div class="product-actions">
            <button class="btn-action edit-product" data-id="${product.id}">
                <i class="fas fa-edit"></i>
            </button>
            <button class="btn-action delete-product" data-id="${product.id}">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    // Add event listeners for actions
    div.querySelector('.edit-product').addEventListener('click', () => {
        showNotification('Edit product functionality coming soon', 'info');
    });
    
    div.querySelector('.delete-product').addEventListener('click', () => {
        if (confirm('Are you sure you want to delete this product?')) {
            simulateDeleteProduct(product.id)
                .then(() => {
                    showNotification('Product deleted successfully', 'success');
                    loadProducts();
                    loadDashboardData();
                })
                .catch(error => {
                    showNotification('Failed to delete product', 'error');
                });
        }
    });
    
    return div;
}

function createCourseElement(course) {
    const div = document.createElement('div');
    div.className = 'course-item';
    div.innerHTML = `
        <div class="course-image">
            <div class="image-placeholder"></div>
            <span class="course-badge">${course.price === 0 ? 'Free' : '$' + course.price}</span>
        </div>
        <div class="course-details">
            <h3>${course.title}</h3>
            <p>${course.description}</p>
            <div class="course-meta">
                <span class="course-students">${course.students} students</span>
                <span class="course-rating">
                    <i class="fas fa-star"></i> ${course.rating}
                </span>
            </div>
        </div>
        <div class="course-actions">
            <button class="btn-action edit-course" data-id="${course.id}">
                <i class="fas fa-edit"></i>
            </button>
            <button class="btn-action view-course" data-id="${course.id}">
                <i class="fas fa-eye"></i>
            </button>
        </div>
    `;
    
    return div;
}

function createAchievementElement(achievement) {
    const div = document.createElement('div');
    div.className = `achievement-item ${achievement.earned ? 'earned' : 'locked'}`;
    div.innerHTML = `
        <div class="achievement-icon">
            <i class="fas ${achievement.icon}"></i>
        </div>
        <div class="achievement-details">
            <h3>${achievement.name}</h3>
            <p>${achievement.description}</p>
            <span class="achievement-date">${achievement.earned ? 'Earned: ' + achievement.date : 'Locked'}</span>
        </div>
    `;
    
    return div;
}

function renderSalesChart(data) {
    const ctx = document.getElementById('salesChart').getContext('2d');
    
    // Destroy previous chart if it exists
    if (window.salesChartInstance) {
        window.salesChartInstance.destroy();
    }
    
    window.salesChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Sales',
                data: data.values,
                borderColor: '#00a2ff',
                backgroundColor: 'rgba(0, 162, 255, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            }
        }
    });
}

function renderProductsChart(products) {
    const ctx = document.getElementById('productsChart').getContext('2d');
    
    // Destroy previous chart if it exists
    if (window.productsChartInstance) {
        window.productsChartInstance.destroy();
    }
    
    window.productsChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: products.map(p => p.name),
            datasets: [{
                label: 'Sales',
                data: products.map(p => p.sales),
                backgroundColor: 'rgba(161, 0, 246, 0.6)',
                borderColor: 'rgba(161, 0, 246, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Simulation functions
function simulateLoadDashboardData() {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({
                totalSales: Math.floor(Math.random() * 100) + 50,
                totalRevenue: (Math.random() * 10000 + 5000).toFixed(2),
                totalViews: Math.floor(Math.random() * 1000) + 500,
                avgRating: (Math.random() * 2 + 3).toFixed(1)
            });
        }, 800);
    });
}

function simulateLoadProducts() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const products = [
                {
                    id: 1,
                    name: 'Wireless Earbuds Pro',
                    description: 'Premium noise cancellation with 24h battery life',
                    price: 129.99,
                    category: 'electronics',
                    sales: Math.floor(Math.random() * 50) + 10
                },
                {
                    id: 2,
                    name: 'Mechanical Keyboard RGB',
                    description: 'Customizable mechanical keyboard with Cherry MX switches',
                    price: 89.99,
                    category: 'accessories',
                    sales: Math.floor(Math.random() * 30) + 5
                },
                {
                    id: 3,
                    name: 'Python Programming Course',
                    description: 'Complete Python programming course for beginners',
                    price: 49.99,
                    category: 'courses',
                    sales: Math.floor(Math.random() * 100) + 20
                }
            ];
            resolve(products);
        }, 600);
    });
}

function simulateLoadCourses() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const courses = [
                {
                    id: 1,
                    title: 'Web Development Masterclass',
                    description: 'Learn full-stack web development from scratch',
                    price: 89.99,
                    students: Math.floor(Math.random() * 200) + 100,
                    rating: (Math.random() * 1 + 4).toFixed(1)
                },
                {
                    id: 2,
                    title: 'Introduction to AI',
                    description: 'Beginner-friendly AI and machine learning course',
                    price: 0,
                    students: Math.floor(Math.random() * 500) + 300,
                    rating: (Math.random() * 1 + 4.5).toFixed(1)
                }
            ];
            resolve(courses);
        }, 600);
    });
}

function simulateLoadAnalytics() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            const salesData = {
                labels: days,
                values: days.map(() => Math.floor(Math.random() * 100) + 20)
            };
            
            const topProducts = [
                { name: 'Web Course', sales: 45 },
                { name: 'Earbuds', sales: 32 },
                { name: 'Keyboard', sales: 28 },
                { name: 'AI Course', sales: 25 },
                { name: 'Mouse', sales: 18 }
            ];
            
            resolve({ salesData, topProducts });
        }, 500);
    });
}

function simulateLoadAchievements() {
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({
                level: 3,
                currentXP: 275,
                nextLevelXP: 500,
                achievements: [
                    {
                        name: 'First Sale',
                        description: 'Sold your first product',
                        icon: 'fa-trophy',
                        earned: true,
                        date: '2025-01-15'
                    },
                    {
                        name: 'Top Seller',
                        description: 'Reach $1000 in sales',
                        icon: 'fa-medal',
                        earned: true,
                        date: '2025-02-20'
                    },
                    {
                        name: 'Course Creator',
                        description: 'Publish your first course',
                        icon: 'fa-graduation-cap',
                        earned: false,
                        date: null
                    },
                    {
                        name: 'Rating Star',
                        description: 'Get 10+ positive reviews',
                        icon: 'fa-star',
                        earned: false,
                        date: null
                    }
                ]
            });
        }, 500);
    });
}

function simulateAddProduct(productData) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Product added:', productData);
            resolve({ success: true });
        }, 1000);
    });
}

function simulateDeleteProduct(productId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Product deleted:', productId);
            resolve({ success: true });
        }, 800);
    });
}