import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDocFromServer,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
function initFirestoreClient() {
  try {
    return initializeFirestore(
      app,
      { experimentalForceLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}
export const firestore = initFirestoreClient();
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(firestore, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export function subscribeFirebaseAuth(
  cb: (user: FirebaseUser | null) => void
): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128) || 'item_0';
}

export interface SavedGmailSubscription {
  planTier: 'free' | 'pro' | 'ultra';
  subscriptionStatus: 'active' | 'canceled' | 'past_due' | 'expired';
  billingCycle: 'monthly' | 'yearly';
  paymentProvider: 'free_tier' | 'admin_free' | 'google_pay' | 'card_checkout';
  amountCents: number;
  paymentMethodLast4: string;
  transactionId?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  email: string;
}

export async function loadSubscriptionFromFirestore(): Promise<SavedGmailSubscription | null> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return null;

  const uid = sanitizeId(fbUser.uid);
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(firestore, 'users', uid));
    if (!snap.exists()) return null;
    const d = snap.data() as any;
    const planTier: 'free' | 'pro' | 'ultra' =
      d.planTier === 'ultra' ? 'ultra' : d.planTier === 'pro' ? 'pro' : 'free';
    return {
      planTier,
      subscriptionStatus: d.subscriptionStatus || 'active',
      billingCycle: d.billingCycle === 'yearly' ? 'yearly' : 'monthly',
      paymentProvider: d.paymentProvider || (planTier === 'free' ? 'free_tier' : 'card_checkout'),
      amountCents: typeof d.amountCents === 'number' ? d.amountCents : 0,
      paymentMethodLast4: String(d.paymentMethodLast4 || ''),
      transactionId: d.transactionId ? String(d.transactionId) : undefined,
      currentPeriodStart: d.currentPeriodStart ? String(d.currentPeriodStart) : undefined,
      currentPeriodEnd: d.currentPeriodEnd ? String(d.currentPeriodEnd) : undefined,
      email: String(d.email || fbUser.email || ''),
    };
  } catch (error) {
    console.error('Could not load Gmail subscription:', error);
    return null;
  }
}

export async function saveSubscriptionToFirestore(params: {
  planTier: 'free' | 'pro' | 'ultra';
  billingCycle: 'monthly' | 'yearly';
  status: 'active' | 'canceled' | 'expired';
  paymentProvider: 'free_tier' | 'admin_free' | 'google_pay' | 'card_checkout';
  amountCents: number;
  currency?: string;
  paymentMethodLast4?: string;
  transactionId: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  preferredModelId?: string;
}): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const uid = sanitizeId(fbUser.uid);
  const subId = sanitizeId(params.transactionId || `sub_${Date.now()}`);
  const userRef = doc(firestore, 'users', uid);
  const receiptRef = doc(firestore, 'users', uid, 'subscriptions', subId);
  const path = `users/${uid}/subscriptions/${subId}`;

  try {
    const existingUser = await getDoc(userRef);
    const batch = writeBatch(firestore);
    const email = (fbUser.email || '').slice(0, 200);
    const safeLast4 = (params.paymentMethodLast4 || '').slice(0, 64);
    const safeStart = params.currentPeriodStart.slice(0, 64);
    const safeEnd = params.currentPeriodEnd.slice(0, 64);

    // Immutable subscription receipt tied to the signed-in Gmail
    batch.set(receiptRef, {
      id: subId,
      ownerId: uid,
      email,
      planTier: params.planTier,
      billingCycle: params.billingCycle,
      status: params.status,
      paymentProvider: params.paymentProvider,
      amountCents: Math.max(0, Math.round(params.amountCents)),
      currency: (params.currency || 'USD').slice(0, 8),
      paymentMethodLast4: safeLast4,
      currentPeriodStart: safeStart,
      currentPeriodEnd: safeEnd,
      createdAt: serverTimestamp(),
    });

    const profileFields = {
      displayName: (fbUser.displayName || 'KLYRO User').slice(0, 120),
      photoURL: (fbUser.photoURL || '').slice(0, 500),
      preferredModelId: (params.preferredModelId || 'klyro-2-flash').slice(0, 64),
      planTier: params.planTier,
      subscriptionStatus: params.status,
      billingCycle: params.billingCycle,
      paymentProvider: params.paymentProvider,
      amountCents: Math.max(0, Math.round(params.amountCents)),
      paymentMethodLast4: safeLast4,
      transactionId: subId,
      currentPeriodStart: safeStart,
      currentPeriodEnd: safeEnd,
      updatedAt: serverTimestamp(),
    };

    if (!existingUser.exists()) {
      batch.set(userRef, {
        uid,
        email,
        ...profileFields,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.update(userRef, profileFields);
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncUserProfileToFirestore(params: {
  planTier: 'free' | 'pro' | 'ultra';
  preferredModelId: string;
}) {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const uid = sanitizeId(fbUser.uid);
  const path = `users/${uid}`;
  const ref = doc(firestore, 'users', uid);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName: (fbUser.displayName || 'KLYRO User').slice(0, 120),
        email: (fbUser.email || '').slice(0, 200),
        photoURL: (fbUser.photoURL || '').slice(0, 500),
        planTier: 'free',
        subscriptionStatus: 'active',
        paymentProvider: 'free_tier',
        amountCents: 0,
        preferredModelId: params.preferredModelId.slice(0, 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      // Never touch subscription fields during routine profile sync
      await updateDoc(ref, {
        displayName: (fbUser.displayName || 'KLYRO User').slice(0, 120),
        photoURL: (fbUser.photoURL || '').slice(0, 500),
        preferredModelId: params.preferredModelId.slice(0, 64),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveConversationToFirestore(conv: {
  id: string;
  title: string;
  modelId: string;
}) {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const convId = sanitizeId(conv.id);
  const ownerId = sanitizeId(fbUser.uid);
  const path = `conversations/${convId}`;
  const ref = doc(firestore, 'conversations', convId);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        id: convId,
        ownerId,
        title: (conv.title || 'New Conversation').slice(0, 160),
        modelId: (conv.modelId || 'klyro-flash').slice(0, 64),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        title: (conv.title || 'New Conversation').slice(0, 160),
        modelId: (conv.modelId || 'klyro-flash').slice(0, 64),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMessageToFirestore(
  convId: string,
  msg: { id: string; role: 'user' | 'assistant' | 'system'; content: string; modelUsed?: string }
) {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const safeConvId = sanitizeId(convId);
  const safeMsgId = sanitizeId(msg.id);
  const ownerId = sanitizeId(fbUser.uid);
  const path = `conversations/${safeConvId}/messages/${safeMsgId}`;

  try {
    await setDoc(doc(firestore, 'conversations', safeConvId, 'messages', safeMsgId), {
      id: safeMsgId,
      ownerId,
      role: msg.role,
      content: (msg.content || '').slice(0, 40000),
      modelUsed: (msg.modelUsed || 'klyro-flash').slice(0, 64),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadConversationsFromFirestore(): Promise<any[]> {
  const fbUser = auth.currentUser;
  if (!fbUser) return [];

  const ownerId = sanitizeId(fbUser.uid);
  const path = 'conversations';
  try {
    const q = query(
      collection(firestore, path),
      where('ownerId', '==', ownerId),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteConversationFromFirestore(convId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;
  const safeConvId = sanitizeId(convId);
  const path = `conversations/${safeConvId}`;
  try {
    await deleteDoc(doc(firestore, 'conversations', safeConvId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
