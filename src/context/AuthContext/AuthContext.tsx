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
const RECOVERY_KEY = "ptc_recovery_at";
const RECOVERY_TTL_MS = 60 * 60 * 1000;

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const navigate = useNavigate();

  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [authError, setAuthError] = useState<AuthError | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const loadedProfile = useRef(false);
  const [bannerOpen, setBannerOpen] = useState(false);
  const [allowPasswordChange, setAllowPasswordChange] = useState(false);
  const authMode: AuthMode = useMemo(() => {
    if (loading) return "loading";
    if (!session) return "anon";
    if (allowPasswordChange) return "recovery";
    return "authed";
  }, [loading, session, allowPasswordChange]);

  const RECOVERY_KEY = "ptc_recovery_at";
  const RECOVERY_TTL_MS = 60 * 60 * 1000; // 1 hour

  const getAuthLinkType = (): string | null => {
    // Supabase often uses URL hash for these params
    const s = `${window.location.search || ""}&${window.location.hash || ""}`;
    const match = s.match(/(?:^|[?#&])type=([^&]+)/);
    return match ? decodeURIComponent(match[1]) : null; // e.g. "recovery", "signup", "magiclink"
  };

  const setRecoveryFlag = () => {
    localStorage.setItem(RECOVERY_KEY, String(Date.now()));
  };

  const clearRecoveryFlag = () => {
    localStorage.removeItem(RECOVERY_KEY);
  };

  const hasValidRecoveryFlag = () => {
    const raw = localStorage.getItem(RECOVERY_KEY);
    if (!raw) return false;
    const t = Number(raw);
    if (!Number.isFinite(t)) return false;

    const ok = Date.now() - t <= RECOVERY_TTL_MS;
    if (!ok) localStorage.removeItem(RECOVERY_KEY);
    return ok;
  };

  const clearUrlHash = () => {
    if (window.location.hash) {
      window.history.replaceState(
        null,
        document.title,
        window.location.pathname + window.location.search
      );
    }
  };

  const resetAuthState = () => {
    clearRecoveryFlag();
    setSession(null);
    setLoading(false);
    setNeedsVerify(false);
    setAuthError(null);
    setProfile(null);
    loadedProfile.current = false;
    setBannerOpen(false);
    setAllowPasswordChange(false);
  };

  useEffect(() => {
    if (!profile) return;

    setBannerOpen(
      profile.generations_remaining_this_period <= 0 &&
        profile.plan.id === "free" &&
        authMode === "authed"
    );
  }, [profile, authMode]);

  useEffect(() => {
    if (authError === undefined) return;
    if (authError?.code === "email_not_confirmed") setNeedsVerify(true);
  }, [authError]);

  useEffect(() => {
    if (!loading && session && !allowPasswordChange && !loadedProfile.current) {
      loadProfile();
    }
  }, [session, loading, allowPasswordChange]);

  const loadProfile = async () => {
    setLoading(true);
    loadedProfile.current = true;

    try {
      const res = await axios.get(
        `${process.env.REACT_APP_BACKEND_API}/user/profile`,
        {
          headers: {
            Authorization: session?.access_token
              ? `Bearer ${session.access_token}`
              : "",
          },
        }
      );

      const data: ProfileResponse = res.data;
      setProfile(data);
      setLoading(false);
    } catch (e) {
      loadedProfile.current = false;
      console.error(e);
      setLoading(false);
    }
  };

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

      if (error) {
        setAuthError(error);
        return;
      }
    } catch (e) {
      setAuthError({ message: "Something went wrong. Try again." } as any);
    }
  };

  const handleSignup = async (email: string, password: string) => {
    if (loading) return;
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/email-confirmed`,
      },
    });

    if (!error) setNeedsVerify(true);
    setAuthError(error);

    if (error) {
      setAuthError(error);
    }

    setLoading(false);
  };

  const handleLogin = async (email: string, password: string) => {
    if (loading) return;
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setAuthError(error);
    setAllowPasswordChange(false);

    if (!error) {
      clearRecoveryFlag();
      setAllowPasswordChange(false);
      setSession(data.session);
    }

    setLoading(false);
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setAuthError(error);
    } else {
      resetAuthState();
    }
  };

  const sendReset = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) setAuthError(error);
  };

  const resetPassword = async (newPassword: string) => {
    setLoading(true);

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
    setLoading(false);
  };

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      setLoading(true);

      if (event === "SIGNED_OUT") {
        resetAuthState();
        return;
      }

      const urlType = getAuthLinkType();

      // Only treat "recovery" as recovery.
      const recoveryNow =
        event === "PASSWORD_RECOVERY" || urlType === "recovery";

      // After refresh, Supabase may only emit INITIAL_SESSION
      const recoveryLater =
        event === "INITIAL_SESSION" && !!newSession && hasValidRecoveryFlag();

      const isRecovery = (!!newSession && recoveryNow) || recoveryLater;

      setSession(newSession);

      if (isRecovery) {
        // persist flag only when we *know* it's recovery from URL/event
        if (recoveryNow) setRecoveryFlag();

        setAllowPasswordChange(true);
        loadedProfile.current = true;
        setProfile(null);
        clearUrlHash();
        setLoading(false);
        return;
      }

      // Not recovery:
      setAllowPasswordChange(false);

      // If we’re here via signup confirmation or normal session, remove hash
      clearUrlHash();

      setLoading(false);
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
