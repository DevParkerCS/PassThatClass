import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import styles from "./Account.module.scss";
import { Spinner } from "../../components/Spinner/Spinner";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import { ResetModal } from "../ClassFolder/components/Content/components/ContentModals/ResetModal/ResetModal";
import { DeleteAccountModal } from "./components/DeleteAccount/DeleteAccount";
import { useErrorContext } from "../../context/ErrorContext/ErrorContext";

export const Account = () => {
  const authCtx = useAuthContext();
  const nav = useNavigate();

  const [loading, setLoading] = useState(true);
  const [loadingTxt, setLoadingTxt] = useState("Loading account...");
  const [loadingStripe, setLoadingStripe] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const errorCtx = useErrorContext();

  useEffect(() => {
    if (authCtx.authMode === "authed") {
      setLoading(false);
    } else if (authCtx.authMode === "anon" || authCtx.authMode === "recovery") {
      nav("/login");
    }
  }, [authCtx.authMode, nav]);

  const planId = authCtx.profile?.plan?.id;
  const planName = authCtx.profile?.plan?.name ?? "—";

  const remaining = authCtx.profile?.generations_remaining_this_period ?? 0;
  const limit = authCtx.profile?.plan?.monthly_generation_limit ?? 0;

  const planStatus = authCtx.profile?.subscription_status ?? null;
  const isPastDue = planStatus === "past_due";

  const usageLabel = useMemo(() => {
    if (!authCtx.profile) return "—";
    return `Remaining ${remaining} / ${limit} generations`;
  }, [authCtx.profile, remaining, limit]);

  const handleLogout = async () => {
    try {
      setLoadingTxt("Logging out...");
      setLoading(true);
      await authCtx.handleLogout();
    } catch (e) {
      errorCtx.setError("There was an error logging out.  Please try again.");
      setLoading(false);
    }
  };

  const handleManage = async () => {
    if (!authCtx.profile) return;

    setLoadingStripe(true);
    try {
      if (planId === "pro") {
        await authCtx.createStripePortal();
      } else {
        await authCtx.createStripeCheckout();
      }
    } catch (e) {
      errorCtx.setError(
        "There was an error creating a Stripe session.  Please try again later."
      );
      setLoadingStripe(false);
    }
  };

  return (
    <div className={styles.page}>
      {loading || !authCtx.profile ? (
        <Spinner size="l" txt={loadingTxt} />
      ) : (
        <div className={styles.container}>
          {resetOpen && <ResetModal setResetOpen={setResetOpen} />}

          {deleteOpen && (
            <DeleteAccountModal
              isOpen={true}
              onClose={() => setDeleteOpen(false)}
            />
          )}

          <header className={styles.header}>
            <h1 className={styles.title}>Account</h1>
            <p className={styles.subtitle}>
              Manage billing, security, and usage.
            </p>
          </header>

          <div className={styles.contentWrapper}>
            <section className={styles.card}>
              <p className={styles.cardTitle}>Plan & usage</p>

              <div className={styles.items}>
                <div className={styles.itemRow}>
                  <p className={styles.itemTitle}>Subscription</p>
                  <p className={styles.itemValue}>{planName}</p>

                  <button
                    className={`${styles.itemCta} ${
                      loadingStripe ? styles.stripeLoading : ""
                    }`}
                    onClick={handleManage}
                    disabled={loadingStripe}
                    aria-busy={loadingStripe}
                  >
                    {planId === "free" ? "Upgrade plan" : "Manage billing"}
                  </button>
                </div>

                {isPastDue && (
                  <div className={`${styles.itemRow} ${styles.pastDueRow}`}>
                    <p className={styles.itemTitle}>Payment</p>
                    <p className={styles.pastDueText}>
                      Payment failed — update your billing info to keep Pro
                      access.
                    </p>

                    <button
                      className={`${styles.itemCta} ${
                        loadingStripe ? styles.stripeLoading : ""
                      }`}
                      onClick={handleManage}
                      disabled={loadingStripe}
                      aria-busy={loadingStripe}
                    >
                      Update payment
                    </button>
                  </div>
                )}

                <div className={`${styles.itemRow} ${styles.itemRowNoCta}`}>
                  <p className={styles.itemTitle}>Usage</p>
                  <p className={styles.itemValue}>{usageLabel}</p>
                </div>
              </div>
            </section>

            <section className={styles.card}>
              <p className={styles.cardTitle}>Security</p>

              <div className={styles.items}>
                <div className={`${styles.itemRow} ${styles.itemRowNoCta}`}>
                  <p className={styles.itemTitle}>Email</p>
                  <p className={styles.itemValue}>
                    {authCtx.session?.user.email ?? "—"}
                  </p>
                </div>

                <div className={styles.itemRow}>
                  <p className={styles.itemTitle}>Password</p>
                  <p className={styles.itemValue}>••••••••••</p>

                  <button
                    className={styles.itemCtaSecondary}
                    onClick={() => setResetOpen(true)}
                  >
                    Update password
                  </button>
                </div>
              </div>

              <div className={styles.sectionCtas}>
                <button className={styles.logoutBtn} onClick={handleLogout}>
                  Log out
                </button>
              </div>
            </section>

            <section className={`${styles.card} ${styles.dangerCard}`}>
              <p className={styles.cardTitle}>Danger zone</p>
              <p className={styles.dangerSub}>
                Deleting your account is permanent and cannot be undone.
              </p>

              <button
                className={styles.deleteBtn}
                onClick={() => setDeleteOpen(true)}
              >
                Delete account
              </button>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
