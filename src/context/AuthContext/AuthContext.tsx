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

  function base64UrlDecode(input: string) {
    const pad = "=".repeat((4 - (input.length % 4)) % 4);
    const base64 = (input + pad).replace(/-/g, "+").replace(/_/g, "/");
    return decodeURIComponent(
      Array.prototype.map
        .call(
          atob(base64),
          (c: string) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)
        )
        .join("")
    );
  }

  function isRecoveryFromToken(accessToken?: string | null) {
    if (!accessToken) return false;
    const parts = accessToken.split(".");
    if (parts.length < 2) return false;

    const payload = JSON.parse(base64UrlDecode(parts[1]));
    const amr = payload.amr as
      | Array<{ method: string; timestamp: number }>
      | undefined;

    console.log(amr);

    return Array.isArray(amr) && amr.some((x) => x?.method === "otp");
  }

  const resetAuthState = () => {
    setSession(null);
    setLoading(false);
    setNeedsVerify(false);
    setAuthError(null);
    setProfile(null);
    loadedProfile.current = false;
    setBannerOpen(false);
    setAllowPasswordChange(false);
  };

  const clearUrlHash = () => {
    // remove access_token/type=recovery from the URL so refresh doesn't keep re-triggering
    if (window.location.hash) {
      window.history.replaceState(
        null,
        document.title,
        window.location.pathname + window.location.search
      );
    }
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
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/email-confirmed`,
      },
    });

    if (error) {
      console.error("Error resending verification", error);
      throw new Error(error.message || "Error resending verification email");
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

    if (error) throw new Error("Error Occurred While Signing Up");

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
    setSession(data.session);
    setAllowPasswordChange(false);
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    resetAuthState();
  };

  const sendReset = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) console.error(error);
  };

  const resetPassword = async (newPassword: string) => {
    setLoading(true);

    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      setLoading(false);
      console.error(error.message || "Failed to update password");
      return;
    }

    await supabase.auth.signOut();

    resetAuthState();
    navigate("/login", { replace: true });

    setLoading(false);
  };

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      setLoading(true);
      console.log("Auth event:", event);

      const recovery = isRecoveryFromToken(newSession?.access_token);
      console.log(recovery);

      if (recovery) {
        setSession(newSession);
        setAllowPasswordChange(true);

        loadedProfile.current = true;
        setProfile(null);

        clearUrlHash();

        setLoading(false);
        return;
      }

      if (event === "SIGNED_OUT") {
        resetAuthState();
        setLoading(false);
        return;
      }

      setAllowPasswordChange(false);
      setSession(newSession);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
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
  });

  return (
    <AuthContext.Provider value={authMemo}>{children}</AuthContext.Provider>
  );
};
