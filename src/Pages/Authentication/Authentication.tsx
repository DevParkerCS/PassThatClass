import { Dispatch, SetStateAction, useEffect, useState } from "react";
import styles from "./Authentication.module.scss";
import { createClient } from "@supabase/supabase-js";
import { Nav } from "../../components/Nav/Nav";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";

export const Authentication = () => {
  const [loggingIn, setLoggingIn] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const auth = useAuthContext();
  const nav = useNavigate();

  useEffect(() => {
    document.title = `${loggingIn ? "LogIn" : "SignUp"} - PassThatClass`;
  }, [loggingIn]);

  useEffect(() => {
    if (auth.authMode === "authed") {
      nav("/dashboard");
    }
  }, [auth.authMode, nav]);

  return (
    <div>
      <Nav />

      {true ? (
        <div
          className={`${styles.authWrapper} ${
            auth.authMode === "loading" && styles.loading
          }`}
        >
          {loggingIn ? (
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
      <p className={styles.confirmTxt}>
        Please check your email for a verification link to complete your sign
        in.
      </p>
      <p className={styles.confirmSub}>Not seeing your email?</p>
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
};

export const AuthForm = ({
  loggingIn,
  setLoggingIn,
  email,
  password,
  setEmail,
  setPassword,
}: AuthFormProps) => {
  const [verifiedPassword, setVerifiedPassword] = useState("");
  const auth = useAuthContext();
  const nav = useNavigate();

  const ctaText = loggingIn
    ? "Don't have an account? "
    : "Already have an account? ";

  const ctaAction = loggingIn ? "Sign Up" : "Log In";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      if (loggingIn) await auth.handleLogin(email, password);
      else await auth.handleSignup(email, password);
    } catch (e) {
      console.log(e);
    }
  };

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
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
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
