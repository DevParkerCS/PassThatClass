import { useState } from "react";
import { useNavigate } from "react-router-dom";

import styles from "../Authentication.module.scss";
import { useAuthContext } from "../../../context/AuthContext/AuthContext";
import { Input } from "../Authentication";
import { useErrorContext } from "../../../context/ErrorContext/ErrorContext";

export const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const auth = useAuthContext();
  const errorCtx = useErrorContext();
  const nav = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await auth.sendReset(email);
      setSent(true);
    } catch (e) {
      errorCtx.setError("Error sending reset email.  Please try again.");
      setSent(false);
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

            <button className={styles.primaryBtn} type="submit">
              Send reset email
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
