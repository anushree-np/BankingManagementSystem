import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const config = {
  apiKey:       import.meta.env.VITE_HUB_API_KEY,
  authDomain:   import.meta.env.VITE_HUB_AUTH_DOMAIN,
  projectId:    import.meta.env.VITE_HUB_PROJECT_ID,
  storageBucket: import.meta.env.VITE_HUB_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_HUB_MESSAGING_SENDER_ID,
  appId:        import.meta.env.VITE_HUB_APP_ID,
};

const app = initializeApp(config, "hub");

export const hubDb = getFirestore(app);
