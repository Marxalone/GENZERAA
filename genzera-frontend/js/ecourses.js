// ecourses.js
document.addEventListener('DOMContentLoaded', function() {
    initECourses();
});

function initECourses() {
    // Check if user is logged in
    const token = localStorage.getItem('genzera_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    // Set up logout functionality
    document.getElementById('logoutBtn').addEventListener('click', handleLogout);
    
    // Set up filters
    document.getElementById('categoryFilter').addEventListener('change', filterCourses);
    document.getElementById('sortFilter').addEventListener('change', sortCourses);
    document.getElementById('courseSearch').addEventListener('input', searchCourses);
    
    // Load courses
    loadFreeCourses();
    loadPaidCourses();
    loadMyCourses();
    
    // Set up modal
    initCourseModal();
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

function loadFreeCourses() {
    // Simulate API call to load free courses
    simulateLoadFreeCourses()
        .then(courses => {
            const freeCoursesGrid = document.getElementById('freeCoursesGrid');
            freeCoursesGrid.innerHTML = '';
            
            if (courses.length === 0) {
                freeCoursesGrid.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-graduation-cap"></i>
                        <h3>No free courses available</h3>
                        <p>Check back later for new free courses</p>
                    </div>
                `;
                return;
            }
            
            courses.forEach(course => {
                const courseElement = createCourseElement(course);
                freeCoursesGrid.appendChild(courseElement);
            });
        })
        .catch(error => {
            console.error('Failed to load free courses:', error);
            showNotification('Failed to load free courses', 'error');
        });
}

function loadPaidCourses() {
    // Simulate API call to load paid courses
    simulateLoadPaidCourses()
        .then(courses => {
            window.allPaidCourses = courses; // Store for filtering
            renderPaidCourses(courses);
        })
        .catch(error => {
            console.error('Failed to load paid courses:', error);
            showNotification('Failed to load paid courses', 'error');
        });
}

function loadMyCourses() {
    // Simulate API call to load user's enrolled courses
    simulateLoadMyCourses()
        .then(courses => {
            const myCoursesGrid = document.getElementById('myCoursesGrid');
            myCoursesGrid.innerHTML = '';
            
            if (courses.length === 0) {
                myCoursesGrid.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-book-open"></i>
                        <h3>You haven't enrolled in any courses yet</h3>
                        <p>Browse our catalog and start learning today!</p>
                    </div>
                `;
                return;
            }
            
            courses.forEach(course => {
                const courseElement = createMyCourseElement(course);
                myCoursesGrid.appendChild(courseElement);
            });
        })
        .catch(error => {
            console.error('Failed to load enrolled courses:', error);
            showNotification('Failed to load your courses', 'error');
        });
}

function renderPaidCourses(courses) {
    const paidCoursesGrid = document.getElementById('paidCoursesGrid');
    paidCoursesGrid.innerHTML = '';
    
    if (courses.length === 0) {
        paidCoursesGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-graduation-cap"></i>
                <h3>No courses found</h3>
                <p>Try adjusting your filters or search terms</p>
            </div>
        `;
        return;
    }
    
    courses.forEach(course => {
        const courseElement = createCourseElement(course);
        paidCoursesGrid.appendChild(courseElement);
    });
}

function createCourseElement(course) {
    const div = document.createElement('div');
    div.className = 'course-card';
    div.innerHTML = `
        <div class="course-image">
            <div class="image-placeholder"></div>
            ${course.discount ? `<span class="course-discount">-${course.discount}%</span>` : ''}
            ${course.price === 0 ? `<span class="course-free">Free</span>` : ''}
        </div>
        <div class="course-content">
            <h3>${course.title}</h3>
            <p class="course-instructor">By ${course.instructor}</p>
            <div class="course-meta">
                <span class="course-rating">
                    <i class="fas fa-star"></i> ${course.rating}
                </span>
                <span class="course-students">${course.students} students</span>
                <span class="course-duration">${course.duration}</span>
            </div>
            <p class="course-description">${course.description}</p>
        </div>
        <div class="course-footer">
            <div class="course-price">
                ${course.discount ? `
                    <span class="original-price">$${course.originalPrice}</span>
                    <span class="discounted-price">$${course.price}</span>
                ` : course.price === 0 ? 
                    '<span class="current-price">Free</span>' : 
                    `<span class="current-price">$${course.price}</span>`
                }
            </div>
            <button class="btn-view-course" data-course-id="${course.id}">
                View Details
            </button>
        </div>
    `;
    
    // Add event listener for view details button
    div.querySelector('.btn-view-course').addEventListener('click', () => {
        openCourseModal(course);
    });
    
    return div;
}

function createMyCourseElement(course) {
    const div = document.createElement('div');
    div.className = 'course-card enrolled';
    div.innerHTML = `
        <div class="course-image">
            <div class="image-placeholder"></div>
            <span class="course-progress">${course.progress}% Complete</span>
        </div>
        <div class="course-content">
            <h3>${course.title}</h3>
            <p class="course-instructor">By ${course.instructor}</p>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${course.progress}%"></div>
            </div>
            <p class="course-description">${course.description}</p>
        </div>
        <div class="course-footer">
            <button class="btn-continue" data-course-id="${course.id}">
                <i class="fas fa-play"></i> Continue Learning
            </button>
            <button class="btn-telegram" data-course-id="${course.id}">
                <i class="fab fa-telegram"></i> Telegram
            </button>
        </div>
    `;
    
    // Add event listeners
    div.querySelector('.btn-continue').addEventListener('click', () => {
        accessCourse(course);
    });
    
    div.querySelector('.btn-telegram').addEventListener('click', () => {
        openTelegramLink(course);
    });
    
    return div;
}

function openCourseModal(course) {
    // Populate modal with course data
    document.getElementById('modalCourseTitle').textContent = course.title;
    document.getElementById('modalInstructor').textContent = `Instructor: ${course.instructor}`;
    document.getElementById('modalCategory').textContent = `Category: ${course.category}`;
    document.getElementById('modalDuration').textContent = `Duration: ${course.duration}`;
    document.getElementById('modalRating').textContent = `${course.rating} rating (${course.reviews} reviews)`;
    document.getElementById('modalDescription').textContent = course.fullDescription || course.description;
    
    // Set price
    const priceElement = document.getElementById('modalPrice');
    if (course.discount) {
        priceElement.innerHTML = `
            <span class="original-price">$${course.originalPrice}</span>
            <span class="discounted-price">$${course.price}</span>
        `;
        document.getElementById('modalDiscount').textContent = `${course.discount}% OFF`;
    } else if (course.price === 0) {
        priceElement.textContent = 'Free';
        document.getElementById('modalDiscount').textContent = '';
    } else {
        priceElement.textContent = `$${course.price}`;
        document.getElementById('modalDiscount').textContent = '';
    }
    
    // Load content list
    loadCourseContent(course.id);
    
    // Load reviews
    loadCourseReviews(course.id);
    
    // Show/hide buttons based on enrollment
    const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
    const isEnrolled = user.enrolledCourses && user.enrolledCourses.includes(course.id);
    
    document.getElementById('accessCourse').style.display = isEnrolled ? 'block' : 'none';
    document.getElementById('purchaseCourse').style.display = isEnrolled ? 'none' : 'block';
    document.getElementById('addToWishlist').style.display = isEnrolled ? 'none' : 'block';
    
    // Show modal
    document.getElementById('courseModal').style.display = 'block';
    
    // Set up modal buttons
    document.getElementById('addToWishlist').onclick = () => addToWishlist(course);
    document.getElementById('purchaseCourse').onclick = () => purchaseCourse(course);
    document.getElementById('accessCourse').onclick = () => accessCourse(course);
}

function loadCourseContent(courseId) {
    // Simulate API call to load course content
    simulateLoadCourseContent(courseId)
        .then(content => {
            const contentList = document.getElementById('modalContentList');
            contentList.innerHTML = '';
            
            content.forEach(item => {
                const li = document.createElement('li');
                li.innerHTML = `<i class="fas fa-check"></i> ${item}`;
                contentList.appendChild(li);
            });
        })
        .catch(error => {
            console.error('Failed to load course content:', error);
        });
}

function loadCourseReviews(courseId) {
    // Simulate API call to load course reviews
    simulateLoadCourseReviews(courseId)
        .then(reviews => {
            const reviewsList = document.getElementById('modalReviews');
            reviewsList.innerHTML = '';
            
            reviews.forEach(review => {
                const reviewElement = document.createElement('div');
                reviewElement.className = 'review-item';
                reviewElement.innerHTML = `
                    <div class="review-header">
                        <span class="reviewer">${review.user}</span>
                        <span class="review-rating">
                            ${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}
                        </span>
                    </div>
                    <p class="review-text">${review.comment}</p>
                    <span class="review-date">${review.date}</span>
                `;
                reviewsList.appendChild(reviewElement);
            });
        })
        .catch(error => {
            console.error('Failed to load reviews:', error);
        });
}

function initCourseModal() {
    const modal = document.getElementById('courseModal');
    const closeBtn = document.getElementById('closeCourseModal');
    
    closeBtn.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

function purchaseCourse(course) {
    // Simulate payment process
    simulatePaymentProcess(course)
        .then(result => {
            if (result.success) {
                showNotification(`Purchased ${course.title} successfully!`, 'success');
                
                // Update user's enrolled courses
                const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
                if (!user.enrolledCourses) {
                    user.enrolledCourses = [];
                }
                user.enrolledCourses.push(course.id);
                localStorage.setItem('genzera_user', JSON.stringify(user));
                
                // Close modal and refresh
                document.getElementById('courseModal').style.display = 'none';
                loadMyCourses();
                
                // Send email confirmation (simulated)
                sendPurchaseConfirmation(course);
            } else {
                showNotification('Payment failed. Please try again.', 'error');
            }
        })
        .catch(error => {
            showNotification('Payment process failed', 'error');
        });
}

function accessCourse(course) {
    // For demo purposes, show a notification
    showNotification(`Accessing course: ${course.title}`, 'info');
    
    // In a real application, this would redirect to the course content
    setTimeout(() => {
        // Simulate opening course content
        window.open('#course-content', '_blank');
    }, 1000);
}

function openTelegramLink(course) {
    // Simulate Telegram link (would be the actual Telegram link in production)
    const telegramLink = course.telegramLink || 'https://t.me/genzera_courses';
    window.open(telegramLink, '_blank');
    showNotification('Opening Telegram channel for course materials', 'info');
}

function addToWishlist(course) {
    // Simulate API call to add to wishlist
    simulateAddToWishlist(course.id)
        .then(() => {
            showNotification('Added to wishlist!', 'success');
        })
        .catch(error => {
            showNotification('Failed to add to wishlist', 'error');
        });
}

function filterCourses() {
    const category = document.getElementById('categoryFilter').value;
    const searchTerm = document.getElementById('courseSearch').value.toLowerCase();
    const sortBy = document.getElementById('sortFilter').value;
    
    let filteredCourses = window.allPaidCourses || [];
    
    // Filter by category
    if (category !== 'all') {
        if (category === 'free') {
            filteredCourses = filteredCourses.filter(course => course.price === 0);
        } else {
            filteredCourses = filteredCourses.filter(course => 
                course.category.toLowerCase() === category
            );
        }
    }
    
    // Filter by search term
    if (searchTerm) {
        filteredCourses = filteredCourses.filter(course =>
            course.title.toLowerCase().includes(searchTerm) ||
            course.description.toLowerCase().includes(searchTerm) ||
            course.instructor.toLowerCase().includes(searchTerm)
        );
    }
    
    // Sort courses
    switch (sortBy) {
        case 'popular':
            filteredCourses.sort((a, b) => b.students - a.students);
            break;
        case 'newest':
            filteredCourses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
        case 'rating':
            filteredCourses.sort((a, b) => b.rating - a.rating);
            break;
        case 'price-low':
            filteredCourses.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            filteredCourses.sort((a, b) => b.price - a.price);
            break;
    }
    
    renderPaidCourses(filteredCourses);
}

function sortCourses() {
    filterCourses(); // Reapply all filters with new sort
}

function searchCourses() {
    filterCourses(); // Reapply all filters with new search term
}

// Simulation functions
function simulateLoadFreeCourses() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const courses = [
                {
                    id: 101,
                    title: 'Introduction to Python Programming',
                    instructor: 'Dr. Emily Chen',
                    description: 'Learn Python basics from scratch with hands-on exercises',
                    fullDescription: 'This course introduces you to Python programming fundamentals. You\'ll learn variables, data types, control structures, functions, and basic algorithms. Perfect for absolute beginners.',
                    category: 'programming',
                    price: 0,
                    rating: 4.7,
                    students: 2450,
                    duration: '6 hours',
                    reviews: 189,
                    createdAt: '2025-01-05'
                },
                {
                    id: 102,
                    title: 'HTML & CSS for Beginners',
                    instructor: 'Sarah Johnson',
                    description: 'Build your first website with HTML and CSS',
                    fullDescription: 'Learn to create beautiful websites using HTML and CSS. This course covers semantic HTML, CSS layouts, responsive design, and modern CSS techniques.',
                    category: 'programming',
                    price: 0,
                    rating: 4.5,
                    students: 1870,
                    duration: '8 hours',
                    reviews: 134,
                    createdAt: '2025-01-08'
                }
            ];
            resolve(courses);
        }, 600);
    });
}

function simulateLoadPaidCourses() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const courses = [
                {
                    id: 201,
                    title: 'Advanced JavaScript Masterclass',
                    instructor: 'Mike Thompson',
                    description: 'Master advanced JavaScript concepts and modern frameworks',
                    fullDescription: 'Deep dive into advanced JavaScript concepts including closures, prototypes, async/await, and modern frameworks like React and Vue. Build complex applications with confidence.',
                    category: 'programming',
                    price: 89.99,
                    originalPrice: 129.99,
                    discount: 30,
                    rating: 4.9,
                    students: 1560,
                    duration: '15 hours',
                    reviews: 267,
                    createdAt: '2025-01-10'
                },
                {
                    id: 202,
                    title: 'UI/UX Design Professional',
                    instructor: 'Alexandra Kim',
                    description: 'Learn professional UI/UX design principles and tools',
                    fullDescription: 'Comprehensive UI/UX design course covering user research, wireframing, prototyping, and design systems. Learn Figma, Adobe XD, and other industry-standard tools.',
                    category: 'design',
                    price: 79.99,
                    rating: 4.8,
                    students: 980,
                    duration: '12 hours',
                    reviews: 156,
                    createdAt: '2025-01-07'
                },
                {
                    id: 203,
                    title: 'Machine Learning Fundamentals',
                    instructor: 'Dr. Raj Patel',
                    description: 'Introduction to machine learning algorithms and applications',
                    fullDescription: 'Learn the fundamentals of machine learning including supervised and unsupervised learning, neural networks, and model evaluation. Hands-on projects with Python and scikit-learn.',
                    category: 'ai',
                    price: 99.99,
                    originalPrice: 149.99,
                    discount: 33,
                    rating: 4.9,
                    students: 1230,
                    duration: '18 hours',
                    reviews: 198,
                    createdAt: '2025-01-12'
                }
            ];
            resolve(courses);
        }, 500);
    });
}

function simulateLoadMyCourses() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
            const enrolledCourses = user.enrolledCourses || [];
            
            // Return mock enrolled courses for demo
            const courses = [
                {
                    id: 101,
                    title: 'Introduction to Python Programming',
                    instructor: 'Dr. Emily Chen',
                    description: 'Learn Python basics from scratch with hands-on exercises',
                    progress: 75,
                    telegramLink: 'https://t.me/python_basics'
                },
                {
                    id: 201,
                    title: 'Advanced JavaScript Masterclass',
                    instructor: 'Mike Thompson',
                    description: 'Master advanced JavaScript concepts and modern frameworks',
                    progress: 35,
                    telegramLink: 'https://t.me/js_masterclass'
                }
            ].filter(course => enrolledCourses.includes(course.id));
            
            resolve(courses);
        }, 400);
    });
}

function simulateLoadCourseContent(courseId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const content = [
                'Complete Python syntax and fundamentals',
                'Data structures and algorithms',
                'Object-oriented programming concepts',
                'File handling and exception handling',
                'Building practical projects',
                'Debugging and testing techniques'
            ];
            resolve(content);
        }, 300);
    });
}

function simulateLoadCourseReviews(courseId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const reviews = [
                {
                    user: 'John D.',
                    rating: 5,
                    comment: 'Excellent course! The instructor explains concepts clearly and the projects are very practical.',
                    date: '2025-01-14'
                },
                {
                    user: 'Maria L.',
                    rating: 4,
                    comment: 'Great content, but some sections could use more examples. Overall very helpful.',
                    date: '2025-01-13'
                },
                {
                    user: 'Tom S.',
                    rating: 5,
                    comment: 'Best programming course I\'ve taken. The Telegram community is very supportive too!',
                    date: '2025-01-12'
                }
            ];
            resolve(reviews);
        }, 300);
    });
}

function simulatePaymentProcess(course) {
    return new Promise((resolve) => {
        setTimeout(() => {
            // Simulate payment processing
            console.log('Processing payment for:', course.title);
            resolve({ success: true, transactionId: 'txn_' + Math.random().toString(36).substr(2, 9) });
        }, 1500);
    });
}

function simulateAddToWishlist(courseId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Added to wishlist:', courseId);
            resolve({ success: true });
        }, 500);
    });
}

function sendPurchaseConfirmation(course) {
    // Simulate sending email confirmation
    console.log('Sending confirmation email for:', course.title);
    // In a real application, this would call your backend API to send an email
}