// One Piece Treasure Hunt - User Profile Management
import { 
    doc, 
    getDoc, 
    updateDoc, 
    collection,
    query,
    where,
    orderBy,
    limit,
    getDocs,
    serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

class ProfileManager {
    constructor() {
        this.firestore = null;
        this.currentUserData = null;
        this.isInitialized = false;
        this.profileContainer = null;
    }

    async initialize() {
        try {
            // Wait for Firebase to be initialized
            if (!window.firebaseManager || !window.firebaseManager.isInitialized) {
                await window.firebaseManager.initialize();
            }

            this.firestore = window.firebaseManager.getFirestore();
            this.profileContainer = document.getElementById('profile-container');
            
            // Listen for auth state changes
            if (window.firebaseAuthManager) {
                window.firebaseAuthManager.addAuthListener((user) => {
                    if (user) {
                        this.loadUserProfile(user.uid);
                    } else {
                        this.clearProfile();
                    }
                });
            }

            this.isInitialized = true;
            console.log('👤 Profile Manager initialized');
            
        } catch (error) {
            console.error('Failed to initialize Profile Manager:', error);
            throw error;
        }
    }

    async loadUserProfile(userId) {
        try {
            if (!this.profileContainer) return;

            // Show loading state
            this.showProfileLoading();

            // Fetch user data from Firestore
            const userData = await this.getUserData(userId);
            
            if (userData) {
                this.currentUserData = userData;
                this.renderProfile(userData);
            } else {
                this.showProfileError('Profile not found');
            }

        } catch (error) {
            console.error('Error loading user profile:', error);
            this.showProfileError('Failed to load profile');
        }
    }

    async getUserData(userId) {
        try {
            const userRef = doc(this.firestore, 'users', userId);
            const userSnap = await getDoc(userRef);
            
            if (userSnap.exists()) {
                return { id: userSnap.id, ...userSnap.data() };
            } else {
                return null;
            }
        } catch (error) {
            console.error('Error fetching user data:', error);
            throw error;
        }
    }

    renderProfile(userData) {
        if (!this.profileContainer) return;

        const profileHTML = `
            <div class="profile-content fade-in">
                <!-- Profile Header -->
                <div class="profile-header">
                    <div class="profile-avatar-section">
                        <div class="profile-avatar ${userData.rank?.toLowerCase().replace(' ', '-') || 'rookie'}" 
                             onclick="window.profileManager.showAvatarSelector()">
                            <span class="avatar-emoji">${userData.avatar || '🏴‍☠️'}</span>
                            <div class="avatar-edit-overlay">
                                <span>✏️</span>
                            </div>
                        </div>
                        <div class="profile-rank-badge">
                            <span class="rank-icon">${this.getRankIcon(userData.rank)}</span>
                            <span class="rank-text">${userData.rank || 'Rookie Pirate'}</span>
                        </div>
                    </div>
                    
                    <div class="profile-info">
                        <h2 class="profile-name">${userData.displayName || 'Unknown Pirate'}</h2>
                        <p class="profile-email">${userData.email || ''}</p>
                        <div class="profile-stats-quick">
                            <div class="stat-item">
                                <span class="stat-icon">💰</span>
                                <span class="stat-value">${userData.totalPoints || 0}</span>
                                <span class="stat-label">Berries</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-icon">🏆</span>
                                <span class="stat-value">${userData.treasuresFound || 0}</span>
                                <span class="stat-label">Treasures</span>
                            </div>
                            <div class="stat-item">
                                <span class="stat-icon">⭐</span>
                                <span class="stat-value">${userData.level || 1}</span>
                                <span class="stat-label">Level</span>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Profile Navigation -->
                <div class="profile-nav">
                    <button class="profile-nav-btn active" data-tab="stats">Statistics</button>
                    <button class="profile-nav-btn" data-tab="achievements">Achievements</button>
                    <button class="profile-nav-btn" data-tab="history">History</button>
                    <button class="profile-nav-btn" data-tab="settings">Settings</button>
                </div>

                <!-- Profile Content Tabs -->
                <div class="profile-tabs">
                    <!-- Statistics Tab -->
                    <div class="profile-tab active" id="stats-tab">
                        ${this.renderStatsTab(userData)}
                    </div>

                    <!-- Achievements Tab -->
                    <div class="profile-tab" id="achievements-tab">
                        ${this.renderAchievementsTab(userData)}
                    </div>

                    <!-- History Tab -->
                    <div class="profile-tab" id="history-tab">
                        ${this.renderHistoryTab(userData)}
                    </div>

                    <!-- Settings Tab -->
                    <div class="profile-tab" id="settings-tab">
                        ${this.renderSettingsTab(userData)}
                    </div>
                </div>
            </div>
        `;

        this.profileContainer.innerHTML = profileHTML;
        this.bindProfileEvents();
    }

    renderStatsTab(userData) {
        const joinDate = userData.createdAt ? new Date(userData.createdAt.seconds * 1000).toLocaleDateString() : 'Unknown';
        const lastActive = userData.lastActive ? new Date(userData.lastActive.seconds * 1000).toLocaleDateString() : 'Unknown';

        return `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-card-icon">💰</div>
                    <div class="stat-card-content">
                        <h3>Total Berries</h3>
                        <p class="stat-number">${userData.totalPoints || 0}</p>
                        <small>Lifetime earnings</small>
                    </div>
                </div>

                <div class="stat-card">
                    <div class="stat-card-icon">🏆</div>
                    <div class="stat-card-content">
                        <h3>Treasures Found</h3>
                        <p class="stat-number">${userData.treasuresFound || 0}</p>
                        <small>Discoveries made</small>
                    </div>
                </div>

                <div class="stat-card">
                    <div class="stat-card-icon">⭐</div>
                    <div class="stat-card-content">
                        <h3>Current Level</h3>
                        <p class="stat-number">${userData.level || 1}</p>
                        <small>Pirate rank</small>
                    </div>
                </div>

                <div class="stat-card">
                    <div class="stat-card-icon">📅</div>
                    <div class="stat-card-content">
                        <h3>Crew Member Since</h3>
                        <p class="stat-date">${joinDate}</p>
                        <small>Join date</small>
                    </div>
                </div>

                <div class="stat-card">
                    <div class="stat-card-icon">🕐</div>
                    <div class="stat-card-content">
                        <h3>Last Adventure</h3>
                        <p class="stat-date">${lastActive}</p>
                        <small>Last active</small>
                    </div>
                </div>

                <div class="stat-card">
                    <div class="stat-card-icon">🎯</div>
                    <div class="stat-card-content">
                        <h3>Success Rate</h3>
                        <p class="stat-number">${this.calculateSuccessRate(userData)}%</p>
                        <small>Treasure hunt success</small>
                    </div>
                </div>
            </div>

            <div class="progress-section">
                <h3>Progress to Next Level</h3>
                <div class="level-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${this.calculateLevelProgress(userData)}%"></div>
                    </div>
                    <span class="progress-text">${this.getPointsToNextLevel(userData)} berries to level ${(userData.level || 1) + 1}</span>
                </div>
            </div>
        `;
    }

    renderAchievementsTab(userData) {
        const achievements = userData.achievements || [];
        const allAchievements = this.getAllAchievements();

        return `
            <div class="achievements-grid">
                ${allAchievements.map(achievement => {
                    const isUnlocked = achievements.some(a => a.id === achievement.id);
                    return `
                        <div class="achievement-card ${isUnlocked ? 'unlocked' : 'locked'}">
                            <div class="achievement-icon">${achievement.icon}</div>
                            <div class="achievement-content">
                                <h4>${achievement.name}</h4>
                                <p>${achievement.description}</p>
                                ${isUnlocked ? 
                                    `<small class="achievement-date">Unlocked: ${this.formatAchievementDate(achievements.find(a => a.id === achievement.id))}</small>` :
                                    `<small class="achievement-requirement">${achievement.requirement}</small>`
                                }
                            </div>
                            ${isUnlocked ? '<div class="achievement-checkmark">✅</div>' : ''}
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    renderHistoryTab(userData) {
        return `
            <div class="history-section">
                <h3>Recent Adventures</h3>
                <div class="history-list" id="adventure-history">
                    <div class="loading-placeholder">
                        <div class="compass-spinner"></div>
                        <p>Loading adventure history...</p>
                    </div>
                </div>
            </div>
        `;
    }

    renderSettingsTab(userData) {
        return `
            <div class="settings-section">
                <div class="setting-group">
                    <h3>Profile Settings</h3>
                    
                    <div class="setting-item">
                        <label for="display-name">Pirate Name</label>
                        <input type="text" id="display-name" value="${userData.displayName || ''}" 
                               placeholder="Enter your pirate name">
                        <button onclick="window.profileManager.updateDisplayName()" class="btn btn-small">Update</button>
                    </div>

                    <div class="setting-item">
                        <label>Email Verification</label>
                        <div class="verification-status">
                            ${userData.emailVerified ? 
                                '<span class="verified">✅ Email Verified</span>' : 
                                '<span class="unverified">❌ Email Not Verified</span><button onclick="window.profileManager.sendVerificationEmail()" class="btn btn-small">Send Verification</button>'
                            }
                        </div>
                    </div>
                </div>

                <div class="setting-group">
                    <h3>Privacy Settings</h3>
                    
                    <div class="setting-item">
                        <label>
                            <input type="checkbox" ${userData.publicProfile ? 'checked' : ''}> 
                            Make profile public
                        </label>
                    </div>

                    <div class="setting-item">
                        <label>
                            <input type="checkbox" ${userData.showOnLeaderboard !== false ? 'checked' : ''}> 
                            Show on leaderboard
                        </label>
                    </div>
                </div>

                <div class="setting-group danger-zone">
                    <h3>Danger Zone</h3>
                    <button onclick="window.profileManager.deleteAccount()" class="btn btn-danger">Delete Account</button>
                </div>
            </div>
        `;
    }

    bindProfileEvents() {
        // Tab navigation
        const navButtons = document.querySelectorAll('.profile-nav-btn');
        navButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const tabName = btn.dataset.tab;
                this.switchTab(tabName);
            });
        });

        // Load history when history tab is opened
        const historyBtn = document.querySelector('[data-tab="history"]');
        if (historyBtn) {
            historyBtn.addEventListener('click', () => {
                this.loadAdventureHistory();
            });
        }
    }

    switchTab(tabName) {
        // Update nav buttons
        document.querySelectorAll('.profile-nav-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });

        // Update tab content
        document.querySelectorAll('.profile-tab').forEach(tab => {
            tab.classList.toggle('active', tab.id === `${tabName}-tab`);
        });
    }

    showProfileLoading() {
        if (!this.profileContainer) return;
        
        this.profileContainer.innerHTML = `
            <div class="profile-loading">
                <div class="skull-spinner"></div>
                <p>Loading pirate profile...</p>
            </div>
        `;
    }

    showProfileError(message) {
        if (!this.profileContainer) return;
        
        this.profileContainer.innerHTML = `
            <div class="profile-error">
                <div class="error-icon">❌</div>
                <h3>Profile Error</h3>
                <p>${message}</p>
                <button onclick="window.profileManager.retryLoad()" class="btn btn-primary">Try Again</button>
            </div>
        `;
    }

    clearProfile() {
        if (this.profileContainer) {
            this.profileContainer.innerHTML = `
                <div class="profile-empty">
                    <div class="empty-icon">🏴‍☠️</div>
                    <h3>No Profile Loaded</h3>
                    <p>Please log in to view your pirate profile.</p>
                </div>
            `;
        }
        this.currentUserData = null;
    }

    // Utility methods
    getRankIcon(rank) {
        const rankIcons = {
            'Rookie Pirate': '🏴‍☠️',
            'Seasoned Sailor': '⚓',
            'Treasure Hunter': '💰',
            'Pirate Captain': '👑',
            'Legendary Pirate': '🏆'
        };
        return rankIcons[rank] || '🏴‍☠️';
    }

    calculateSuccessRate(userData) {
        const attempts = userData.treasureAttempts || 0;
        const found = userData.treasuresFound || 0;
        return attempts > 0 ? Math.round((found / attempts) * 100) : 0;
    }

    calculateLevelProgress(userData) {
        const currentPoints = userData.totalPoints || 0;
        const currentLevel = userData.level || 1;
        const pointsForCurrentLevel = (currentLevel - 1) * 1000;
        const pointsForNextLevel = currentLevel * 1000;
        const progressPoints = currentPoints - pointsForCurrentLevel;
        const levelRange = pointsForNextLevel - pointsForCurrentLevel;
        return Math.min(100, Math.max(0, (progressPoints / levelRange) * 100));
    }

    getPointsToNextLevel(userData) {
        const currentPoints = userData.totalPoints || 0;
        const currentLevel = userData.level || 1;
        const pointsForNextLevel = currentLevel * 1000;
        return Math.max(0, pointsForNextLevel - currentPoints);
    }

    getAllAchievements() {
        return [
            { id: 'first_treasure', name: 'First Treasure', description: 'Find your first treasure', icon: '🏆', requirement: 'Find 1 treasure' },
            { id: 'treasure_hunter', name: 'Treasure Hunter', description: 'Find 10 treasures', icon: '💰', requirement: 'Find 10 treasures' },
            { id: 'rich_pirate', name: 'Rich Pirate', description: 'Earn 10,000 berries', icon: '💎', requirement: 'Earn 10,000 berries' },
            { id: 'social_pirate', name: 'Social Pirate', description: 'Complete a multiplayer treasure hunt', icon: '👥', requirement: 'Join a team hunt' },
            { id: 'speed_demon', name: 'Speed Demon', description: 'Find a treasure in under 5 minutes', icon: '⚡', requirement: 'Quick discovery' },
            { id: 'legendary', name: 'Legendary Pirate', description: 'Reach level 10', icon: '🌟', requirement: 'Reach level 10' }
        ];
    }

    formatAchievementDate(achievement) {
        if (achievement && achievement.unlockedAt) {
            return new Date(achievement.unlockedAt.seconds * 1000).toLocaleDateString();
        }
        return 'Recently';
    }

    async retryLoad() {
        const user = window.firebaseAuthManager?.getCurrentUser();
        if (user) {
            await this.loadUserProfile(user.uid);
        }
    }

    // Profile update methods
    async updateDisplayName() {
        const input = document.getElementById('display-name');
        const newName = input?.value?.trim();

        if (!newName || newName.length < 2) {
            this.showNotification('Pirate name must be at least 2 characters long!', 'error');
            return;
        }

        try {
            const user = window.firebaseAuthManager?.getCurrentUser();
            if (!user) throw new Error('No user logged in');

            // Update in Firebase Auth
            const { updateProfile } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
            await updateProfile(user, { displayName: newName });

            // Update in Firestore
            const userRef = doc(this.firestore, 'users', user.uid);
            await updateDoc(userRef, {
                displayName: newName,
                lastUpdated: serverTimestamp()
            });

            // Update local data and UI
            this.currentUserData.displayName = newName;
            document.querySelector('.profile-name').textContent = newName;

            this.showNotification('Pirate name updated successfully!', 'success');

        } catch (error) {
            console.error('Error updating display name:', error);
            this.showNotification('Failed to update pirate name', 'error');
        }
    }

    async sendVerificationEmail() {
        try {
            const { sendEmailVerification } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
            const user = window.firebaseAuthManager?.getCurrentUser();

            if (!user) throw new Error('No user logged in');

            await sendEmailVerification(user);
            this.showNotification('Verification email sent! Check your inbox.', 'success');

        } catch (error) {
            console.error('Error sending verification email:', error);
            this.showNotification('Failed to send verification email', 'error');
        }
    }

    async deleteAccount() {
        const confirmed = confirm(
            '⚠️ WARNING: This will permanently delete your pirate account and all data!\n\n' +
            'This action cannot be undone. Are you absolutely sure?'
        );

        if (!confirmed) return;

        const doubleConfirm = prompt(
            'Type "DELETE MY ACCOUNT" to confirm account deletion:'
        );

        if (doubleConfirm !== 'DELETE MY ACCOUNT') {
            this.showNotification('Account deletion cancelled', 'info');
            return;
        }

        try {
            const user = window.firebaseAuthManager?.getCurrentUser();
            if (!user) throw new Error('No user logged in');

            // Delete user document from Firestore
            const { deleteDoc } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js');
            const userRef = doc(this.firestore, 'users', user.uid);
            await deleteDoc(userRef);

            // Delete Firebase Auth account
            const { deleteUser } = await import('https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js');
            await deleteUser(user);

            this.showNotification('Account deleted successfully', 'success');

            // Redirect to home
            if (window.navigationManager) {
                window.navigationManager.goHome();
            }

        } catch (error) {
            console.error('Error deleting account:', error);
            if (error.code === 'auth/requires-recent-login') {
                this.showNotification('Please log in again before deleting your account', 'error');
            } else {
                this.showNotification('Failed to delete account', 'error');
            }
        }
    }

    showAvatarSelector() {
        const avatars = ['🏴‍☠️', '👨‍🦲', '👩‍🦰', '🧔', '👨‍🦱', '👩‍🦱', '🦜', '⚓', '🗡️', '💀', '👑', '🎩', '🐙', '🦈', '🏝️', '💎'];

        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="close-modal" onclick="this.closest('.modal').remove()">&times;</span>
                <h3>Choose Your Avatar</h3>
                <div class="avatar-grid">
                    ${avatars.map(avatar => `
                        <div class="avatar-option" onclick="window.profileManager.selectAvatar('${avatar}')">
                            ${avatar}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    async selectAvatar(avatar) {
        try {
            const user = window.firebaseAuthManager?.getCurrentUser();
            if (!user) throw new Error('No user logged in');

            // Update in Firestore
            const userRef = doc(this.firestore, 'users', user.uid);
            await updateDoc(userRef, {
                avatar: avatar,
                lastUpdated: serverTimestamp()
            });

            // Update local data and UI
            this.currentUserData.avatar = avatar;
            const avatarElement = document.querySelector('.avatar-emoji');
            if (avatarElement) {
                avatarElement.textContent = avatar;
            }

            // Close modal
            document.querySelector('.modal')?.remove();

            this.showNotification('Avatar updated successfully!', 'success');

        } catch (error) {
            console.error('Error updating avatar:', error);
            this.showNotification('Failed to update avatar', 'error');
        }
    }

    async loadAdventureHistory() {
        const historyContainer = document.getElementById('adventure-history');
        if (!historyContainer) return;

        try {
            const user = window.firebaseAuthManager?.getCurrentUser();
            if (!user) throw new Error('No user logged in');

            // For now, show placeholder data
            // In a real implementation, this would fetch from a 'adventures' collection
            const mockHistory = [
                {
                    id: '1',
                    treasureName: 'Golden Compass',
                    location: 'Mysterious Island',
                    pointsEarned: 500,
                    completedAt: new Date(Date.now() - 86400000), // 1 day ago
                    difficulty: 'Easy'
                },
                {
                    id: '2',
                    treasureName: 'Ancient Map Fragment',
                    location: 'Pirate Cove',
                    pointsEarned: 750,
                    completedAt: new Date(Date.now() - 172800000), // 2 days ago
                    difficulty: 'Medium'
                },
                {
                    id: '3',
                    treasureName: 'Legendary Sword',
                    location: 'Dragon\'s Lair',
                    pointsEarned: 1200,
                    completedAt: new Date(Date.now() - 604800000), // 1 week ago
                    difficulty: 'Hard'
                }
            ];

            const historyHTML = mockHistory.map(adventure => `
                <div class="history-item">
                    <div class="history-icon">${this.getDifficultyIcon(adventure.difficulty)}</div>
                    <div class="history-content">
                        <h4>${adventure.treasureName}</h4>
                        <p>📍 ${adventure.location}</p>
                        <div class="history-meta">
                            <span class="points">💰 ${adventure.pointsEarned} berries</span>
                            <span class="date">${adventure.completedAt.toLocaleDateString()}</span>
                        </div>
                    </div>
                    <div class="history-difficulty ${adventure.difficulty.toLowerCase()}">${adventure.difficulty}</div>
                </div>
            `).join('');

            historyContainer.innerHTML = historyHTML || '<p>No adventures yet. Start your treasure hunting journey!</p>';

        } catch (error) {
            console.error('Error loading adventure history:', error);
            historyContainer.innerHTML = '<p>Failed to load adventure history.</p>';
        }
    }

    getDifficultyIcon(difficulty) {
        const icons = {
            'Easy': '🟢',
            'Medium': '🟡',
            'Hard': '🔴',
            'Legendary': '🟣'
        };
        return icons[difficulty] || '⚪';
    }

    showNotification(message, type = 'info') {
        // Use the main app's notification system if available
        if (window.treasureHuntApp && window.treasureHuntApp.showNotification) {
            window.treasureHuntApp.showNotification(message, type);
        } else {
            // Fallback notification
            alert(message);
        }
    }
}

// Initialize Profile Manager
window.profileManager = new ProfileManager();

// Auto-initialize when Firebase is ready
document.addEventListener('DOMContentLoaded', () => {
    if (window.firebaseManager) {
        window.firebaseManager.initialize().then(() => {
            window.profileManager.initialize();
        });
    }
});

export default window.profileManager;
