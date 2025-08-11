// One Piece Treasure Hunt - Main Application
class TreasureHuntApp {
    constructor() {
        this.currentUser = null;
        this.gameState = {
            treasuresFound: 0,
            currentLevel: 1,
            points: 0,
            achievements: []
        };
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeApp();
        console.log('🏴‍☠️ One Piece Treasure Hunt App Initialized!');
    }

    setupEventListeners() {
        // Navigation
        document.addEventListener('DOMContentLoaded', () => {
            this.setupNavigation();
            this.setupHeroButtons();
            this.setupModals();
        });

        // Window events
        window.addEventListener('resize', () => {
            this.handleResize();
        });

        window.addEventListener('scroll', () => {
            this.handleScroll();
        });
    }

    setupNavigation() {
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');
        const navLinks = document.querySelectorAll('.nav-link');

        // Mobile menu toggle
        if (hamburger) {
            hamburger.addEventListener('click', () => {
                hamburger.classList.toggle('active');
                navMenu.classList.toggle('active');
            });
        }

        // Close mobile menu when clicking nav links
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                hamburger?.classList.remove('active');
                navMenu?.classList.remove('active');
            });
        });

        // Smooth scrolling for navigation links
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const targetId = link.getAttribute('href');
                if (targetId.startsWith('#')) {
                    this.smoothScrollTo(targetId);
                }
            });
        });
    }

    setupHeroButtons() {
        const startAdventureBtn = document.getElementById('start-adventure');
        const learnMoreBtn = document.getElementById('learn-more');

        if (startAdventureBtn) {
            startAdventureBtn.addEventListener('click', () => {
                this.startAdventure();
            });
        }

        if (learnMoreBtn) {
            learnMoreBtn.addEventListener('click', () => {
                this.showFeatures();
            });
        }
    }

    setupModals() {
        const authModal = document.getElementById('auth-modal');
        const closeModal = document.querySelector('.close-modal');
        const authBtn = document.getElementById('auth-btn');

        if (authBtn) {
            authBtn.addEventListener('click', () => {
                this.showAuthModal();
            });
        }

        if (closeModal) {
            closeModal.addEventListener('click', () => {
                this.hideAuthModal();
            });
        }

        // Close modal when clicking outside
        if (authModal) {
            authModal.addEventListener('click', (e) => {
                if (e.target === authModal) {
                    this.hideAuthModal();
                }
            });
        }
    }

    initializeApp() {
        // Check for saved user session
        this.checkUserSession();
        
        // Initialize game components
        this.initializeGameComponents();
        
        // Setup periodic updates
        this.setupPeriodicUpdates();
    }

    checkUserSession() {
        // This will be implemented when Firebase Auth is added
        const savedUser = localStorage.getItem('treasureHuntUser');
        if (savedUser) {
            try {
                this.currentUser = JSON.parse(savedUser);
                this.updateUIForLoggedInUser();
            } catch (error) {
                console.error('Error parsing saved user:', error);
                localStorage.removeItem('treasureHuntUser');
            }
        }
    }

    initializeGameComponents() {
        // Initialize map component
        this.initializeMap();
        
        // Initialize leaderboard
        this.initializeLeaderboard();
        
        // Initialize profile
        this.initializeProfile();
    }

    initializeMap() {
        // Initialize treasure map manager
        console.log('🗺️ Initializing treasure map...');

        // Map manager will be initialized automatically via its own module
        // Set up map-related event listeners
        this.setupMapEventListeners();
    }

    setupMapEventListeners() {
        // Listen for auth state changes to initialize map
        window.addEventListener('authStateChanged', (event) => {
            const user = event.detail.user;
            if (user && window.treasureMapManager) {
                // Map manager will handle initialization automatically
                console.log('🗺️ User authenticated, map will initialize automatically');
            }
        });
    }

    initializeLeaderboard() {
        // Placeholder for leaderboard initialization
        console.log('🏆 Initializing leaderboard...');
        // This will be expanded when we add Firebase integration
    }

    initializeProfile() {
        // Initialize profile manager
        console.log('👤 Initializing user profile...');

        // Profile manager will be initialized automatically via its own module
        // Set up profile-related event listeners
        this.setupProfileEventListeners();
    }

    setupProfileEventListeners() {
        // Listen for auth state changes to update profile
        window.addEventListener('authStateChanged', (event) => {
            const user = event.detail.user;
            if (user && window.profileManager) {
                // Profile manager will handle loading automatically
                console.log('👤 User authenticated, profile will load automatically');
            }
        });
    }

    setupPeriodicUpdates() {
        // Update game state every 30 seconds
        setInterval(() => {
            this.updateGameState();
        }, 30000);
    }

    // Navigation Methods
    smoothScrollTo(targetId) {
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
            const headerHeight = document.querySelector('.main-header').offsetHeight;
            const targetPosition = targetElement.offsetTop - headerHeight;
            
            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
        }
    }

    showSection(sectionId) {
        // Hide all sections
        const sections = document.querySelectorAll('.map-section, .leaderboard-section, .profile-section');
        sections.forEach(section => section.classList.add('hidden'));

        // Show target section
        const targetSection = document.getElementById(sectionId);
        if (targetSection) {
            targetSection.classList.remove('hidden');
        }
    }

    // Hero Actions
    startAdventure() {
        if (this.currentUser) {
            this.showSection('map');
            this.smoothScrollTo('#map');
        } else {
            this.showAuthModal();
        }
    }

    showFeatures() {
        this.smoothScrollTo('.features-section');
    }

    // Modal Methods
    showAuthModal() {
        const authModal = document.getElementById('auth-modal');
        if (authModal) {
            authModal.classList.remove('hidden');
            document.body.style.overflow = 'hidden';
        }
    }

    hideAuthModal() {
        const authModal = document.getElementById('auth-modal');
        if (authModal) {
            authModal.classList.add('hidden');
            document.body.style.overflow = 'auto';
        }
    }

    // Loading Methods
    showLoading(message = 'Loading...') {
        const loadingSpinner = document.getElementById('loading-spinner');
        if (loadingSpinner) {
            const loadingText = loadingSpinner.querySelector('p');
            if (loadingText) {
                loadingText.textContent = message;
            }
            loadingSpinner.classList.remove('hidden');
        }
    }

    hideLoading() {
        const loadingSpinner = document.getElementById('loading-spinner');
        if (loadingSpinner) {
            loadingSpinner.classList.add('hidden');
        }
    }

    // User Management
    updateUIForLoggedInUser() {
        const authBtn = document.getElementById('auth-btn');
        if (authBtn && this.currentUser) {
            authBtn.textContent = this.currentUser.displayName || 'Profile';
            authBtn.onclick = () => this.showProfile();
        }
    }

    showProfile() {
        this.showSection('profile');
        this.smoothScrollTo('#profile');
    }

    // Game State Management
    updateGameState() {
        if (this.currentUser) {
            // This will sync with Firebase when implemented
            console.log('🔄 Updating game state...');
        }
    }

    // Event Handlers
    handleResize() {
        // Handle responsive layout changes
        const navMenu = document.querySelector('.nav-menu');
        const hamburger = document.querySelector('.hamburger');
        
        if (window.innerWidth > 768) {
            navMenu?.classList.remove('active');
            hamburger?.classList.remove('active');
        }
    }

    handleScroll() {
        // Add scroll effects
        const header = document.querySelector('.main-header');
        if (header) {
            if (window.scrollY > 100) {
                header.style.background = 'rgba(30, 58, 138, 0.98)';
            } else {
                header.style.background = 'rgba(30, 58, 138, 0.95)';
            }
        }
    }

    // Utility Methods
    showNotification(message, type = 'info') {
        // Create and show notification
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // Error Handling
    handleError(error, context = 'Application') {
        console.error(`${context} Error:`, error);
        this.showNotification(`An error occurred: ${error.message}`, 'error');
        this.hideLoading();
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.treasureHuntApp = new TreasureHuntApp();
});

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TreasureHuntApp;
}
