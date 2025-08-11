// One Piece Treasure Hunt - Authentication System
class AuthenticationManager {
    constructor() {
        this.currentUser = null;
        this.authListeners = [];
        this.init();
    }

    init() {
        this.setupAuthModal();
        this.setupAuthForms();
        console.log('🔐 Authentication Manager Initialized!');
    }

    setupAuthModal() {
        // Create authentication modal content
        const authContainer = document.getElementById('auth-container');
        if (authContainer) {
            authContainer.innerHTML = this.getAuthModalHTML();
            this.bindAuthEvents();
        }
    }

    getAuthModalHTML() {
        return `
            <div class="auth-tabs">
                <button class="auth-tab active" data-tab="login">Login</button>
                <button class="auth-tab" data-tab="register">Register</button>
            </div>
            
            <div class="auth-forms">
                <!-- Login Form -->
                <form id="login-form" class="auth-form active">
                    <h2>Welcome Back, Pirate!</h2>
                    <div class="form-group">
                        <label for="login-email">Email</label>
                        <input type="email" id="login-email" required>
                    </div>
                    <div class="form-group">
                        <label for="login-password">Password</label>
                        <input type="password" id="login-password" required>
                    </div>
                    <button type="submit" class="auth-submit-btn">Set Sail!</button>
                    <div class="auth-links">
                        <a href="#" id="forgot-password-link">Forgot Password?</a>
                    </div>
                </form>

                <!-- Register Form -->
                <form id="register-form" class="auth-form">
                    <h2>Join the Crew!</h2>
                    <div class="form-group">
                        <label for="register-username">Pirate Name</label>
                        <input type="text" id="register-username" required>
                    </div>
                    <div class="form-group">
                        <label for="register-email">Email</label>
                        <input type="email" id="register-email" required>
                    </div>
                    <div class="form-group">
                        <label for="register-password">Password</label>
                        <input type="password" id="register-password" required minlength="6">
                    </div>
                    <div class="form-group">
                        <label for="register-confirm-password">Confirm Password</label>
                        <input type="password" id="register-confirm-password" required>
                    </div>
                    <button type="submit" class="auth-submit-btn">Join the Adventure!</button>
                </form>

                <!-- Password Reset Form -->
                <form id="reset-form" class="auth-form">
                    <h2>Reset Password</h2>
                    <div class="form-group">
                        <label for="reset-email">Email</label>
                        <input type="email" id="reset-email" required>
                    </div>
                    <button type="submit" class="auth-submit-btn">Send Reset Link</button>
                    <div class="auth-links">
                        <a href="#" id="back-to-login">Back to Login</a>
                    </div>
                </form>
            </div>

            <div class="auth-error" id="auth-error"></div>
            <div class="auth-success" id="auth-success"></div>
        `;
    }

