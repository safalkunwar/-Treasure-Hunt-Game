# Firebase Setup Guide for One Piece Treasure Hunt

This guide will walk you through setting up Firebase for the One Piece Treasure Hunt web application.

## 🔥 Step 1: Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter project name: `one-piece-treasure-hunt` (or your preferred name)
4. Choose whether to enable Google Analytics (recommended)
5. Select or create a Google Analytics account
6. Click "Create project"

## 🔐 Step 2: Set Up Authentication

1. In your Firebase project, go to **Authentication** in the left sidebar
2. Click **Get started**
3. Go to the **Sign-in method** tab
4. Enable **Email/Password** authentication:
   - Click on "Email/Password"
   - Toggle "Enable" to ON
   - Click "Save"

### Optional: Enable Additional Sign-in Methods
- Google Sign-in (for easier user registration)
- Anonymous authentication (for guest users)

## 📊 Step 3: Set Up Firestore Database

1. Go to **Firestore Database** in the left sidebar
2. Click **Create database**
3. Choose **Start in production mode** (we'll configure rules later)
4. Select a location closest to your users
5. Click **Done**

### Configure Security Rules
Replace the default rules with these for development:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Leaderboard is readable by all authenticated users
    match /leaderboard/{document} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == resource.data.userId;
    }
    
    // Treasures are readable by all authenticated users
    match /treasures/{document} {
      allow read: if request.auth != null;
      allow write: if request.auth != null;
    }
    
    // Game sessions for multiplayer
    match /gameSessions/{sessionId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## ⚡ Step 4: Set Up Realtime Database

1. Go to **Realtime Database** in the left sidebar
2. Click **Create Database**
3. Choose your location
4. Start in **locked mode** (we'll configure rules)
5. Click **Done**

### Configure Security Rules
Replace the default rules:

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid"
      }
    },
    "gameRooms": {
      ".read": "auth != null",
      ".write": "auth != null"
    },
    "chat": {
      "$roomId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    }
  }
}
```

## 💾 Step 5: Set Up Storage (Optional)

1. Go to **Storage** in the left sidebar
2. Click **Get started**
3. Review security rules and click **Next**
4. Choose a location and click **Done**

## 🔧 Step 6: Get Your Configuration

1. Go to **Project Settings** (gear icon in left sidebar)
2. Scroll down to **Your apps** section
3. Click **Add app** and select **Web** (</> icon)
4. Register your app with a nickname: "One Piece Treasure Hunt"
5. Copy the Firebase configuration object

## 📝 Step 7: Update Your Code

1. Open `js/firebase-config.js` in your project
2. Replace the `firebaseConfig` object with your configuration:

```javascript
const firebaseConfig = {
  apiKey: "your-actual-api-key",
  authDomain: "your-project-id.firebaseapp.com",
  databaseURL: "https://your-project-id-default-rtdb.firebaseio.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456789012",
  measurementId: "G-XXXXXXXXXX"
};
```

## 🌐 Step 8: Set Up Hosting (Optional)

1. Go to **Hosting** in the left sidebar
2. Click **Get started**
3. Install Firebase CLI: `npm install -g firebase-tools`
4. Login: `firebase login`
5. In your project directory, run: `firebase init hosting`
6. Select your Firebase project
7. Set public directory to current directory (`.`)
8. Configure as single-page app: **Yes**
9. Deploy: `firebase deploy`

## 🔒 Step 9: Configure Authorized Domains

1. Go to **Authentication** > **Settings** > **Authorized domains**
2. Add your domains:
   - `localhost` (for development)
   - Your production domain
   - Your Firebase hosting domain (`your-project-id.web.app`)

## 📱 Step 10: Test Your Setup

1. Open your web application
2. Check the browser console for Firebase initialization messages
3. Try creating an account and logging in
4. Verify data is being saved to Firestore

## 🛠️ Development Tools

### Firebase Emulator Suite (Optional)
For local development without affecting production data:

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Initialize emulators
firebase init emulators

# Start emulators
firebase emulators:start
```

### Useful Firebase Extensions
- **Trigger Email**: Send emails on user actions
- **Resize Images**: Automatically resize uploaded images
- **Delete User Data**: Clean up user data on account deletion

## 📊 Database Structure

### Firestore Collections

```
users/
  {userId}/
    - displayName: string
    - email: string
    - treasuresFound: number
    - totalPoints: number
    - level: number
    - achievements: array
    - createdAt: timestamp
    - lastActive: timestamp

treasures/
  {treasureId}/
    - name: string
    - description: string
    - location: geopoint
    - difficulty: number
    - points: number
    - puzzle: object
    - discoveredBy: array
    - createdAt: timestamp

leaderboard/
  {userId}/
    - displayName: string
    - totalPoints: number
    - treasuresFound: number
    - rank: number
    - lastUpdated: timestamp

gameSessions/
  {sessionId}/
    - players: array
    - currentTreasure: reference
    - status: string
    - createdAt: timestamp
    - messages: subcollection
```

### Realtime Database Structure

```
gameRooms/
  {roomId}/
    players: {
      {userId}: {
        displayName: string,
        status: string,
        location: object
      }
    }
    currentState: object
    
chat/
  {roomId}/
    messages: {
      {messageId}: {
        userId: string,
        displayName: string,
        message: string,
        timestamp: number
      }
    }
```

## 🚨 Security Best Practices

1. **Never expose API keys** in client-side code for sensitive operations
2. **Use Firebase Security Rules** to protect data
3. **Validate data** on both client and server side
4. **Implement rate limiting** for API calls
5. **Monitor usage** in Firebase Console
6. **Set up billing alerts** to avoid unexpected charges

## 🆘 Troubleshooting

### Common Issues

1. **"Firebase not initialized"**
   - Check that firebase-config.js is loaded before other scripts
   - Verify your configuration object is correct

2. **Authentication errors**
   - Check that Email/Password is enabled
   - Verify authorized domains include your current domain

3. **Permission denied errors**
   - Review Firestore security rules
   - Ensure user is authenticated before accessing protected data

4. **Network errors**
   - Check internet connection
   - Verify Firebase project is active
   - Check for any service outages

### Getting Help

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firebase Support](https://firebase.google.com/support)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/firebase)
- [Firebase Community Slack](https://firebase.community/)

## ✅ Verification Checklist

- [ ] Firebase project created
- [ ] Authentication enabled (Email/Password)
- [ ] Firestore database created with security rules
- [ ] Realtime Database created with security rules
- [ ] Configuration copied to firebase-config.js
- [ ] Authorized domains configured
- [ ] Application loads without Firebase errors
- [ ] User registration and login working
- [ ] Data saving to Firestore successfully

---

**Once you've completed these steps, your One Piece Treasure Hunt app will be ready to sail the digital seas! 🏴‍☠️**
