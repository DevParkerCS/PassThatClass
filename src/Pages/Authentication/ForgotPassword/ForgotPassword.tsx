import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import styles from "../Authentication.module.scss";
import { useAuthContext } from "../../../context/AuthContext/AuthContext";
import { Input } from "../Authentication";
import { useErrorContext } from "../../../context/ErrorContext/ErrorContext";

export const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const auth = useAuthContext();
  const errorCtx = useErrorContext();
  const nav = useNavigate();

  const startCooldown = () => {
    // restart if one is already running
    if (cooldownRef.current) {
      clearInterval(cooldownRef.current);
      cooldownRef.current = null;
    }

    setCooldown(60);
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownRef.current) {
            clearInterval(cooldownRef.current);
            cooldownRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    if (cooldown > 0) return;

    startCooldown();
    try {
      await auth.sendReset(email);
      setSent(true);
    } catch (e) {
      errorCtx.setError("Error sending reset email. Please try again.");
      setSent(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.authCard}>
        <div className={styles.header}>
          <h1 className={styles.title}>Reset your password</h1>

          {sent ? (
            <p className={styles.subtitle}>
              If an account with that email exists, you’ll receive a reset link
              shortly.
            </p>
          ) : (
            <p className={styles.subtitle}>
              Enter your email and we’ll send you a link to reset your password.
            </p>
          )}
        </div>

        {!sent && (
          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.fields}>
              <Input
                id="forgot-email"
                label="Email"
                placeholder="you@example.com"
                type="email"
                value={email}
                setValue={setEmail}
                autoComplete="email"
              />
            </div>

            <button
              className={`${styles.primaryBtn} ${loading && styles.loadingBtn}`}
              type="submit"
              disabled={cooldown > 0}
              aria-disabled={cooldown > 0}
            >
              Send reset email{cooldown > 0 ? ` (${cooldown})` : ""}
            </button>
          </form>
        )}

        <p className={styles.switchTxt}>
          Remember your password?{" "}
          <span onClick={() => nav("/login")} className={styles.link}>
            Log in
          </span>
        </p>
      </div>
    </div>
  );
};
