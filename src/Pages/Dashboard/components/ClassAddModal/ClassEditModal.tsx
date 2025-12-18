import {
  ChangeEvent,
  Dispatch,
  FormEvent,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";
import styles from "./ClassAddModal.module.scss";
import { Spinner } from "../../../../components/Spinner/Spinner";
import { useClassesContext } from "../../../../context/DataContext/ClassesContext";
import { VerifyDelete } from "../../../ClassFolder/components/Content/components/ContentModals/DeleteModal/DeleteModal";
import { useErrorContext } from "../../../../context/ErrorContext/ErrorContext";

type ClassEditProps = {
  setEditActive: Dispatch<SetStateAction<boolean>>;
  classId: string;
};

export const ClassEditModal = ({ setEditActive, classId }: ClassEditProps) => {
  const classesCtx = useClassesContext();

  const original = classesCtx.classesById[classId]?.name ?? "";

  const [editedTitle, setEditedTitle] = useState(original);
  const [inputError, setInputError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const lastClassIdRef = useRef<string | null>(null);
  const errorCtx = useErrorContext();

  // Initialize title when opening / switching classes (without clobbering user typing)
  useEffect(() => {
    if (lastClassIdRef.current !== classId) {
      setEditedTitle(original);
      setInputError(false);
      setLoading(false);
      setDeleting(false);
      setVerifying(false);
      lastClassIdRef.current = classId;
    }
  }, [classId, original]);

  // ESC support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (loading || deleting) return;
      if (verifying) setVerifying(false);
      else setEditActive(false);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loading, deleting, verifying, setEditActive]);

  const safeClose = () => {
    if (loading || deleting) return;
    setEditActive(false);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setInputError(false);
    setEditedTitle(e.target.value);
  };

  const handleSave = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || deleting) return;

    const next = editedTitle.trim();
    const prev = original.trim();

    if (!next) {
      setInputError(true);
      return;
    }

    if (next === prev) {
      setEditActive(false);
      return;
    }

    setLoading(true);
    try {
      await classesCtx.editClass(classId, next);
      setEditActive(false);
    } catch (err) {
      errorCtx.setError("Error saving class.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyClose = () => {
    if (loading || deleting) return;
    setVerifying(false);
  };

  const handleDelete = async () => {
    if (deleting) return;

    setDeleting(true);
    try {
      await classesCtx.deleteClass(classId);
      setVerifying(false);
      setEditActive(false);
    } catch (err) {
      errorCtx.setError("Error deleting class.");
      setDeleting(false);
    }
  };

  return (
    <div className={styles.container}>
      {verifying && (
        <VerifyDelete
          closeCb={handleVerifyClose}
          deleteCb={handleDelete}
          title={editedTitle.trim() || original}
          deleting={deleting}
          type="Class"
        />
      )}

      <div
        className={styles.modalBackground}
        onMouseDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (verifying) return;
          safeClose();
        }}
      />

      <div
        className={styles.modalWrapper}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-class-title"
      >
        {loading ? (
          <div className={styles.loadingWrapper}>
            <Spinner size="m" txt="Saving Class..." />
          </div>
        ) : (
          <div>
            <div className={styles.modalHeader}>
              <p id="edit-class-title" className={styles.modalTitle}>
                Edit Class
              </p>

              <button
                type="button"
                className={styles.closeBtn}
                onClick={safeClose}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className={styles.modalInputWrapper}>
                <label className={styles.inputLabel} htmlFor="class-name">
                  Class Name
                </label>
                <input
                  id="class-name"
                  className={`${styles.input} ${
                    inputError ? styles.error : ""
                  }`}
                  type="text"
                  placeholder="e.g., Biology 201"
                  value={editedTitle}
                  onChange={handleChange}
                  autoFocus
                />

                {inputError && (
                  <div className={styles.inlineError}>
                    Class name can’t be empty.
                  </div>
                )}
              </div>

              <div className={styles.btnsWrapper}>
                <div className={styles.leftBtns}>
                  <button
                    type="button"
                    className={`${styles.modalBtn} ${styles.deleteBtn}`}
                    onClick={() => setVerifying(true)}
                    disabled={deleting}
                  >
                    Delete
                  </button>
                </div>

                <div className={styles.rightBtns}>
                  <button
                    type="button"
                    className={`${styles.modalBtn} ${styles.cancelBtn}`}
                    onClick={safeClose}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className={`${styles.modalBtn} ${styles.addBtn}`}
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
