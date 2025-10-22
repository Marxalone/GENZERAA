// about.js
document.addEventListener('DOMContentLoaded', function() {
    initAbout();
});

function initAbout() {
    // Check if user is logged in
    const token = localStorage.getItem('genzera_token');
    if (!token) {
        // Allow access to about page without login
        document.getElementById('logoutBtn').style.display = 'none';
    }
    
    // Set up logout functionality if logged in
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // Load stats with animation
    animateStats();
    
    // Initialize team member hover effects
    initTeamHover();
    
    // Initialize timeline animation
    initTimelineAnimation();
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

function animateStats() {
    const statElements = {
        statUsers: 50000,
        statCourses: 500,
        statInstructors: 120,
        statCountries: 25
    };
    
    Object.keys(statElements).forEach(statId => {
        const element = document.getElementById(statId);
        const target = statElements[statId];
        const duration = 2000;
        const steps = 60;
        const increment = target / steps;
        let current = 0;
        
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                clearInterval(timer);
                element.textContent = target + (statId === 'statUsers' ? '+' : '');
            } else {
                element.textContent = Math.floor(current) + (statId === 'statUsers' ? '+' : '');
            }
        }, duration / steps);
    });
}

function initTeamHover() {
    const teamMembers = document.querySelectorAll('.team-member');
    
    teamMembers.forEach(member => {
        member.addEventListener('mouseenter', () => {
            member.querySelector('.member-social').style.opacity = '1';
            member.querySelector('.member-social').style.transform = 'translateY(0)';
        });
        
        member.addEventListener('mouseleave', () => {
            member.querySelector('.member-social').style.opacity = '0';
            member.querySelector('.member-social').style.transform = 'translateY(20px)';
        });
    });
}

function initTimelineAnimation() {
    const timelineItems = document.querySelectorAll('.timeline-item');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate');
            }
        });
    }, { threshold: 0.5 });
    
    timelineItems.forEach(item => {
        observer.observe(item);
    });
}