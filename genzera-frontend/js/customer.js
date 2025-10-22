// customer.js
document.addEventListener('DOMContentLoaded', function() {
    initCustomerCare();
});

function initCustomerCare() {
    // Check if user is logged in
    const token = localStorage.getItem('genzera_token');
    if (!token) {
        // Allow access to customer page without login
        document.getElementById('logoutBtn').style.display = 'none';
    }
    
    // Set up logout functionality if logged in
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    // Initialize FAQ functionality
    initFAQs();
    
    // Initialize support options
    initSupportOptions();
    
    // Initialize contact form
    initContactForm();
    
    // Load user data if logged in
    if (token) {
        loadUserData();
    }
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

function initFAQs() {
    // FAQ toggle functionality
    const faqQuestions = document.querySelectorAll('.faq-question');
    
    faqQuestions.forEach(question => {
        question.addEventListener('click', () => {
            const faqItem = question.parentElement;
            const answer = faqItem.querySelector('.faq-answer');
            const icon = question.querySelector('i');
            
            // Toggle active class
            faqItem.classList.toggle('active');
            
            // Toggle icon
            if (faqItem.classList.contains('active')) {
                icon.classList.remove('fa-chevron-down');
                icon.classList.add('fa-chevron-up');
                answer.style.maxHeight = answer.scrollHeight + 'px';
            } else {
                icon.classList.remove('fa-chevron-up');
                icon.classList.add('fa-chevron-down');
                answer.style.maxHeight = '0';
            }
        });
    });
    
    // FAQ category filtering
    const faqCategories = document.querySelectorAll('.faq-category');
    
    faqCategories.forEach(category => {
        category.addEventListener('click', () => {
            const categoryName = category.getAttribute('data-category');
            
            // Update active category
            faqCategories.forEach(cat => cat.classList.remove('active'));
            category.classList.add('active');
            
            // Filter FAQ items
            const faqItems = document.querySelectorAll('.faq-item');
            faqItems.forEach(item => {
                if (categoryName === 'all' || item.getAttribute('data-category') === categoryName) {
                    item.style.display = 'block';
                } else {
                    item.style.display = 'none';
                }
            });
        });
    });
}

function initSupportOptions() {
    // View FAQs button
    document.getElementById('viewFaqs').addEventListener('click', () => {
        document.getElementById('faqSection').scrollIntoView({ behavior: 'smooth' });
    });
    
    // Contact support button
    document.getElementById('contactSupport').addEventListener('click', () => {
        document.getElementById('contactSection').scrollIntoView({ behavior: 'smooth' });
    });
    
    // Live chat button
    document.getElementById('liveChat').addEventListener('click', () => {
        initiateLiveChat();
    });
    
    // Call support button
    document.getElementById('callSupport').addEventListener('click', () => {
        showNotification('Call support functionality would be implemented here', 'info');
    });
}

function initContactForm() {
    const contactForm = document.getElementById('supportForm');
    
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        // Get form data
        const formData = {
            name: document.getElementById('contactName').value,
            email: document.getElementById('contactEmail').value,
            subject: document.getElementById('contactSubject').value,
            message: document.getElementById('contactMessage').value,
            attachments: document.getElementById('contactAttachments').files
        };
        
        // Validate form
        if (!formData.name || !formData.email || !formData.subject || !formData.message) {
            showNotification('Please fill in all required fields', 'error');
            return;
        }
        
        // Simulate form submission
        simulateSubmitSupportRequest(formData)
            .then(() => {
                showNotification('Your message has been sent successfully! We will respond within 24 hours.', 'success');
                contactForm.reset();
            })
            .catch(error => {
                showNotification('Failed to send message. Please try again.', 'error');
            });
    });
}

function loadUserData() {
    const user = JSON.parse(localStorage.getItem('genzera_user') || '{}');
    
    // Pre-fill contact form if user is logged in
    if (user.email) {
        document.getElementById('contactEmail').value = user.email;
    }
    
    if (user.firstName && user.lastName) {
        document.getElementById('contactName').value = `${user.firstName} ${user.lastName}`;
    }
}

function initiateLiveChat() {
    // Simulate live chat initiation
    showNotification('Initiating live chat connection...', 'info');
    
    simulateInitiateLiveChat()
        .then(chatData => {
            showNotification('Live chat connected! A support agent will be with you shortly.', 'success');
            
            // In a real implementation, this would open a chat window
            setTimeout(() => {
                // Simulate chat window
                const chatWindow = document.createElement('div');
                chatWindow.className = 'chat-window';
                chatWindow.innerHTML = `
                    <div class="chat-header">
                        <h3>Live Chat Support</h3>
                        <button class="chat-close"><i class="fas fa-times"></i></button>
                    </div>
                    <div class="chat-messages">
                        <div class="message agent">
                            <div class="message-content">
                                <p>Hello! Thank you for contacting GenZera support. How can I help you today?</p>
                            </div>
                            <div class="message-time">${new Date().toLocaleTimeString()}</div>
                        </div>
                    </div>
                    <div class="chat-input">
                        <input type="text" placeholder="Type your message...">
                        <button class="send-message"><i class="fas fa-paper-plane"></i></button>
                    </div>
                `;
                
                document.body.appendChild(chatWindow);
                
                // Add close functionality
                chatWindow.querySelector('.chat-close').addEventListener('click', () => {
                    document.body.removeChild(chatWindow);
                });
                
                // Add send message functionality
                chatWindow.querySelector('.send-message').addEventListener('click', sendChatMessage);
                chatWindow.querySelector('input').addEventListener('keypress', (e) => {
                    if (e.key === 'Enter') {
                        sendChatMessage();
                    }
                });
            }, 1000);
        })
        .catch(error => {
            showNotification('Live chat is currently unavailable. Please try again later or use another support option.', 'error');
        });
}

function sendChatMessage() {
    const chatWindow = document.querySelector('.chat-window');
    const input = chatWindow.querySelector('input');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add user message
    const messagesContainer = chatWindow.querySelector('.chat-messages');
    const userMessage = document.createElement('div');
    userMessage.className = 'message user';
    userMessage.innerHTML = `
        <div class="message-content">
            <p>${message}</p>
        </div>
        <div class="message-time">${new Date().toLocaleTimeString()}</div>
    `;
    messagesContainer.appendChild(userMessage);
    
    // Clear input
    input.value = '';
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    // Simulate agent response
    setTimeout(() => {
        const agentMessage = document.createElement('div');
        agentMessage.className = 'message agent';
        agentMessage.innerHTML = `
            <div class="message-content">
                <p>Thank you for your message. I understand your concern and will help you resolve this issue.</p>
            </div>
            <div class="message-time">${new Date().toLocaleTimeString()}</div>
        `;
        messagesContainer.appendChild(agentMessage);
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }, 1500);
}

// Simulation functions
function simulateSubmitSupportRequest(formData) {
    return new Promise((resolve) => {
        setTimeout(() => {
            console.log('Support request submitted:', formData);
            resolve({ success: true, ticketId: 'TKT-' + Math.floor(Math.random() * 10000) });
        }, 1500);
    });
}

function simulateInitiateLiveChat() {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            // Simulate 80% success rate for demo
            if (Math.random() > 0.2) {
                resolve({ 
                    success: true, 
                    chatId: 'CHAT-' + Math.floor(Math.random() * 10000),
                    agent: 'Support Agent'
                });
            } else {
                reject(new Error('Live chat unavailable'));
            }
        }, 2000);
    });
}