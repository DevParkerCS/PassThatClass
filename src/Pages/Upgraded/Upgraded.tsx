import { useEffect } from "react";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import styles from "./Upgraded.module.scss";
import { useNavigate } from "react-router-dom";

export const Upgraded = () => {
  const authCtx = useAuthContext();
  const nav = useNavigate();

  useEffect(() => {
    console.log(authCtx.authMode);
    if (authCtx.authMode === "recovery" || authCtx.authMode === "anon") {
      nav("/login");
    }
  }, [authCtx.authMode]);

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Upgrade successful ✅</h2>
      <p className={styles.subtitle}>
        Thanks for subscribing to Pro! Your new plan is activating now.
      </p>
      <div className={styles.refreshTxt}>
        If you don’t see Pro features immediately, refresh in a moment — it can
        take a few seconds for billing to sync.
      </div>

      <div className={styles.ctas}>
        <button
          className={`${styles.cta} ${styles.dash}`}
          onClick={() => nav("/dashboard")}
        >
          Dashboard
        </button>
        <button
          className={`${styles.cta} ${styles.acct}`}
          onClick={() => nav("/account")}
        >
          Account
        </button>
      </div>
    </div>
  );
};
