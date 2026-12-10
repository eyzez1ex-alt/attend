import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectDataConnectEmulator, getDataConnect, type DataConnect } from 'firebase/data-connect'
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions'
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage'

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
export const firebaseFunctions: Functions | null = firebaseApp ? getFunctions(firebaseApp, 'us-central1') : null
export const firebaseStorage: FirebaseStorage | null = firebaseApp ? getStorage(firebaseApp) : null
const dataConnectConfig = {
  service: import.meta.env.VITE_DATACONNECT_SERVICE || 'attendance',
  location: import.meta.env.VITE_DATACONNECT_LOCATION || 'us-central1',
  connector: import.meta.env.VITE_DATACONNECT_CONNECTOR || 'attendance',
}
export const dataConnectConfigured = Boolean(firebaseApp && dataConnectConfig.service && dataConnectConfig.location && dataConnectConfig.connector)
export const firebaseDataConnect: DataConnect | null = firebaseApp && dataConnectConfigured
  ? getDataConnect(firebaseApp, dataConnectConfig)
  : null

if (firebaseAuth && import.meta.env.VITE_FIREBASE_EMULATOR === 'true') {
  connectAuthEmulator(firebaseAuth, 'http://127.0.0.1:9099', { disableWarnings: true })
}
if (firebaseFunctions && import.meta.env.VITE_FIREBASE_EMULATOR === 'true') {
  connectFunctionsEmulator(firebaseFunctions, '127.0.0.1', 5001)
}
if (firebaseStorage && import.meta.env.VITE_FIREBASE_EMULATOR === 'true') {
  connectStorageEmulator(firebaseStorage, '127.0.0.1', 9199)
}
if (firebaseDataConnect && (import.meta.env.VITE_DATACONNECT_EMULATOR === 'true' || import.meta.env.VITE_FIREBASE_EMULATOR === 'true')) {
  connectDataConnectEmulator(firebaseDataConnect, '127.0.0.1', 9399)
}

/** Analytics is optional and initializes only in supported browser environments. */
export const firebaseAnalytics: Promise<Analytics | null> = firebaseApp && config.measurementId
  ? isSupported().then(supported => supported ? getAnalytics(firebaseApp) : null).catch(() => null)
  : Promise.resolve(null)

