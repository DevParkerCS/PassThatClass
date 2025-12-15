import axios from "axios";
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AuthState, ProfileResponse } from "./types";
import { AuthError, createClient, Session } from "@supabase/supabase-js";
import { useShallowMemo } from "../../hooks/useShallowMemo";
import { useNavigate } from "react-router-dom";

export const AuthContext = createContext<AuthState | null>(null);

export const useAuthContext = (): AuthState => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuthContext must be within DataProvider");
  }
  return ctx;
};

export type AuthProviderProps = {
  children: ReactNode;
};

const supabaseUrl = process.env.REACT_APP_SUPABASE_URL as string;
const supabaseAnonKey = process.env.REACT_APP_SUPABASE_ANON_KEY as string;

export type AuthMode = "loading" | "anon" | "recovery" | "authed";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// recovery persistence (only for password reset flow)
const RECOVERY_KEY = "ptc_recovery_at";
const RECOVERY_TTL_MS = 60 * 60 * 1000; // 1 hour

function getAuthLinkType(): string | null {
  // Supabase often uses URL hash for these params
  const s = `${window.location.search || ""}&${window.location.hash || ""}`;
  const match = s.match(/(?:^|[?#&])type=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : null; // "recovery", "signup", etc.
}

function setRecoveryFlag() {
  localStorage.setItem(RECOVERY_KEY, String(Date.now()));
}

function clearRecoveryFlag() {
  localStorage.removeItem(RECOVERY_KEY);
}

function hasValidRecoveryFlag() {
  const raw = localStorage.getItem(RECOVERY_KEY);
  if (!raw) return false;
  const t = Number(raw);
  if (!Number.isFinite(t)) return false;

  const ok = Date.now() - t <= RECOVERY_TTL_MS;
  if (!ok) localStorage.removeItem(RECOVERY_KEY);
  return ok;
}

function clearUrlHash() {
  if (window.location.hash) {
    window.history.replaceState(
      null,
      document.title,
      window.location.pathname + window.location.search
    );
  }
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const navigate = useNavigate();

  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true); // “global auth/profile busy”
  const [needsVerify, setNeedsVerify] = useState(false);
  const [authError, setAuthError] = useState<AuthError | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);

  const loadedProfile = useRef(false);
  const lastUserId = useRef<string | null>(null);

  const [bannerOpen, setBannerOpen] = useState(false);
  const [allowPasswordChange, setAllowPasswordChange] = useState(false);

  const authMode: AuthMode = useMemo(() => {
    if (loading) return "loading";
    if (!session) return "anon";
    if (allowPasswordChange) return "recovery";
    return "authed";
  }, [loading, session, allowPasswordChange]);

  const resetAuthState = () => {
    clearRecoveryFlag();
    setSession(null);
    setNeedsVerify(false);
    setAuthError(null);
    setProfile(null);
    loadedProfile.current = false;
    lastUserId.current = null;
    setBannerOpen(false);
    setAllowPasswordChange(false);
    setLoading(false);
  };

  // Keep banner in sync
  useEffect(() => {
    if (!profile) return;
    setBannerOpen(
      profile.generations_remaining_this_period <= 0 &&
        profile.plan.id === "free" &&
        authMode === "authed"
    );
  }, [profile, authMode]);

  // If we get “email not confirmed”, show verify UI
  useEffect(() => {
    if (authError?.code === "email_not_confirmed") setNeedsVerify(true);
  }, [authError]);

  const loadProfile = async (token?: string | null) => {
    const accessToken = token ?? session?.access_token ?? null;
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
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Load profile once when authed (not recovery)
  useEffect(() => {
    if (!loading && session && !allowPasswordChange && !loadedProfile.current) {
      loadProfile(session.access_token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, loading, allowPasswordChange]);

  const decrementGenerations = () => {
    setProfile((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        generations_remaining_this_period:
          prev.generations_remaining_this_period - 1,
      };
    });
  };

  const incrementGenerations = () => {
    setProfile((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        generations_remaining_this_period:
          prev.generations_remaining_this_period + 1,
      };
    });
  };

  const resendVerification = async (email: string) => {
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/email-confirmed`,
        },
      });

      if (error) setAuthError(error);
    } catch {
      setAuthError({ message: "Something went wrong. Try again." } as any);
    }
  };

  const handleSignup = async (email: string, password: string) => {
    if (loading) return;
    setLoading(true);
    setAuthError(null);

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/email-confirmed`,
      },
    });

    if (!error) setNeedsVerify(true);
    if (error) setAuthError(error);

    setLoading(false);
  };

  const handleLogin = async (email: string, password: string) => {
    if (loading) return;
    setLoading(true);
    setAuthError(null);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setAuthError(error);
      setLoading(false);
      return;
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

    setLoading(false);
  };

  const handleLogout = async () => {
    setLoading(true);
    setAuthError(null);

    const { error } = await supabase.auth.signOut();

    // Even if signOut errors (network, etc), clear local UI state so you don’t get “stuck authed”
    if (error) setAuthError(error);

    resetAuthState();
    // resetAuthState already sets loading false
  };

  const sendReset = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) setAuthError(error);
  };

  const resetPassword = async (newPassword: string) => {
    setLoading(true);
    setAuthError(null);

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setAuthError(error);
      setLoading(false);
      return;
    }

    clearRecoveryFlag();
    await supabase.auth.signOut();

    resetAuthState();
    navigate("/login", { replace: true });
  };

  // ✅ Source of truth for session + recovery mode
  useEffect(() => {
    // Initialize immediately so you don’t get stuck in loading if events are slow
    (async () => {
      const { data } = await supabase.auth.getSession();
      const initial = data.session ?? null;
      setSession(initial);

      // If user refreshed during recovery flow, allow it (via flag)
      const recoveryLater = !!initial && hasValidRecoveryFlag();
      if (recoveryLater) setAllowPasswordChange(true);

      // Track user changes for profile reload
      const uid = initial?.user?.id ?? null;
      lastUserId.current = uid;

      setLoading(false);
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === "SIGNED_OUT") {
        resetAuthState();
        return;
      }

      // If the user changes (or goes null), reset profile tracking
      const nextUserId = newSession?.user?.id ?? null;
      if (nextUserId !== lastUserId.current) {
        lastUserId.current = nextUserId;
        loadedProfile.current = false;
        setProfile(null);
      }

      setSession(newSession);

      const urlType = getAuthLinkType();

      // Only treat these as recovery:
      const recoveryNow =
        event === "PASSWORD_RECOVERY" || urlType === "recovery";

      const recoveryLater =
        event === "INITIAL_SESSION" && !!newSession && hasValidRecoveryFlag();

      const isRecovery = (!!newSession && recoveryNow) || recoveryLater;

      if (isRecovery) {
        if (recoveryNow) setRecoveryFlag();
        setAllowPasswordChange(true);

        // Don’t load profile during recovery
        loadedProfile.current = true;
        setProfile(null);

        clearUrlHash();
        return;
      }

      // Not recovery
      setAllowPasswordChange(false);
      clearRecoveryFlag();
      setNeedsVerify(false);
      clearUrlHash();
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const authMemo: AuthState = useShallowMemo({
    handleLogin,
    handleSignup,
    handleLogout,
    resendVerification,
    decrementGenerations,
    incrementGenerations,
    authMode,
    bannerOpen,
    setBannerOpen,
    session,
    needsVerify,
    profile,
    sendReset,
    resetPassword,
    allowPasswordChange,
    resetAuthState,
    authError,
    setAuthError,
  });

  return (
    <AuthContext.Provider value={authMemo}>{children}</AuthContext.Provider>
  );
};
