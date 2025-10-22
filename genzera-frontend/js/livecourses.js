// livecourses.js
document.addEventListener('DOMContentLoaded', function() {
    initLiveCourses();
});

function initLiveCourses() {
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
    loadUpcomingSessions();
    loadAllCourses();
    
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

function loadUpcomingSessions() {
    // Simulate API call to load upcoming sessions
    simulateLoadUpcomingSessions()
        .then(sessions => {
            const sessionsGrid = document.getElementById('sessionsGrid');
            sessionsGrid.innerHTML = '';
            
            if (sessions.length === 0) {
                sessionsGrid.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-video"></i>
                        <h3>No upcoming sessions</h3>
                        <p>Check back later for new live sessions</p>
                    </div>
                `;
                return;
            }
            
            sessions.forEach(session => {
                const sessionElement = createSessionElement(session);
                sessionsGrid.appendChild(sessionElement);
            });
        })
        .catch(error => {
            console.error('Failed to load sessions:', error);
            showNotification('Failed to load upcoming sessions', 'error');
        });
}

function loadAllCourses() {
    // Simulate API call to load all courses
    simulateLoadLiveCourses()
        .then(courses => {
            window.allCourses = courses; // Store for filtering
            renderCourses(courses);
        })
        .catch(error => {
            console.error('Failed to load courses:', error);
            showNotification('Failed to load courses', 'error');
        });
}

function renderCourses(courses) {
    const coursesGrid = document.getElementById('coursesGrid');
    coursesGrid.innerHTML = '';
    
    if (courses.length === 0) {
        coursesGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-book"></i>
                <h3>No courses found</h3>
                <p>Try adjusting your filters or search terms</p>
            </div>
        `;
        return;
    }
    
    courses.forEach(course => {
        const courseElement = createCourseElement(course);
        coursesGrid.appendChild(courseElement);
    });
}

function createSessionElement(session) {
    const div = document.createElement('div');
    div.className = 'session-card';
    div.innerHTML = `
        <div class="session-header">
            <span class="session-date">${session.date}</span>
            <span class="session-time">${session.time}</span>
            <span class="session-status ${session.status}">${session.status}</span>
        </div>
        <div class="session-content">
            <h3>${session.title}</h3>
            <p class="session-instructor">By ${session.instructor}</p>
            <p class="session-description">${session.description}</p>
        </div>
        <div class="session-footer">
            <span class="session-price">${session.price === 0 ? 'Free' : '$' + session.price}</span>
            <button class="btn-join" data-session-id="${session.id}">
                ${session.enrolled ? 'Join Session' : 'Enroll Now'}
            </button>
        </div>
    `;
    
    // Add event listener for join/enroll button
    div.querySelector('.btn-join').addEventListener('click', () => {
        if (session.enrolled) {
            joinSession(session);
        } else {
            enrollInSession(session);
        }
    });
    
    return div;
}

function createCourseElement(course) {
    const div = document.createElement('div');
    div.className = 'course-card';
    div.innerHTML = `
        <div class="course-image">
            <div class="image-placeholder"></div>
            ${course.discount ? `<span class="course-discount">-${course.discount}%</span>` : ''}
        </div>
        <div class="course-content">
            <h3>${course.title}</h3>
            <p class="course-instructor">By ${course.instructor}</p>
            <div class="course-meta">
                <span class="course-rating">
                    <i class="fas fa-star"></i> ${course.rating}
                </span>
                <span class="course-students">${course.students} students</span>
            </div>
            <p class="course-description">${course.description}</p>
        </div>
        <div class="course-footer">
            <div class="course-price">
                ${course.discount ? `
                    <span class="original-price">$${course.originalPrice}</span>
                    <span class="discounted-price">$${course.price}</span>
                ` : `<span class="current-price">$${course.price}</span>`}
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

function openCourseModal(course) {
    // Populate modal with course data
    document.getElementById('modalCourseTitle').textContent = course.title;
    document.getElementById('modalInstructor').textContent = `Instructor: ${course.instructor}`;
    document.getElementById('modalCategory').textContent = `Category: ${course.category}`;
    document.getElementById('modalStudents').textContent = `${course.students} students`;
    document.getElementById('modalRating').textContent = `${course.rating} rating`;
    document.getElementById('modalDescription').textContent = course.fullDescription || course.description;
    
    // Set price
    const priceElement = document.getElementById('modalPrice');
    if (course.discount) {
        priceElement.innerHTML = `
            <span class="original-price">$${course.originalPrice}</span>
            <span class="discounted-price">$${course.price}</span>
        `;
        document.getElementById('modalDiscount').textContent = `${course.discount}% OFF`;
    } else {
        priceElement.textContent = `$${course.price}`;
        document.getElementById('modalDiscount').textContent = '';
    }
    
    // Load sessions for this course
    loadCourseSessions(course.id);
    
    // Show modal
    document.getElementById('courseModal').style.display = 'block';
    
    // Set up modal buttons
    document.getElementById('addToWishlist').onclick = () => addToWishlist(course);
    document.getElementById('enrollCourse').onclick = () => enrollInCourse(course);
}

function loadCourseSessions(courseId) {
    // Simulate API call to load sessions for this course
    simulateLoadCourseSessions(courseId)
        .then(sessions => {
            const sessionsList = document.getElementById('modalSessions');
            sessionsList.innerHTML = '';
            
            sessions.forEach(session => {
                const sessionElement = document.createElement('div');
                sessionElement.className = 'session-item';
                sessionElement.innerHTML = `
                    <span class="session-date">${session.date}</span>
                    <span class="session-time">${session.time}</span>
                    <span class="session-duration">${session.duration}</span>
                    <span class="session-seats">${session.availableSeats} seats left</span>
                `;
                sessionsList.appendChild(sessionElement);
            });
        })
        .catch(error => {
            console.error('Failed to load sessions:', error);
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

function enrollInSession(session) {
    // Simulate API call to enroll in session
    simulateEnrollInSession(session.id)
        .then(() => {
            showNotification(`Enrolled in ${session.title} successfully!`, 'success');
            // Refresh sessions
            loadUpcomingSessions();
        })
        .catch(error => {
            showNotification('Failed to enroll in session', 'error');
        });
}

function joinSession(session) {
    // For demo purposes, show a notification
    showNotification(`Joining session: ${session.title}`, 'info');
    
    // In a real application, this would redirect to the live session
    setTimeout(() => {
        // Simulate joining Discord (would be the actual Discord link in production)
        const discordLink = session.discordLink || 'https://discord.gg/genzera';
        window.open(discordLink, '_blank');
    }, 1000);
}

function enrollInCourse(course) {
    // Simulate API call to enroll in course
    simulateEnrollInCourse(course.id)
        .then(() => {
            showNotification(`Enrolled in ${course.title} successfully!`, 'success');
            // Close modal
            document.getElementById('courseModal').style.display = 'none';
        })
        .catch(error => {
            showNotification('Failed to enroll in course', 'error');
        });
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
    
    let filteredCourses = window.allCourses || [];
    
    // Filter by category
    if (category !== 'all') {
        filteredCourses = filteredCourses.filter(course => 
            course.category.toLowerCase() === category
        );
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
        case 'newest':
            filteredCourses.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            break;
        case 'popular':
            filteredCourses.sort((a, b) => b.students - a.students);
            break;
        case 'price-low':
            filteredCourses.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            filteredCourses.sort((a, b) => b.price - a.price);
            break;
    }
    
    renderCourses(filteredCourses);
}

function sortCourses() {
    filterCourses(); // Reapply all filters with new sort
}

function searchCourses() {
    filterCourses(); // Reapply all filters with new search term
}

// Simulation functions
function simulateLoadUpcomingSessions() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const sessions = [
                {
                    id: 1,
                    title: 'Advanced React Patterns',
                    instructor: 'Sarah Johnson',
                    description: 'Learn advanced React patterns and best practices',
                    date: '2025-01-15',
                    time: '14:00 EST',
                    duration: '2 hours',
                    price: 0,
                    status: 'upcoming',
                    enrolled: true,
                    discordLink: 'https://discord.gg/react'
                },
                {
                    id: 2,
                    title: 'UI/UX Design Workshop',
                    instructor: 'Mike Chen',
                    description: 'Hands-on workshop for modern UI/UX design principles',
                    date: '2025-01-16',
                    time: '10:00 EST',
                    duration: '3 hours',
                    price: 29.99,
                    status: 'upcoming',
                    enrolled: false,
                    discordLink: 'https://discord.gg/design'
                },
                {
                    id: 3,
                    title: 'Python for Data Science',
                    instructor: 'Emily Rodriguez',
                    description: 'Data analysis and visualization with Python',
                    date: '2025-01-17',
                    time: '16:00 EST',
                    duration: '2.5 hours',
                    price: 19.99,
                    status: 'upcoming',
                    enrolled: false,
                    discordLink: 'https://discord.gg/python'
                }
            ];
            resolve(sessions);
        }, 600);
    });
}

function simulateLoadLiveCourses() {
    return new Promise((resolve) => {
        setTimeout(() => {
            const courses = [
                {
                    id: 1,
                    title: 'Web Development Bootcamp',
                    instructor: 'Alex Thompson',
                    description: 'Complete web development course from zero to hero',
                    fullDescription: 'This comprehensive bootcamp covers HTML, CSS, JavaScript, React, Node.js, and more. Perfect for beginners who want to become professional web developers.',
                    category: 'programming',
                    price: 99.99,
                    originalPrice: 149.99,
                    discount: 33,
                    rating: 4.8,
                    students: 1250,
                    createdAt: '2025-01-10'
                },
                {
                    id: 2,
                    title: 'AI & Machine Learning Fundamentals',
                    instructor: 'Dr. Lisa Wang',
                    description: 'Introduction to AI and machine learning concepts',
                    fullDescription: 'Learn the fundamentals of artificial intelligence and machine learning. No prior experience required. Hands-on projects included.',
                    category: 'ai',
                    price: 79.99,
                    rating: 4.9,
                    students: 890,
                    createdAt: '2025-01-05'
                },
                {
                    id: 3,
                    title: 'Digital Marketing Mastery',
                    instructor: 'James Wilson',
                    description: 'Learn digital marketing strategies that work',
                    fullDescription: 'Comprehensive digital marketing course covering SEO, social media, email marketing, and analytics. Grow your business online.',
                    category: 'business',
                    price: 69.99,
                    originalPrice: 99.99,
                    discount: 30,
                    rating: 4.7,
                    students: 670,
                    createdAt: '2025-01-08'
                },
                {
                    id: 4,
                    title: 'Mobile App Development with Flutter',
                    instructor: 'Maria Garcia',
                    description: 'Build cross-platform mobile apps with Flutter',
                    fullDescription: 'Learn to build beautiful, native mobile applications for iOS and Android using Google\'s Flutter framework and Dart programming language.',
                    category: 'programming',
                    price: 89.99,
                    rating: 4.6,
                    students: 420,
                    createdAt: '2025-01-12'
                }
            ];
            resolve(courses);
        }, 500);
    });
}

function simulateLoadCourseSessions(courseId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            const sessions = [
                {
                    date: '2025-01-15',
                    time: '14:00 EST',
                    duration: '2 hours',
                    availableSeats: 15
                },
                {
                    date: '2025-01-22',
                    time: '14:00 EST',
                    duration: '2 hours',
                    availableSeats: 25
                },
                {
                    date: '2025-01-29',
                    time: '14:00 EST',
                    duration: '2 hours',
                    availableSeats: 30
                }
            ];
            resolve(sessions);
        }, 300);
    });
}

function simulateEnrollInSession(sessionId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Enrolled in session:', sessionId);
            resolve({ success: true });
        }, 800);
    });
}

function simulateEnrollInCourse(courseId) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Enrolled in course:', courseId);
            resolve({ success: true });
        }, 800);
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