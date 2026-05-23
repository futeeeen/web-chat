import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  onSnapshot, 
  serverTimestamp,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  writeBatch,
  getDoc,
  getCountFromServer,
  where
} from "firebase/firestore";
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged 
} from "firebase/auth";

// Strict production config read from environment variables (baked in at compile-time)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "futen-7eff4",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "futen-7eff4.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "396054639868",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:396054639868:web:c683dccc0ad226100f5379"
};

let app = null;
let db = null;
let auth = null;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  db = getFirestore(app);
  auth = getAuth(app);
} catch (error) {
  console.error("Firebase static initialization failed:", error);
}

export { db, auth };

// Firestore Helper Functions

// Online Presence Tracking
export const setUserOnline = async (userId, nickname, avatar) => {
  if (!db) return;
  try {
    const userDocRef = doc(db, "users", userId);
    await setDoc(userDocRef, {
      nickname,
      avatar,
      lastActive: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    console.error("更新在線狀態失敗:", error);
  }
};

export const setUserOffline = async (userId) => {
  if (!db) return;
  try {
    const userDocRef = doc(db, "users", userId);
    await deleteDoc(userDocRef);
  } catch (error) {
    console.error("清除在線狀態失敗:", error);
  }
};

// Beacon-like reliable REST cleanup for page close / beforeunload
export const deleteUserDocBeacon = (userId) => {
  const projectId = "futen-7eff4";
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/users/${userId}`;
  
  fetch(url, {
    method: "DELETE",
    keepalive: true,
    mode: "cors"
  }).catch(err => {
    console.warn("Unload beacon status:", err);
  });
};

export const subscribeToOnlineUsers = (onUsersUpdate) => {
  if (!db) return () => {};
  
  const q = query(collection(db, "users"));
  
  return onSnapshot(q, (snapshot) => {
    const activeUsers = [];
    snapshot.forEach((doc) => {
      activeUsers.push({
        id: doc.id,
        ...doc.data()
      });
    });
    onUsersUpdate(activeUsers);
  }, (error) => {
    console.error("訂閱在線旅人失敗:", error);
  });
};

export const subscribeToUserDoc = (userId, onDocChange) => {
  if (!db) return () => {};
  const userDocRef = doc(db, "users", userId);
  return onSnapshot(userDocRef, (snapshot) => {
    onDocChange(snapshot.exists(), snapshot.data());
  });
};


export const sendMessage = async (text, sender, avatar, userId, isSystem = false) => {
  if (!db) throw new Error("Firebase 未初始化");
  
  try {
    if (!isSystem) {
      // 1. Get the current limit from settings/config
      const settingsDocRef = doc(db, "settings", "config");
      const settingsSnap = await getDoc(settingsDocRef);
      let limit = 1000; // Default fallback
      if (settingsSnap.exists()) {
        limit = settingsSnap.data().dailyLimit || 1000;
      }
      
      // 2. Count messages sent today
      const startOfToday = new Date();
      startOfToday.setHours(0,0,0,0);
      
      const q = query(
        collection(db, "messages"),
        where("createdAt", ">=", startOfToday)
      );
      const countSnap = await getCountFromServer(q);
      const count = countSnap.data().count;
      
      if (count >= limit) {
        throw new Error(`🚫 已達到每日發送上限 (${limit} 筆)。當天無法再發送任何訊息以避免系統資源被濫用。`);
      }
    }

    await addDoc(collection(db, "messages"), {
      text,
      sender,
      avatar,
      userId,
      system: isSystem,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    console.error("傳送訊息失敗:", error);
    throw error;
  }
};

export const getDailyLimit = async () => {
  if (!db) return 1000;
  try {
    const settingsDocRef = doc(db, "settings", "config");
    const snap = await getDoc(settingsDocRef);
    if (snap.exists()) {
      return snap.data().dailyLimit || 1000;
    }
    return 1000;
  } catch (error) {
    console.error("讀取每日上限失敗:", error);
    return 1000;
  }
};

export const setDailyLimit = async (limitValue) => {
  if (!db) return;
  try {
    const settingsDocRef = doc(db, "settings", "config");
    await setDoc(settingsDocRef, { dailyLimit: Number(limitValue) }, { merge: true });
    // Also post a system message about limit change
    await sendMessage(`⚙️ 系統提示：管理員已將每日發送上限調整為 ${limitValue} 筆`, "系統", "", "system", true);
  } catch (error) {
    console.error("更新每日上限失敗:", error);
    throw error;
  }
};

export const subscribeToMessages = (onMessagesUpdate) => {
  if (!db) return () => {};
  
  const q = query(
    collection(db, "messages"),
    orderBy("createdAt", "asc"),
    limit(100)
  );
  
  return onSnapshot(q, (snapshot) => {
    const messages = [];
    snapshot.forEach((doc) => {
      messages.push({
        id: doc.id,
        ...doc.data()
      });
    });
    onMessagesUpdate(messages);
  }, (error) => {
    console.error("訂閱訊息失敗:", error);
  });
};

// Google Auth Admin Access
export const signInWithGoogleAdmin = async () => {
  if (!auth) {
    throw new Error("認證模組尚未初始化。");
  }
  
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  
  try {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    
    if (user.email === "futens@gmail.com") {
      return user;
    } else {
      await signOut(auth);
      throw new Error(`存取被拒：帳號 ${user.email} 不是授權的管理員。`);
    }
  } catch (error) {
    console.error("Google 登入失敗:", error);
    throw error;
  }
};

export const logoutAdmin = async () => {
  if (auth) await signOut(auth);
};

export const subscribeToAdminStatus = (onStatusChange) => {
  if (!auth) {
    onStatusChange(false);
    return () => {};
  }
  return onAuthStateChanged(auth, (user) => {
    if (user && user.email === "futens@gmail.com") {
      onStatusChange(true);
    } else {
      onStatusChange(false);
    }
  });
};

// Admin Commands: Clear all messages (Batch Delete)
export const clearAllMessages = async () => {
  if (!db) return;
  try {
    const q = query(collection(db, "messages"));
    const snapshot = await getDocs(q);
    const batch = writeBatch(db);
    snapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();
    // Post a system announcement
    await sendMessage("🧹 系統已由管理員清空聊天室歷史訊息 🧹", "系統", "", "system", true);
  } catch (error) {
    console.error("清空歷史訊息失敗:", error);
    throw error;
  }
};

// Admin Commands: Kick all online travelers
export const kickAllUsers = async () => {
  if (!db) return;
  try {
    const q = query(collection(db, "users"));
    const snapshot = await getDocs(q);
    const batch = writeBatch(db);
    snapshot.forEach((doc) => {
      batch.delete(doc.ref);
    });
    await batch.commit();
    // Post a system announcement
    await sendMessage("🚨 管理員已將所有在線旅人請離聊天室 🚨", "系統", "", "system", true);
  } catch (error) {
    console.error("踢除所有旅人失敗:", error);
    throw error;
  }
};
