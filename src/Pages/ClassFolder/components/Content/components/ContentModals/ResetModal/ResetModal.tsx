import { useEffect, useState } from "react";
import styles from "./ResetModal.module.scss";
import shared from "../ContentModal.module.scss";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import {
  supabase,
  useAuthContext,
} from "../../../../../../../context/AuthContext/AuthContext";

type ResetModalProps = {
  setResetOpen: (open: boolean) => void;
};

const maskEmail = (email: string) => {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  const maskedName =
    name.length <= 2 ? `${name[0]}*` : `${name.slice(0, 2)}***`;
  return `${maskedName}@${domain}`;
};

export const ResetModal = ({ setResetOpen }: ResetModalProps) => {
  const authCtx = useAuthContext();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleClose = () => setResetOpen(false);

  useEffect(() => {
    setError("");
  }, [currentPassword, newPassword, confirm]);

  const handleUpdatePassword = async () => {
    if (saving) return;

    const email = authCtx.session?.user.email;
    if (!email) {
      setError(
        "We couldn’t determine your account email. Please sign in again."
      );
      return;
    }

    if (!currentPassword) {
      setError("Current password is required.");
      return;
    }

    if (!newPassword) {
      setError("New password is required.");
      return;
    }

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirm) {
      setError("New passwords do not match.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const { error: reauthErr } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });

      if (reauthErr) {
        setError("Current password is incorrect.");
        return;
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateErr) {
        setError("We couldn’t update your password. Please try again.");
        return;
      }

      setDone(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirm("");
    } catch {
      setError("We couldn’t update your password. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`${shared.modalContainer}`}>
      <div className={shared.modalBackground} onClick={handleClose}></div>

      <div className={`${shared.modalWrapper}`}>
        <div className={shared.outsideWrapper}>
          <div className={shared.exitBtn} onClick={handleClose}>
            <FontAwesomeIcon icon={faXmark} />
          </div>

          <p className={`${shared.modalTitle} ${styles.modalTitle}`}>
            Change Password
          </p>

          <p className={styles.subtitle}>
            Update your password for{" "}
            <span className={styles.email}>
              {maskEmail(authCtx.session?.user.email ?? "")}
            </span>
            .
          </p>

          {error && (
            <div className={styles.errorWrapper}>
              <p className={styles.errorTxt}>{error}</p>
            </div>
          )}

          {done ? (
            <div className={styles.sentWrapper}>
              <div className={styles.sentBadge}>Updated ✅</div>
              <p className={styles.sentTitle}>Password changed</p>
              <p className={styles.sentTxt}>
                Your password has been updated successfully.
              </p>

              <div className={styles.ctas}>
                <button className={styles.primaryBtn} onClick={handleClose}>
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div className={styles.form}>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="current-password">
                  Current password
                </label>
                <input
                  id="current-password"
                  className={styles.input}
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  autoFocus
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="new-password">
                  New password
                </label>
                <input
                  id="new-password"
                  className={styles.input}
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Create a new password"
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor="confirm-password">
                  Confirm new password
                </label>
                <input
                  id="confirm-password"
                  className={styles.input}
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter new password"
                />
              </div>

              <div className={styles.ctas}>
                <button
                  className={styles.primaryBtn}
                  onClick={handleUpdatePassword}
                  disabled={saving}
                >
                  {saving ? "Updating..." : "Update password"}
                </button>
                <button className={styles.secondaryBtn} onClick={handleClose}>
                  Cancel
                </button>
              </div>

              <p className={styles.footer}>
                For security, you’ll need your current password to make this
                change.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
