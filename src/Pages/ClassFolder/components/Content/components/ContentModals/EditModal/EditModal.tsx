import { faXmark } from "@fortawesome/free-solid-svg-icons";
import shared from "../ContentModal.module.scss";
import styles from "./EditModal.module.scss";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Dispatch, SetStateAction, useEffect, useRef, useState } from "react";
import { ActiveModal } from "../../../Content";
import { useContentContext } from "../../../../../../../context/DataContext/ContentContext";
import { Spinner } from "../../../../../../../components/Spinner/Spinner";
import { AutoResizeTextarea } from "../../../../../../../components/AutoResizeTextArea/AutoResizeTextArea";
import { useErrorContext } from "../../../../../../../context/ErrorContext/ErrorContext";

type EditModalProps = {
  contentId: string;
  classId: string;
  setActiveModal: Dispatch<SetStateAction<ActiveModal>>;
};

export const EditModal = ({
  contentId,
  setActiveModal,
  classId,
}: EditModalProps) => {
  const contentCtx = useContentContext();
  const errorCtx = useErrorContext();

  const originalTitleRef = useRef<string>("");
  const [editedTitle, setEditedTitle] = useState<string>("");
  const [changed, setChanged] = useState(false);
  const [closing, setClosing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = contentCtx.quizMetaById[contentId]?.title ?? "";
    originalTitleRef.current = t;
    setEditedTitle(t);
  }, [contentCtx.quizMetaById, contentId]);

  useEffect(() => {
    const nextChanged =
      editedTitle.trim() !== "" && editedTitle !== originalTitleRef.current;
    setChanged(nextChanged);
  }, [editedTitle]);

  const goBackToContent = () => setActiveModal("content");

  const handleClose = () => {
    if (saving) return;
    if (changed) setClosing(true);
    else goBackToContent();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (saving) return;
      if (closing) setClosing(false);
      else handleClose();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving, closing, changed, editedTitle]);

  const handleSave = async () => {
    if (saving) return;

    const next = editedTitle.trim();
    const prev = originalTitleRef.current;

    if (!next || next === prev) {
      goBackToContent();
      return;
    }

    setSaving(true);
    try {
      await contentCtx.updateTitle(contentId, classId, next);
      goBackToContent();
    } catch (e) {
      errorCtx.setError("Error saving content.  Please try again.");
      setSaving(false);
    }
  };

  const ready = !!editedTitle && !saving;

  return (
    <div className={`${styles.modalContainer} ${saving ? styles.saving : ""}`}>
      {/* Backdrop */}
      <div
        className={shared.modalBackground}
        onMouseDown={(e) => {
          if (e.target !== e.currentTarget) return;
          handleClose();
        }}
      />

      {/* Verify close overlay */}
      {closing && changed && (
        <VerifyClose setClosing={setClosing} onCloseAnyway={goBackToContent} />
      )}

      {/* Modal card */}
      <div className={`${shared.modalWrapper} ${styles.editModalWrapper}`}>
        <div className={shared.outsideWrapper}>
          <button
            type="button"
            className={shared.exitBtn}
            onClick={handleClose}
            aria-label="Close"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>

          <div className={styles.modalBody}>
            <p className={shared.modalTitle}>Quick Edit</p>

            {!ready ? (
              <div className={shared.loadingWrapper}>
                <Spinner size="m" />
              </div>
            ) : (
              <div className={styles.inputsWrapper}>
                <div className={styles.inputWrapper}>
                  <label className={styles.inputLabel}>Title</label>
                  <AutoResizeTextarea
                    value={editedTitle}
                    className={styles.input}
                    onChange={(e) => setEditedTitle(e.target.value)}
                  />
                </div>

                <div className={styles.editBtns}>
                  <button
                    type="button"
                    className={`${styles.editBtn} ${styles.cnclBtn}`}
                    onClick={handleClose}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    onClick={handleSave}
                    className={`${styles.editBtn} ${styles.saveBtn}`}
                    disabled={!changed}
                    title={!changed ? "No changes to save" : "Save changes"}
                  >
                    Save
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

type VerifyCloseProps = {
  setClosing: Dispatch<SetStateAction<boolean>>;
  onCloseAnyway: () => void;
};

export const VerifyClose = ({
  setClosing,
  onCloseAnyway,
}: VerifyCloseProps) => {
  return (
    <div className={styles.verifyLayer}>
      <div
        className={`${shared.modalBackground} ${styles.closeBackground}`}
        onMouseDown={(e) => {
          if (e.target !== e.currentTarget) return;
          setClosing(false);
        }}
      />

      <div className={styles.closeWrapper} role="dialog" aria-modal="true">
        <p className={styles.closeTxt}>You have unsaved changes.</p>

        <div className={styles.closeBtns}>
          <button
            type="button"
            className={`${styles.closeBtn} ${styles.cnclBtn}`}
            onClick={() => setClosing(false)}
          >
            Keep Editing
          </button>

          <button
            type="button"
            className={`${styles.closeBtn} ${styles.clsBtn}`}
            onClick={onCloseAnyway}
          >
            Discard Changes
          </button>
        </div>
      </div>
    </div>
  );
};
