import {
  ChangeEvent,
  Dispatch,
  FormEvent,
  SetStateAction,
  useEffect,
  useState,
} from "react";
import styles from "./ClassAddModal.module.scss";
import { Spinner } from "../../../../components/Spinner/Spinner";
import { useErrorContext } from "../../../../context/ErrorContext/ErrorContext";

type ClassAddModalProps = {
  setModalOpen: Dispatch<SetStateAction<boolean>>;
  cb: (name: string) => Promise<void>;
};

export const ClassAddModal = ({ setModalOpen, cb }: ClassAddModalProps) => {
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState(false);
  const [loading, setLoading] = useState(false);
  const errorCtx = useErrorContext();

  const safeClose = () => {
    if (!loading) setModalOpen(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") safeClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [loading]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setInputError(false);
    setInput(e.target.value);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading) return;

    const trimmed = input.trim();
    if (!trimmed) {
      setInputError(true);
      return;
    }

    setLoading(true);
    try {
      await cb(trimmed);
      setModalOpen(false);
    } catch (err) {
      errorCtx.setError("Error adding class.  Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div
        className={styles.modalBackground}
        onMouseDown={(e) => {
          if (e.target !== e.currentTarget) return;
          safeClose();
        }}
      />

      <div
        className={styles.modalWrapper}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-class-title"
      >
        {loading ? (
          <div className={styles.loadingWrapper}>
            <Spinner size="m" txt="Adding Class..." />
          </div>
        ) : (
          <div>
            <div className={styles.modalHeader}>
              <p id="add-class-title" className={styles.modalTitle}>
                Add New Class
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

            <form onSubmit={handleSubmit}>
              <div className={styles.modalInputWrapper}>
                <label className={styles.inputLabel} htmlFor="class-name-add">
                  Class Name
                </label>
                <input
                  id="class-name-add"
                  className={`${styles.input} ${
                    inputError ? styles.error : ""
                  }`}
                  type="text"
                  placeholder="e.g., Biology 201"
                  value={input}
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
                    className={`${styles.modalBtn} ${styles.addBtn} ${
                      !input && styles.disabled
                    }`}
                  >
                    Add Class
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
