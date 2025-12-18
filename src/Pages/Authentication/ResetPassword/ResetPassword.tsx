import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import styles from "../Authentication.module.scss";
import { useAuthContext } from "../../../context/AuthContext/AuthContext";
import { Input } from "../Authentication";

export const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [verifyPassword, setVerifyPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const auth = useAuthContext();
  const nav = useNavigate();

  useEffect(() => {
    if (!auth.authError) {
      setError("");
      return;
    }

    if (auth.authError?.code === "same_password") {
      setError("New password must be different from your previous password.");
    } else {
      setError("Couldn’t reset password. Please try again.");
    }
  }, [auth.authError]);

  useEffect(() => {
    if (!error && !auth.authError) return;

    const id = window.setTimeout(() => {
      auth.setAuthError(null);
      setError("");
    }, 3000);

    return () => window.clearTimeout(id);
  }, [error, auth]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    if (password !== verifyPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await auth.resetPassword(password);
    } catch (e) {
      setError("Error resetting password.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (auth.authMode !== "recovery" && auth.authMode !== "loading") {
      nav("/login");
    }
  }, [auth.authMode, nav]);

  return (
    <div className={styles.page}>
      <div
        className={`${styles.authCard} ${
          submitting || auth.authMode === "loading" ? styles.loading : ""
        }`}
      >
        {error && (
          <div className={styles.alertError} role="alert" aria-live="polite">
            {error}
          </div>
        )}

        <div className={styles.header}>
          <h1 className={styles.title}>Set a new password</h1>
          <p className={styles.subtitle}>
            Choose a strong password you haven’t used before.
          </p>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.fields}>
            <Input
              id="reset-password"
              label="New password"
              placeholder="Enter a new password"
              type="password"
              value={password}
              setValue={setPassword}
              autoComplete="new-password"
            />

            <Input
              id="reset-verify"
              label="Confirm password"
              placeholder="Re-enter your new password"
              type="password"
              value={verifyPassword}
              setValue={setVerifyPassword}
              autoComplete="new-password"
            />
          </div>

          <button
            className={`${styles.primaryBtn} ${
              submitting ? styles.loadingBtn : ""
            }`}
            type="submit"
            disabled={submitting}
          >
            {submitting ? "Resetting…" : "Reset password"}
          </button>
        </form>

        <p className={styles.switchTxt}>
          Back to{" "}
          <span onClick={() => nav("/login")} className={styles.link}>
            log in
          </span>
        </p>
      </div>
    </div>
  );
};
