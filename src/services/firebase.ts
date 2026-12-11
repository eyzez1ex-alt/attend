import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
}

export const firebaseConfigured = Boolean(config.apiKey && config.projectId && config.appId)
export const firebaseApp: FirebaseApp | null = firebaseConfigured
  ? getApps().find(app => app.name === '[DEFAULT]') ?? initializeApp(config)
  : null
export const firebaseAuth: Auth | null = firebaseApp ? getAuth(firebaseApp) : null
export const firebaseFirestore: Firestore | null = firebaseApp ? getFirestore(firebaseApp) : null

if (firebaseAuth && import.meta.env.VITE_FIREBASE_EMULATOR === 'true') {
  connectAuthEmulator(firebaseAuth, 'http://127.0.0.1:9099', { disableWarnings: true })
}
if (firebaseFirestore && import.meta.env.VITE_FIREBASE_EMULATOR === 'true') {
  connectFirestoreEmulator(firebaseFirestore, '127.0.0.1', 8080)
}

/** Analytics is optional and initializes only in supported browser environments. */
export const firebaseAnalytics: Promise<Analytics | null> = firebaseApp && config.measurementId
  ? isSupported().then(supported => supported ? getAnalytics(firebaseApp) : null).catch(() => null)
  : Promise.resolve(null)

