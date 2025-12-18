import { useNavigate, useSearchParams } from "react-router-dom";
import styles from "./Content.module.scss";
import { useEffect, useState } from "react";
import { ContentItem, EmptyItem } from "./components/contentItem/ContentItem";
import { ContentModal } from "./components/ContentModals/ContentModal";
import { ContentMeta } from "../../../../context/DataContext/types";
import { Ctas } from "../Ctas/Ctas";
import { DeleteModal } from "./components/ContentModals/DeleteModal/DeleteModal";
import { ReviewModal } from "./components/ContentModals/ReviewModal/ReviewModal";
import { useContentContext } from "../../../../context/DataContext/ContentContext";
import { useClassesContext } from "../../../../context/DataContext/ClassesContext";
import { EditModal } from "./components/ContentModals/EditModal/EditModal";

type FilterType = "all" | "quiz" | "card";

type ContentProps = {
  classId: string;
};

export type ActiveModal = "content" | "delete" | "review" | "edit" | null;

export const Content = ({ classId }: ContentProps) => {
  const content = useContentContext();
  const classesCtx = useClassesContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filter, setFilter] = useState<FilterType>("all");
  const [filtered, setFiltered] = useState<ContentMeta[]>([]);
  const [selectedInfo, setSelectedInfo] = useState<ContentMeta | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  const quizId = searchParams.get("quizId");
  const classContent = content.contentById[classId];

  useEffect(() => {
    if (!quizId) return;
    if (!classContent) return;

    const found = classContent.find((d) => d.id === quizId) ?? null;

    if (found) {
      setSelectedInfo(found);
      setActiveModal("content");
    } else {
      // quizId points to something that no longer exists -> clear it
      setSelectedInfo(null);
      setActiveModal(null);

      const sp = new URLSearchParams(searchParams);
      sp.delete("quizId");
      setSearchParams(sp, { replace: true });
    }
  }, [quizId, classId, classContent]);

  useEffect(() => {
    if (activeModal !== null && selectedInfo?.type === "quiz") {
      content.callQuizContent(selectedInfo.id);
    }

    document.body.style.overflow = activeModal !== null ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [activeModal, selectedInfo?.id, selectedInfo?.type]);

  useEffect(() => {
    const items = content.contentById[classId] ?? [];

    if (filter === "all") {
      setFiltered(items);
      return;
    }

    setFiltered(
      items.filter((p) => p.type === (filter === "card" ? "card" : "quiz"))
    );
  }, [filter, content.contentById, classId]);

  return (
    <div className={styles.contentWrapper}>
      {/* Modals FIRST (sibling of blurred content) */}
      {activeModal === "content" && selectedInfo && (
        <ContentModal
          classId={classId}
          contentId={selectedInfo.id}
          setActiveModal={setActiveModal}
          selectedInfo={selectedInfo}
        />
      )}

      {activeModal == "delete" && selectedInfo && (
        <DeleteModal
          setSelectedInfo={setSelectedInfo}
          contentId={selectedInfo.id}
          classId={classId}
          setActiveModal={setActiveModal}
        />
      )}

      {activeModal === "review" && selectedInfo && (
        <ReviewModal
          selectedInfo={selectedInfo}
          setActiveModal={setActiveModal}
          contentId={selectedInfo.id}
          classId={classId}
        />
      )}

      {activeModal === "edit" && selectedInfo && (
        <EditModal
          classId={classId}
          setActiveModal={setActiveModal}
          contentId={selectedInfo.id}
        />
      )}

      {/* Blurred page content SECOND */}
      <div
        className={`${styles.pageContent} ${
          activeModal ? styles.pageBlur : ""
        }`}
      >
        <div style={{ width: "100%" }}>
          <div className={styles.contentTxtWrapper}>
            <div>
              <p className={styles.classTitle}>
                {classesCtx.classesById[classId]?.name}
              </p>
              <p className={styles.contentTitle}>
                {filtered.length} {filtered.length !== 1 ? "Quizzes" : "Quiz"}
              </p>
            </div>

            <Ctas classId={classId} />
          </div>

          {filtered.length === 0 ? (
            <EmptyItem classId={classId} />
          ) : (
            <div className={styles.itemsOuter}>
              <div className={styles.itemsWrapper}>
                {filtered.map((q, i) => (
                  <ContentItem
                    content={q}
                    setActiveModal={setActiveModal}
                    setSelectedInfo={setSelectedInfo}
                    key={i}
                    classId={classId}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
