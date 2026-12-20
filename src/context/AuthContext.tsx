import React, { createContext, useContext, useEffect, useState } from 'react';
import { ApiClient, UserSession } from '../lib/api.ts';
import {
  subscribeFirebaseAuth,
  signInWithGooglePopup,
  signOutFirebase,
  syncUserProfileToFirestore,
  loadSubscriptionFromFirestore,
  saveSubscriptionToFirestore,
} from '../lib/firebase.ts';

interface AuthContextType {
  user: UserSession['user'] | null;
  profile: UserSession['profile'] | null;
  subscription: UserSession['subscription'] | null;
  isAdmin: boolean;
  loading: boolean;
  authReady: boolean;
  login: (email: string, pass: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (email: string, pass: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  upgradePlan: (
    plan: 'free' | 'pro' | 'ultra',
    cycle?: 'monthly' | 'yearly',
    details?: {
      payment_method?: 'google_pay' | 'card_checkout' | 'admin_free';
      google_pay_token?: string;
      card_last4?: string;
    }
  ) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession['user'] | null>(null);
  const [profile, setProfile] = useState<UserSession['profile'] | null>(null);
  const [subscription, setSubscription] = useState<UserSession['subscription'] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authReady, setAuthReady] = useState<boolean>(false);

  const refreshUser = async () => {
    try {
      const data = await ApiClient.getMe();
      setUser(data.user);
      setProfile(data.profile);
      setSubscription(data.subscription);
    } catch {
      setUser(null);
      setProfile(null);
      setSubscription(null);
      ApiClient.clearToken();
    } finally {
      setLoading(false);
    }
  };

  const isAdmin =
    user?.role === 'admin' || user?.email?.toLowerCase() === 'amalknath35@gmail.com';

  const restoreSubscriptionFromGmail = async (
    serverSub: UserSession['subscription'] | null
  ) => {
    try {
      const saved = await loadSubscriptionFromFirestore();
      if (saved && saved.planTier !== 'free' && saved.subscriptionStatus === 'active') {
        const res = await ApiClient.syncSubscriptionFromGmail({
          plan_tier: saved.planTier,
          billing_cycle: saved.billingCycle,
          status: saved.subscriptionStatus,
          payment_provider: saved.paymentProvider,
          amount_cents: saved.amountCents,
          payment_method_last4: saved.paymentMethodLast4,
          current_period_start: saved.currentPeriodStart,
          current_period_end: saved.currentPeriodEnd,
        });
        if (res.synced && res.subscription) {
          setSubscription(res.subscription);
          return res.subscription;
        }
      }
    } catch (err) {
      console.error('Gmail subscription restore notice:', err);
    }
    return serverSub;
  };

  useEffect(() => {
    let activeFbUser: any = null;

    const syncFromFirebase = async (fbUser: any) => {
      if (!fbUser || !fbUser.email || !fbUser.emailVerified) return false;
      try {
        const idToken = await fbUser.getIdToken();
        const data = await ApiClient.loginWithFirebaseGoogle(idToken);
        setUser(data.user);
        setProfile(data.profile);
        setSubscription(data.subscription);
        await syncUserProfileToFirestore({
          planTier: data.subscription?.plan_tier || 'free',
          preferredModelId: data.profile?.preferred_model_id || 'klyro-2-flash',
        }).catch(() => {});
        await restoreSubscriptionFromGmail(data.subscription);
        return true;
      } catch (err) {
        console.error('Firebase session sync failed:', err);
        return false;
      }
    };

    const token = localStorage.getItem('klyro_token');
    if (token) {
      ApiClient.getMe()
        .then((data) => {
          setUser(data.user);
          setProfile(data.profile);
          setSubscription(data.subscription);
        })
        .catch(async () => {
          ApiClient.clearToken();
          const synced = await syncFromFirebase(activeFbUser);
          if (!synced) {
            setUser(null);
            setProfile(null);
            setSubscription(null);
          }
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }

    const unsubscribe = subscribeFirebaseAuth(async (fbUser) => {
      activeFbUser = fbUser;
      setAuthReady(true);
      if (fbUser && fbUser.email && fbUser.emailVerified) {
        const existingToken = localStorage.getItem('klyro_token');
        if (!existingToken) {
          await syncFromFirebase(fbUser);
          setLoading(false);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, pass: string) => {
    const data = await ApiClient.login(email, pass);
    setUser(data.user);
    setProfile(data.profile);
    setSubscription(data.subscription);
  };

  const loginWithGoogle = async () => {
    const fbUser = await signInWithGooglePopup();
    const idToken = await fbUser.getIdToken();
    const data = await ApiClient.loginWithFirebaseGoogle(idToken);
    setUser(data.user);
    setProfile(data.profile);
    setSubscription(data.subscription);
    await syncUserProfileToFirestore({
      planTier: data.subscription?.plan_tier || 'free',
      preferredModelId: data.profile?.preferred_model_id || 'klyro-2-flash',
    }).catch((err) => {
      console.error('Firestore profile sync notice:', err);
    });
    await restoreSubscriptionFromGmail(data.subscription);
  };

  const register = async (email: string, pass: string, name?: string) => {
    const data = await ApiClient.register(email, pass, name);
    setUser(data.user);
    setProfile(data.profile);
    setSubscription(data.subscription);
  };

  const logout = async () => {
    await ApiClient.logout().catch(() => {});
    await signOutFirebase().catch(() => {});
    setUser(null);
    setProfile(null);
    setSubscription(null);
  };

  const upgradePlan = async (
    plan: 'free' | 'pro' | 'ultra',
    cycle: 'monthly' | 'yearly' = 'monthly',
    details?: {
      payment_method?: 'google_pay' | 'card_checkout' | 'admin_free';
      google_pay_token?: string;
      card_last4?: string;
    }
  ) => {
    const res = await ApiClient.upgradePlan(plan, cycle, details);
    if (res.subscription) {
      setSubscription(res.subscription);
    }

    // Persist active subscription & immutable receipt to signed-in Gmail (Firestore)
    const pay = res.payment;
    const sub = res.subscription;
    const provider =
      pay?.payment_provider === 'admin_free' ||
      pay?.payment_provider === 'google_pay' ||
      pay?.payment_provider === 'card_checkout'
        ? pay.payment_provider
        : 'free_tier';

    await saveSubscriptionToFirestore({
      planTier: plan,
      billingCycle: cycle,
      status: 'active',
      paymentProvider: provider,
      amountCents: Number(pay?.amount_cents ?? 0),
      currency: pay?.currency || 'USD',
      paymentMethodLast4: sub?.payment_method_last4 || details?.card_last4 || '',
      transactionId: pay?.transaction_id || `sub_${Date.now()}`,
      currentPeriodStart: sub?.current_period_start || new Date().toISOString(),
      currentPeriodEnd:
        sub?.current_period_end ||
        new Date(Date.now() + (cycle === 'yearly' ? 365 : 30) * 86400000).toISOString(),
      preferredModelId: profile?.preferred_model_id || 'klyro-2-flash',
    }).catch((err) => {
      console.error('Firestore subscription save notice:', err);
    });

    await refreshUser();
    return res;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        subscription,
        isAdmin,
        loading,
        authReady,
        login,
        loginWithGoogle,
        register,
        logout,
        refreshUser,
        upgradePlan,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
};
