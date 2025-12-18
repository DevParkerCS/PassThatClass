import axios, { AxiosError } from "axios";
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
import {
  clearRecoveryFlag,
  clearUrlHash,
  getAuthLinkType,
  handleLoginUtil,
  handleLogoutUtil,
  handleSignupUtil,
  hasValidRecoveryFlag,
  loadProfile,
  resendVerificationUtil,
  resetPasswordUtil,
  sendResetUtil,
  setRecoveryFlag,
} from "./AuthUtils";
import { BillingError } from "../../classes/ErrorClasses";
import { useErrorContext } from "../ErrorContext/ErrorContext";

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
  const errorCtx = useErrorContext();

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

  // Load profile once when authed (not recovery)
  useEffect(() => {
    if (!session?.user?.id) return;
    if (allowPasswordChange) return;
    if (loadedProfile.current) return;

    (async () => {
      try {
        await loadProfile({ loadedProfile, session, setLoading, setProfile });
      } catch (e) {
        errorCtx.setError("Error loading profile");
      }
    })();
  }, [session?.user?.id, allowPasswordChange]);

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

  const handleSignup = async (email: string, password: string) =>
    await handleSignupUtil({
      email,
      loading,
      password,
      setAuthError,
      setLoading,
      setNeedsVerify,
    });

  const handleLogin = async (email: string, password: string) =>
    await handleLoginUtil({
      email,
      lastUserId,
      loadedProfile,
      loading,
      password,
      setAllowPasswordChange,
      setAuthError,
      setLoading,
      setNeedsVerify,
      setProfile,
      setSession,
    });

  const handleLogout = async () =>
    await handleLogoutUtil({ resetAuthState, setAuthError, setLoading });

  const resendVerification = async (email: string) =>
    await resendVerificationUtil({ email, setAuthError });

  const sendReset = async (email: string) => {
    try {
      const err = await sendResetUtil({ email, setAuthError });
      return err;
    } catch (e) {
      throw e;
    }
  };

  const resetPassword = async (newPassword: string) => {
    try {
      await resetPasswordUtil({
        newPassword,
        resetAuthState,
        setAuthError,
        setLoading,
      });
      navigate("/login", { replace: true });
    } catch (e) {
      throw e;
    }
  };

  const createStripeCheckout = async () => {
    try {
      const res = await axios.post(
        `${process.env.REACT_APP_BACKEND_API}/stripe/create-checkout-session`,
        {},
        {
          headers: { Authorization: `Bearer ${session?.access_token}` },
        }
      );
      const data = res.data;
      window.location.href = data.url;
    } catch (e) {
      const err = e as AxiosError;

      if (err.status === 401)
        throw new BillingError("NOT_SIGNED_IN", undefined, err.status);
      if (err.status === 409)
        throw new BillingError("EXISTING_PRO_PLAN", undefined, err.status);

      throw e;
    }
  };

  const createStripePortal = async () => {
    try {
      const res = await axios.post(
        `${process.env.REACT_APP_BACKEND_API}/stripe/portal`,
        {},
        {
          headers: { Authorization: `Bearer ${session?.access_token}` },
        }
      );
      const data = res.data;
      window.location.href = data.url;
    } catch (e) {
      const err = e as AxiosError;

      if (err.status === 401)
        throw new BillingError("NOT_SIGNED_IN", undefined, err.status);
      else
        throw new BillingError("ERROR_CREATING_SESSION", undefined, err.status);
    }
  };

  const deleteAccount = async () => {
    const {
      data: { session },
      error: sessionErr,
    } = await supabase.auth.getSession();

    if (sessionErr) throw new Error("ERROR_GETTING_SESSION");
    if (!session) throw new Error("NOT_SIGNED_IN");

    try {
      await axios.delete(`${process.env.REACT_APP_BACKEND_API}/user/account`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      // clean up local auth state
      await handleLogout();
    } catch (e) {
      const err = e as AxiosError<any>;
      const status = err.response?.status;

      if (status === 401) throw new Error("NOT_SIGNED_IN");
      throw new Error("ERROR_DELETING_ACCOUNT");
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const initial = data.session ?? null;
        setSession(initial);

        const recoveryLater = !!initial && hasValidRecoveryFlag();
        if (recoveryLater) setAllowPasswordChange(true);

        const uid = initial?.user?.id ?? null;
        lastUserId.current = uid;

        if (initial && !recoveryLater) {
          setLoading(true); // keep spinner up
          return;
        }

        // No session (or recovery): we're done loading
        setLoading(false);
      } catch (e) {
        errorCtx.setError("Error loading initial session");
      }
    })();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      if (event === "SIGNED_OUT") {
        resetAuthState();
        return;
      }

      const nextUserId = newSession?.user?.id ?? null;
      if (nextUserId !== lastUserId.current) {
        lastUserId.current = nextUserId;
        loadedProfile.current = false;
        setProfile(null);
      }

      setSession(newSession);

      const recoveryNow =
        event === "PASSWORD_RECOVERY" || getAuthLinkType() === "recovery";

      // recoveryLater = “we previously set a flag, and this session matches it”
      const recoveryLater =
        !!newSession &&
        (event === "INITIAL_SESSION" ||
          event === "SIGNED_IN" ||
          event === "TOKEN_REFRESHED") &&
        hasValidRecoveryFlag();

      const isRecovery = (!!newSession && recoveryNow) || recoveryLater;

      if (isRecovery) {
        if (recoveryNow) setRecoveryFlag();
        setAllowPasswordChange(true);
        loadedProfile.current = false;
        setProfile(null);
        clearUrlHash();
        setLoading(false);
        return;
      }

      // Not recovery
      setAllowPasswordChange(false);
      clearRecoveryFlag();
      setNeedsVerify(false);
      clearUrlHash();

      if (!newSession) {
        setLoading(false);
      } else if (isRecovery) {
        // already handled above, but safe
        setLoading(false);
      } else if (!loadedProfile.current) {
        setLoading(true); // profile fetch effect will flip it false
      } else {
        // session exists but profile already loaded (e.g., TOKEN_REFRESHED)
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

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
    createStripeCheckout,
    createStripePortal,
    deleteAccount,
  });

  return (
    <AuthContext.Provider value={authMemo}>{children}</AuthContext.Provider>
  );
};
