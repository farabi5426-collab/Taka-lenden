import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  onSnapshot,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";

/**
 * ============================================================================
 * FIREBASE CONFIGURATION
 * ============================================================================
 * Paste your Firebase project credentials below to enable cloud sync & auth.
 * As long as placeholder values remain, the app runs safely in Demo Mode
 * backed by localStorage.
 *
 * Recommended Firestore Security Rules for your Firebase project:
 *
 *   rules_version = '2';
 *   service cloud.firestore {
 *     match /databases/{database}/documents {
 *       match /users/{userId}/{document=**} {
 *         allow read, write: if request.auth != null && request.auth.uid == userId;
 *       }
 *     }
 *   }
 * ============================================================================
 */
export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
};

const isPlaceholder = (value) =>
  !value ||
  typeof value !== "string" ||
  value.trim() === "" ||
  value.includes("YOUR_");

export const isFirebaseConfigured =
  !isPlaceholder(firebaseConfig.apiKey) &&
  !isPlaceholder(firebaseConfig.projectId) &&
  !isPlaceholder(firebaseConfig.appId);

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

if (isFirebaseConfigured) {
  app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();
}

export { app, auth, db };

// ----------------------------------------------------------------------------
// Auth Helpers
// ----------------------------------------------------------------------------

export function subscribeToAuth(callback) {
  if (!isFirebaseConfigured || !auth) {
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export async function loginWithGoogle() {
  if (!auth || !googleProvider) {
    throw new Error("Firebase is not configured.");
  }
  return signInWithPopup(auth, googleProvider);
}

export async function loginWithEmail(email, password) {
  if (!auth) {
    throw new Error("Firebase is not configured.");
  }
  return signInWithEmailAndPassword(auth, email, password);
}

export async function registerWithEmail(email, password) {
  if (!auth) {
    throw new Error("Firebase is not configured.");
  }
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function logoutFirebase() {
  if (!auth) return;
  return signOut(auth);
}

// ----------------------------------------------------------------------------
// Firestore Real-Time Helpers
// ----------------------------------------------------------------------------

export function subscribeToUserBalance(uid, onData, onError) {
  if (!db || !uid) return () => {};
  const settingsRef = doc(db, "users", uid, "settings", "wallet");
  return onSnapshot(
    settingsRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        onData(typeof data.initialBalance === "number" ? data.initialBalance : 0);
      } else {
        onData(0);
      }
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function saveUserInitialBalance(uid, initialBalance) {
  if (!db || !uid) return;
  const settingsRef = doc(db, "users", uid, "settings", "wallet");
  await setDoc(
    settingsRef,
    {
      initialBalance: Number(initialBalance) || 0,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function subscribeToTransactions(uid, onData, onError) {
  if (!db || !uid) return () => {};
  const txCol = collection(db, "users", uid, "transactions");
  const q = query(txCol, orderBy("date", "desc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          type: data.type === "income" ? "income" : "expense",
          amount: Number(data.amount) || 0,
          category: data.category || "Other",
          note: data.note || "",
          date: data.date || new Date().toISOString().slice(0, 10),
          createdAt:
            typeof data.createdAtMs === "number"
              ? data.createdAtMs
              : Date.now(),
        };
      });
      // Stable sort by date desc, then createdAt desc
      list.sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      onData(list);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function createFirestoreTransaction(uid, transaction) {
  if (!db || !uid) return;
  const txCol = collection(db, "users", uid, "transactions");
  await addDoc(txCol, {
    type: transaction.type,
    amount: Number(transaction.amount) || 0,
    category: transaction.category,
    note: transaction.note || "",
    date: transaction.date,
    createdAtMs: transaction.createdAt || Date.now(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateFirestoreTransaction(uid, txId, updates) {
  if (!db || !uid || !txId) return;
  const txRef = doc(db, "users", uid, "transactions", txId);
  await updateDoc(txRef, {
    type: updates.type,
    amount: Number(updates.amount) || 0,
    category: updates.category,
    note: updates.note || "",
    date: updates.date,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteFirestoreTransaction(uid, txId) {
  if (!db || !uid || !txId) return;
  const txRef = doc(db, "users", uid, "transactions", txId);
  await deleteDoc(txRef);
}
