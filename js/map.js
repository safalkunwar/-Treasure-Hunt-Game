// One Piece Treasure Hunt - Interactive Map System
import { 
    collection,
    query,
    where,
    orderBy,
    limit,
    getDocs,
    doc,
    getDoc,
    updateDoc,
    arrayUnion,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

class TreasureMapManager {
    constructor() {
        this.map = null;
        this.userLocation = null;
        this.treasureMarkers = [];
        this.userMarker = null;
        this.firestore = null;
        this.isInitialized = false;
        this.mapContainer = null;
        this.watchId = null;
        this.treasures = [];
    }

    async initialize() {
        try {
            // Wait for Firebase to be initialized
            if (!window.firebaseManager || !window.firebaseManager.isInitialized) {
                await window.firebaseManager.initialize();
            }

            this.firestore = window.firebaseManager.getFirestore();
            this.mapContainer = document.getElementById('treasure-map');
            
            // Check if user is authenticated
            if (window.firebaseAuthManager && window.firebaseAuthManager.isSignedIn()) {
                await this.initializeMap();
            }

            // Listen for auth state changes
            if (window.firebaseAuthManager) {
                window.firebaseAuthManager.addAuthListener((user) => {
                    if (user) {
                        this.initializeMap();
                    } else {
                        this.clearMap();
                    }
                });
            }

            this.isInitialized = true;
            console.log('🗺️ Treasure Map Manager initialized');
            
        } catch (error) {
            console.error('Failed to initialize Treasure Map Manager:', error);
            throw error;
        }
    }

    async initializeMap() {
        if (!this.mapContainer) return;

        try {
            // Show loading state
            this.showMapLoading();

            // Check for geolocation support
            if (!navigator.geolocation) {
                throw new Error('Geolocation is not supported by this browser');
            }

            // Get user's current location
            await this.getCurrentLocation();

            // Load map (using a simple implementation for now)
            await this.loadMap();

            // Load treasures from Firestore
            await this.loadTreasures();

            // Start watching user location
            this.startLocationTracking();

            console.log('🗺️ Map initialized successfully');

        } catch (error) {
            console.error('Error initializing map:', error);
            this.showMapError(error.message);
        }
    }

    async getCurrentLocation() {
        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.userLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy
                    };
                    resolve(this.userLocation);
                },
                (error) => {
                    let message = 'Unable to get your location';
                    switch (error.code) {
                        case error.PERMISSION_DENIED:
                            message = 'Location access denied. Please enable location services.';
                            break;
                        case error.POSITION_UNAVAILABLE:
                            message = 'Location information unavailable.';
                            break;
                        case error.TIMEOUT:
                            message = 'Location request timed out.';
                            break;
                    }
                    reject(new Error(message));
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000
                }
            );
        });
    }

    async loadMap() {
        // For now, create a simple custom map implementation
        // In a production app, you'd use Google Maps, Mapbox, or OpenStreetMap
        
        const mapHTML = `
            <div class="treasure-map-view">
                <div class="map-header">
                    <h3>🗺️ Treasure Map</h3>
                    <div class="map-controls">
                        <button onclick="window.treasureMapManager.centerOnUser()" class="map-btn">
                            📍 My Location
                        </button>
                        <button onclick="window.treasureMapManager.refreshTreasures()" class="map-btn">
                            🔄 Refresh
                        </button>
                    </div>
                </div>
                
                <div class="map-canvas" id="map-canvas">
                    <div class="map-grid">
                        ${this.generateMapGrid()}
                    </div>
                    <div class="map-markers" id="map-markers">
                        <!-- Markers will be added here -->
                    </div>
                </div>
                
                <div class="map-legend">
                    <div class="legend-item">
                        <span class="legend-icon">📍</span>
                        <span>Your Location</span>
                    </div>
                    <div class="legend-item">
                        <span class="legend-icon">💰</span>
                        <span>Available Treasure</span>
                    </div>
                    <div class="legend-item">
                        <span class="legend-icon">✅</span>
                        <span>Found Treasure</span>
                    </div>
                    <div class="legend-item">
                        <span class="legend-icon">🔒</span>
                        <span>Locked Treasure</span>
                    </div>
                </div>
                
                <div class="map-info" id="map-info">
                    <p>📍 Your location: ${this.formatCoordinates(this.userLocation)}</p>
                    <p>🎯 Accuracy: ±${Math.round(this.userLocation.accuracy)}m</p>
                </div>
            </div>
        `;

        this.mapContainer.innerHTML = mapHTML;
        this.addUserMarker();
    }

    generateMapGrid() {
        // Create a simple grid background for the map
        let gridHTML = '';
        for (let i = 0; i < 20; i++) {
            for (let j = 0; j < 20; j++) {
                gridHTML += `<div class="grid-cell" data-x="${j}" data-y="${i}"></div>`;
            }
        }
        return gridHTML;
    }

    addUserMarker() {
        const markersContainer = document.getElementById('map-markers');
        if (!markersContainer) return;

        // Calculate position on our custom map (simplified)
        const position = this.calculateMapPosition(this.userLocation);
        
        const userMarkerHTML = `
            <div class="map-marker user-marker" style="left: ${position.x}%; top: ${position.y}%;">
                <div class="marker-icon">📍</div>
                <div class="marker-pulse"></div>
                <div class="marker-label">You are here</div>
            </div>
        `;

        markersContainer.innerHTML += userMarkerHTML;
    }

    async loadTreasures() {
        try {
            // Load treasures from Firestore
            const treasuresRef = collection(this.firestore, 'treasures');
            const q = query(treasuresRef, orderBy('createdAt', 'desc'), limit(50));
            const querySnapshot = await getDocs(q);

            this.treasures = [];
            querySnapshot.forEach((doc) => {
                this.treasures.push({ id: doc.id, ...doc.data() });
            });

            // If no treasures exist, create some sample ones
            if (this.treasures.length === 0) {
                await this.createSampleTreasures();
            }

            this.displayTreasureMarkers();

        } catch (error) {
            console.error('Error loading treasures:', error);
            // Use sample treasures as fallback
            this.treasures = this.getSampleTreasures();
            this.displayTreasureMarkers();
        }
    }

    async createSampleTreasures() {
        // Create sample treasures around the user's location
        const sampleTreasures = this.getSampleTreasures();
        
        // In a real app, you'd save these to Firestore
        // For now, just use them locally
        this.treasures = sampleTreasures;
        console.log('📦 Created sample treasures for demo');
    }

    getSampleTreasures() {
        if (!this.userLocation) return [];

        const baseLatitude = this.userLocation.lat;
        const baseLongitude = this.userLocation.lng;
        
        return [
            {
                id: 'sample-1',
                name: 'Golden Compass',
                description: 'A mystical compass that always points to treasure',
                location: {
                    lat: baseLatitude + 0.001,
                    lng: baseLongitude + 0.001
                },
                points: 500,
                difficulty: 'Easy',
                type: 'common',
                discoveredBy: [],
                puzzle: {
                    question: 'What is the name of Luffy\'s ship?',
                    options: ['Going Merry', 'Thousand Sunny', 'Both', 'Neither'],
                    correct: 2
                }
            },
            {
                id: 'sample-2',
                name: 'Ancient Map Fragment',
                description: 'A piece of an ancient treasure map',
                location: {
                    lat: baseLatitude - 0.002,
                    lng: baseLongitude + 0.0015
                },
                points: 750,
                difficulty: 'Medium',
                type: 'rare',
                discoveredBy: [],
                puzzle: {
                    question: 'Who is the captain of the Straw Hat Pirates?',
                    options: ['Zoro', 'Luffy', 'Sanji', 'Nami'],
                    correct: 1
                }
            },
            {
                id: 'sample-3',
                name: 'Legendary Devil Fruit',
                description: 'A mysterious fruit with incredible powers',
                location: {
                    lat: baseLatitude + 0.003,
                    lng: baseLongitude - 0.002
                },
                points: 1500,
                difficulty: 'Hard',
                type: 'legendary',
                discoveredBy: [],
                puzzle: {
                    question: 'What type of Devil Fruit did Luffy eat?',
                    options: ['Logia', 'Paramecia', 'Zoan', 'Mythical'],
                    correct: 1
                }
            }
        ];
    }

    displayTreasureMarkers() {
        const markersContainer = document.getElementById('map-markers');
        if (!markersContainer) return;

        // Clear existing treasure markers
        const existingTreasures = markersContainer.querySelectorAll('.treasure-marker');
        existingTreasures.forEach(marker => marker.remove());

        // Add treasure markers
        this.treasures.forEach(treasure => {
            const position = this.calculateMapPosition(treasure.location);
            const distance = this.calculateDistance(this.userLocation, treasure.location);
            const isDiscovered = treasure.discoveredBy?.includes(window.firebaseAuthManager?.getCurrentUserId());
            
            const markerHTML = `
                <div class="map-marker treasure-marker ${treasure.type} ${isDiscovered ? 'discovered' : ''}" 
                     style="left: ${position.x}%; top: ${position.y}%;"
                     onclick="window.treasureMapManager.showTreasureDetails('${treasure.id}')">
                    <div class="marker-icon">${this.getTreasureIcon(treasure, isDiscovered)}</div>
                    <div class="marker-label">
                        <div class="treasure-name">${treasure.name}</div>
                        <div class="treasure-distance">${Math.round(distance)}m away</div>
                        <div class="treasure-points">💰 ${treasure.points} berries</div>
                    </div>
                    ${distance <= 50 ? '<div class="interaction-hint">Tap to interact!</div>' : ''}
                </div>
            `;

            markersContainer.innerHTML += markerHTML;
        });
    }

    getTreasureIcon(treasure, isDiscovered) {
        if (isDiscovered) return '✅';
        
        const icons = {
            common: '💰',
            rare: '💎',
            legendary: '👑',
            mythical: '🌟'
        };
        
        return icons[treasure.type] || '💰';
    }

    calculateMapPosition(location) {
        // Simple calculation to position items on our custom map
        // In a real map, this would use proper projection
        const centerLat = this.userLocation.lat;
        const centerLng = this.userLocation.lng;
        
        const latDiff = (location.lat - centerLat) * 100000; // Scale factor
        const lngDiff = (location.lng - centerLng) * 100000;
        
        const x = 50 + (lngDiff * 10); // Center + offset
        const y = 50 - (latDiff * 10); // Invert Y axis
        
        return {
            x: Math.max(5, Math.min(95, x)),
            y: Math.max(5, Math.min(95, y))
        };
    }

    calculateDistance(pos1, pos2) {
        // Calculate distance using Haversine formula
        const R = 6371e3; // Earth's radius in meters
        const φ1 = pos1.lat * Math.PI/180;
        const φ2 = pos2.lat * Math.PI/180;
        const Δφ = (pos2.lat-pos1.lat) * Math.PI/180;
        const Δλ = (pos2.lng-pos1.lng) * Math.PI/180;

        const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ/2) * Math.sin(Δλ/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

        return R * c; // Distance in meters
    }

    showTreasureDetails(treasureId) {
        const treasure = this.treasures.find(t => t.id === treasureId);
        if (!treasure) return;

        const distance = this.calculateDistance(this.userLocation, treasure.location);
        const isDiscovered = treasure.discoveredBy?.includes(window.firebaseAuthManager?.getCurrentUserId());
        const canInteract = distance <= 50; // 50 meter interaction radius

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content treasure-modal">
                <span class="close-modal" onclick="this.closest('.modal').remove()">&times;</span>
                <div class="treasure-header">
                    <div class="treasure-icon-large">${this.getTreasureIcon(treasure, isDiscovered)}</div>
                    <h2>${treasure.name}</h2>
                    <p class="treasure-description">${treasure.description}</p>
                </div>
                
                <div class="treasure-stats">
                    <div class="stat">
                        <span class="stat-label">Reward:</span>
                        <span class="stat-value">💰 ${treasure.points} berries</span>
                    </div>
                    <div class="stat">
                        <span class="stat-label">Difficulty:</span>
                        <span class="stat-value difficulty-${treasure.difficulty.toLowerCase()}">${treasure.difficulty}</span>
                    </div>
                    <div class="stat">
                        <span class="stat-label">Distance:</span>
                        <span class="stat-value">${Math.round(distance)}m away</span>
                    </div>
                    <div class="stat">
                        <span class="stat-label">Type:</span>
                        <span class="stat-value">${treasure.type}</span>
                    </div>
                </div>

                <div class="treasure-actions">
                    ${isDiscovered ? 
                        '<p class="discovered-message">✅ You have already discovered this treasure!</p>' :
                        canInteract ? 
                            `<button onclick="window.treasureMapManager.startTreasureHunt('${treasureId}')" class="btn btn-primary">🏴‍☠️ Start Treasure Hunt</button>` :
                            `<p class="distance-message">🚶‍♂️ Get within 50 meters to interact with this treasure</p>`
                    }
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    async startTreasureHunt(treasureId) {
        const treasure = this.treasures.find(t => t.id === treasureId);
        if (!treasure) return;

        // Close treasure details modal
        document.querySelector('.modal')?.remove();

        // Start the treasure hunt game
        if (window.gameManager) {
            window.gameManager.startTreasureHunt(treasure);
        } else {
            // Fallback: show puzzle directly
            this.showTreasurePuzzle(treasure);
        }
    }

    showTreasurePuzzle(treasure) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content puzzle-modal">
                <h3>🧩 Treasure Puzzle</h3>
                <p>Answer this question to claim the treasure:</p>
                
                <div class="puzzle-question">
                    <h4>${treasure.puzzle.question}</h4>
                    <div class="puzzle-options">
                        ${treasure.puzzle.options.map((option, index) => `
                            <button class="puzzle-option" onclick="window.treasureMapManager.submitAnswer(${index}, '${treasure.id}')">
                                ${option}
                            </button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    async submitAnswer(answerIndex, treasureId) {
        const treasure = this.treasures.find(t => t.id === treasureId);
        if (!treasure) return;

        const isCorrect = answerIndex === treasure.puzzle.correct;
        
        // Close puzzle modal
        document.querySelector('.modal')?.remove();

        if (isCorrect) {
            await this.claimTreasure(treasure);
        } else {
            this.showNotification('❌ Incorrect answer! Try again later.', 'error');
        }
    }

    async claimTreasure(treasure) {
        try {
            const userId = window.firebaseAuthManager?.getCurrentUserId();
            if (!userId) throw new Error('User not authenticated');

            // Mark treasure as discovered
            treasure.discoveredBy = treasure.discoveredBy || [];
            treasure.discoveredBy.push(userId);

            // Update user's points and treasures found
            if (window.profileManager) {
                // This would update the user's profile in Firestore
                console.log(`🎉 Treasure claimed! +${treasure.points} berries`);
            }

            // Refresh map markers
            this.displayTreasureMarkers();

            // Show success message
            this.showNotification(`🎉 Treasure found! You earned ${treasure.points} berries!`, 'success');

        } catch (error) {
            console.error('Error claiming treasure:', error);
            this.showNotification('Failed to claim treasure', 'error');
        }
    }

    startLocationTracking() {
        if (navigator.geolocation) {
            this.watchId = navigator.geolocation.watchPosition(
                (position) => {
                    this.userLocation = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy
                    };
                    
                    // Update user marker position
                    this.updateUserMarker();
                    
                    // Update distance calculations
                    this.displayTreasureMarkers();
                },
                (error) => {
                    console.warn('Location tracking error:', error);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 30000,
                    maximumAge: 10000
                }
            );
        }
    }

    updateUserMarker() {
        const userMarker = document.querySelector('.user-marker');
        if (userMarker) {
            const position = this.calculateMapPosition(this.userLocation);
            userMarker.style.left = `${position.x}%`;
            userMarker.style.top = `${position.y}%`;
        }

        // Update location info
        const mapInfo = document.getElementById('map-info');
        if (mapInfo) {
            mapInfo.innerHTML = `
                <p>📍 Your location: ${this.formatCoordinates(this.userLocation)}</p>
                <p>🎯 Accuracy: ±${Math.round(this.userLocation.accuracy)}m</p>
            `;
        }
    }

    centerOnUser() {
        // In a real map implementation, this would center the view on the user
        this.showNotification('📍 Centered on your location', 'info');
    }

    async refreshTreasures() {
        this.showNotification('🔄 Refreshing treasures...', 'info');
        await this.loadTreasures();
        this.showNotification('✅ Treasures refreshed!', 'success');
    }

    formatCoordinates(location) {
        if (!location) return 'Unknown';
        return `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`;
    }

    showMapLoading() {
        if (!this.mapContainer) return;
        
        this.mapContainer.innerHTML = `
            <div class="map-loading">
                <div class="compass-spinner"></div>
                <p>Loading treasure map...</p>
                <small>Please allow location access when prompted</small>
            </div>
        `;
    }

    showMapError(message) {
        if (!this.mapContainer) return;
        
        this.mapContainer.innerHTML = `
            <div class="map-error">
                <div class="error-icon">🗺️❌</div>
                <h3>Map Error</h3>
                <p>${message}</p>
                <button onclick="window.treasureMapManager.initializeMap()" class="btn btn-primary">Try Again</button>
            </div>
        `;
    }

    clearMap() {
        if (this.mapContainer) {
            this.mapContainer.innerHTML = `
                <div class="map-empty">
                    <div class="empty-icon">🏴‍☠️</div>
                    <h3>Map Locked</h3>
                    <p>Please log in to access the treasure map.</p>
                </div>
            `;
        }

        // Stop location tracking
        if (this.watchId) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
    }

    showNotification(message, type = 'info') {
        if (window.treasureHuntApp && window.treasureHuntApp.showNotification) {
            window.treasureHuntApp.showNotification(message, type);
        } else {
            console.log(message);
        }
    }
}

// Initialize Treasure Map Manager
window.treasureMapManager = new TreasureMapManager();

// Auto-initialize when Firebase is ready
document.addEventListener('DOMContentLoaded', () => {
    if (window.firebaseManager) {
        window.firebaseManager.initialize().then(() => {
            window.treasureMapManager.initialize();
        });
    }
});

export default window.treasureMapManager;
