// One Piece Treasure Hunt - Firebase Authentication Implementation
import { 
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    sendPasswordResetEmail,
    updateProfile,
    onAuthStateChanged,
    sendEmailVerification
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';

import { 
    doc, 
    setDoc, 
    getDoc, 
    updateDoc,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

class FirebaseAuthManager {
    constructor() {
        this.auth = null;
        this.firestore = null;
        this.currentUser = null;
        this.authListeners = [];
        this.isInitialized = false;
    }

    async initialize() {
        try {
            // Wait for Firebase to be initialized
            if (!window.firebaseManager || !window.firebaseManager.isInitialized) {
                await window.firebaseManager.initialize();
            }

            this.auth = window.firebaseManager.getAuth();
            this.firestore = window.firebaseManager.getFirestore();

            // Set up auth state listener
            this.setupAuthStateListener();
            
            this.isInitialized = true;
            console.log('🔐 Firebase Auth Manager initialized');
            
        } catch (error) {
            console.error('Failed to initialize Firebase Auth Manager:', error);
            throw error;
        }
    }

    setupAuthStateListener() {
        onAuthStateChanged(this.auth, async (user) => {
            this.currentUser = user;
            
            if (user) {
                console.log('👤 User signed in:', user.email);
                await this.handleUserSignIn(user);
            } else {
                console.log('👤 User signed out');
                this.handleUserSignOut();
            }

            // Notify listeners
            this.notifyAuthListeners(user);
        });
    }

    async handleUserSignIn(user) {
        try {
            // Update user's last login time
            await this.updateUserLastActive(user.uid);
            
            // Update UI
            this.updateUIForSignedInUser(user);
            
        } catch (error) {
            console.error('Error handling user sign in:', error);
        }
    }

    handleUserSignOut() {
        // Update UI
        this.updateUIForSignedOutUser();
        
        // Clear any cached data
        this.clearUserData();
    }

    async signUp(email, password, displayName) {
        try {
            if (!this.isInitialized) {
                throw new Error('Auth manager not initialized');
            }

            // Create user account
            const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
            const user = userCredential.user;

            // Update user profile with display name
            await updateProfile(user, {
                displayName: displayName
            });

            // Send email verification
            await sendEmailVerification(user);

            // Create user document in Firestore
            await this.createUserDocument(user, displayName);

            console.log('✅ User account created successfully');
            return {
                success: true,
                user: user,
                message: 'Account created successfully! Please check your email for verification.'
            };

        } catch (error) {
            console.error('Sign up error:', error);
            return {
                success: false,
                error: this.getErrorMessage(error)
            };
        }
    }

    async signIn(email, password) {
        try {
            if (!this.isInitialized) {
                throw new Error('Auth manager not initialized');
            }

            const userCredential = await signInWithEmailAndPassword(this.auth, email, password);
            const user = userCredential.user;

            console.log('✅ User signed in successfully');
            return {
                success: true,
                user: user,
                message: 'Welcome back, pirate!'
            };

        } catch (error) {
            console.error('Sign in error:', error);
            return {
                success: false,
                error: this.getErrorMessage(error)
            };
        }
    }

    async signOut() {
        try {
            if (!this.isInitialized) {
                throw new Error('Auth manager not initialized');
            }

            await signOut(this.auth);
            
            console.log('✅ User signed out successfully');
            return {
                success: true,
                message: 'Signed out successfully'
            };

        } catch (error) {
            console.error('Sign out error:', error);
            return {
                success: false,
                error: this.getErrorMessage(error)
            };
        }
    }

    async resetPassword(email) {
        try {
            if (!this.isInitialized) {
                throw new Error('Auth manager not initialized');
            }

            await sendPasswordResetEmail(this.auth, email);
            
            console.log('✅ Password reset email sent');
            return {
                success: true,
                message: 'Password reset email sent! Check your inbox.'
            };

        } catch (error) {
            console.error('Password reset error:', error);
            return {
                success: false,
                error: this.getErrorMessage(error)
            };
        }
    }

    async createUserDocument(user, displayName) {
        try {
            const userRef = doc(this.firestore, 'users', user.uid);
            
            const userData = {
                uid: user.uid,
                email: user.email,
                displayName: displayName,
                treasuresFound: 0,
                totalPoints: 0,
                level: 1,
                rank: 'Rookie Pirate',
                achievements: [],
                createdAt: serverTimestamp(),
                lastActive: serverTimestamp(),
                emailVerified: user.emailVerified,
                avatar: this.getRandomPirateAvatar()
            };

            await setDoc(userRef, userData);
            console.log('✅ User document created in Firestore');

        } catch (error) {
            console.error('Error creating user document:', error);
            throw error;
        }
    }

    async updateUserLastActive(uid) {
        try {
            const userRef = doc(this.firestore, 'users', uid);
            await updateDoc(userRef, {
                lastActive: serverTimestamp()
            });
        } catch (error) {
            console.error('Error updating last active:', error);
        }
    }

    async getUserData(uid) {
        try {
            const userRef = doc(this.firestore, 'users', uid);
            const userSnap = await getDoc(userRef);
            
            if (userSnap.exists()) {
                return userSnap.data();
            } else {
                console.warn('User document not found');
                return null;
            }
        } catch (error) {
            console.error('Error getting user data:', error);
            return null;
        }
    }

    getRandomPirateAvatar() {
        const avatars = [
            '🏴‍☠️', '👨‍🦲', '👩‍🦰', '🧔', '👨‍🦱', '👩‍🦱', 
            '🦜', '⚓', '🗡️', '💀', '👑', '🎩'
        ];
        return avatars[Math.floor(Math.random() * avatars.length)];
    }

    updateUIForSignedInUser(user) {
        // Update auth button
        const authBtn = document.getElementById('auth-btn');
        if (authBtn) {
            authBtn.textContent = user.displayName || 'Profile';
            authBtn.onclick = () => this.showUserMenu();
        }

        // Show authenticated sections
        this.showAuthenticatedContent();

        // Update global app state
        if (window.treasureHuntApp) {
            window.treasureHuntApp.currentUser = user;
            window.treasureHuntApp.updateUIForLoggedInUser();
        }
    }

    updateUIForSignedOutUser() {
        // Update auth button
        const authBtn = document.getElementById('auth-btn');
        if (authBtn) {
            authBtn.textContent = 'Login';
            authBtn.onclick = () => {
                if (window.treasureHuntApp) {
                    window.treasureHuntApp.showAuthModal();
                }
            };
        }

        // Hide authenticated sections
        this.hideAuthenticatedContent();

        // Update global app state
        if (window.treasureHuntApp) {
            window.treasureHuntApp.currentUser = null;
        }
    }

    showAuthenticatedContent() {
        // Show elements that require authentication
        const authElements = document.querySelectorAll('.auth-required');
        authElements.forEach(element => {
            element.style.display = 'block';
        });
    }

    hideAuthenticatedContent() {
        // Hide elements that require authentication
        const authElements = document.querySelectorAll('.auth-required');
        authElements.forEach(element => {
            element.style.display = 'none';
        });
    }

    showUserMenu() {
        // Create and show user menu dropdown
        const existingMenu = document.getElementById('user-menu');
        if (existingMenu) {
            existingMenu.remove();
        }

        const userMenu = document.createElement('div');
        userMenu.id = 'user-menu';
        userMenu.className = 'user-menu';
        userMenu.innerHTML = `
            <div class="user-menu-content">
                <div class="user-info">
                    <span class="user-avatar">${this.currentUser?.displayName?.charAt(0) || '👤'}</span>
                    <span class="user-name">${this.currentUser?.displayName || 'Pirate'}</span>
                </div>
                <hr>
                <button onclick="window.firebaseAuthManager.goToProfile()">View Profile</button>
                <button onclick="window.firebaseAuthManager.signOut()">Sign Out</button>
            </div>
        `;

        document.body.appendChild(userMenu);

        // Close menu when clicking outside
        setTimeout(() => {
            document.addEventListener('click', (e) => {
                if (!userMenu.contains(e.target)) {
                    userMenu.remove();
                }
            }, { once: true });
        }, 100);
    }

    goToProfile() {
        if (window.navigationManager) {
            window.navigationManager.navigateToSection('profile');
        }
        
        // Close user menu
        const userMenu = document.getElementById('user-menu');
        if (userMenu) {
            userMenu.remove();
        }
    }

    clearUserData() {
        // Clear any cached user data
        localStorage.removeItem('treasureHuntUser');
    }

    getErrorMessage(error) {
        const errorMessages = {
            'auth/user-not-found': 'No account found with this email address.',
            'auth/wrong-password': 'Incorrect password. Please try again.',
            'auth/email-already-in-use': 'An account with this email already exists.',
            'auth/weak-password': 'Password should be at least 6 characters long.',
            'auth/invalid-email': 'Please enter a valid email address.',
            'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
            'auth/network-request-failed': 'Network error. Please check your connection.',
            'auth/user-disabled': 'This account has been disabled.',
            'auth/requires-recent-login': 'Please sign in again to complete this action.'
        };

        return errorMessages[error.code] || error.message || 'An unexpected error occurred.';
    }

    // Event system for auth state changes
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

    // Utility methods
    isSignedIn() {
        return !!this.currentUser;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    getCurrentUserId() {
        return this.currentUser?.uid || null;
    }
}

// Initialize Firebase Auth Manager
window.firebaseAuthManager = new FirebaseAuthManager();

// Auto-initialize when Firebase is ready
if (window.firebaseManager) {
    window.firebaseManager.initialize().then(() => {
        window.firebaseAuthManager.initialize();
    });
} else {
    // Wait for Firebase manager to be available
    document.addEventListener('DOMContentLoaded', () => {
        if (window.firebaseManager) {
            window.firebaseManager.initialize().then(() => {
                window.firebaseAuthManager.initialize();
            });
        }
    });
}

export default window.firebaseAuthManager;
