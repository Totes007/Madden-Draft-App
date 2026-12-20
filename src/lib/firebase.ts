import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { DraftClassDoc, SharedBoardDoc } from '../types/scouting';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid,
      email: u?.email,
      emailVerified: u?.emailVerified,
      isAnonymous: u?.isAnonymous,
      tenantId: u?.tenantId,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getStandaloneUrl(): string {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
  }
  return standaloneUrl.toString();
}

export function isEmbeddedPreview(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGoogle(): Promise<{
  user: User | null;
  popupFallbackUrl?: string;
  errorMessage?: string;
}> {
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return { user: null };
  }

  try {
    const provider = new GoogleAuthProvider();
    const res = await signInWithPopup(auth, provider);
    return { user: res.user };
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? '';
    const msg = err instanceof Error ? err.message : String(err);
    if (
      isEmbeddedPreview() ||
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      return {
        user: null,
        popupFallbackUrl: standaloneUrl.toString(),
        errorMessage:
          code === 'auth/unauthorized-domain'
            ? 'Domain authorization is still propagating. Wait a moment and reload, or open in a new browser tab.'
            : 'Pop-up sign-in was blocked or closed. Open the app directly in your browser to sign in.',
      };
    }
    return { user: null, errorMessage: msg };
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export function subscribeAuth(cb: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, cb);
}

export function subscribeUserDraftClasses(
  uid: string,
  onData: (classes: DraftClassDoc[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'draftClasses'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ ...(d.data() as Omit<DraftClassDoc, 'id'>), id: d.id }));
      list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'draftClasses');
      } catch (e) {
        onError(e);
      }
    }
  );
}

export async function saveDraftClassDoc(cls: DraftClassDoc): Promise<void> {
  const path = `draftClasses/${cls.id}`;
  try {
    const { id, ...payload } = cls;
    await setDoc(doc(db, 'draftClasses', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDraftClassDoc(classId: string): Promise<void> {
  const path = `draftClasses/${classId}`;
  try {
    await deleteDoc(doc(db, 'draftClasses', classId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function publishSharedBoard(board: SharedBoardDoc): Promise<void> {
  const path = `sharedBoards/${board.id}`;
  try {
    const { id, ...payload } = board;
    await setDoc(doc(db, 'sharedBoards', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchSharedBoard(shareId: string): Promise<SharedBoardDoc | null> {
  const path = `sharedBoards/${shareId}`;
  try {
    const snap = await getDoc(doc(db, 'sharedBoards', shareId));
    if (!snap.exists()) return null;
    return { ...(snap.data() as Omit<SharedBoardDoc, 'id'>), id: snap.id };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function deleteSharedBoard(shareId: string): Promise<void> {
  const path = `sharedBoards/${shareId}`;
  try {
    await deleteDoc(doc(db, 'sharedBoards', shareId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
