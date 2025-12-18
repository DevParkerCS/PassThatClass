import { useNavigate } from "react-router-dom";
import styles from "./ContentItem.module.scss";
import { Dispatch, SetStateAction } from "react";
import { ContentMeta } from "../../../../../../context/DataContext/types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrash } from "@fortawesome/free-solid-svg-icons";
import { useClassesContext } from "../../../../../../context/DataContext/ClassesContext";
import { ActiveModal } from "../../Content";
import { formatRelativeTime } from "../../../../../../utils/DateUtils";

type ContentItemProps = {
  content: ContentMeta;
  classId: string;
  setSelectedInfo: Dispatch<SetStateAction<ContentMeta | null>>;
  setActiveModal: Dispatch<SetStateAction<ActiveModal>>;
};

export function formatEstimatedWait(seconds: number): string {
  if (seconds < 8) return "A few seconds";
  if (seconds < 15) return "About 10 seconds";
  if (seconds < 25) return "About 20 seconds";
  if (seconds < 45) return "About 30–40 seconds";
  if (seconds < 70) return "About 1 minute";
  return "Over 1 minute";
}

export const estimateQuizSeconds = (numQuestions: number) => {
  const n = Math.max(1, numQuestions);
  return 5.9 + 0.49 * n - 0.75 * Math.log(1 + n);
};

export const ContentItem = ({
  classId,
  content,
  setActiveModal,
  setSelectedInfo,
}: ContentItemProps) => {
  const nav = useNavigate();
  const classesCtx = useClassesContext();

  const isGenerating = content.status === "generating";
  const isError = content.status === "error";

  const statusText =
    content.status === "ready"
      ? `Last studied ${formatRelativeTime(content.last_used_at)}`
      : content.status === "generating"
      ? `${formatEstimatedWait(estimateQuizSeconds(content.num_items))}`
      : "Click to retry";

  const typeLabel = content.type === "quiz" ? "Quiz" : "Flashcards";

  const handleClick = () => {
    if (isGenerating) return;

    if (content.status === "ready") {
      setSelectedInfo(content);
      setActiveModal("content");
      return;
    }

    if (content.status === "error") {
      const curClass = classesCtx.classesById[classId];
      nav(`/quiz/${curClass.name}/${curClass.id}/new?quizId=${content.id}&`);
    }
  };

  const handleErrorDel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedInfo(content);
    setActiveModal("delete");
  };

  const cardClass = [
    styles.contentItem,
    isGenerating ? styles.generating : "",
    isError ? styles.error : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={cardClass}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") handleClick();
      }}
      aria-disabled={isGenerating}
    >
      <div className={styles.topRow}>
        <div className={styles.itemLabel}>{typeLabel}</div>

        {isError && (
          <button
            type="button"
            className={styles.iconBtn}
            onClick={handleErrorDel}
            aria-label="Delete failed item"
          >
            <FontAwesomeIcon className={styles.errIcon} icon={faTrash} />
          </button>
        )}
      </div>

      <p className={styles.itemName} title={content.title}>
        {content.title}
      </p>

      <div className={styles.metaRow}>
        <span className={styles.metaPill}>
          {content.num_items} {content.type === "quiz" ? "Questions" : "Cards"}
        </span>
        <span className={styles.dot}>•</span>
        <span
          className={`${styles.status} ${isError ? styles.statusError : ""}`}
        >
          {statusText}
        </span>
      </div>
    </div>
  );
};

type EmptyItemProps = { classId: string };

export const EmptyItem = ({ classId }: EmptyItemProps) => {
  const nav = useNavigate();
  const classesCtx = useClassesContext();

  return (
    <div
      className={`${styles.contentItem} ${styles.emptyItem}`}
      role="button"
      tabIndex={0}
      onClick={() =>
        nav(`/quiz/${classesCtx.classesById[classId].name}/${classId}/new`)
      }
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ")
          nav(`/quiz/${classesCtx.classesById[classId].name}/${classId}/new`);
      }}
    >
      <div className={styles.emptyIcon}>＋</div>
      <p className={styles.itemName}>No quizzes yet</p>
      <p className={styles.emptySub}>
        Create your first quiz from notes or images.
      </p>
    </div>
  );
};
