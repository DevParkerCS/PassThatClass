import { Dispatch, SetStateAction, useEffect, useMemo, useState } from "react";
import styles from "./Authentication.module.scss";
import { Nav } from "../../components/Nav/Nav";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import { useNavigate, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";

export const Authentication = () => {
  const [loggingIn, setLoggingIn] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const upgrade = searchParams.get("upgrade");
  const auth = useAuthContext();
  const nav = useNavigate();

  useEffect(() => {
    if (auth.authError) {
      if (auth.authError?.code === "invalid_credentials")
        setError("Invalid Credentials.  Please try again.");
      else if (auth.authError?.code === "over_request_rate_limit") {
        setError("Rate Limit Exceeded.  Try again later.");
      } else if (auth.authError?.code === "email_not_confirmed") {
        setError("");
      } else if (auth.authError?.code === "over_email_send_rate_limit") {
        setError("Too Many Emails Sent.  Try Again Later.");
      } else {
        setError("Error logging in.  Please Try Again Later");
      }
    } else {
      setError("");
    }
  }, [auth.authError]);

  useEffect(() => {
    document.title = `${loggingIn ? "LogIn" : "SignUp"} - PassThatClass`;
  }, [loggingIn]);

  useEffect(() => {
    if (auth.authMode !== "loading" && auth.authMode === "authed") {
      upgrade ? nav("/account") : nav("/dashboard");
    }
  }, [auth.authMode, auth.profile, nav]);

  useEffect(() => {
    if (!error && !auth.authError) return;
    const id = setTimeout(() => {
      auth.setAuthError(null);
      setError("");
    }, 3000);
    return () => clearTimeout(id);
  }, [error, auth.authError]);

  return (
    <div>
      {true ? (
        <div
          className={`${styles.authWrapper} ${
            auth.authMode === "loading" && styles.loading
          } ${error ? styles.error : ""}`}
        >
          {error && (
            <div className={styles.errorWrapper}>
              <p>{error}</p>
            </div>
          )}

          {auth.needsVerify ? (
            <div>
              <div className={styles.titleWrapper}>
                <p className={styles.authTitle}>Verify Email</p>
                <p className={styles.subtitle}>
                  We sent a verification link to{" "}
                  <span className={styles.emailTxt}>{email}</span>.
                  <br />
                  Open it to finish creating your account.
                </p>
              </div>
            </div>
          ) : loggingIn ? (
            <div className={styles.titleWrapper}>
              <p className={styles.authTitle}>Log In</p>
              <p className={styles.subtitle}>
                Welcome back! Let's pass that class.
              </p>
            </div>
          ) : (
            <div className={styles.titleWrapper}>
              <p className={styles.authTitle}>Sign Up</p>
              <p className={styles.subtitle}>
                New here? Let’s help you pass that class.
              </p>
            </div>
          )}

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
      ) : (
        <div className={styles.authWrapper}>
          <div className={styles.titleWrapper}>
            <p className={styles.authTitle}>Currently In Private Beta</p>
            <p className={styles.subtitle}>Come Back Soon To PassThatClass</p>

            <p className={styles.ctaTxt}>
              Have An Account?{" "}
              <span
                className={styles.cta}
                onClick={() => setLoggingIn(!loggingIn)}
              >
                Log In
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

type ConfirmEmailProps = {
  email: string;
};

const ConfirmEmail = ({ email }: ConfirmEmailProps) => {
  const auth = useAuthContext();
  const nav = useNavigate();
  const [disabled, setDisabled] = useState(false);

  const handleClick = async () => {
    try {
      setDisabled(true);
      await auth.resendVerification(email);

      setTimeout(() => {
        setDisabled(false);
      }, 30000);
    } catch (e) {
      console.error(e);
      setDisabled(false); // <- important
    }
  };

  useEffect(() => {
    if (auth.authMode === "authed") {
      nav("/dashboard");
    }
  }, [auth.authMode, nav]);

  return (
    <div>
      <p className={styles.confirmSub}>
        Don’t see it yet? Check your spam/junk folder — it can take a minute to
        arrive.
      </p>
      <button
        onClick={handleClick}
        className={`${styles.inputBtn} ${styles.confirmBtn} ${
          disabled && styles.disabled
        }`}
        disabled={disabled}
      >
        Resend Email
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

  const ctaText = loggingIn
    ? "Don't have an account? "
    : "Already have an account? ";

  const ctaAction = loggingIn ? "Sign Up" : "Log In";

  // --- Password rules (for signup UI) ---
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
    if (password !== verifiedPassword) return "Passwords Do Not Match";
    if (!passwordChecks.ok) return "Password does not meet requirements";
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
      console.log(e);
    }
  };

  // Small helper for requirement rows
  const ReqRow = ({ ok, text }: { ok: boolean; text: string }) => (
    <div
      className={`${styles.pwReqRow} ${ok ? styles.pwReqOk : styles.pwReqBad}`}
    >
      <span className={styles.pwReqDot} />
      <p className={styles.pwReqText}>{text}</p>
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className={styles.inputForm}>
      <div className={styles.inputsWrapper}>
        <Input
          placeholder="Enter Email"
          setValue={setEmail}
          title="Email"
          type="email"
          value={email}
        />

        <div>
          {loggingIn && (
            <p
              className={styles.forgotCta}
              onClick={() => nav("/forgot-password")}
            >
              Forgot Password?
            </p>
          )}

          <Input
            setValue={setPassword}
            placeholder="Enter Password"
            title="Password"
            type="password"
            value={password}
          />

          {/* Password requirements only on signup */}
          {!loggingIn && (
            <div className={styles.pwReqWrapper}>
              <ReqRow
                ok={passwordChecks.hasMinLen}
                text={`At least ${MIN_LEN} characters`}
              />
              <ReqRow
                ok={passwordChecks.hasLower}
                text="At least 1 lowercase letter"
              />
              <ReqRow
                ok={passwordChecks.hasUpper}
                text="At least 1 uppercase letter"
              />
              <ReqRow ok={passwordChecks.hasDigit} text="At least 1 number" />
              <ReqRow ok={passwordChecks.hasSymbol} text="At least 1 symbol" />
            </div>
          )}
        </div>

        {!loggingIn && (
          <Input
            setValue={setVerifiedPassword}
            title="Verify Password"
            placeholder="Reenter Password"
            type="password"
            value={verifiedPassword}
          />
        )}
      </div>

      <button
        disabled={auth.authMode === "loading"}
        className={`${styles.inputBtn} ${
          auth.authMode === "loading" && styles.loading
        }`}
        type="submit"
      >
        {loggingIn ? "Log In" : "Create Account"}
      </button>

      {!loggingIn && (
        <p className={styles.agreeTxt}>
          By Creating An Account You Agree To Our{" "}
          <span className={styles.agreeCta} onClick={() => nav("/privacy")}>
            Privacy Policy
          </span>{" "}
          and{" "}
          <span className={styles.agreeCta} onClick={() => nav("/terms")}>
            Terms of Service
          </span>
        </p>
      )}

      <p className={styles.ctaTxt}>
        {ctaText}
        <span className={styles.cta} onClick={() => setLoggingIn(!loggingIn)}>
          {ctaAction}
        </span>
      </p>
    </form>
  );
};

type InputProps = {
  value: string;
  setValue: Dispatch<SetStateAction<string>>;
  type: "email" | "password";
  title: string;
  placeholder: string;
};

export const Input = ({
  value,
  setValue,
  type,
  title,
  placeholder,
}: InputProps) => {
  const auth = useAuthContext();
  const [passVisible, setPassVisible] = useState(false);

  return (
    <div
      className={`${styles.inputWrapper} ${
        auth.authMode === "loading" && styles.loading
      }`}
    >
      <label className={styles.inputLabel} htmlFor={title}>
        {title}
      </label>
      <div className={styles.inputRow}>
        <input
          id={title}
          type={
            type === "email"
              ? type
              : type === "password" && passVisible
              ? "text"
              : type
          }
          className={`${styles.input}`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          required
        />

        {type === "password" && (
          <FontAwesomeIcon
            className={styles.passVis}
            onClick={() => setPassVisible(!passVisible)}
            icon={passVisible ? faEyeSlash : faEye}
          />
        )}
      </div>
    </div>
  );
};
