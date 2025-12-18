import { useNavigate, useParams } from "react-router-dom";
import styles from "./NewQuiz.module.scss";
import { Breadcrumb } from "../../components/Breadcrumb/Breadcrumb";
import { useEffect, useState } from "react";
import { ErrorModal } from "./ErrorModal/ErrorModal";
import { Inputs } from "./Inputs/Inputs";
import { Spinner } from "../../components/Spinner/Spinner";
import { useAuthContext } from "../../context/AuthContext/AuthContext";
import { useContentContext } from "../../context/DataContext/ContentContext";
import { useClassesContext } from "../../context/DataContext/ClassesContext";
import { Difficulty } from "../../context/DataContext/types";
import { AxiosError } from "axios";

export const NewQuiz = () => {
  const { classId } = useParams<{ classId: string }>();
  const [error, setError] = useState("");
  const contentCtx = useContentContext();
  const classesCtx = useClassesContext();
  const auth = useAuthContext();
  const nav = useNavigate();

  useEffect(() => {
    if (!error) return;
    const timeoutId = setTimeout(() => setError(""), 2000);
    return () => clearTimeout(timeoutId);
  }, [error]);

  useEffect(() => {
    if (auth.authMode === "anon" || auth.authMode === "recovery") {
      nav("/login", { replace: true });
    }
  }, [auth.authMode, nav]);

  if (!classId || !classesCtx.classesById[classId]) {
    return <div>Class Not Found</div>;
  }

  const handleSubmit = async (
    newId: string,
    existingQuiz: boolean,
    chosenGrade: Difficulty,
    files: File[],
    input: string,
    numQuestions: number,
    genExample: boolean
  ) => {
    if (!auth.profile) return;

    if (chosenGrade === "Select Grade") {
      setError("Grade Isn't Chosen");
      return;
    } else if (files.length === 0 && input.length === 0) {
      setError("No Files Or Text Was Inputted");
      return;
    } else if (auth.profile.generations_remaining_this_period <= 0) {
      setError("You Are Out Of Generations");
      return;
    }

    try {
      contentCtx.callAddNewQuiz(
        newId,
        existingQuiz,
        classId,
        chosenGrade,
        files,
        input,
        numQuestions,
        genExample
      );

      const className = classesCtx.classesById[classId].name;
      nav(`/class/${encodeURIComponent(className)}/${classId}`);
    } catch (e) {
      const err = e as AxiosError;
      console.error(err);
      setError(err.message);
    }
  };

  const loadingProfile = auth.authMode === "loading" || !auth.profile;

  return (
    <div className={styles.contentWrapper}>
      <Breadcrumb />

      <div className={styles.header}>
        <p className={styles.title}>New Quiz</p>
        <p className={styles.subTitle}>
          Paste notes or upload images, choose a difficulty, and we’ll generate
          a quiz you can start right away.
        </p>
      </div>

      <div
        className={`${styles.card} ${error ? styles.error : ""} ${
          loadingProfile ? styles.loading : ""
        }`}
      >
        <ErrorModal error={error} isActive={!!error} />

        {loadingProfile || !auth.profile ? (
          <div className={styles.spinnerWrap}>
            <Spinner size="l" txt="Loading Profile Info" />
          </div>
        ) : (
          <Inputs
            profile={auth.profile}
            classId={classId}
            submitCb={handleSubmit}
            setError={setError}
          />
        )}
      </div>
    </div>
  );
};
