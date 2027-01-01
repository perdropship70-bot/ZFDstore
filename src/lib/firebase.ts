/**
 * Firebase Phone Authentication Adapter (Optional Live Integration)
 * Only activates when VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID are configured.
 * Install firebase SDK (`npm install firebase`) before enabling live Firebase Phone Auth.
 */

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.appId
);

export function getFirebaseAuthStatus(): {
  configured: boolean;
  provider: 'firebase' | 'unconfigured';
  note: string;
} {
  if (!isFirebaseConfigured) {
    return {
      configured: false,
      provider: 'unconfigured',
      note: 'Set VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, and VITE_FIREBASE_APP_ID to enable Firebase Phone Auth.',
    };
  }
  return {
    configured: true,
    provider: 'firebase',
    note: 'Firebase environment configured. Ensure Phone Sign-In is enabled in Firebase Console → Authentication → Sign-in method.',
  };
}
