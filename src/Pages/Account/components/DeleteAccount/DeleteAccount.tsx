import { useEffect, useMemo, useState } from "react";
import styles from "./DeleteAccount.module.scss";
import { useAuthContext } from "../../../../context/AuthContext/AuthContext";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

export const DeleteAccountModal = ({ isOpen, onClose }: Props) => {
  const authCtx = useAuthContext();

  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const isConfirmed = useMemo(
    () => confirmText.trim().toLowerCase() === "delete",
    [confirmText]
  );

  useEffect(() => {
    if (isOpen) {
      setConfirmText("");
      setSubmitting(false);
      setErrMsg(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const handleDelete = async () => {
    if (!isConfirmed || submitting) return;

    setSubmitting(true);
    setErrMsg(null);

    try {
      await authCtx.deleteAccount();
      // If deleteAccount doesn't navigate away, close the modal:
      onClose();
    } catch (e: any) {
      setErrMsg(e?.message ?? "Something went wrong deleting your account.");
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className={styles.overlay}
      onMouseDown={(e) => {
        // click outside card closes
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={styles.card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        aria-describedby="delete-account-desc"
      >
        <div className={styles.header}>
          <h2 id="delete-account-title" className={styles.title}>
            Delete account
          </h2>

          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <p id="delete-account-desc" className={styles.subtitle}>
          This action is permanent. Your account and related data may be removed
          and you won’t be able to undo it.
        </p>

        {errMsg && <div className={styles.errorBanner}>{errMsg}</div>}

        <div className={styles.dangerBox}>
          <div className={styles.dangerTitle}>
            Type <span>delete</span> to confirm
          </div>
          <p className={styles.dangerHint}>
            Please type <strong>delete</strong> below to enable the delete
            button.
          </p>

          <label className={styles.label} htmlFor="delete-confirm">
            Confirmation
          </label>
          <input
            id="delete-confirm"
            className={styles.input}
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="delete"
            autoComplete="off"
            spellCheck={false}
            disabled={submitting}
          />
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="button"
            className={styles.dangerBtn}
            onClick={handleDelete}
            disabled={!isConfirmed || submitting}
          >
            {submitting ? "Deleting…" : "Delete account"}
          </button>
        </div>
      </div>
    </div>
  );
};
