import { AuthError, Session } from "@supabase/supabase-js";
import { Dispatch, SetStateAction } from "react";
import { AuthMode } from "./AuthContext";

export type AuthState = {
  handleLogin: (email: string, password: string) => Promise<void>;
  handleSignup: (email: string, password: string) => Promise<void>;
  handleLogout: () => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  decrementGenerations: () => void;
  incrementGenerations: () => void;
  setBannerOpen: Dispatch<SetStateAction<boolean>>;
  resetAuthState: () => void;
  resetPassword: (newPassword: string) => Promise<void>;
  allowPasswordChange: boolean;
  session: Session | null;
  authMode: AuthMode;
  bannerOpen: boolean;
  needsVerify: boolean;
  profile: ProfileResponse | null;
  sendReset: (email: string) => Promise<AuthError | null>;
  authError: AuthError | null;
  setAuthError: Dispatch<SetStateAction<AuthError | null>>;
  createStripeCheckout: () => Promise<void>;
  createStripePortal: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

export type SubscriptionStatus = "none" | "active" | "past_due" | "canceled";

export interface Plan {
  id: "free" | "pro";
  name: string;
  monthly_generation_limit: number;
  price_cents: number;
  image_limit: number;
  char_limit: number;
  class_limit: number | null;
}

export interface ProfileResponse {
  plan_id: string;
  subscription_status: SubscriptionStatus;
  lifetime_generations: number;

  current_period_start: string | null;
  current_period_end: string | null;

  generations_used_this_period: number;
  generations_remaining_this_period: number;

  plan: Plan;
}

export type BillingErrorCode =
  | "NOT_SIGNED_IN"
  | "EXISTING_PRO_PLAN"
  | "ERROR_CREATING_SESSION";
