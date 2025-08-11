// One Piece Treasure Hunt - Firebase Configuration
// Firebase SDK v9+ modular approach

// Import Firebase modules
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getFirestore, connectFirestoreEmulator } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { getDatabase, connectDatabaseEmulator } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js';
import { getStorage, connectStorageEmulator } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';

// Firebase configuration object
// TODO: Replace with your actual Firebase project configuration
const firebaseConfig = {
    apiKey: "your-api-key-here",
    authDomain: "your-project-id.firebaseapp.com",
    databaseURL: "https://your-project-id-default-rtdb.firebaseio.com",
    projectId: "your-project-id",
    storageBucket: "your-project-id.appspot.com",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:abcdef123456789012",
    measurementId: "G-XXXXXXXXXX"
};

// Development configuration for local testing
const isDevelopment = window.location.hostname === 'localhost' || 
                     window.location.hostname === '127.0.0.1' ||
                     window.location.hostname.includes('localhost');

class FirebaseManager {
    constructor() {
        this.app = null;
        this.auth = null;
        this.firestore = null;
        this.database = null;
        this.storage = null;
        this.isInitialized = false;
        this.initPromise = null;
    }

    async initialize() {
        if (this.initPromise) {
            return this.initPromise;
        }

        this.initPromise = this._initializeFirebase();
        return this.initPromise;
    }

    async _initializeFirebase() {
        try {
            console.log('🔥 Initializing Firebase...');

            // Check if configuration is valid
            if (!this.isConfigValid(firebaseConfig)) {
                throw new Error('Firebase configuration is not properly set. Please update firebase-config.js with your project details.');
            }

            // Initialize Firebase App
            this.app = initializeApp(firebaseConfig);
            console.log('✅ Firebase App initialized');

            // Initialize Authentication
            this.auth = getAuth(this.app);
            console.log('🔐 Firebase Auth initialized');

            // Initialize Firestore
            this.firestore = getFirestore(this.app);
            console.log('📊 Firestore initialized');

            // Initialize Realtime Database
            this.database = getDatabase(this.app);
            console.log('⚡ Realtime Database initialized');

            // Initialize Storage
            this.storage = getStorage(this.app);
            console.log('💾 Firebase Storage initialized');

            // Connect to emulators in development
            if (isDevelopment) {
                this.connectToEmulators();
            }

            // Set up authentication state listener
            this.setupAuthStateListener();

            this.isInitialized = true;
            console.log('🏴‍☠️ Firebase fully initialized for Treasure Hunt!');

            return {
                app: this.app,
                auth: this.auth,
                firestore: this.firestore,
                database: this.database,
                storage: this.storage
            };

        } catch (error) {
            console.error('❌ Firebase initialization failed:', error);
            this.handleInitializationError(error);
            throw error;
        }
    }

    isConfigValid(config) {
        const requiredFields = ['apiKey', 'authDomain', 'projectId'];
        return requiredFields.every(field => 
            config[field] && 
            config[field] !== 'your-api-key-here' && 
            config[field] !== 'your-project-id'
        );
    }

    connectToEmulators() {
        try {
            console.log('🔧 Connecting to Firebase emulators...');

            // Connect Auth emulator
            if (!this.auth._delegate._config.emulator) {
                connectAuthEmulator(this.auth, 'http://localhost:9099', { disableWarnings: true });
                console.log('🔐 Connected to Auth emulator');
            }

            // Connect Firestore emulator
            if (!this.firestore._delegate._databaseId.database.includes('localhost')) {
                connectFirestoreEmulator(this.firestore, 'localhost', 8080);
                console.log('📊 Connected to Firestore emulator');
            }

            // Connect Realtime Database emulator
            if (!this.database._delegate._repoInternal.repoInfo_.host.includes('localhost')) {
                connectDatabaseEmulator(this.database, 'localhost', 9000);
                console.log('⚡ Connected to Database emulator');
            }

            // Connect Storage emulator
            if (!this.storage._delegate._host.includes('localhost')) {
                connectStorageEmulator(this.storage, 'localhost', 9199);
                console.log('💾 Connected to Storage emulator');
            }

        } catch (error) {
            console.warn('⚠️ Could not connect to emulators:', error.message);
        }
    }

