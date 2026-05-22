import { 
  UserProfile, 
  LectureSummary, 
  ChatSession, 
  ProgressItem 
} from "../types";
import { 
  db, 
  auth, 
  isFirebaseConfigured, 
  handleFirestoreError, 
  OperationType 
} from "../firebase";
import { 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  collection, 
  query, 
  where, 
  deleteDoc, 
  updateDoc 
} from "firebase/firestore";

// Helper keys for local fallback
const PROFILE_KEY = "academia_student_profile";
const SUMMARIES_KEY = "academia_lectures";
const SESSIONS_KEY = "academia_sessions";
const PROGRESS_KEY = "academia_progress";

// -------------------------------------------------------------
// PROFILE STORAGE & SYNC
// -------------------------------------------------------------

export async function saveProfile(profile: UserProfile): Promise<void> {
  // Always save to localStorage first
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const path = `users/${auth.currentUser.uid}`;
    try {
      await setDoc(doc(db, "users", auth.currentUser.uid), profile);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }
}

export async function fetchProfile(uid: string): Promise<UserProfile | null> {
  // If firebase is configured and active
  if (isFirebaseConfigured && db && auth?.currentUser) {
    const path = `users/${uid}`;
    try {
      const snap = await getDoc(doc(db, "users", uid));
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        localStorage.setItem(PROFILE_KEY, JSON.stringify(data));
        return data;
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  // Fallback to local
  const raw = localStorage.getItem(PROFILE_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return null;
}

// -------------------------------------------------------------
// SUMMARIES RETRIEVAL & CREATION
// -------------------------------------------------------------

export async function saveSummary(summary: LectureSummary): Promise<void> {
  // localStorage save
  const summaries = await getLocalSummaries();
  const updated = [summary, ...summaries.filter(s => s.id !== summary.id)];
  localStorage.setItem(SUMMARIES_KEY, JSON.stringify(updated));

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const p = `users/${auth.currentUser.uid}/summaries/${summary.id}`;
    try {
      await setDoc(doc(db, "users", auth.currentUser.uid, "summaries", summary.id), summary);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, p);
    }
  }
}

export async function deleteSummary(id: string): Promise<void> {
  const summaries = await getLocalSummaries();
  const updated = summaries.filter(s => s.id !== id);
  localStorage.setItem(SUMMARIES_KEY, JSON.stringify(updated));

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const p = `users/${auth.currentUser.uid}/summaries/${id}`;
    try {
      await deleteDoc(doc(db, "users", auth.currentUser.uid, "summaries", id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, p);
    }
  }
}

export async function fetchSummaries(uid: string): Promise<LectureSummary[]> {
  if (isFirebaseConfigured && db && auth?.currentUser) {
    const p = `users/${uid}/summaries`;
    try {
      const q = query(collection(db, "users", uid, "summaries"));
      const snap = await getDocs(q);
      const list: LectureSummary[] = [];
      snap.forEach(docSnap => {
        list.push(docSnap.data() as LectureSummary);
      });
      // Sync into local
      localStorage.setItem(SUMMARIES_KEY, JSON.stringify(list));
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, p);
    }
  }

  return getLocalSummaries();
}

async function getLocalSummaries(): Promise<LectureSummary[]> {
  const raw = localStorage.getItem(SUMMARIES_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
  return [];
}

// -------------------------------------------------------------
// CHAT SESSION RETRIEVAL & CREATION
// -------------------------------------------------------------

export async function saveChatSession(session: ChatSession): Promise<void> {
  const sessions = await getLocalSessions();
  const updated = [session, ...sessions.filter(s => s.id !== session.id)];
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const p = `users/${auth.currentUser.uid}/sessions/${session.id}`;
    try {
      await setDoc(doc(db, "users", auth.currentUser.uid, "sessions", session.id), session);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, p);
    }
  }
}

export async function deleteChatSession(id: string): Promise<void> {
  const sessions = await getLocalSessions();
  const updated = sessions.filter(s => s.id !== id);
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated));

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const p = `users/${auth.currentUser.uid}/sessions/${id}`;
    try {
      await deleteDoc(doc(db, "users", auth.currentUser.uid, "sessions", id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, p);
    }
  }
}

export async function fetchChatSessions(uid: string): Promise<ChatSession[]> {
  if (isFirebaseConfigured && db && auth?.currentUser) {
    const p = `users/${uid}/sessions`;
    try {
      const q = query(collection(db, "users", uid, "sessions"));
      const snap = await getDocs(q);
      const list: ChatSession[] = [];
      snap.forEach(docSnap => {
        list.push(docSnap.data() as ChatSession);
      });
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(list));
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, p);
    }
  }

  return getLocalSessions();
}

async function getLocalSessions(): Promise<ChatSession[]> {
  const raw = localStorage.getItem(SESSIONS_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
  return [];
}

// -------------------------------------------------------------
// PROGRESS ITEMS RETRIEVAL & CREATION
// -------------------------------------------------------------

export async function saveProgressItem(item: ProgressItem): Promise<void> {
  const progressList = await getLocalProgress();
  const updated = [...progressList.filter(p => p.id !== item.id), item];
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(updated));

  if (isFirebaseConfigured && db && auth?.currentUser) {
    const p = `users/${auth.currentUser.uid}/progress/${item.id}`;
    try {
      await setDoc(doc(db, "users", auth.currentUser.uid, "progress", item.id), item);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, p);
    }
  }
}

export async function fetchProgressItems(uid: string): Promise<ProgressItem[]> {
  if (isFirebaseConfigured && db && auth?.currentUser) {
    const p = `users/${uid}/progress`;
    try {
      const q = query(collection(db, "users", uid, "progress"));
      const snap = await getDocs(q);
      const list: ProgressItem[] = [];
      snap.forEach(docSnap => {
        list.push(docSnap.data() as ProgressItem);
      });
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(list));
      return list;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, p);
    }
  }

  return getLocalProgress();
}

async function getLocalProgress(): Promise<ProgressItem[]> {
  const raw = localStorage.getItem(PROGRESS_KEY);
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
  return [];
}
