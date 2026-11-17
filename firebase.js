import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import {
  initializeAuth,
  getReactNativePersistence
} from "firebase/auth";

import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "laylay-976b1.firebaseapp.com",
  projectId: "laylay-976b1",
  storageBucket: "laylay-976b1.firebasestorage.app",
  messagingSenderId: "741824077104",
  appId: "1:741824077104:web:e427bf0d9ee355cd43bcf5"
};

const app = getApps().length === 0
  ? initializeApp(firebaseConfig)
  : getApp();

export const db = getFirestore(app);

export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export default app;