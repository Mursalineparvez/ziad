import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '@/src/lib/firebase';
import { syncUserProfile } from '@/src/services/crmService';
import {
  DEMO_ACCOUNTS,
  DEMO_SANDBOX_WS_ID,
  getDemoState,
  resetDemoSandbox,
  subscribeDemoState,
  type DemoAccount,
} from '@/src/services/demoStore';
import type { UserProfile } from '@/src/types/crm';

const DEMO_ACCOUNT_STORAGE_KEY = 'kestrel_demo_account_id';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isDemoMode: boolean;
  demoAccounts: DemoAccount[];
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  signInAsDemoAccount: (accountId: string) => void;
  resetDemoData: () => void;
  sendResetEmail: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseProfile, setFirebaseProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [demoAccountId, setDemoAccountId] = useState<string | null>(() => {
    try {
      const saved = localStorage.getItem(DEMO_ACCOUNT_STORAGE_KEY);
      const legacyMap: Record<string, string> = {
        demo_elena_owner: 'demo_ziad_owner',
        demo_marcus_manager: 'demo_fahad_manager',
        demo_rafiq_manager: 'demo_fahad_manager',
        demo_priya_member: 'demo_masudur_member',
        demo_nusrat_member: 'demo_masudur_member',
        demo_taylor_viewer: 'demo_tahmid_viewer',
      };
      if (saved && legacyMap[saved]) {
        localStorage.setItem(DEMO_ACCOUNT_STORAGE_KEY, legacyMap[saved]);
        return legacyMap[saved];
      }
      return saved;
    } catch {
      return null;
    }
  });
  const [demoVersion, setDemoVersion] = useState(0);

  useEffect(() => {
    if (firebaseUser || !demoAccountId) return;
    return subscribeDemoState(() => setDemoVersion((v) => v + 1));
  }, [firebaseUser, demoAccountId]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        setDemoAccountId(null);
        try {
          localStorage.removeItem(DEMO_ACCOUNT_STORAGE_KEY);
        } catch {
          // Ignore storage error
        }
        try {
          const synced = await syncUserProfile({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
            photoURL: fbUser.photoURL || undefined,
          });
          setFirebaseProfile(synced);
        } catch (err) {
          console.error('Failed to sync profile:', err);
        }
      } else {
        setFirebaseProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const activeDemoAccount = useMemo(() => {
    if (firebaseUser || !demoAccountId) return null;
    return DEMO_ACCOUNTS.find((a) => a.uid === demoAccountId) || null;
  }, [firebaseUser, demoAccountId]);

  const isDemoMode = Boolean(!firebaseUser && activeDemoAccount);

  const user = useMemo<User | null>(() => {
    if (firebaseUser) return firebaseUser;
    if (activeDemoAccount) {
      return {
        uid: activeDemoAccount.uid,
        email: activeDemoAccount.email,
        displayName: activeDemoAccount.displayName,
        photoURL: activeDemoAccount.photoURL || null,
        emailVerified: true,
      } as unknown as User;
    }
    return null;
  }, [firebaseUser, activeDemoAccount]);

  const profile = useMemo<UserProfile | null>(() => {
    if (firebaseUser) return firebaseProfile;
    if (activeDemoAccount) {
      const override = getDemoState().userOverrides[activeDemoAccount.uid];
      return {
        uid: activeDemoAccount.uid,
        displayName: override?.displayName || activeDemoAccount.displayName,
        photoURL: override?.photoURL ?? activeDemoAccount.photoURL,
        jobTitle: override?.jobTitle || activeDemoAccount.jobTitle,
        defaultWorkspaceId: DEMO_SANDBOX_WS_ID,
      };
    }
    return null;
  }, [firebaseUser, firebaseProfile, activeDemoAccount, demoVersion]);

  const signInWithGoogle = async () => {
    setDemoAccountId(null);
    try {
      localStorage.removeItem(DEMO_ACCOUNT_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    await signInWithPopup(auth, googleProvider);
  };

  const signInWithEmail = async (email: string, password: string) => {
    setDemoAccountId(null);
    try {
      localStorage.removeItem(DEMO_ACCOUNT_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerWithEmail = async (name: string, email: string, password: string) => {
    setDemoAccountId(null);
    try {
      localStorage.removeItem(DEMO_ACCOUNT_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    await sendEmailVerification(cred.user);
    await syncUserProfile({
      uid: cred.user.uid,
      email: cred.user.email || email.trim(),
      displayName: name.trim(),
    });
  };

  const signInAsDemoAccount = (accountId: string) => {
    const valid = DEMO_ACCOUNTS.find((a) => a.uid === accountId);
    if (!valid) return;
    setDemoAccountId(valid.uid);
    try {
      localStorage.setItem(DEMO_ACCOUNT_STORAGE_KEY, valid.uid);
    } catch {
      // Ignore storage error
    }
  };

  const resetDemoData = () => {
    resetDemoSandbox();
  };

  const sendResetEmail = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerification = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const refreshUser = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setFirebaseUser(auth.currentUser);
    return auth.currentUser.emailVerified;
  };

  const logout = async () => {
    if (isDemoMode) {
      setDemoAccountId(null);
      try {
        localStorage.removeItem(DEMO_ACCOUNT_STORAGE_KEY);
      } catch {
        // Ignore storage error
      }
      return;
    }
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isDemoMode,
        demoAccounts: DEMO_ACCOUNTS,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        signInAsDemoAccount,
        resetDemoData,
        sendResetEmail,
        resendVerification,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