    setupAuthStateListener() {
        if (!this.auth) return;

        // Import onAuthStateChanged
        import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js')
            .then(({ onAuthStateChanged }) => {
                onAuthStateChanged(this.auth, (user) => {
                    this.handleAuthStateChange(user);
                });
            });
    }

    handleAuthStateChange(user) {
        console.log('👤 Auth state changed:', user ? 'User logged in' : 'User logged out');
        
        // Update global auth state
        if (window.authManager) {
            window.authManager.currentUser = user;
        }

        if (window.treasureHuntApp) {
            window.treasureHuntApp.currentUser = user;
            if (user) {
                window.treasureHuntApp.updateUIForLoggedInUser();
            }
        }

        // Dispatch custom event for other components
        window.dispatchEvent(new CustomEvent('authStateChanged', { 
            detail: { user } 
        }));
    }

    handleInitializationError(error) {
        let userMessage = 'Failed to connect to game servers. ';

        if (error.message.includes('configuration')) {
            userMessage += 'Please check your internet connection and try again.';
        } else if (error.code === 'auth/network-request-failed') {
            userMessage += 'Network error. Please check your internet connection.';
        } else {
            userMessage += 'Please refresh the page and try again.';
        }

        // Show user-friendly error
        if (window.treasureHuntApp) {
            window.treasureHuntApp.showNotification(userMessage, 'error');
        } else {
            alert(userMessage);
        }
    }

    // Utility methods for other modules
    getAuth() {
        if (!this.isInitialized) {
            throw new Error('Firebase not initialized. Call initialize() first.');
        }
        return this.auth;
    }

    getFirestore() {
        if (!this.isInitialized) {
            throw new Error('Firebase not initialized. Call initialize() first.');
        }
        return this.firestore;
    }

    getDatabase() {
        if (!this.isInitialized) {
            throw new Error('Firebase not initialized. Call initialize() first.');
        }
        return this.database;
    }

    getStorage() {
        if (!this.isInitialized) {
            throw new Error('Firebase not initialized. Call initialize() first.');
        }
        return this.storage;
    }

    // Health check method
    async healthCheck() {
        try {
            if (!this.isInitialized) {
                return { status: 'not_initialized' };
            }

            // Test Firestore connection
            const { doc, getDoc } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
            const testDoc = doc(this.firestore, 'health', 'check');
            await getDoc(testDoc);

            return { 
                status: 'healthy',
                services: {
                    auth: !!this.auth,
                    firestore: !!this.firestore,
                    database: !!this.database,
                    storage: !!this.storage
                }
            };
        } catch (error) {
            return { 
                status: 'error', 
                error: error.message 
            };
        }
    }
}

// Create global Firebase manager instance
window.firebaseManager = new FirebaseManager();

// Auto-initialize Firebase when this module loads
window.firebaseManager.initialize().catch(error => {
    console.error('Failed to auto-initialize Firebase:', error);
});

// Export for module use
export default window.firebaseManager;
export { firebaseConfig, isDevelopment };

// Provide setup instructions in console
console.log(`
🏴‍☠️ ONE PIECE TREASURE HUNT - FIREBASE SETUP

To complete Firebase setup:

1. Go to https://console.firebase.google.com/
2. Create a new project or select existing one
3. Enable Authentication (Email/Password)
4. Create Firestore Database
5. Enable Realtime Database
6. Copy your config from Project Settings > General > Your apps
7. Replace the firebaseConfig object in this file

Current config status: ${window.firebaseManager.isConfigValid(firebaseConfig) ? '✅ Valid' : '❌ Needs setup'}
`);
