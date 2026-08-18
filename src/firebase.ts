import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const storage = getStorage(app);

// Messaging might not be supported in all environments (e.g. some browsers or iframes)
export const messaging = async () => {
  try {
    const isSupported = await import('firebase/messaging').then(m => m.isSupported());
    if (isSupported) return getMessaging(app);
    return null;
  } catch (e) {
    return null;
  }
};
