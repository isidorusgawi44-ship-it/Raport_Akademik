import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreErrors';
import { TeacherInvite, TeacherProfile, UserRole } from '../types/academic';

const BOOTSTRAPPED_ADMIN_EMAIL = 'ammaaryes51@gmail.com';

export interface AuthSessionState {
  authReady: boolean;
  user: User | null;
  role: UserRole;
  teacherProfile: TeacherProfile | null;
  authError: string | null;
  signIn: () => Promise<void>;
  logOut: () => Promise<void>;
  refreshRole: () => Promise<void>;
}

export function useAuthSession(): AuthSessionState {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole>('pending');
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(
    null,
  );
  const [authError, setAuthError] = useState<string | null>(null);

  const resolveUserRole = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setRole('pending');
      setTeacherProfile(null);
      return;
    }

    const emailLower = (currentUser.email || '').toLowerCase();
    const isVerified = currentUser.emailVerified;

    if (isVerified && emailLower === BOOTSTRAPPED_ADMIN_EMAIL) {
      setRole('admin');
      setTeacherProfile({
        uid: currentUser.uid,
        email: emailLower,
        name: currentUser.displayName || 'Administrator Sekolah',
        role: 'admin',
        nip: '',
      });
      return;
    }

    try {
      const adminSnap = await getDoc(doc(db, 'admins', currentUser.uid));
      if (adminSnap.exists()) {
        const data = adminSnap.data();
        setRole('admin');
        setTeacherProfile({
          uid: currentUser.uid,
          email: emailLower,
          name: (data.name as string) || currentUser.displayName || 'Admin',
          role: 'admin',
          nip: '',
        });
        return;
      }
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.GET,
        `admins/${currentUser.uid}`,
      );
    }

    try {
      const teacherRef = doc(db, 'teachers', currentUser.uid);
      const teacherSnap = await getDoc(teacherRef);
      if (teacherSnap.exists()) {
        const profile = teacherSnap.data() as TeacherProfile;
        setRole(profile.role);
        setTeacherProfile(profile);
        return;
      }

      if (isVerified && emailLower) {
        const inviteSnap = await getDoc(doc(db, 'teacher_invites', emailLower));
        if (inviteSnap.exists()) {
          const invite = inviteSnap.data() as TeacherInvite;
          const newProfile = {
            uid: currentUser.uid,
            email: emailLower,
            name: invite.name || currentUser.displayName || 'Guru',
            role: invite.role,
            nip: invite.nip || '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(teacherRef, newProfile);
          setRole(invite.role);
          setTeacherProfile({
            uid: currentUser.uid,
            email: emailLower,
            name: newProfile.name,
            role: invite.role,
            nip: newProfile.nip,
          });
          return;
        }
      }

      setRole('pending');
      setTeacherProfile(null);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.GET,
        `teachers/${currentUser.uid}`,
      );
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      try {
        await resolveUserRole(nextUser);
      } catch (err) {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Gagal memverifikasi hak akses akun.',
        );
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, [resolveUserRole]);

  const signIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : 'Login dengan Google dibatalkan atau gagal.',
      );
    }
  }, []);

  const logOut = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const refreshRole = useCallback(async () => {
    if (auth.currentUser) {
      await resolveUserRole(auth.currentUser);
    }
  }, [resolveUserRole]);

  return {
    authReady,
    user,
    role,
    teacherProfile,
    authError,
    signIn,
    logOut,
    refreshRole,
  };
}