    bindAuthEvents() {
        // Tab switching
        const authTabs = document.querySelectorAll('.auth-tab');
        authTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                this.switchAuthTab(tab.dataset.tab);
            });
        });

        // Form submissions
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');
        const resetForm = document.getElementById('reset-form');

        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleLogin();
            });
        }

        if (registerForm) {
            registerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleRegister();
            });
        }

        if (resetForm) {
            resetForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handlePasswordReset();
            });
        }

        // Navigation links
        const forgotPasswordLink = document.getElementById('forgot-password-link');
        const backToLoginLink = document.getElementById('back-to-login');

        if (forgotPasswordLink) {
            forgotPasswordLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.showResetForm();
            });
        }

        if (backToLoginLink) {
            backToLoginLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchAuthTab('login');
            });
        }
    }

    setupAuthForms() {
        // Add CSS for auth forms
        this.addAuthStyles();
    }

    addAuthStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .auth-tabs {
                display: flex;
                margin-bottom: 2rem;
                border-bottom: 2px solid var(--light-cream);
            }

            .auth-tab {
                flex: 1;
                padding: 1rem;
                background: none;
                border: none;
                font-size: 1rem;
                font-weight: 600;
                color: var(--dark-navy);
                cursor: pointer;
                transition: all 0.3s ease;
            }

            .auth-tab.active {
                color: var(--pirate-red);
                border-bottom: 3px solid var(--pirate-red);
            }

            .auth-form {
                display: none;
            }

            .auth-form.active {
                display: block;
            }

            .auth-form h2 {
                text-align: center;
                margin-bottom: 2rem;
                color: var(--dark-navy);
            }

            .form-group {
                margin-bottom: 1.5rem;
            }

            .form-group label {
                display: block;
                margin-bottom: 0.5rem;
                font-weight: 600;
                color: var(--dark-navy);
            }

            .form-group input {
                width: 100%;
                padding: 0.75rem;
                border: 2px solid var(--light-cream);
                border-radius: 8px;
                font-size: 1rem;
                transition: border-color 0.3s ease;
            }

            .form-group input:focus {
                outline: none;
                border-color: var(--ocean-blue);
            }

            .auth-submit-btn {
                width: 100%;
                padding: 1rem;
                background: var(--gradient-sunset);
                color: var(--white);
                border: none;
                border-radius: 8px;
                font-size: 1rem;
                font-weight: 600;
                cursor: pointer;
                transition: transform 0.3s ease;
            }

            .auth-submit-btn:hover {
                transform: translateY(-2px);
            }

            .auth-links {
                text-align: center;
                margin-top: 1rem;
            }

            .auth-links a {
                color: var(--ocean-blue);
                text-decoration: none;
                font-size: 0.9rem;
            }

            .auth-links a:hover {
                text-decoration: underline;
            }

            .auth-error, .auth-success {
                margin-top: 1rem;
                padding: 0.75rem;
                border-radius: 8px;
                text-align: center;
                display: none;
            }

            .auth-error {
                background: #fee2e2;
                color: #dc2626;
                border: 1px solid #fecaca;
            }

            .auth-success {
                background: #d1fae5;
                color: #059669;
                border: 1px solid #a7f3d0;
            }

            .modal {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 10000;
            }

            .modal-content {
                background: var(--white);
                padding: 2rem;
                border-radius: 15px;
                max-width: 400px;
                width: 90%;
                max-height: 90vh;
                overflow-y: auto;
                position: relative;
            }

            .close-modal {
                position: absolute;
                top: 1rem;
                right: 1rem;
                font-size: 1.5rem;
                cursor: pointer;
                color: var(--dark-navy);
            }

            .close-modal:hover {
                color: var(--pirate-red);
            }
        `;
        document.head.appendChild(style);
    }

    switchAuthTab(tabName) {
        // Update tab active states
        const authTabs = document.querySelectorAll('.auth-tab');
        authTabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });

        // Update form visibility
        const authForms = document.querySelectorAll('.auth-form');
        authForms.forEach(form => {
            form.classList.remove('active');
        });

        const targetForm = document.getElementById(`${tabName}-form`);
        if (targetForm) {
            targetForm.classList.add('active');
        }

        // Clear messages
        this.clearAuthMessages();
    }

    showResetForm() {
        const authForms = document.querySelectorAll('.auth-form');
        authForms.forEach(form => {
            form.classList.remove('active');
        });

        const resetForm = document.getElementById('reset-form');
        if (resetForm) {
            resetForm.classList.add('active');
        }

        // Hide tabs
        const authTabs = document.querySelector('.auth-tabs');
        if (authTabs) {
            authTabs.style.display = 'none';
        }
    }

    async handleLogin() {
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        this.clearAuthMessages();
        this.showAuthLoading('Logging in...');

        try {
            // Use Firebase Authentication
            const result = await window.firebaseAuthManager.signIn(email, password);

            if (result.success) {
                this.onAuthSuccess(result.user, result.message);
            } else {
                this.showAuthError(result.error);
            }
        } catch (error) {
            this.showAuthError('Login failed. Please try again.');
        } finally {
            this.hideAuthLoading();
        }
    }

    async handleRegister() {
        const username = document.getElementById('register-username').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-confirm-password').value;

        this.clearAuthMessages();

        // Validate passwords match
        if (password !== confirmPassword) {
            this.showAuthError('Passwords do not match!');
            return;
        }

        // Validate username
        if (!username || username.trim().length < 2) {
            this.showAuthError('Pirate name must be at least 2 characters long!');
            return;
        }

        this.showAuthLoading('Creating your pirate account...');

        try {
            // Use Firebase Authentication
            const result = await window.firebaseAuthManager.signUp(email, password, username.trim());

            if (result.success) {
                this.onAuthSuccess(result.user, result.message);
            } else {
                this.showAuthError(result.error);
            }
        } catch (error) {
            this.showAuthError('Registration failed. Please try again.');
        } finally {
            this.hideAuthLoading();
        }
    }

    async handlePasswordReset() {
        const email = document.getElementById('reset-email').value;

        this.clearAuthMessages();

        // Validate email
        if (!email || !email.includes('@')) {
            this.showAuthError('Please enter a valid email address!');
            return;
        }

        this.showAuthLoading('Sending reset link...');

        try {
            // Use Firebase Authentication
            const result = await window.firebaseAuthManager.resetPassword(email);

            if (result.success) {
                this.showAuthSuccess(result.message);
            } else {
                this.showAuthError(result.error);
            }
        } catch (error) {
            this.showAuthError('Failed to send reset email. Please try again.');
        } finally {
            this.hideAuthLoading();
        }
    }

    // Firebase Authentication Integration
    async waitForFirebaseAuth() {
        // Wait for Firebase Auth Manager to be initialized
        let attempts = 0;
        while (!window.firebaseAuthManager?.isInitialized && attempts < 50) {
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
        }

        if (!window.firebaseAuthManager?.isInitialized) {
            throw new Error('Firebase Authentication not available');
        }
    }

    onAuthSuccess(user, message) {
        this.currentUser = user;
        this.saveUserSession(user);
        this.showAuthSuccess(message);
        
        // Update UI
        if (window.treasureHuntApp) {
            window.treasureHuntApp.currentUser = user;
            window.treasureHuntApp.updateUIForLoggedInUser();
        }

        // Handle post-auth navigation
        if (window.navigationManager) {
            window.navigationManager.handlePostAuthNavigation();
        }

        // Close modal after delay
        setTimeout(() => {
            if (window.treasureHuntApp) {
                window.treasureHuntApp.hideAuthModal();
            }
        }, 1500);

        // Notify listeners
        this.notifyAuthListeners(user);
    }

    saveUserSession(user) {
        localStorage.setItem('treasureHuntUser', JSON.stringify(user));
    }

    async logout() {
        try {
            // Use Firebase Authentication
            const result = await window.firebaseAuthManager.signOut();

            if (result.success) {
                console.log('✅ User logged out successfully');

                // Show success message
                if (window.treasureHuntApp) {
                    window.treasureHuntApp.showNotification('Logged out successfully', 'success');
                }
            } else {
                console.error('Logout failed:', result.error);

                // Show error message
                if (window.treasureHuntApp) {
                    window.treasureHuntApp.showNotification('Logout failed', 'error');
                }
            }
        } catch (error) {
            console.error('Logout error:', error);

            // Fallback: clear local state
            this.currentUser = null;
            localStorage.removeItem('treasureHuntUser');

            // Update UI manually
            const authBtn = document.getElementById('auth-btn');
            if (authBtn) {
                authBtn.textContent = 'Login';
                authBtn.onclick = () => {
                    if (window.treasureHuntApp) {
                        window.treasureHuntApp.showAuthModal();
                    }
                };
            }

            // Navigate to home
            if (window.navigationManager) {
                window.navigationManager.goHome();
            }
        }
    }

    // UI Helper Methods
    showAuthError(message) {
        const errorElement = document.getElementById('auth-error');
        if (errorElement) {
            errorElement.textContent = message;
            errorElement.style.display = 'block';
        }
    }

    showAuthSuccess(message) {
        const successElement = document.getElementById('auth-success');
        if (successElement) {
            successElement.textContent = message;
            successElement.style.display = 'block';
        }
    }

    clearAuthMessages() {
        const errorElement = document.getElementById('auth-error');
        const successElement = document.getElementById('auth-success');
        
        if (errorElement) errorElement.style.display = 'none';
        if (successElement) successElement.style.display = 'none';
    }

    showAuthLoading(message) {
        if (window.treasureHuntApp) {
            window.treasureHuntApp.showLoading(message);
        }
    }

    hideAuthLoading() {
        if (window.treasureHuntApp) {
            window.treasureHuntApp.hideLoading();
        }
    }

    // Event System
    addAuthListener(callback) {
        this.authListeners.push(callback);
    }

    removeAuthListener(callback) {
        this.authListeners = this.authListeners.filter(listener => listener !== callback);
    }

    notifyAuthListeners(user) {
        this.authListeners.forEach(callback => {
            try {
                callback(user);
            } catch (error) {
                console.error('Auth listener error:', error);
            }
        });
    }
}

// Initialize authentication manager
document.addEventListener('DOMContentLoaded', () => {
    window.authManager = new AuthenticationManager();
});

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthenticationManager;
}
