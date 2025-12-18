import { AuthError, Session } from "@supabase/supabase-js";
import { Dispatch, RefObject, SetStateAction } from "react";
import { ProfileResponse } from "./types";
import axios from "axios";
import { supabase } from "./AuthContext";
import { useNavigate } from "react-router-dom";

type LoadProfileParams = {
  session: Session;
  setLoading: Dispatch<SetStateAction<boolean>>;
  loadedProfile: RefObject<boolean>;
  setProfile: Dispatch<SetStateAction<ProfileResponse | null>>;
};

export const loadProfile = async ({
  loadedProfile,
  session,
  setLoading,
  setProfile,
}: LoadProfileParams) => {
  const accessToken = session?.access_token;
  if (!accessToken) return;

  setLoading(true);
  loadedProfile.current = true;

  try {
    const res = await axios.get(
      `${process.env.REACT_APP_BACKEND_API}/user/profile`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    const data: ProfileResponse = res.data;
    setProfile(data);
  } catch (e) {
    loadedProfile.current = false;
    throw e;
  } finally {
    setLoading(false);
  }
};

type ResendVerificationUtilParams = {
  setAuthError: Dispatch<SetStateAction<AuthError | null>>;
  email: string;
};

export const resendVerificationUtil = async ({
  email,
  setAuthError,
}: ResendVerificationUtilParams) => {
  try {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/email-confirmed`,
      },
    });

    if (error) {
      setAuthError(error);
      throw error;
    }
  } catch (e) {
    setAuthError({ message: "Something went wrong. Try again." } as any);
    throw e;
  }
};

type HandleSignupUtilParams = {
  loading: boolean;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setAuthError: Dispatch<SetStateAction<AuthError | null>>;
  setNeedsVerify: Dispatch<SetStateAction<boolean>>;
  email: string;
  password: string;
};

export const handleSignupUtil = async ({
  email,
  loading,
  password,
  setAuthError,
  setLoading,
  setNeedsVerify,
}: HandleSignupUtilParams) => {
  if (loading) return;
  setLoading(true);
  setAuthError(null);
  try {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/email-confirmed`,
      },
    });

    if (!error) setNeedsVerify(true);
    if (error) {
      setAuthError(error);
      throw error;
    }
  } catch (e) {
    setAuthError({ message: "Error signing up" } as any);
  } finally {
    setLoading(false);
  }
};

type HandleLoginUtilParams = {
  loading: boolean;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setAuthError: Dispatch<SetStateAction<AuthError | null>>;
  setNeedsVerify: Dispatch<SetStateAction<boolean>>;
  email: string;
  password: string;
  setAllowPasswordChange: Dispatch<SetStateAction<boolean>>;
  setSession: Dispatch<SetStateAction<Session | null>>;
  loadedProfile: RefObject<boolean>;
  setProfile: Dispatch<SetStateAction<ProfileResponse | null>>;
  lastUserId: RefObject<string | null>;
};

export const handleLoginUtil = async ({
  email,
  loading,
  password,
  setAuthError,
  setLoading,
  setNeedsVerify,
  setAllowPasswordChange,
  setSession,
  loadedProfile,
  setProfile,
  lastUserId,
}: HandleLoginUtilParams) => {
  if (loading) return;
  setLoading(true);
  setAuthError(null);

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setAuthError(error);
      setLoading(false);
      throw error;
    }

    // Successful login: clear any stale “verify” UI + recovery state
    setNeedsVerify(false);
    clearRecoveryFlag();
    setAllowPasswordChange(false);

    // Set session immediately (onAuthStateChange will also fire; this keeps UI snappy)
    setSession(data.session);

    // Reset profile tracking so we refetch for this user
    const nextUserId = data.session?.user?.id ?? null;
    if (nextUserId !== lastUserId.current) {
      lastUserId.current = nextUserId;
      loadedProfile.current = false;
      setProfile(null);
    }
  } catch (e) {
    throw e;
    setLoading(false);
  }
};

type HandleLogoutParams = {
  setLoading: Dispatch<SetStateAction<boolean>>;
  setAuthError: Dispatch<SetStateAction<AuthError | null>>;
  resetAuthState: () => void;
};

export const handleLogoutUtil = async ({
  resetAuthState,
  setAuthError,
  setLoading,
}: HandleLogoutParams) => {
  setLoading(true);
  setAuthError(null);

  const { error } = await supabase.auth.signOut();

  // Even if signOut errors (network, etc), clear local UI state so you don’t get “stuck authed”
  if (error) {
    setAuthError(error);
    resetAuthState();
    throw error;
  }

  resetAuthState();
};

type SendRestParams = {
  email: string;
  setAuthError: Dispatch<SetStateAction<AuthError | null>>;
};

export const sendResetUtil = async ({
  email,
  setAuthError,
}: SendRestParams) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });

  if (error) {
    setAuthError(error);
    throw error;
  }

  return error;
};

type ResetPasswordParams = {
  newPassword: string;
  setLoading: Dispatch<SetStateAction<boolean>>;
  setAuthError: Dispatch<SetStateAction<AuthError | null>>;
  resetAuthState: () => void;
};

export const resetPasswordUtil = async ({
  newPassword,
  resetAuthState,
  setAuthError,
  setLoading,
}: ResetPasswordParams) => {
  setLoading(true);
  setAuthError(null);

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    setAuthError(error);
    setLoading(false);
    return;
  }

  clearRecoveryFlag();
  try {
    await supabase.auth.signOut();
  } catch (e) {
    throw e;
  }

  resetAuthState();
};

/*
 *       Functions For Recovery mode
 */

// recovery persistence (only for password reset flow)
const RECOVERY_KEY = "ptc_recovery_at";
const RECOVERY_TTL_MS = 60 * 60 * 1000; // 1 hour

export function getAuthLinkType(): string | null {
  // Supabase often uses URL hash for these params
  const s = `${window.location.search || ""}&${window.location.hash || ""}`;
  const match = s.match(/(?:^|[?#&])type=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : null; // "recovery", "signup", etc.
}

export function setRecoveryFlag() {
  localStorage.setItem(RECOVERY_KEY, String(Date.now()));
}

export function clearRecoveryFlag() {
  localStorage.removeItem(RECOVERY_KEY);
}

export function hasValidRecoveryFlag() {
  const raw = localStorage.getItem(RECOVERY_KEY);
  if (!raw) return false;
  const t = Number(raw);
  if (!Number.isFinite(t)) return false;

  const ok = Date.now() - t <= RECOVERY_TTL_MS;
  if (!ok) localStorage.removeItem(RECOVERY_KEY);
  return ok;
}

export function clearUrlHash() {
  if (window.location.hash) {
    window.history.replaceState(
      null,
      document.title,
      window.location.pathname + window.location.search
    );
  }
}
