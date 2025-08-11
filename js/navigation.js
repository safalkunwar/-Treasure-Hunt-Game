// One Piece Treasure Hunt - Navigation System
class NavigationManager {
    constructor() {
        this.currentSection = 'home';
        this.navigationHistory = [];
        this.init();
    }

    init() {
        this.setupSectionNavigation();
        this.setupActiveStates();
        this.handleInitialRoute();
        console.log('🧭 Navigation Manager Initialized!');
    }

    setupSectionNavigation() {
        // Handle navigation between different sections
        const navLinks = document.querySelectorAll('.nav-link');
        
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const href = link.getAttribute('href');
                
                if (href.startsWith('#')) {
                    const sectionId = href.substring(1);
                    this.navigateToSection(sectionId);
                }
            });
        });

        // Handle browser back/forward buttons
        window.addEventListener('popstate', (e) => {
            if (e.state && e.state.section) {
                this.navigateToSection(e.state.section, false);
            }
        });
    }

    setupActiveStates() {
        // Update active navigation states based on scroll position
        window.addEventListener('scroll', () => {
            this.updateActiveNavigation();
        });
    }

    handleInitialRoute() {
        // Handle initial page load with hash
        const hash = window.location.hash;
        if (hash) {
            const sectionId = hash.substring(1);
            setTimeout(() => {
                this.navigateToSection(sectionId, false);
            }, 100);
        }
    }

    navigateToSection(sectionId, updateHistory = true) {
        // Validate section exists
        if (!this.isValidSection(sectionId)) {
            console.warn(`Invalid section: ${sectionId}`);
            return;
        }

        // Check if user needs to be authenticated for certain sections
        if (this.requiresAuthentication(sectionId) && !this.isUserAuthenticated()) {
            this.showAuthenticationRequired(sectionId);
            return;
        }

        // Update navigation history
        if (updateHistory) {
            this.navigationHistory.push(this.currentSection);
            history.pushState({ section: sectionId }, '', `#${sectionId}`);
        }

        // Hide current section
        this.hideCurrentSection();

        // Show target section
        this.showSection(sectionId);

        // Update current section
        this.currentSection = sectionId;

        // Update navigation active states
        this.updateNavigationActiveStates(sectionId);

        // Scroll to section
        this.scrollToSection(sectionId);

        // Load section content if needed
        this.loadSectionContent(sectionId);

        console.log(`📍 Navigated to: ${sectionId}`);
    }

    isValidSection(sectionId) {
        const validSections = ['home', 'map', 'leaderboard', 'profile'];
        return validSections.includes(sectionId);
    }

    requiresAuthentication(sectionId) {
        const authRequiredSections = ['map', 'profile'];
        return authRequiredSections.includes(sectionId);
    }

    isUserAuthenticated() {
        // Check if user is logged in
        return window.treasureHuntApp && window.treasureHuntApp.currentUser;
    }

    showAuthenticationRequired(targetSection) {
        // Store the target section for after authentication
        sessionStorage.setItem('pendingNavigation', targetSection);
        
        // Show authentication modal
        if (window.treasureHuntApp) {
            window.treasureHuntApp.showAuthModal();
        }
        
        // Show notification
        this.showNotification('Please log in to access this section', 'warning');
    }

    hideCurrentSection() {
        const currentSectionElement = this.getSectionElement(this.currentSection);
        if (currentSectionElement) {
            currentSectionElement.classList.add('hidden');
        }
    }

    showSection(sectionId) {
        const sectionElement = this.getSectionElement(sectionId);
        if (sectionElement) {
            sectionElement.classList.remove('hidden');
        }
    }

    getSectionElement(sectionId) {
        if (sectionId === 'home') {
            return document.querySelector('.hero-section');
        }
        return document.getElementById(sectionId);
    }

    updateNavigationActiveStates(activeSectionId) {
        // Remove active class from all nav links
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.classList.remove('active');
        });

        // Add active class to current nav link
        const activeLink = document.querySelector(`.nav-link[href="#${activeSectionId}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
    }

    scrollToSection(sectionId) {
        const sectionElement = this.getSectionElement(sectionId);
        if (sectionElement) {
            const headerHeight = document.querySelector('.main-header').offsetHeight;
            const targetPosition = sectionElement.offsetTop - headerHeight;
            
            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
        }
    }

    updateActiveNavigation() {
        // Update active navigation based on scroll position
        const sections = ['home', 'map', 'leaderboard', 'profile'];
        const headerHeight = document.querySelector('.main-header').offsetHeight;
        const scrollPosition = window.scrollY + headerHeight + 100;

        for (let i = sections.length - 1; i >= 0; i--) {
            const section = sections[i];
            const sectionElement = this.getSectionElement(section);
            
            if (sectionElement && !sectionElement.classList.contains('hidden')) {
                const sectionTop = sectionElement.offsetTop;
                
                if (scrollPosition >= sectionTop) {
                    if (this.currentSection !== section) {
                        this.currentSection = section;
                        this.updateNavigationActiveStates(section);
                        
                        // Update URL without triggering navigation
                        history.replaceState({ section }, '', `#${section}`);
                    }
                    break;
                }
            }
        }
    }

    loadSectionContent(sectionId) {
        // Load dynamic content for sections
        switch (sectionId) {
            case 'map':
                this.loadMapContent();
                break;
            case 'leaderboard':
                this.loadLeaderboardContent();
                break;
            case 'profile':
                this.loadProfileContent();
                break;
        }
    }

    loadMapContent() {
        const mapContainer = document.getElementById('treasure-map');
        if (mapContainer && !mapContainer.hasChildNodes()) {
            // Initialize map placeholder
            mapContainer.innerHTML = `
                <div class="map-placeholder">
                    <div class="map-loading">
                        <div class="compass-spinner"></div>
                        <p>Loading treasure map...</p>
                    </div>
                </div>
            `;
            
            // This will be replaced with actual map initialization
            setTimeout(() => {
                if (window.treasureHuntApp && window.treasureHuntApp.initializeMap) {
                    window.treasureHuntApp.initializeMap();
                }
            }, 1000);
        }
    }

    loadLeaderboardContent() {
        const leaderboardContainer = document.getElementById('leaderboard-container');
        if (leaderboardContainer && !leaderboardContainer.hasChildNodes()) {
            // Initialize leaderboard placeholder
            leaderboardContainer.innerHTML = `
                <div class="leaderboard-placeholder">
                    <div class="leaderboard-loading">
                        <div class="treasure-spinner"></div>
                        <p>Loading pirate rankings...</p>
                    </div>
                </div>
            `;
            
            // This will be replaced with actual leaderboard data
            setTimeout(() => {
                if (window.treasureHuntApp && window.treasureHuntApp.loadLeaderboard) {
                    window.treasureHuntApp.loadLeaderboard();
                }
            }, 1000);
        }
    }

    loadProfileContent() {
        const profileContainer = document.getElementById('profile-container');
        if (profileContainer && !profileContainer.hasChildNodes()) {
            // Initialize profile placeholder
            profileContainer.innerHTML = `
                <div class="profile-placeholder">
                    <div class="profile-loading">
                        <div class="skull-spinner"></div>
                        <p>Loading pirate profile...</p>
                    </div>
                </div>
            `;
            
            // This will be replaced with actual profile data
            setTimeout(() => {
                if (window.treasureHuntApp && window.treasureHuntApp.loadProfile) {
                    window.treasureHuntApp.loadProfile();
                }
            }, 1000);
        }
    }

    // Navigation utilities
    goBack() {
        if (this.navigationHistory.length > 0) {
            const previousSection = this.navigationHistory.pop();
            this.navigateToSection(previousSection);
        } else {
            this.navigateToSection('home');
        }
    }

    goHome() {
        this.navigateToSection('home');
    }

    // Handle post-authentication navigation
    handlePostAuthNavigation() {
        const pendingNavigation = sessionStorage.getItem('pendingNavigation');
        if (pendingNavigation) {
            sessionStorage.removeItem('pendingNavigation');
            this.navigateToSection(pendingNavigation);
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `navigation-notification notification-${type}`;
        notification.innerHTML = `
            <span class="notification-icon">${this.getNotificationIcon(type)}</span>
            <span class="notification-message">${message}</span>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Show with animation
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        // Auto remove
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 3000);
    }

    getNotificationIcon(type) {
        const icons = {
            info: 'ℹ️',
            warning: '⚠️',
            error: '❌',
            success: '✅'
        };
        return icons[type] || icons.info;
    }
}

// Initialize navigation manager
document.addEventListener('DOMContentLoaded', () => {
    window.navigationManager = new NavigationManager();
});

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NavigationManager;
}
