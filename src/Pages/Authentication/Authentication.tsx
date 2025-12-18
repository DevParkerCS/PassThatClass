import { Dispatch, SetStateAction, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";

import styles from "./Authentication.module.scss";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import { useErrorContext } from "../../context/ErrorContext/ErrorContext";

export const Authentication = () => {
  const [loggingIn, setLoggingIn] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [searchParams] = useSearchParams();
  const upgrade = searchParams.get("upgrade");

  const auth = useAuthContext();
  const nav = useNavigate();

  useEffect(() => {
    if (!auth.authError) {
      setError("");
      return;
    }

    const code = auth.authError?.code;
    if (code === "invalid_credentials") setError("Invalid email or password.");
    else if (code === "over_request_rate_limit")
      setError("Too many attempts. Try again later.");
    else if (code === "email_not_confirmed") setError("");
    else if (code === "over_email_send_rate_limit")
      setError("Too many emails sent. Try again later.");
    else setError("Something went wrong. Please try again.");
  }, [auth.authError]);

  useEffect(() => {
    document.title = `${loggingIn ? "Log in" : "Sign up"} - PassThatClass`;
  }, [loggingIn]);

  useEffect(() => {
    if (auth.authMode !== "loading" && auth.authMode === "authed") {
      upgrade ? nav("/account") : nav("/dashboard");
    }
  }, [auth.authMode, upgrade, nav]);

  useEffect(() => {
    if (!error && !auth.authError) return;

    const id = window.setTimeout(() => {
      auth.setAuthError(null);
      setError("");
    }, 3000);

    return () => window.clearTimeout(id);
  }, [error, auth]);

  const header = useMemo(() => {
    if (auth.needsVerify) {
      return {
        title: "Verify your email",
        subtitle: (
          <>
            We sent a verification link to{" "}
            <span className={styles.emailTxt}>{email || "your email"}</span>.
            <br />
            Open it to finish creating your account.
          </>
        ),
      };
    }

    return loggingIn
      ? {
          title: "Log in",
          subtitle: "Welcome back — let’s pass that class.",
        }
      : {
          title: "Create your account",
          subtitle: "New here? We’ll help you pass that class.",
        };
  }, [auth.needsVerify, email, loggingIn]);

  return (
    <div className={styles.page}>
      <div
        className={`${styles.authCard} ${
          auth.authMode === "loading" ? styles.loading : ""
        }`}
      >
        {error && (
          <div className={styles.alertError} role="alert" aria-live="polite">
            {error}
          </div>
        )}

        <div className={styles.header}>
          <h1 className={styles.title}>{header.title}</h1>
          <p className={styles.subtitle}>{header.subtitle}</p>
        </div>

        {auth.needsVerify ? (
          <ConfirmEmail email={email} />
        ) : (
          <AuthForm
            loggingIn={loggingIn}
            setLoggingIn={setLoggingIn}
            email={email}
            password={password}
            setEmail={setEmail}
            setPassword={setPassword}
            setError={setError}
          />
        )}
      </div>
    </div>
  );
};

type ConfirmEmailProps = {
  email: string;
};

const COOLDOWN_SECONDS = 60;
const COOLDOWN_KEY = "ptc_resend_email_cooldown_until";
const formatCooldown = (s: number) => `${s}s`;

export const ConfirmEmail = ({ email }: ConfirmEmailProps) => {
  const auth = useAuthContext();
  const nav = useNavigate();
  const errorCtx = useErrorContext();

  const [sending, setSending] = useState(false);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const [justSent, setJustSent] = useState(false);

  const disabled = sending || cooldownLeft > 0;

  const buttonLabel = useMemo(() => {
    if (sending) return "Sending…";
    if (cooldownLeft > 0)
      return `Resend email (${formatCooldown(cooldownLeft)})`;
    return "Resend email";
  }, [sending, cooldownLeft]);

  const startCooldown = () => {
    const until = Date.now() + COOLDOWN_SECONDS * 1000;
    localStorage.setItem(COOLDOWN_KEY, String(until));
    setCooldownLeft(COOLDOWN_SECONDS);
  };

  useEffect(() => {
    const raw = localStorage.getItem(COOLDOWN_KEY);
    if (!raw) return;

    const until = Number(raw);
    if (!Number.isFinite(until)) return;

    const left = Math.ceil((until - Date.now()) / 1000);
    if (left > 0) setCooldownLeft(left);
    else localStorage.removeItem(COOLDOWN_KEY);
  }, []);

  useEffect(() => {
    if (cooldownLeft <= 0) return;

    const id = window.setInterval(() => {
      const raw = localStorage.getItem(COOLDOWN_KEY);
      const until = raw ? Number(raw) : 0;

      const left = Math.ceil((until - Date.now()) / 1000);
      if (left > 0) setCooldownLeft(left);
      else {
        setCooldownLeft(0);
        localStorage.removeItem(COOLDOWN_KEY);
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [cooldownLeft]);

  const handleClick = async () => {
    if (disabled) return;

    try {
      setSending(true);
      setJustSent(false);

      await auth.resendVerification(email);

      setJustSent(true);
      startCooldown();
    } catch (e) {
      errorCtx.setError(
        "Error sending verification email.  Please try again later."
      );
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (auth.authMode === "authed") nav("/dashboard");
  }, [auth.authMode, nav]);

  return (
    <div className={styles.verifyWrap}>
      <p className={styles.confirmSub}>
        Don’t see it yet? Check your spam/junk folder — it can take a minute to
        arrive.
      </p>

      {justSent && (
        <div className={styles.sentBanner}>
          Sent! Check spam/junk if needed.
        </div>
      )}

      <button
        onClick={handleClick}
        className={`${styles.primaryBtn} ${disabled ? styles.disabled : ""}`}
        disabled={disabled}
        type="button"
      >
        {buttonLabel}
      </button>
    </div>
  );
};

type AuthFormProps = {
  loggingIn: boolean;
  setLoggingIn: Dispatch<SetStateAction<boolean>>;
  email: string;
  password: string;
  setEmail: Dispatch<SetStateAction<string>>;
  setPassword: Dispatch<SetStateAction<string>>;
  setError: Dispatch<SetStateAction<string>>;
};

export const AuthForm = ({
  loggingIn,
  setLoggingIn,
  email,
  password,
  setEmail,
  setPassword,
  setError,
}: AuthFormProps) => {
  const [verifiedPassword, setVerifiedPassword] = useState("");
  const auth = useAuthContext();
  const nav = useNavigate();

  const MIN_LEN = 6;

  const passwordChecks = useMemo(() => {
    const hasMinLen = password.length >= MIN_LEN;
    const hasLower = /[a-z]/.test(password);
    const hasUpper = /[A-Z]/.test(password);
    const hasDigit = /\d/.test(password);
    const hasSymbol = /[^a-zA-Z0-9]/.test(password);

    return {
      hasMinLen,
      hasLower,
      hasUpper,
      hasDigit,
      hasSymbol,
      ok: hasMinLen && hasLower && hasUpper && hasDigit && hasSymbol,
    };
  }, [password]);

  const getPasswordError = () => {
    if (password !== verifiedPassword) return "Passwords do not match.";
    if (!passwordChecks.ok) return "Password doesn’t meet requirements.";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      if (loggingIn) {
        await auth.handleLogin(email, password);
      } else {
        const err = getPasswordError();
        if (err) {
          setError(err);
          return;
        }
        await auth.handleSignup(email, password);
      }
    } catch (e) {
      setError("An error occured while creating account.");
    }
  };

  const ReqRow = ({ ok, text }: { ok: boolean; text: string }) => (
    <div
      className={`${styles.pwReqRow} ${ok ? styles.pwReqOk : styles.pwReqBad}`}
    >
      <span className={styles.pwReqDot} />
      <p className={styles.pwReqText}>{text}</p>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <div className={styles.fields}>
        <Input
          id="auth-email"
          label="Email"
          placeholder="you@example.com"
          type="email"
          value={email}
          setValue={setEmail}
          autoComplete={loggingIn ? "email" : "email"}
        />

        <div>
          {loggingIn && (
            <button
              type="button"
              className={styles.forgotBtn}
              onClick={() => nav("/forgot-password")}
            >
              Forgot password?
            </button>
          )}

          <Input
            id="auth-password"
            label="Password"
            placeholder="Enter your password"
            type="password"
            value={password}
            setValue={setPassword}
            autoComplete={loggingIn ? "current-password" : "new-password"}
          />

          {!loggingIn && (
            <div className={styles.pwReqWrapper}>
              <ReqRow
                ok={passwordChecks.hasMinLen}
                text={`At least ${MIN_LEN} characters`}
              />
              <ReqRow ok={passwordChecks.hasLower} text="1 lowercase letter" />
              <ReqRow ok={passwordChecks.hasUpper} text="1 uppercase letter" />
              <ReqRow ok={passwordChecks.hasDigit} text="1 number" />
              <ReqRow ok={passwordChecks.hasSymbol} text="1 symbol" />
            </div>
          )}
        </div>

        {!loggingIn && (
          <Input
            id="auth-verify"
            label="Verify password"
            placeholder="Re-enter your password"
            type="password"
            value={verifiedPassword}
            setValue={setVerifiedPassword}
            autoComplete="new-password"
          />
        )}
      </div>

      <button
        disabled={auth.authMode === "loading"}
        className={`${styles.primaryBtn} ${
          auth.authMode === "loading" ? styles.loadingBtn : ""
        }`}
        type="submit"
      >
        {loggingIn ? "Log in" : "Create account"}
      </button>

      {!loggingIn && (
        <p className={styles.agreeTxt}>
          By creating an account you agree to our{" "}
          <span className={styles.link} onClick={() => nav("/privacy")}>
            Privacy Policy
          </span>{" "}
          and{" "}
          <span className={styles.link} onClick={() => nav("/terms")}>
            Terms of Service
          </span>
          .
        </p>
      )}

      <p className={styles.switchTxt}>
        {loggingIn ? "Don’t have an account? " : "Already have an account? "}
        <span className={styles.link} onClick={() => setLoggingIn(!loggingIn)}>
          {loggingIn ? "Sign up" : "Log in"}
        </span>
      </p>
    </form>
  );
};

type InputProps = {
  id: string;
  value: string;
  setValue: Dispatch<SetStateAction<string>>;
  type: "email" | "password";
  label: string;
  placeholder: string;
  autoComplete?: string;
};

export const Input = ({
  id,
  value,
  setValue,
  type,
  label,
  placeholder,
  autoComplete,
}: InputProps) => {
  const auth = useAuthContext();
  const [passVisible, setPassVisible] = useState(false);

  return (
    <div
      className={`${styles.field} ${
        auth.authMode === "loading" ? styles.loadingField : ""
      }`}
    >
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>

      <div className={styles.inputRow}>
        <input
          id={id}
          type={type === "password" && passVisible ? "text" : type}
          className={styles.input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required
        />

        {type === "password" && (
          <button
            type="button"
            className={styles.passToggle}
            onClick={() => setPassVisible((v) => !v)}
            aria-label={passVisible ? "Hide password" : "Show password"}
          >
            <FontAwesomeIcon icon={passVisible ? faEyeSlash : faEye} />
          </button>
        )}
      </div>
    </div>
  );
};
