import { Dispatch, SetStateAction, useEffect, useState } from "react";
import shared from "../ContentModal.module.scss";
import styles from "./DeleteModal.module.scss";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { Spinner } from "../../../../../../../components/Spinner/Spinner";
import { ContentMeta } from "../../../../../../../context/DataContext/types";
import { useContentContext } from "../../../../../../../context/DataContext/ContentContext";
import { ActiveModal } from "../../../Content";
import { useErrorContext } from "../../../../../../../context/ErrorContext/ErrorContext";

type DeleteModalProps = {
  contentId: string;
  classId: string;
  setActiveModal: Dispatch<SetStateAction<ActiveModal>>;
  setSelectedInfo: Dispatch<SetStateAction<ContentMeta | null>>;
};

export const DeleteModal = ({
  contentId,
  classId,
  setActiveModal,
  setSelectedInfo,
}: DeleteModalProps) => {
  const contentCtx = useContentContext();
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const errorCtx = useErrorContext();

  useEffect(() => {
    setLoading(true);
    const item = contentCtx.contentById[classId]?.find(
      (c) => c.id === contentId
    );
    setTitle(item?.title ?? "");
    setLoading(false);
  }, [contentId, classId, contentCtx.contentById]);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await contentCtx.callDeleteQuiz(contentId, classId);
      setSelectedInfo(null);
      setActiveModal(null);
      setDeleting(false);
    } catch (e) {
      setDeleting(false);
      errorCtx.setError("There was an error deleting. Please try again.");
    }
  };

  const handleVerifyClose = () => {
    setActiveModal("content");
  };

  return (
    <VerifyDelete
      closeCb={handleVerifyClose}
      deleteCb={handleDelete}
      title={title}
      deleting={deleting}
      loading={loading}
      type="Quiz"
    />
  );
};

type VerifyDeleteProps = {
  deleteCb: () => void;
  closeCb: () => void;
  title: string;
  loading?: boolean;
  deleting: boolean;
  type: "Quiz" | "Class";
};

export const VerifyDelete = ({
  closeCb,
  deleteCb,
  title,
  loading = false,
  deleting,
  type,
}: VerifyDeleteProps) => {
  const safeClose = () => {
    if (deleting) return;
    closeCb();
  };

  return (
    <div className={styles.modalRoot}>
      <div
        className={shared.modalBackground}
        onMouseDown={(e) => {
          console.log("CLOSE");
          if (e.target !== e.currentTarget) return;
          safeClose();
        }}
      />

      <div className={styles.modalWrapper}>
        <div
          className={`${styles.deleteWrapper} ${loading ? styles.loading : ""}`}
        >
          <button
            type="button"
            className={styles.closeBtn}
            onClick={safeClose}
            aria-label="Close"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>

          <div className={styles.modalBody}>
            {loading && <Spinner size="m" txt="Loading..." />}
            {deleting && <Spinner size="m" txt={`Deleting ${type}...`} />}

            {!loading && !deleting && (
              <>
                <p className={styles.title}>Delete {type}?</p>
                <p className={styles.subTitle}>This action can’t be undone.</p>

                <div className={styles.nameCard} title={title}>
                  {title}
                </div>

                <div className={styles.exitBtns}>
                  <button
                    type="button"
                    className={`${styles.exitCta} ${styles.cancel}`}
                    onClick={safeClose}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className={`${styles.exitCta} ${styles.delete}`}
                    onClick={deleteCb}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
