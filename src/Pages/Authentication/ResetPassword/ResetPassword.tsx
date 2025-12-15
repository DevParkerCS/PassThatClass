import { useEffect, useState } from "react";
import { Nav } from "../../../components/Nav/Nav";
import { Input } from "../Authentication";
import styles from "../Authentication.module.scss";
import { useNavigate } from "react-router-dom";
import { useAuthContext } from "../../../context/AuthContext/AuthContext";

export const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [verifyPassword, setVerifyPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const auth = useAuthContext();
  const nav = useNavigate();

  useEffect(() => {
    if (auth.authError) {
      if (auth.authError?.code === "same_password")
        setError("Password must be different than previous.");
      else {
        setError("Error changin password.  Please try again.");
      }
    } else {
      setError("");
    }
  }, [auth.authError]);

  useEffect(() => {
    if (error || auth.authError) {
      setTimeout(() => {
        auth.setAuthError(null);
        setError("");
      }, 3000);
    }
  }, [error]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);

    if (password !== verifyPassword) {
      console.log("Password don't match");
      setLoading(false);
      return;
    }

    await auth.resetPassword(password);

    setLoading(false);
  };

  useEffect(() => {
    if (auth.authMode !== "recovery" && auth.authMode !== "loading") {
      nav("/login");
    }
  }, [auth.allowPasswordChange]);

  return (
    <div>
      <Nav />

      <div className={styles.authWrapper}>
        {error && (
          <div className={styles.errorWrapper}>
            <p>{error}</p>
          </div>
        )}
        <div className={styles.titleWrapper}>
          <p className={styles.authTitle}>Reset Password</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.inputsWrapper}>
            <Input
              setValue={setPassword}
              placeholder="Enter Password"
              title="Password"
              value={password}
              type="password"
            />

            <Input
              setValue={setVerifyPassword}
              placeholder="Email"
              title="Verify Password"
              value={verifyPassword}
              type="password"
            />
          </div>

          <button className={styles.inputBtn}>Reset Password</button>
        </form>

        <p className={styles.ctaTxt}>
          Have An Account?{" "}
          <span onClick={() => nav("/login")} className={styles.cta}>
            Log In
          </span>
        </p>
      </div>
    </div>
  );
};
