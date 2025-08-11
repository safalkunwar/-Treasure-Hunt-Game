// One Piece Treasure Hunt - Game Logic System
import { 
    doc, 
    getDoc, 
    updateDoc, 
    arrayUnion, 
    increment,
    serverTimestamp,
    collection,
    addDoc 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

class GameManager {
    constructor() {
        this.firestore = null;
        this.currentTreasure = null;
        this.gameSession = null;
        this.isInitialized = false;
        this.gameState = {
            score: 0,
            level: 1,
            treasuresFound: 0,
            currentStreak: 0,
            bestStreak: 0,
            totalAttempts: 0
        };
    }

    async initialize() {
        try {
            // Wait for Firebase to be initialized
            if (!window.firebaseManager || !window.firebaseManager.isInitialized) {
                await window.firebaseManager.initialize();
            }

            this.firestore = window.firebaseManager.getFirestore();
            
            // Listen for auth state changes
            if (window.firebaseAuthManager) {
                window.firebaseAuthManager.addAuthListener((user) => {
                    if (user) {
                        this.loadUserGameState(user.uid);
                    } else {
                        this.resetGameState();
                    }
                });
            }

            this.isInitialized = true;
            console.log('🎮 Game Manager initialized');
            
        } catch (error) {
            console.error('Failed to initialize Game Manager:', error);
            throw error;
        }
    }

    async loadUserGameState(userId) {
        try {
            const userRef = doc(this.firestore, 'users', userId);
            const userSnap = await getDoc(userRef);
            
            if (userSnap.exists()) {
                const userData = userSnap.data();
                this.gameState = {
                    score: userData.totalPoints || 0,
                    level: userData.level || 1,
                    treasuresFound: userData.treasuresFound || 0,
                    currentStreak: userData.currentStreak || 0,
                    bestStreak: userData.bestStreak || 0,
                    totalAttempts: userData.totalAttempts || 0
                };
                
                console.log('🎮 Game state loaded:', this.gameState);
            }
        } catch (error) {
            console.error('Error loading game state:', error);
        }
    }

    resetGameState() {
        this.gameState = {
            score: 0,
            level: 1,
            treasuresFound: 0,
            currentStreak: 0,
            bestStreak: 0,
            totalAttempts: 0
        };
        this.currentTreasure = null;
        this.gameSession = null;
    }

    async startTreasureHunt(treasure) {
        try {
            this.currentTreasure = treasure;
            
            // Create game session
            this.gameSession = {
                treasureId: treasure.id,
                startTime: Date.now(),
                attempts: 0,
                hintsUsed: 0,
                completed: false
            };

            // Show treasure hunt interface
            this.showTreasureHuntInterface(treasure);
            
            console.log('🏴‍☠️ Started treasure hunt for:', treasure.name);
            
        } catch (error) {
            console.error('Error starting treasure hunt:', error);
            this.showNotification('Failed to start treasure hunt', 'error');
        }
    }

    showTreasureHuntInterface(treasure) {
        const modal = document.createElement('div');
        modal.className = 'modal game-modal';
        modal.innerHTML = `
            <div class="modal-content treasure-hunt-modal">
                <div class="hunt-header">
                    <h2>🏴‍☠️ Treasure Hunt</h2>
                    <div class="treasure-info">
                        <div class="treasure-icon-large">${this.getTreasureIcon(treasure)}</div>
                        <h3>${treasure.name}</h3>
                        <p>${treasure.description}</p>
                    </div>
                </div>

                <div class="hunt-progress">
                    <div class="progress-stats">
                        <div class="stat">
                            <span class="stat-icon">💰</span>
                            <span class="stat-value">${treasure.points}</span>
                            <span class="stat-label">Berries</span>
                        </div>
                        <div class="stat">
                            <span class="stat-icon">⭐</span>
                            <span class="stat-value">${treasure.difficulty}</span>
                            <span class="stat-label">Difficulty</span>
                        </div>
                        <div class="stat">
                            <span class="stat-icon">🎯</span>
                            <span class="stat-value">${this.gameSession.attempts}</span>
                            <span class="stat-label">Attempts</span>
                        </div>
                    </div>
                </div>

                <div class="hunt-content" id="hunt-content">
                    ${this.renderPuzzleInterface(treasure)}
                </div>

                <div class="hunt-actions">
                    <button onclick="window.gameManager.useHint()" class="btn btn-secondary" id="hint-btn">
                        💡 Use Hint (${this.gameSession.hintsUsed}/3)
                    </button>
                    <button onclick="window.gameManager.abandonHunt()" class="btn btn-danger">
                        🚪 Abandon Hunt
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    renderPuzzleInterface(treasure) {
        const puzzle = treasure.puzzle;
        
        return `
            <div class="puzzle-container">
                <div class="puzzle-header">
                    <h4>🧩 Solve the Puzzle</h4>
                    <p class="puzzle-instruction">Answer correctly to claim the treasure!</p>
                </div>

                <div class="puzzle-question">
                    <h3>${puzzle.question}</h3>
                </div>

                <div class="puzzle-options" id="puzzle-options">
                    ${puzzle.options.map((option, index) => `
                        <button class="puzzle-option" onclick="window.gameManager.submitAnswer(${index})" data-index="${index}">
                            <span class="option-letter">${String.fromCharCode(65 + index)}</span>
                            <span class="option-text">${option}</span>
                        </button>
                    `).join('')}
                </div>

                <div class="puzzle-feedback" id="puzzle-feedback"></div>

                <div class="puzzle-timer" id="puzzle-timer">
                    <div class="timer-icon">⏱️</div>
                    <div class="timer-text">Time: <span id="timer-value">00:00</span></div>
                </div>
            </div>
        `;
    }

    async submitAnswer(answerIndex) {
        if (!this.currentTreasure || !this.gameSession) return;

        this.gameSession.attempts++;
        this.updateAttemptCounter();

        const isCorrect = answerIndex === this.currentTreasure.puzzle.correct;
        const feedbackElement = document.getElementById('puzzle-feedback');
        
        // Disable all options temporarily
        const options = document.querySelectorAll('.puzzle-option');
        options.forEach(option => option.disabled = true);

        if (isCorrect) {
            // Correct answer
            feedbackElement.innerHTML = `
                <div class="feedback correct">
                    <div class="feedback-icon">✅</div>
                    <h4>Correct!</h4>
                    <p>You've successfully solved the puzzle!</p>
                </div>
            `;

            // Highlight correct answer
            options[answerIndex].classList.add('correct');

            // Complete the treasure hunt
            setTimeout(() => {
                this.completeTreasureHunt(true);
            }, 2000);

        } else {
            // Incorrect answer
            feedbackElement.innerHTML = `
                <div class="feedback incorrect">
                    <div class="feedback-icon">❌</div>
                    <h4>Incorrect!</h4>
                    <p>That's not the right answer. Try again!</p>
                </div>
            `;

            // Highlight incorrect answer
            options[answerIndex].classList.add('incorrect');

            // Re-enable options after delay
            setTimeout(() => {
                options.forEach(option => {
                    option.disabled = false;
                    option.classList.remove('incorrect');
                });
                feedbackElement.innerHTML = '';
            }, 2000);

            // Check if max attempts reached
            if (this.gameSession.attempts >= 3) {
                setTimeout(() => {
                    this.completeTreasureHunt(false);
                }, 2500);
            }
        }
    }

    useHint() {
        if (!this.currentTreasure || this.gameSession.hintsUsed >= 3) return;

        this.gameSession.hintsUsed++;
        
        const hints = this.getHintsForTreasure(this.currentTreasure);
        const currentHint = hints[this.gameSession.hintsUsed - 1];

        const feedbackElement = document.getElementById('puzzle-feedback');
        feedbackElement.innerHTML = `
            <div class="feedback hint">
                <div class="feedback-icon">💡</div>
                <h4>Hint ${this.gameSession.hintsUsed}/3</h4>
                <p>${currentHint}</p>
            </div>
        `;

        // Update hint button
        const hintBtn = document.getElementById('hint-btn');
        if (this.gameSession.hintsUsed >= 3) {
            hintBtn.disabled = true;
            hintBtn.textContent = '💡 No More Hints';
        } else {
            hintBtn.textContent = `💡 Use Hint (${this.gameSession.hintsUsed}/3)`;
        }

        // Clear hint after 5 seconds
        setTimeout(() => {
            if (feedbackElement.querySelector('.hint')) {
                feedbackElement.innerHTML = '';
            }
        }, 5000);
    }

    getHintsForTreasure(treasure) {
        // Generate hints based on the treasure's puzzle
        const hints = [
            "Think about the main character of One Piece...",
            "Consider the Straw Hat Pirates and their adventures...",
            "Remember the key elements of the One Piece story..."
        ];

        // Customize hints based on the specific question
        if (treasure.puzzle.question.includes('Luffy')) {
            hints[0] = "The answer relates to Monkey D. Luffy, the main protagonist.";
        } else if (treasure.puzzle.question.includes('ship')) {
            hints[0] = "Think about the ships used by the Straw Hat Pirates.";
        } else if (treasure.puzzle.question.includes('Devil Fruit')) {
            hints[0] = "Consider the different types of Devil Fruits in One Piece.";
        }

        return hints;
    }

    async completeTreasureHunt(success) {
        if (!this.currentTreasure || !this.gameSession) return;

        this.gameSession.completed = true;
        this.gameSession.endTime = Date.now();
        this.gameSession.duration = this.gameSession.endTime - this.gameSession.startTime;
        this.gameSession.success = success;

        if (success) {
            await this.handleSuccessfulHunt();
        } else {
            await this.handleFailedHunt();
        }

        // Save game session to history
        await this.saveGameSession();

        // Close the hunt modal
        setTimeout(() => {
            document.querySelector('.game-modal')?.remove();
        }, 3000);
    }

    async handleSuccessfulHunt() {
        const treasure = this.currentTreasure;
        const userId = window.firebaseAuthManager?.getCurrentUserId();
        
        if (!userId) return;

        try {
            // Calculate points with bonuses
            let points = treasure.points;
            
            // Bonus for fewer attempts
            if (this.gameSession.attempts === 1) {
                points *= 1.5; // 50% bonus for first try
            } else if (this.gameSession.attempts === 2) {
                points *= 1.2; // 20% bonus for second try
            }

            // Bonus for not using hints
            if (this.gameSession.hintsUsed === 0) {
                points *= 1.3; // 30% bonus for no hints
            }

            // Bonus for speed (under 30 seconds)
            if (this.gameSession.duration < 30000) {
                points *= 1.2; // 20% speed bonus
            }

            points = Math.round(points);

            // Update user stats
            const userRef = doc(this.firestore, 'users', userId);
            await updateDoc(userRef, {
                totalPoints: increment(points),
                treasuresFound: increment(1),
                totalAttempts: increment(this.gameSession.attempts),
                currentStreak: increment(1),
                lastTreasureFound: serverTimestamp(),
                discoveredTreasures: arrayUnion(treasure.id)
            });

            // Update local game state
            this.gameState.score += points;
            this.gameState.treasuresFound += 1;
            this.gameState.currentStreak += 1;
            this.gameState.totalAttempts += this.gameSession.attempts;

            // Check for level up
            const newLevel = Math.floor(this.gameState.score / 1000) + 1;
            if (newLevel > this.gameState.level) {
                this.gameState.level = newLevel;
                await updateDoc(userRef, { level: newLevel });
                this.showLevelUpNotification(newLevel);
            }

            // Check for achievements
            await this.checkAchievements(userId);

            // Show success message
            this.showSuccessMessage(treasure, points);

            // Update map markers
            if (window.treasureMapManager) {
                window.treasureMapManager.displayTreasureMarkers();
            }

        } catch (error) {
            console.error('Error handling successful hunt:', error);
        }
    }

    async handleFailedHunt() {
        const userId = window.firebaseAuthManager?.getCurrentUserId();
        
        if (!userId) return;

        try {
            // Update user stats
            const userRef = doc(this.firestore, 'users', userId);
            await updateDoc(userRef, {
                totalAttempts: increment(this.gameSession.attempts),
                currentStreak: 0, // Reset streak on failure
                lastAttempt: serverTimestamp()
            });

            // Update local game state
            this.gameState.currentStreak = 0;
            this.gameState.totalAttempts += this.gameSession.attempts;

            // Show failure message
            this.showFailureMessage();

        } catch (error) {
            console.error('Error handling failed hunt:', error);
        }
    }

    async saveGameSession() {
        try {
            const userId = window.firebaseAuthManager?.getCurrentUserId();
            if (!userId) return;

            const sessionData = {
                ...this.gameSession,
                userId: userId,
                treasureName: this.currentTreasure.name,
                treasureType: this.currentTreasure.type,
                difficulty: this.currentTreasure.difficulty,
                createdAt: serverTimestamp()
            };

            await addDoc(collection(this.firestore, 'gameSessions'), sessionData);
            console.log('🎮 Game session saved');

        } catch (error) {
            console.error('Error saving game session:', error);
        }
    }

    async checkAchievements(userId) {
        const achievements = [];

        // First treasure achievement
        if (this.gameState.treasuresFound === 1) {
            achievements.push({
                id: 'first_treasure',
                name: 'First Treasure',
                unlockedAt: serverTimestamp()
            });
        }

        // Treasure hunter achievement
        if (this.gameState.treasuresFound === 10) {
            achievements.push({
                id: 'treasure_hunter',
                name: 'Treasure Hunter',
                unlockedAt: serverTimestamp()
            });
        }

        // Rich pirate achievement
        if (this.gameState.score >= 10000) {
            achievements.push({
                id: 'rich_pirate',
                name: 'Rich Pirate',
                unlockedAt: serverTimestamp()
            });
        }

        // Speed demon achievement (completed in under 10 seconds)
        if (this.gameSession.duration < 10000 && this.gameSession.attempts === 1) {
            achievements.push({
                id: 'speed_demon',
                name: 'Speed Demon',
                unlockedAt: serverTimestamp()
            });
        }

        // Save new achievements
        if (achievements.length > 0) {
            const userRef = doc(this.firestore, 'users', userId);
            await updateDoc(userRef, {
                achievements: arrayUnion(...achievements)
            });

            // Show achievement notifications
            achievements.forEach(achievement => {
                this.showAchievementNotification(achievement);
            });
        }
    }

    showSuccessMessage(treasure, points) {
        const huntContent = document.getElementById('hunt-content');
        if (huntContent) {
            huntContent.innerHTML = `
                <div class="hunt-success">
                    <div class="success-animation">🎉</div>
                    <h3>Treasure Found!</h3>
                    <div class="treasure-claimed">
                        <div class="treasure-icon">${this.getTreasureIcon(treasure)}</div>
                        <h4>${treasure.name}</h4>
                    </div>
                    <div class="points-earned">
                        <span class="points-value">+${points}</span>
                        <span class="points-label">Berries Earned!</span>
                    </div>
                    <div class="hunt-stats">
                        <div class="stat">Attempts: ${this.gameSession.attempts}</div>
                        <div class="stat">Hints Used: ${this.gameSession.hintsUsed}</div>
                        <div class="stat">Time: ${Math.round(this.gameSession.duration / 1000)}s</div>
                    </div>
                </div>
            `;
        }
    }

    showFailureMessage() {
        const huntContent = document.getElementById('hunt-content');
        if (huntContent) {
            huntContent.innerHTML = `
                <div class="hunt-failure">
                    <div class="failure-animation">😞</div>
                    <h3>Treasure Escaped!</h3>
                    <p>Don't give up! Study more about One Piece and try again later.</p>
                    <div class="encouragement">
                        <p>💪 Every great pirate faces setbacks!</p>
                        <p>🏴‍☠️ Come back stronger next time!</p>
                    </div>
                </div>
            `;
        }
    }

    showLevelUpNotification(newLevel) {
        this.showNotification(`🎉 Level Up! You are now level ${newLevel}!`, 'success');
    }

    showAchievementNotification(achievement) {
        this.showNotification(`🏆 Achievement Unlocked: ${achievement.name}!`, 'success');
    }

    abandonHunt() {
        const confirmed = confirm('Are you sure you want to abandon this treasure hunt?');
        if (confirmed) {
            document.querySelector('.game-modal')?.remove();
            this.currentTreasure = null;
            this.gameSession = null;
        }
    }

    updateAttemptCounter() {
        const attemptElement = document.querySelector('.hunt-progress .stat:nth-child(3) .stat-value');
        if (attemptElement) {
            attemptElement.textContent = this.gameSession.attempts;
        }
    }

    getTreasureIcon(treasure) {
        const icons = {
            common: '💰',
            rare: '💎',
            legendary: '👑',
            mythical: '🌟'
        };
        return icons[treasure.type] || '💰';
    }

    showNotification(message, type = 'info') {
        if (window.treasureHuntApp && window.treasureHuntApp.showNotification) {
            window.treasureHuntApp.showNotification(message, type);
        } else {
            console.log(message);
        }
    }

    // Getter methods for other components
    getGameState() {
        return { ...this.gameState };
    }

    getCurrentTreasure() {
        return this.currentTreasure;
    }

    isHuntInProgress() {
        return !!(this.currentTreasure && this.gameSession && !this.gameSession.completed);
    }
}

// Initialize Game Manager
window.gameManager = new GameManager();

// Auto-initialize when Firebase is ready
document.addEventListener('DOMContentLoaded', () => {
    if (window.firebaseManager) {
        window.firebaseManager.initialize().then(() => {
            window.gameManager.initialize();
        });
    }
});

export default window.gameManager;
