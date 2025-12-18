import { useNavigate, useParams } from "react-router-dom";
import { Nav } from "../../components/Nav/Nav";
import styles from "./ClassFolder.module.scss";
import { SearchBar } from "../../components/SearchBar/SearchBar";
import { Breadcrumb } from "../../components/Breadcrumb/Breadcrumb";
import { Ctas } from "./components/Ctas/Ctas";
import { Content } from "./components/Content/Content";
import { useEffect, useState } from "react";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import { Spinner } from "../../components/Spinner/Spinner";
import { useContentContext } from "../../context/DataContext/ContentContext";
import { useClassesContext } from "../../context/DataContext/ClassesContext";
import { useErrorContext } from "../../context/ErrorContext/ErrorContext";

export const ClassFolder = () => {
  const { classId, className } = useParams<{
    classId: string;
    className: string;
  }>();
  const content = useContentContext();
  const errorCtx = useErrorContext();
  const auth = useAuthContext();
  const nav = useNavigate();
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    document.title = `${className} - PassThatClass`;
  }, []);

  useEffect(() => {
    if (!classId) return;

    if (auth.authMode === "recovery" || auth.authMode === "anon") {
      nav("/login");
      return;
    }

    if (
      auth.authMode === "authed" &&
      !content.contentLoadStatus[classId] &&
      !errored
    ) {
      getContent(classId);
    }

    if (auth.authMode === "authed" && content.contentLoadStatus[classId]) {
      // only start polling once; startPolling will keep going while needed
      if (
        content.contentById[classId]?.some((c) => c.status === "generating")
      ) {
        content.startPolling(classId);
      }
    }
  }, [auth.authMode, classId, content]);

  const getContent = async (classId: string) => {
    try {
      await content.loadContent(classId);
    } catch (e) {
      setErrored(true);
      errorCtx.setError("Error loading content for class.");
    }
  };

  if (!classId) {
    return <div>Class not found</div>;
  }

  return (
    <div>
      <div className={styles.folderWrapper}>
        <Breadcrumb />

        {auth.authMode === "loading" || !content.contentLoadStatus[classId] ? (
          <div>
            <Spinner size="l" txt="Loading Quizzes..." />
          </div>
        ) : (
          <Content classId={classId || ""} />
        )}
      </div>
    </div>
  );
};
