import { useEffect, useState } from "react";
import { Nav } from "../../components/Nav/Nav";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import styles from "./Account.module.scss";
import { Spinner } from "../../components/Spinner/Spinner";
import { useNavigate } from "react-router-dom";
import { ResetModal } from "../ClassFolder/components/Content/components/ContentModals/ResetModal/ResetModal";

export const Account = () => {
  const authCtx = useAuthContext();
  const nav = useNavigate();
  const [loading, setLoading] = useState(true);
  const [loadingTxt, setLoadingTxt] = useState("Loading Account...");
  const [loadingStripe, setLoadingStripe] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  useEffect(() => {
    if (authCtx.authMode === "authed") {
      setLoading(false);
    } else if (authCtx.authMode === "anon" || authCtx.authMode === "recovery") {
      nav("/login");
    }
  }, [authCtx.authMode, nav]);

  const handleLogout = async () => {
    try {
      setLoadingTxt("Logging Out...");
      setLoading(true);
      await authCtx.handleLogout();
      setLoading(false);
    } catch (e) {
      setLoading(false);
      console.error("Error loggin out");
    }
  };

  const handleManage = async () => {
    setLoadingStripe(true);
    if (authCtx.profile?.plan_id === "pro") {
      try {
        await authCtx.createStripePortal();
      } catch (e) {}
    } else if (authCtx.profile?.plan_id === "free") {
      try {
        await authCtx.createStripeCheckout();
      } catch (e) {
        setLoadingStripe(false);
      }
    }
  };

  return (
    <div>
      {loading || !authCtx.profile ? (
        <Spinner size="l" txt={loadingTxt} />
      ) : (
        <div className={styles.container}>
          {resetOpen && <ResetModal setResetOpen={setResetOpen} />}
          <h1 className={styles.title}>Account</h1>
          <div className={styles.contentWrapper}>
            <div className={styles.items}>
              <div className={styles.itemWrapper}>
                <p className={styles.itemTitle}>Subscription:</p>
                <p className={styles.itemValue}>{authCtx.profile.plan.name}</p>
                <button
                  className={`${styles.itemCta} ${
                    loadingStripe && styles.stripeLoading
                  }`}
                  onClick={handleManage}
                >
                  {authCtx.profile.plan.id === "free"
                    ? "Upgrade Plan"
                    : "Manage Subscription"}
                </button>
              </div>
              <div className={styles.itemWrapper}>
                <p className={styles.itemTitle}>Email:</p>
                <p className={styles.itemValue}>
                  {authCtx.session?.user.email}
                </p>
              </div>
              <div className={styles.itemWrapper}>
                <p className={styles.itemTitle}>Password:</p>
                <p className={styles.itemValue}>* * * * * * * * * *</p>
                <button
                  className={styles.itemCta}
                  onClick={() => setResetOpen(true)}
                >
                  Update Password
                </button>
              </div>
              <div className={styles.itemWrapper}>
                <p className={styles.itemTitle}>Usage:</p>
                <p className={styles.itemValue}>
                  Remaining {authCtx.profile.generations_remaining_this_period}{" "}
                  / {authCtx.profile.plan.monthly_generation_limit} Generations
                </p>
              </div>
            </div>

            <div className={styles.acctCtas}>
              <button
                className={`${styles.acctCta} ${styles.logOut}`}
                onClick={handleLogout}
              >
                Log Out
              </button>
            </div>

            <div className={styles.acctCtas}>
              <p className={styles.dangerTitle}>Danger Zone</p>
              <p className={styles.dangerSub}>
                Deleting your account is irreversible.
              </p>
              <button className={`${styles.acctCta} ${styles.delete}`}>
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
